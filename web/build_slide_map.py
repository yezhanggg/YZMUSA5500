"""Builds the map on the last slide: public/slides/pa_payoff.png, Pennsylvania's tracts by the payoff test.
(The home page draws its own interactive map from build_home_map.py.)

A transparent PNG with no title or legend (the slide adds its own), drawn for a dark card:
  yes (rent covers the cost of a 600 sq ft unit at $250 per sq ft) = mint, maybe (close) = gold, no = faint white.
County lines are thin and faint. It also prints the counts the slide's legend shows.

Run from web/:  python build_slide_map.py
"""
from pathlib import Path

import geopandas as gpd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

HERE = Path(__file__).parent
DATA = HERE / "public" / "data"
OUT = HERE / "public" / "slides" / "pa_payoff.png"
# A conic projection centred on Pennsylvania, so the state is not stretched.
CRS = "+proj=lcc +lat_1=40 +lat_2=42 +lat_0=39 +lon_0=-77.75 +datum=NAD83 +units=m"
WIDTH_PX = 2400
COLOR = {"yes": (0.42, 0.89, 0.76, 1.0), "maybe": (0.91, 0.78, 0.36, 0.95), "no": (1.0, 1.0, 1.0, 0.14)}
LINE = {"edge": (1, 1, 1, 0.05), "county": (1, 1, 1, 0.38), "state": (1, 1, 1, 0.7)}


def draw(tracts, counties, out, color, line):
    west, south, east, north = counties.total_bounds
    aspect = (north - south) / (east - west)
    dpi = 200
    fig = plt.figure(figsize=(WIDTH_PX / dpi, WIDTH_PX / dpi * aspect), dpi=dpi)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_axis_off()
    fig.patch.set_alpha(0)
    ax.patch.set_alpha(0)
    # "no" first, then the classes that matter on top.
    for k in ["no", "maybe", "yes"]:
        part = tracts[tracts.pays == k]
        part.plot(ax=ax, facecolor=color[k], linewidth=0.15, edgecolor=line["edge"])
    counties.boundary.plot(ax=ax, color=line["county"], linewidth=0.45)
    # The state outline: counties merged with a small buffer so slivers between them do not leave inner lines.
    state = gpd.GeoSeries([counties.geometry.buffer(60).union_all().buffer(-60)], crs=CRS)
    state.boundary.plot(ax=ax, color=line["state"], linewidth=0.9)
    pad = (east - west) * 0.004
    ax.set_xlim(west - pad, east + pad)
    ax.set_ylim(south - pad, north + pad)
    out.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out, dpi=dpi, transparent=True)
    plt.close(fig)
    print(f"{out.relative_to(HERE)}: {out.stat().st_size // 1024} KB")


def main():
    tracts = gpd.read_file(DATA / "tracts.geojson").to_crs(CRS)
    counties = gpd.read_file(DATA / "counties.geojson").to_crs(CRS)
    draw(tracts, counties, OUT, COLOR, LINE)
    counts = tracts.pays.value_counts()
    print({k: int(counts.get(k, 0)) for k in ["yes", "maybe", "no"]})


if __name__ == "__main__":
    main()
