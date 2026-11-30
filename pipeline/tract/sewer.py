"""Share of each tract's homes in Census urban blocks, a rough stand-in for public sewer.

Pennsylvania has no statewide map of who is on public sewer. Homes in a 2020 Census urban
block (UR20 = U) are mostly on public sewer, and homes in rural blocks are mostly on a septic
system. This is a proxy, not a sewer map. Suburban homes on septic and rural homes on sewer
both exist.

Source: TIGER/Line 2020 tabulation blocks for Pennsylvania (UR20 and HOUSING20 fields).

Run:  python -m pipeline.tract.sewer
Saves data/processed/urban_tract.csv (GEOID, homes_2020, urban_home_share).
"""

from __future__ import annotations

import argparse

import pandas as pd
import pyogrio

from pipeline.paths import raw_dir
from pipeline.tract.io import PROCESSED

BLOCKS = raw_dir("tiger") / "tl_2020_42_tabblock20.zip"


def urban_share() -> pd.DataFrame:
    b = pyogrio.read_dataframe(BLOCKS, columns=["GEOID20", "UR20", "HOUSING20"], read_geometry=False)
    b["GEOID"] = b.GEOID20.str[:11]
    b["urban"] = b.HOUSING20.where(b.UR20 == "U", 0)
    t = b.groupby("GEOID")[["HOUSING20", "urban"]].sum()
    out = pd.DataFrame(
        {"homes_2020": t.HOUSING20, "urban_home_share": (t.urban / t.HOUSING20).where(t.HOUSING20 > 0)}
    ).reset_index()
    return out


def main() -> None:
    argparse.ArgumentParser(description="Share of homes in urban blocks, by tract").parse_args()
    u = urban_share()
    u.to_csv(PROCESSED / "urban_tract.csv", index=False)
    homes = u.homes_2020.sum()
    rural = (u.homes_2020 * (1 - u.urban_home_share.fillna(0))).sum()
    print(f"{len(u)} tracts, {rural / homes:.1%} of homes in rural blocks")


if __name__ == "__main__":
    main()
