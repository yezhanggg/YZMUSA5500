"""Builds public/home/pa_map.json: the interactive map on the home page (site/HomeMap.tsx).

Every census tract as a small SVG path in a Pennsylvania-centred conic projection, scaled to a 1000-wide box, with
what the page needs to run the payoff test itself at any build cost (lib/adu.ts payoff):
  tracts:   d (path), c (county index), r (1-bedroom rent, 0 when missing), t (the main town), n (tract number)
  counties: name, d (outline), adus by 2031 (mid) today and under HB 2186
  state:    the state outline
Shapes are simplified one by one (about 100 m), which is plenty at screen size.

Run from web/ after build_data.py:  python build_home_map.py
"""
import json
import warnings
from pathlib import Path

import geopandas as gpd
import shapely

warnings.simplefilter("ignore", RuntimeWarning)  # shapely warns on a few tract rings while simplifying

HERE = Path(__file__).parent
DATA = HERE / "public" / "data"
OUT = HERE / "public" / "home" / "pa_map.json"
# The same projection as the slide map (build_slide_map.py), so the state is not stretched.
CRS = "+proj=lcc +lat_1=40 +lat_2=42 +lat_0=39 +lon_0=-77.75 +datum=NAD83 +units=m"
W = 1000
TOL = 100  # metres


def path(geom, x0, y1, k):
    """SVG path for a (multi)polygon: x to the right, y down. Each ring starts at an absolute point (M) and then steps
    by relative moves (l) in tenths, which keeps the file small. Repeated points after rounding are dropped."""
    parts = []
    polys = geom.geoms if geom.geom_type == "MultiPolygon" else [geom]
    for p in polys:
        for ring in [p.exterior, *p.interiors]:
            pts = [(round((x - x0) * k * 10), round((y1 - y) * k * 10)) for x, y in list(ring.coords)[:-1]]
            pts = [q for i, q in enumerate(pts) if i == 0 or q != pts[i - 1]]
            if len(pts) < 3:
                continue
            fmt = lambda v: f"{v / 10:g}"
            seg = [f"M{fmt(pts[0][0])} {fmt(pts[0][1])}l"]
            steps = [f"{fmt(b[0] - a[0])} {fmt(b[1] - a[1])}" for a, b in zip(pts, pts[1:])]
            seg.append(" ".join(steps).replace(" -", "-"))
            parts.append("".join(seg) + "z")
    return "".join(parts)


def main():
    tracts = gpd.read_file(DATA / "tracts.geojson").to_crs(CRS)
    counties = gpd.read_file(DATA / "counties.geojson").to_crs(CRS)
    towns = gpd.read_file(DATA / "towns.geojson")[["GEOID", "NAMELSAD"]]
    town_name = dict(zip(towns.GEOID, towns.NAMELSAD))
    tract_towns = json.loads((DATA / "tract_towns.json").read_text())

    x0, y0, x1, y1 = counties.total_bounds
    k = W / (x1 - x0)
    H = round((y1 - y0) * k, 1)
    cidx = {n: i for i, n in enumerate(counties.NAME)}

    out_t = []
    for _, f in tracts.iterrows():
        g = shapely.simplify(f.geometry, TOL, preserve_topology=True)
        parts = tract_towns.get(f.GEOID) or []
        main_town = max(parts, key=lambda p: p[1])[0] if parts else None
        rent = f.rent_b1
        out_t.append(
            {
                "d": path(g, x0, y1, k),
                "c": cidx[f.county],
                "r": int(round(rent)) if rent == rent and rent and rent > 0 else 0,
                "t": town_name.get(main_town, ""),
                "n": f.NAMELSAD.replace("Census Tract ", ""),
            }
        )
    out_c = []
    for _, f in counties.iterrows():
        g = shapely.simplify(f.geometry, TOL * 2, preserve_topology=True)
        out_c.append({"name": f.NAME, "d": path(g, x0, y1, k), "now": round(f.adus_mid_current), "hb": round(f.adus_mid_hb2186)})
    state = shapely.simplify(counties.geometry.buffer(60).union_all().buffer(-60), TOL * 2)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"w": W, "h": H, "tracts": out_t, "counties": out_c, "state": path(state, x0, y1, k)}, separators=(",", ":")))
    print(f"{OUT.relative_to(HERE)}: {len(out_t)} tracts, {len(out_c)} counties, {OUT.stat().st_size // 1024} KB, box {W} x {H}")


if __name__ == "__main__":
    main()
