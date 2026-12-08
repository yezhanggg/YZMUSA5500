"""Builds notebooks/adu_analysis.ipynb: the whole analysis as one notebook, from the four part notebooks.

The parts run in order: 01_trends, 02_groups, 03_land_access, 04_payoff_forecast. Their cells are joined as saved,
outputs included (nothing is re-run). Each part starts with its own heading ("Part 1. Trends" and so on). Every
top-level import line, and the setup each part repeated (paths, pandas display options, figure size), moves to one
setup cell at the top. A cell left empty by that move, with no output, is dropped.

Run from web/:  python build_notebook.py
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).parent
NB = HERE.parent / "notebooks"
OUT = NB / "adu_analysis.ipynb"
PARTS = [
    ("01_trends", "Part 1. Trends"),
    ("02_groups", "Part 2. Trend groups"),
    ("03_land_access", "Part 3. Land and job access"),
    ("04_payoff_forecast", "Part 4. Payoff and ADUs by 2031"),
]

INTRO = """# ADUs in Pennsylvania: the analysis

One notebook in four parts. Run it top to bottom. The code is in `pipeline/tract/` and `shared/`. The notebook just loads it and shows the results.

1. Trends: growth before and after 2019
2. Trend groups: K-means on the growth rates
3. Land and job access: NLCD rasters and jobs within 30 minutes
4. Payoff and ADUs by 2031: the rent test, the forecast and the county roll-up

Run `python get_data.py` first."""

# The setup every part shared, written once. Imports found in the parts are added after it.
SETUP_HEAD = """import sys
import time
import json
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
import geopandas as gpd
import matplotlib.pyplot as plt

ROOT = Path.cwd().parent if Path.cwd().name == "notebooks" else Path.cwd()
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "shared"))
pd.set_option("display.width", 160)
pd.set_option("display.max_columns", 20)
pd.set_option("display.precision", 3)
plt.rcParams["figure.dpi"] = 60   # keeps the notebook small. Saved figures use 120 dpi

from common import RAW, OUT, ACS_YEARS, download"""
SETUP_TAIL = 'FIG = ROOT / "docs" / "figures"'

IMPORT = re.compile(r"^(import|from)\s+\S")
PIPE = "from pipeline.tract import "


def src(cell) -> str:
    return "".join(cell["source"])


def lines_to_source(text: str) -> list[str]:
    parts = text.split("\n")
    return [p + "\n" for p in parts[:-1]] + [parts[-1]]


def hoist(text: str) -> tuple[str, list[str]]:
    """Moves top-level, single-line imports out of a cell. Returns the rest and the import lines."""
    keep, moved = [], []
    for ln in text.split("\n"):
        if IMPORT.match(ln) and "(" not in ln and not ln.rstrip().endswith("\\"):
            moved.append(ln.strip())
        else:
            keep.append(ln)
    rest = "\n".join(keep).strip("\n")
    return rest, moved


def main():
    cells = [{"cell_type": "markdown", "metadata": {}, "source": lines_to_source(INTRO)}]
    imports: list[str] = []
    body = []
    meta = None
    for stem, title in PARTS:
        nb = json.loads((NB / f"{stem}.ipynb").read_text())
        meta = meta or nb["metadata"]
        part = nb["cells"]
        # The part's first cell is its title: the heading becomes "Part n", the rest of the intro stays.
        first = src(part[0]).split("\n")
        first[0] = f"# {title}"
        body.append({"cell_type": "markdown", "metadata": {}, "source": lines_to_source("\n".join(first))})
        # The part's second cell is the setup it repeated: its imports go to the top, the rest is the shared setup.
        _, moved = hoist(src(part[1]))
        imports += moved
        for c in part[2:]:
            if c["cell_type"] != "code":
                body.append(c)
                continue
            rest, moved = hoist(src(c))
            imports += moved
            if not rest.strip() and not c.get("outputs"):
                continue
            body.append({**c, "source": lines_to_source(rest)})
    # One setup cell: the shared head, then every other import once, in first-seen order.
    head = SETUP_HEAD.split("\n")
    seen = {ln.strip() for ln in head}
    # The pipeline modules the parts call, as one line.
    mods = sorted({m.strip() for ln in imports if ln.startswith(PIPE) for m in ln[len(PIPE):].split(",")})
    extra = [PIPE + ", ".join(mods)] if mods else []
    for ln in imports:
        if ln not in seen and not ln.startswith(PIPE):
            seen.add(ln)
            extra.append(ln)
    setup = "\n".join(head + extra + ["", SETUP_TAIL])
    cells.append({"cell_type": "code", "execution_count": None, "metadata": {}, "outputs": [], "source": lines_to_source(setup)})
    cells += body
    # Cells written here get an id (nbformat 4.5). Cells from the parts keep theirs.
    for i, c in enumerate(cells):
        c.setdefault("id", f"adu-{i:03d}")
    out = {"cells": cells, "metadata": meta, "nbformat": 4, "nbformat_minor": 5}
    OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
    code = sum(c["cell_type"] == "code" for c in cells)
    print(f"{OUT.relative_to(HERE.parent)}: {len(cells)} cells ({code} code), {OUT.stat().st_size // 1024} KB")
    print("setup imports added:", ", ".join(extra))


if __name__ == "__main__":
    main()
