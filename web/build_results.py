"""Builds src/lib/results.json: the small tables behind the animated result charts (the slides and the home page).

Reads the map files build_data.py wrote (public/data/tracts.geojson, counties.geojson) and writes:
  - rents: the 1-bedroom rent of every tract (ACS 2020-24), so a page can run the same payoff test as the tool
    (lib/adu.ts payoff) at any build cost without loading the 5 MB tract file
  - counties: ADUs by 2031 per county under today's rules and the two bills (mid, low, high), and people

Run from web/:  python build_results.py
"""
import json
from pathlib import Path

HERE = Path(__file__).parent
DATA = HERE / "public" / "data"
OUT = HERE / "src" / "lib" / "results.json"


def num(v):
    return v if isinstance(v, (int, float)) and v == v else None


def main():
    tracts = json.loads((DATA / "tracts.geojson").read_text())["features"]
    counties = json.loads((DATA / "counties.geojson").read_text())["features"]
    rents = []
    for f in tracts:
        r = num(f["properties"].get("rent_b1"))
        rents.append(round(r) if r and r > 0 else None)
    rows = []
    for f in counties:
        p = f["properties"]
        rows.append(
            {
                "name": p["NAME"],
                "pop": int(p["pop_2024"] or 0),
                **{f"{k}_{s}": round(num(p.get(f"adus_{k}_{s}")) or 0, 1) for s in ("current", "hb2186", "sb1346") for k in ("low", "mid", "high")},
            }
        )
    rows.sort(key=lambda r: -r["mid_hb2186"])
    OUT.write_text(json.dumps({"rents": rents, "counties": rows}, separators=(",", ":")))
    have = sum(r is not None for r in rents)
    print(f"{OUT.relative_to(HERE)}: {have} of {len(rents)} tracts with a 1-bedroom rent, {len(rows)} counties, {OUT.stat().st_size // 1024} KB")
    for r in rows[:5]:
        print(f"  {r['name']:<14} today {r['mid_current']:>7}  HB 2186 {r['mid_hb2186']:>7}")


if __name__ == "__main__":
    main()
