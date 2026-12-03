"""Gets the write-up ready to render.

Copies the figures from docs/figures, and pulls the interactive outputs (Altair charts and folium maps) out of the
run notebooks into standalone pages in viz/, so the Quarto pages can show them in a frame. Nothing is recomputed.

Run from the repo root:  python writeup/prepare.py && quarto render writeup
"""
import base64
import json
import shutil
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent
NB = ROOT / "notebooks"

FIGURES = [
    "01_trend_change_map.png", "01_moe.png", "02_groups_map.png", "02_k_metrics.png", "03_developed.png",
    "03_job_access.png", "04_payoff_map.png", "04_payoff_sensitivity.png", "04_model_compare.png",
    "04_backtest.png", "04_importance_pdp.png", "04_forecast_map.png", "06_places_shares.png", "04_permit_trials.png",
    "04_permit_map.png",
]

# (output name, notebook, a line the cell's code contains)
VIZ = [
    ("growth_scatter", "01_trends", 'alt.renderers.enable("html")'),
    ("k_scores", "02_groups", 'alt.renderers.enable("html")'),
    ("groups_scatter", "02_groups", 'tg = pd.read_csv(ROOT / "data/processed/trends_tract.csv"'),
    ("raster_overlay", "03_land_access", "from rasterio.warp import calculate_default_transform"),
    ("job_access_map", "03_land_access", "sub[\"jobs_30min_k\"]"),
    ("payoff_sensitivity", "04_payoff_forecast", 'alt.renderers.enable("html")'),
    ("model_compare", "04_payoff_forecast", 'cvt = pd.read_csv(out_dir() / "forecast_cv.csv")'),
    ("linked_view", "04_payoff_forecast", "viz.chart(tt, viz.county_shapes(tt))"),
]
# A picture output, saved as a figure.
PNG = [("03_raster_window.png", "03_land_access", "from rasterio.windows import")]

PAGE = """<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{{margin:0;padding:8px;font-family:system-ui,sans-serif;background:#fff}}</style></head>
<body>{}</body></html>
"""


def interactive_cells(name):
    nb = json.loads((NB / f"{name}.ipynb").read_text())
    return [c for c in nb["cells"] if c["cell_type"] == "code" and "interactive" in c.get("metadata", {}).get("tags", [])]


def find(name, text):
    hits = [c for c in interactive_cells(name) if text in "".join(c["source"])]
    assert hits, f"no interactive cell in {name} with {text!r}"
    return hits[0]


def main():
    (HERE / "figures").mkdir(exist_ok=True)
    for f in FIGURES:
        shutil.copy2(ROOT / "docs" / "figures" / f, HERE / "figures" / f)
    out = HERE / "viz"
    out.mkdir(exist_ok=True)
    for key, name, text in VIZ:
        html = [
            "".join(o["data"]["text/html"])
            for o in find(name, text).get("outputs", [])
            if "text/html" in o.get("data", {})
        ]
        assert html, f"{key}: the cell has no HTML output. Run the notebook first."
        (out / f"{key}.html").write_text(PAGE.format("\n".join(html)))
        print(f"viz/{key}.html  {sum(map(len, html)) // 1024} KB")
    for fname, name, text in PNG:
        png = [o["data"]["image/png"] for o in find(name, text).get("outputs", []) if "image/png" in o.get("data", {})]
        assert png, f"{fname}: no picture output"
        (HERE / "figures" / fname).write_bytes(base64.b64decode(png[0]))
        print(f"figures/{fname}")


if __name__ == "__main__":
    main()
