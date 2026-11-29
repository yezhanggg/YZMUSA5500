"""Builds the files behind the Code page (site/Code.tsx): the project's source as plain text.

Notebooks become scripts in the percent format (# %% before each cell, markdown cells as # comments), so they read
like code. Outputs are left out: the rendered notebooks (public/notebooks/*.html) still have them.

Writes public/code/tree.json (the file list) and public/code/<path>.txt (one file each, "/" written as "__").
Run from web/:  python build_code.py
"""
import json
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent
OUT = HERE / "public" / "code"

# The files on the page, in the order of the file tree. Folders come from the paths.
FILES = [
    "notebooks/01_trends.ipynb",
    "notebooks/02_groups.ipynb",
    "notebooks/03_land_access.ipynb",
    "notebooks/04_payoff_forecast.ipynb",
    "pipeline/tract/growth.py",
    "pipeline/tract/acs_moe.py",
    "pipeline/tract/groups.py",
    "pipeline/tract/room.py",
    "pipeline/tract/payoff.py",
    "pipeline/tract/forecast.py",
    "pipeline/tract/legal.py",
    "pipeline/tract/lot_rollup.py",
    "pipeline/tract/rollup.py",
    "pipeline/tract/towns.py",
    "pipeline/tract/migration.py",
    "pipeline/tract/plots.py",
    "pipeline/tract/viz.py",
    "pipeline/tract/io.py",
    "shared/common.py",
    "shared/get_boundaries.py",
    "get_data.py",
    "web/build_data.py",
    "web/build_route.py",
    "web/build_code.py",
    "requirements.txt",
]


def notebook_text(path: Path) -> tuple[str, int]:
    """The notebook as a percent-format script, and its number of code cells."""
    nb = json.loads(path.read_text())
    parts = []
    cells = 0
    for c in nb["cells"]:
        src = "".join(c["source"]).rstrip()
        if not src:
            continue
        if c["cell_type"] == "markdown":
            body = "\n".join(f"# {ln}".rstrip() for ln in src.splitlines())
            parts.append(f"# %% [markdown]\n{body}")
        elif c["cell_type"] == "code":
            cells += 1
            parts.append(f"# %%\n{src}")
    return "\n\n".join(parts) + "\n", cells


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.txt"):
        old.unlink()
    tree = []
    for rel in FILES:
        src = ROOT / rel
        if not src.exists():
            print(f"  missing, skipped: {rel}")
            continue
        if src.suffix == ".ipynb":
            text, cells = notebook_text(src)
        else:
            text, cells = src.read_text(), None
        name = rel.replace("/", "__") + ".txt"
        (OUT / name).write_text(text)
        entry = {"path": rel, "file": name, "lines": text.count("\n"), "bytes": len(text.encode())}
        if cells is not None:
            entry["cells"] = cells
        tree.append(entry)
    (OUT / "tree.json").write_text(json.dumps(tree, indent=1))
    total = sum(e["bytes"] for e in tree)
    print(f"public/code: {len(tree)} files, {total // 1024} KB, {sum(e['lines'] for e in tree)} lines")


if __name__ == "__main__":
    main()
