"""Renders the analysis notebook for the Code page (site/Code.tsx), the way Quarto renders the course lab pages.

Run from anywhere (geospatial env, Quarto 1.8 on the PATH or in /usr/local/bin):
    python web/render_notebooks.py

Nothing is run again. The outputs stay exactly as saved in notebooks/adu_analysis.ipynb, so re-run this script after
the notebook changes (new outputs, new cells). It replaces everything in web/public/notebooks/.

1. A copy of the notebook goes to a temporary folder. Its first heading becomes the page title. Each interactive
   output (a folium map or an Altair chart) moves to its own small page, and a placeholder takes its place. The site
   loads those pages only when they scroll into view, so the page itself stays small.
2. Quarto renders the copy to HTML: no execution, code highlighting, a table of contents.
3. The script keeps the body, moves the pictures next to it and reads the headings for the contents list.

Writes, in web/public/notebooks/:
    adu_analysis.json            the title, the contents list and the body HTML
    adu_analysis/fig/*.png       the static figures
    adu_analysis/map-N.html      the folium maps
    adu_analysis/chart-N.html    the Altair charts
"""

import copy
import html
import json
import re
import shutil
import struct
import subprocess
import tempfile
from pathlib import Path

from bs4 import BeautifulSoup, Comment

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
NAME = "adu_analysis"
SOURCE = ROOT / "notebooks" / f"{NAME}.ipynb"
OUT = HERE / "public" / "notebooks"
# Paths inside the site (relative to index.html, which sits next to public/'s files).
SITE_DIR = f"notebooks/{NAME}"

QUARTO_YML = """\
title: "{title}"
execute:
  enabled: false
format:
  html:
    # Notebook markdown (Jupyter) allows a list right under a line of text. Pandoc needs this to agree.
    from: markdown+lists_without_preceding_blankline
    toc: true
    toc-depth: 3
    code-copy: true
    anchor-sections: false
"""

# A page for one Altair chart. It tells the Code page its height, so the frame fits the chart.
CHART_PAGE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>
html, body {{ margin: 0; background: #fff; }}
body {{ font: 13px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; color: #1e293b; }}
#nb {{ display: flow-root; padding: 4px 2px 6px; }}
.vega-bindings {{ margin-top: 6px; }}
.vega-bind {{ display: inline-flex; align-items: center; gap: 4px; margin-right: 12px; }}
.vega-bind select {{ font: inherit; padding: 2px 4px; }}
</style>
</head>
<body>
<div id="nb">
{body}
</div>
<script>
(function () {{
  var root = document.getElementById('nb');
  var last = '';
  function send() {{
    var h = Math.ceil(root.getBoundingClientRect().height);
    var w = document.documentElement.scrollWidth;
    if (w > window.innerWidth + 1) h += 16;
    if (h > 0 && h + ',' + w !== last) {{
      last = h + ',' + w;
      parent.postMessage({{ nbFrame: true, h: h, w: w }}, '*');
    }}
  }}
  if (window.ResizeObserver) new ResizeObserver(send).observe(root);
  window.addEventListener('load', send);
  setTimeout(send, 1500);
}})();
</script>
</body>
</html>
"""

SRCDOC = re.compile(r'<iframe[^>]*?srcdoc="(.*?)"', re.S)
ALTAIR_SPEC = re.compile(r"\}\)\((\{.*\}), (\{\"mode\": \"vega-lite\".*?\})\);\s*</script>", re.S)

COPY_ICON = (
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" '
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" '
    'rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>'
)


def quarto_bin() -> str:
    found = shutil.which("quarto")
    if found:
        return found
    for p in ("/usr/local/bin/quarto", "/opt/homebrew/bin/quarto", "/Applications/quarto/bin/quarto"):
        if Path(p).exists():
            return p
    raise SystemExit("Quarto was not found. Install Quarto 1.8 (https://quarto.org) and try again.")


def text_of(source) -> str:
    return "".join(source) if isinstance(source, list) else source


def chart_height(spec: dict) -> int:
    """A first guess at a chart's height in pixels, so the page does not jump much when it loads."""

    def view(s: dict) -> int:
        if "vconcat" in s:
            return sum(view(c) for c in s["vconcat"]) + 20 * (len(s["vconcat"]) - 1)
        if "hconcat" in s:
            return max(view(c) for c in s["hconcat"])
        if "concat" in s:
            return max(view(c) for c in s["concat"])
        if "facet" in s and "spec" in s:
            return view(s["spec"]) + 30
        if "layer" in s and "height" not in s:
            return max((view(c) for c in s["layer"]), default=300)
        h = s.get("height", 300)
        h = h if isinstance(h, (int, float)) else 300
        return int(h) + 45 + (24 if s.get("title") else 0)

    binds = sum(1 for p in spec.get("params", []) if "bind" in p and p["bind"] != "legend")
    return view(spec) + 30 * binds + 16


def png_size(path: Path) -> tuple[int, int]:
    head = path.read_bytes()[:24]
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        return 0, 0
    return struct.unpack(">II", head[16:24])


def prepare(nb: dict, out_dir: Path) -> tuple[dict, str, dict]:
    """The notebook copy for Quarto, the title, and counts. Writes the interactive outputs to out_dir."""
    nb = copy.deepcopy(nb)
    cells = nb["cells"]

    # The first heading is the title.
    title = "The analysis"
    for c in cells:
        if c["cell_type"] != "markdown":
            continue
        src = text_of(c["source"])
        m = re.match(r"\s*#\s+(.+?)\s*(\n|$)", src)
        if m:
            title = m.group(1)
            # Quarto wants the source as a list of lines (a single string loses its line breaks).
            c["source"] = src[m.end():].lstrip("\n").splitlines(keepends=True)
        break

    maps = charts = 0
    for c in cells:
        if c["cell_type"] != "code":
            continue
        # Run times and other kernel details are not shown.
        c["metadata"] = {k: v for k, v in c.get("metadata", {}).items() if k == "tags"}
        for o in c.get("outputs", []):
            data = o.get("data", {})
            if "text/html" not in data:
                continue
            body = text_of(data["text/html"])
            frame = SRCDOC.search(body)
            if frame:
                maps += 1
                page = html.unescape(frame.group(1))
                (out_dir / f"map-{maps}.html").write_text(page, encoding="utf-8")
                o["data"] = {
                    "text/html": f'<div class="nb-embed" data-kind="map" data-src="{SITE_DIR}/map-{maps}.html" '
                    f'data-title="Interactive map {maps}"></div>'
                }
                o.pop("metadata", None)
                continue
            if "vega-embed" in body and "altair-viz-" in body:
                charts += 1
                spec = ALTAIR_SPEC.search(body)
                h = chart_height(json.loads(spec.group(1))) if spec else 360
                (out_dir / f"chart-{charts}.html").write_text(
                    CHART_PAGE.format(title=f"Interactive chart {charts}", body=body.strip()), encoding="utf-8"
                )
                o["data"] = {
                    "text/html": f'<div class="nb-embed" data-kind="chart" data-src="{SITE_DIR}/chart-{charts}.html" '
                    f'data-title="Interactive chart {charts}" data-h="{h}"></div>'
                }
                o.pop("metadata", None)
    counts = {
        "code": sum(c["cell_type"] == "code" for c in cells),
        "markdown": sum(c["cell_type"] == "markdown" for c in cells),
        "maps": maps,
        "charts": charts,
    }
    return nb, title, counts


def tidy(main, fig_src: Path, fig_dst: Path) -> list[dict]:
    """Cleans Quarto's body in place for the site. Returns the contents list."""
    for tag in main.select("header#title-block-header, script, style, link"):
        tag.decompose()
    for node in main.find_all(string=lambda s: isinstance(s, Comment)):
        node.extract()

    for el in main.find_all(True):
        for attr in [a for a in el.attrs if a.startswith("data-quarto-private") or a == "data-execution_count"]:
            del el[attr]

    # Code: drop the line anchors (they would change the page's hash) and use our own copy button.
    for a in main.select("pre.sourceCode a[href^='#']"):
        a.decompose()
    for span in main.select("pre.sourceCode code > span[id]"):
        del span["id"]
    for btn in main.select("button.code-copy-button"):
        new = BeautifulSoup(
            f'<button type="button" class="nb-copy" aria-label="Copy the code" title="Copy the code">{COPY_ICON}</button>',
            "html.parser",
        )
        btn.replace_with(new)

    # Pictures: next to the page, sized so the page does not jump while they load.
    fig_dst.mkdir(parents=True, exist_ok=True)
    for img in main.select("img"):
        src = img.get("src", "")
        name = Path(src).name
        if not (fig_src / name).exists():
            continue
        shutil.copy2(fig_src / name, fig_dst / name)
        img["src"] = f"{SITE_DIR}/fig/{name}"
        w, h = png_size(fig_dst / name)
        if w and h:
            img["width"], img["height"] = str(w), str(h)
        img["loading"] = "lazy"
        img["decoding"] = "async"
        img["alt"] = img.get("alt") or "Figure output"

    for a in main.select("a[href]"):
        if a["href"].startswith(("http://", "https://")):
            a["target"] = "_blank"
            a["rel"] = "noreferrer"

    toc = []
    for sec in main.select("section[id]"):
        head = sec.find(re.compile(r"^h[1-6]$"), recursive=False)
        if head is None:
            continue
        level = int(head.name[1])
        if level <= 3:
            toc.append({"id": sec["id"], "text": head.get_text(" ", strip=True), "level": level})
    return toc


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"Missing {SOURCE}. Build it with: python web/build_notebook.py")
    nb = json.loads(SOURCE.read_text(encoding="utf-8"))
    py = nb.get("metadata", {}).get("language_info", {}).get("version", "")

    with tempfile.TemporaryDirectory(prefix="nb-render-") as tmp:
        work = Path(tmp) / "quarto"
        stage = Path(tmp) / "out"
        assets = stage / NAME
        work.mkdir()
        assets.mkdir(parents=True)
        prepared, title, counts = prepare(nb, assets)
        (work / f"{NAME}.ipynb").write_text(json.dumps(prepared), encoding="utf-8")
        (work / "_quarto.yml").write_text(QUARTO_YML.format(title=title.replace('"', '\\"')), encoding="utf-8")
        run = subprocess.run(
            [quarto_bin(), "render", f"{NAME}.ipynb", "--to", "html"], cwd=work, capture_output=True, text=True
        )
        if run.returncode != 0:
            print(run.stdout[-3000:], run.stderr[-3000:])
            raise SystemExit("quarto render failed. The page in web/public/notebooks/ is unchanged.")

        soup = BeautifulSoup((work / f"{NAME}.html").read_text(encoding="utf-8"), "html.parser")
        main_el = soup.select_one("main#quarto-document-content")
        if main_el is None:
            raise SystemExit("Quarto's page has no <main> element. Check the Quarto version.")
        toc = tidy(main_el, work / f"{NAME}_files" / "figure-html", assets / "fig")
        body = main_el.decode_contents().strip()
        body = re.sub(r"\n{3,}", "\n\n", body)

        page = {
            "title": title,
            "file": f"notebooks/{NAME}.ipynb",
            "python": py,
            "cells": counts,
            "toc": toc,
            "html": body,
        }
        (stage / f"{NAME}.json").write_text(json.dumps(page, ensure_ascii=False), encoding="utf-8")
        # Swap in the new files only once everything worked.
        if OUT.exists():
            shutil.rmtree(OUT)
        shutil.copytree(stage, OUT)

    out = OUT / f"{NAME}.json"
    assets = OUT / NAME
    figs = list((assets / "fig").glob("*.png"))
    frames = sorted(assets.glob("*.html"))
    print(f"  {out.relative_to(ROOT)}  {out.stat().st_size / 1e3:.0f} KB  ({len(toc)} headings, {counts['code']} code cells)")
    print(f"  {len(figs)} figures  {sum(f.stat().st_size for f in figs) / 1e3:.0f} KB")
    for f in frames:
        print(f"  {f.relative_to(ROOT)}  {f.stat().st_size / 1e3:.0f} KB")


if __name__ == "__main__":
    main()
