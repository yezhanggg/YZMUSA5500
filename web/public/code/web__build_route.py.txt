"""Builds src/lib/route.json for the home page trip across Pennsylvania (site/RouteMap.tsx).

Reads the map files build_data.py wrote (public/data/*.geojson, tract_towns.json) and writes:
  - grid: Pennsylvania as a dot lattice, one character per cell: 0 outside, 1 no, 2 close, 3 pays off (the tract's
    payoff test at $250 per sq ft, the same as the Does It Pay Off layer)
  - stops: eight towns from Erie to Philadelphia with their position on that grid and their numbers

Run from web/:  python build_route.py
"""
import json
import math
from pathlib import Path

import geopandas as gpd
import numpy as np
from shapely.geometry import Point

HERE = Path(__file__).parent
DATA = HERE / "public" / "data"
OUT = HERE / "src" / "lib" / "route.json"

# The trip, west to east. NAMELSAD as in towns.geojson, and the short name shown on the map.
STOPS = [
    ("Erie city", "Erie"),
    ("Pittsburgh city", "Pittsburgh"),
    ("State College borough", "State College"),
    ("Harrisburg city", "Harrisburg"),
    ("Lancaster city", "Lancaster"),
    ("Reading city", "Reading"),
    ("Allentown city", "Allentown"),
    ("Philadelphia city", "Philadelphia"),
]
COLS = 160
LAT0 = 41.0  # latitude of true scale for the simple equirectangular projection
PAD = 0.03
CLASS = {"no": "1", "maybe": "2", "yes": "3"}


def main():
    counties = gpd.read_file(DATA / "counties.geojson").to_crs(4326)
    tracts = gpd.read_file(DATA / "tracts.geojson").to_crs(4326)
    towns = gpd.read_file(DATA / "towns.geojson").to_crs(4326)
    tract_towns = json.loads((DATA / "tract_towns.json").read_text())

    state = counties.geometry.union_all()
    west, south, east, north = state.bounds
    k = math.cos(math.radians(LAT0))
    w = (east - west) * k
    h = north - south
    x0, x1 = -PAD * w, w * (1 + PAD)
    y0, y1 = -PAD * h, h * (1 + PAD)
    rows = round(COLS * (y1 - y0) / (x1 - x0))

    def norm(lon, lat):
        """Lon/lat to 0..1 on the grid box (x right, y down)."""
        return ((lon - west) * k - x0) / (x1 - x0), ((north - lat) - y0) / (y1 - y0)

    # One point per cell centre, back to lon/lat, then the tract it falls in.
    cs, rs = np.meshgrid(np.arange(COLS), np.arange(rows))
    fx = (cs.ravel() + 0.5) / COLS
    fy = (rs.ravel() + 0.5) / rows
    lon = (fx * (x1 - x0) + x0) / k + west
    lat = north - (fy * (y1 - y0) + y0)
    pts = gpd.GeoDataFrame(geometry=gpd.points_from_xy(lon, lat), crs=4326)
    hit = gpd.sjoin(pts, tracts[["pays", "geometry"]], how="left", predicate="within")
    hit = hit[~hit.index.duplicated()]
    cells = "".join(CLASS.get(p, "0") if isinstance(p, str) else "0" for p in hit["pays"])

    # Town numbers: the share of its tracts that pay off, weighted by how much of each tract is in the town.
    by_town: dict[str, list[tuple[str, float]]] = {}
    for tract, parts in tract_towns.items():
        for town, share, *_ in parts:
            by_town.setdefault(town, []).append((tract, float(share)))
    pays = dict(zip(tracts.GEOID, tracts.pays))
    room = dict(zip(tracts.GEOID, tracts.room_mid.fillna(0)))
    lots = dict(zip(tracts.GEOID, tracts.lots_est.fillna(0)))

    stops = []
    for name, short in STOPS:
        row = towns[towns.NAMELSAD == name]
        assert len(row) == 1, name
        p = row.iloc[0]
        c = row.to_crs(26918).geometry.iloc[0].representative_point()
        c = gpd.GeoSeries([c], crs=26918).to_crs(4326).iloc[0]
        x, y = norm(c.x, c.y)
        members = by_town.get(p.GEOID, [])
        wsum = sum(s for _, s in members) or 1
        yes = sum(s for t, s in members if pays.get(t) == "yes") / wsum
        maybe = sum(s for t, s in members if pays.get(t) == "maybe") / wsum
        room_share = sum(room.get(t, 0) * s for t, s in members) / max(1, sum(lots.get(t, 0) * s for t, s in members))
        stops.append(
            {
                "id": p.GEOID,
                "name": short,
                "county": f"{p.county} County",
                "x": round(x, 4),
                "y": round(y, 4),
                "lat": round(c.y, 4),
                "lon": round(c.x, 4),
                "pop2010": int(p.pop_2010),
                "pop2025": int(p.pop_2025),
                "today": round(float(p.adus_mid_current), 1),
                "bill": round(float(p.adus_mid_hb2186), 1),
                "billLow": round(float(p.adus_low_hb2186), 1),
                "billHigh": round(float(p.adus_high_hb2186), 1),
                "rule": p.legal_class,
                "tracts": round(wsum, 1),
                "paysYes": round(yes, 3),
                "paysMaybe": round(maybe, 3),
                "room": round(min(1.0, room_share), 3),
            }
        )

    out = {"cols": COLS, "rows": rows, "cells": cells, "stops": stops}
    OUT.write_text(json.dumps(out, separators=(",", ":")))
    on = sum(ch != "0" for ch in cells)
    print(f"{OUT.relative_to(HERE)}: {COLS} x {rows} grid, {on} dots, {len(stops)} stops, {OUT.stat().st_size // 1024} KB")
    for s in stops:
        print(f"  {s['name']:<14} pays {s['paysYes']:.0%} close {s['paysMaybe']:.0%} room {s['room']:.0%}  today {s['today']:>6}  HB 2186 {s['bill']:>6}  ({s['x']:.3f}, {s['y']:.3f})")


if __name__ == "__main__":
    main()
