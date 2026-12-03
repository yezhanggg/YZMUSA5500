"""Simple versions of seven notebook figures for the slides, written to web/public/slides/fig/.

  trend_simple.png    jobs and people: did growth slow down or speed up after 2019? (3 plain classes)
  developed_simple.png  NLCD developed land in 2025, by tract
  groups_simple.png   the seven K-means groups, shown as Steady, Shrinking and Growing
  payoff_simple.png   does a 600 sq ft ADU pay off? (yes, close, no) by tract
  growth_simple.png   the model's output: predicted 10-year growth in homes by tract
  three_pass.png      where the tracts that pass demand, payoff and room are
  model_simple.png    model error with whole counties held out, one bar per model, legend outside

The numbers are the notebook's own (data/processed/trends_tract.csv, processed/5500/forecast_cv.csv).
Run after the notebook:  python web/build_slide_figs.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import geopandas as gpd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

import pandas as pd
from matplotlib.patches import Patch

HERE = Path(__file__).parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT))
from pipeline.paths import processed_dir  # noqa: E402

DATA = ROOT / "data" / "processed"
OUT = HERE / "public" / "slides" / "fig"
CRS = "EPSG:3857"  # as on the website maps: the northern border is a straight line
SAME = 1.0  # points a year: a change smaller than this counts as "about the same"

SLOW, SAME_C, FAST, NONE = "#c8553d", "#e4e1da", "#2f6fa8", "#f4f3f0"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 15})


def tracts() -> gpd.GeoDataFrame:
    g = gpd.read_file(DATA / "tracts_2020.gpkg")[["GEOID", "geometry"]].to_crs(CRS)
    g["GEOID"] = g.GEOID.astype(str)
    return g


def trend_simple(g: gpd.GeoDataFrame) -> None:
    t = pd.read_csv(DATA / "trends_tract.csv", dtype={"GEOID": str})
    colors = {"Slowed down": SLOW, "About the same": SAME_C, "Sped up": FAST, "No data": NONE}
    fig, axes = plt.subplots(1, 2, figsize=(16, 4.9))
    for ax, (m, name) in zip(axes, [("jobs", "Jobs"), ("pop", "People")]):
        d = (t[f"{m}_growth_after"] - t[f"{m}_growth_before"]) * 100
        cls = pd.Series("No data", index=t.index)
        cls[d < -SAME] = "Slowed down"
        cls[d.abs() <= SAME] = "About the same"
        cls[d > SAME] = "Sped up"
        x = g.merge(t[["GEOID"]].assign(cls=cls.values), on="GEOID", how="left").fillna({"cls": "No data"})
        x.plot(ax=ax, color=x.cls.map(colors), linewidth=0)
        ax.set_axis_off()
        n = x.cls.value_counts()
        ax.set_title(name, fontsize=22, fontweight="bold", pad=34)
        ax.text(0.5, 1.03, f"{n.get('Slowed down', 0):,} slowed  ·  {n.get('Sped up', 0):,} sped up", transform=ax.transAxes, ha="center", fontsize=15, color="#555")
    fig.legend(
        handles=[Patch(color=colors[k], label=k) for k in ["Slowed down", "About the same", "Sped up"]],
        loc="lower center", ncol=3, frameon=False, fontsize=17, handlelength=1.2, bbox_to_anchor=(0.5, -0.02),
    )
    fig.tight_layout(rect=(0, 0.07, 1, 1), w_pad=1)
    fig.savefig(OUT / "trend_simple.png", dpi=110, bbox_inches="tight", facecolor="white")
    plt.close(fig)


def developed_simple(g: gpd.GeoDataFrame) -> None:
    """NLCD developed land by tract in 2025 (plain classes)."""
    a = pd.read_csv(DATA / "access_tract.csv", dtype={"GEOID": str}, usecols=["GEOID", "dev_2025", "dev_change_10_25"])
    x = g.merge(a, on="GEOID", how="left")
    share_names = ["Under 25%", "25 to 50%", "50 to 90%", "Over 90%"]
    share_cols = dict(zip(share_names, ["#eeece6", "#c3c7c4", "#7d8784", "#2f3a38"]))
    x["share"] = pd.cut(x.dev_2025, [-1, 0.25, 0.5, 0.9, 2], labels=share_names).astype(str)
    gain_names = ["Under 1%", "1 to 5%", "5 to 10%", "Over 10%"]  # share of the tract's land newly developed
    gain_cols = dict(zip(gain_names, ["#f4eee9", "#f0b9a6", "#d9694f", "#9e2a1c"]))
    x["gain"] = pd.cut(x.dev_change_10_25, [-1, 0.01, 0.05, 0.10, 2], labels=gain_names).astype(str)
    fig, ax = plt.subplots(figsize=(12, 7.0))
    x.plot(ax=ax, color=x["share"].map(share_cols).fillna(NONE), linewidth=0)
    ax.set_axis_off()
    ax.legend(handles=[Patch(color=share_cols[k], label=k) for k in share_names], loc="upper center", bbox_to_anchor=(0.5, 0.0),
              ncol=4, frameon=False, fontsize=17, handlelength=1.1, title="Share of each tract's land that is developed, 2025", title_fontsize=17)
    fig.tight_layout()
    fig.savefig(OUT / "developed_simple.png", dpi=110, bbox_inches="tight", facecolor="white")
    plt.close(fig)


def groups_simple(g: gpd.GeoDataFrame) -> None:
    t = pd.read_csv(DATA / "trends_tract.csv", dtype={"GEOID": str}, usecols=["GEOID", "trend_group"])
    kind = t.trend_group.str.split(":").str[0].replace({"Not enough data": "No data"})
    x = g.merge(t[["GEOID"]].assign(kind=kind.values), on="GEOID", how="left").fillna({"kind": "No data"})
    colors = {"Steady": "#cfd8d4", "Shrinking": SLOW, "Growing": "#d9a521", "No data": NONE}
    fig, ax = plt.subplots(figsize=(12, 7.4))
    x.plot(ax=ax, color=x.kind.map(colors), linewidth=0)
    ax.set_axis_off()
    n = x.kind.value_counts()
    ax.legend(
        handles=[Patch(color=colors[k], label=f"{k} ({n.get(k, 0):,} tracts)") for k in ["Steady", "Shrinking", "Growing"]],
        loc="upper center", bbox_to_anchor=(0.5, 0.0), ncol=3, frameon=False, fontsize=17, handlelength=1.2,
    )
    fig.tight_layout()
    fig.savefig(OUT / "groups_simple.png", dpi=110, bbox_inches="tight", facecolor="white")
    plt.close(fig)


def payoff_simple(g: gpd.GeoDataFrame) -> None:
    p = pd.read_csv(DATA / "payoff_tract.csv", dtype={"GEOID": str}, usecols=["GEOID", "pays"])
    x = g.merge(p, on="GEOID", how="left").fillna({"pays": "none"})
    colors = {"yes": "#1f9e6e", "maybe": "#e0b12e", "no": "#c8553d", "none": NONE}
    names = {"yes": "Pays off", "maybe": "Comes close", "no": "Does not pay"}
    fig, ax = plt.subplots(figsize=(12, 7.4))
    x.plot(ax=ax, color=x.pays.map(colors), linewidth=0)
    ax.set_axis_off()
    n = x.pays.value_counts()
    ax.legend(
        handles=[Patch(color=colors[k], label=f"{names[k]} ({n.get(k, 0):,})") for k in ["yes", "maybe", "no"]],
        loc="upper center", bbox_to_anchor=(0.5, 0.0), ncol=3, frameon=False, fontsize=17, handlelength=1.2,
    )
    fig.tight_layout()
    fig.savefig(OUT / "payoff_simple.png", dpi=110, bbox_inches="tight", facecolor="white")
    plt.close(fig)


def growth_simple(g: gpd.GeoDataFrame) -> None:
    """The model's output: predicted homes permitted per 1,000 homes a year, 2025-29 (permit_model.py), in four plain classes."""
    f = pd.read_csv(DATA / "forecast_tract_inputs.csv", dtype={"GEOID": str}, usecols=["GEOID", "pred_permit_rate"])
    bins = [-1, 2, 5, 10, 1e9]
    names = ["Little (under 2)", "Some (2 to 5)", "Moderate (5 to 10)", "Fast (over 10)"]
    colors = dict(zip(names, ["#e4e1da", "#b5d6cc", "#5fa592", "#1f6f5c"]))
    f["cls"] = pd.cut(f.pred_permit_rate, bins=bins, labels=names).astype(str)
    x = g.merge(f, on="GEOID", how="left")
    x["color"] = x.cls.map(colors).fillna(NONE)
    fig, ax = plt.subplots(figsize=(12, 7.6))
    x.plot(ax=ax, color=x.color, linewidth=0)
    ax.set_axis_off()
    n = x.cls.value_counts()
    ax.legend(
        handles=[Patch(color=colors[k], label=f"{k}  {n.get(k, 0):,}") for k in names],
        loc="upper center", bbox_to_anchor=(0.5, 0.02), ncol=2, frameon=False, fontsize=16, handlelength=1.2,
        title="New homes a year per 1,000 homes, 2025-29  (tracts)", title_fontsize=16,
    )
    fig.tight_layout()
    fig.savefig(OUT / "growth_simple.png", dpi=110, bbox_inches="tight", facecolor="white")
    plt.close(fig)


def three_pass(g: gpd.GeoDataFrame) -> None:
    """The tracts that pass all three tests (demand, payoff, room), the same rules as the slide's three circles
    (web/public/data/tracts.geojson): people and jobs both grew after 2019, an ADU pays off, half the lots have room."""
    t = gpd.read_file(HERE / "public" / "data" / "tracts.geojson").to_crs(CRS)
    dem = (t.pop_after > 0) & (t.jobs_2024 > t.jobs_2019)
    pay = t.pays == "yes"
    room = (t.room_mid / t.lots_est.where(t.lots_est > 0)) >= 0.5
    t["all3"] = dem & pay & room
    hit = t[t.all3]
    state = t.dissolve().buffer(200).buffer(-200)
    counties = t.dissolve(by="county")
    fig, axes = plt.subplots(1, 2, figsize=(16, 6.4), gridspec_kw={"width_ratios": [1.55, 1]})
    for ax, zoom in zip(axes, [False, True]):
        state.plot(ax=ax, color="#ebe9e3", edgecolor="#9aa39f", linewidth=1.0)
        hit.plot(ax=ax, color="#1f9e6e", linewidth=0)
        if zoom:  # the southeast, where most of the 93 are
            x0, y0, x1, y1 = hit[hit.county.isin(["Montgomery", "Chester", "Bucks", "Delaware", "Philadelphia"])].total_bounds
            pad = 6000
            ax.set_xlim(x0 - pad, x1 + pad)
            ax.set_ylim(y0 - pad, y1 + pad)
            for name, c in counties.iterrows():
                if name in ["Montgomery", "Chester", "Bucks", "Delaware", "Philadelphia"]:
                    pt = c.geometry.buffer(0).representative_point()
                    ax.text(pt.x, pt.y, name, fontsize=17, color="#333", ha="center", fontweight="bold")
        ax.set_axis_off()
    axes[0].set_title("All of Pennsylvania", fontsize=21, loc="left", color="#333")
    axes[1].set_title("Zoom: Philadelphia and its suburbs", fontsize=21, loc="left", color="#333")
    fig.tight_layout(w_pad=2)
    fig.savefig(OUT / "three_pass.png", dpi=110, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print(f"three_pass: demand {int(dem.sum())}, payoff {int(pay.sum())}, room {int(room.sum())}, all three {len(hit)}")


def model_simple() -> None:
    """Forward test of the building permit model (permit_model.py): trained on 2015-19 permits, scored on 2020-24, by town."""
    o = processed_dir("5500")
    pm = json.loads((o / "permit_model_summary.json").read_text())
    bt = pd.read_csv(o / "forecast_backtest.csv").set_index("model")
    rows = [
        ("Old model\n(ACS change in homes)", max(0.0, float(bt.loc["gradient_boosting", "r2"])), "#b9b6ae"),
        ("Old variables,\npermit target", pm["old_features_town_r2"], "#b9b6ae"),
        ("Past permits only\n(no model)", pm["baseline_past_permits_town_r2"], "#b9b6ae"),
        ("New model", pm["test_town_r2"], "#d9a521"),
    ]
    fig, ax = plt.subplots(figsize=(10, 6.2))
    bars = ax.barh([r[0] for r in rows], [r[1] for r in rows], color=[r[2] for r in rows], height=0.6)
    ax.invert_yaxis()
    for b_, (_, v, _) in zip(bars, rows):
        ax.text(v + 0.01, b_.get_y() + b_.get_height() / 2, f"{v:.2f}", va="center", fontsize=20)
    ax.set_xlim(0, 0.62)
    ax.set_xlabel("R\u00b2 on later years it never saw (higher is better)", fontsize=18)
    ax.set_title(f"Forward test, {pm['test_towns']:,} towns", fontsize=22, loc="left", pad=12)
    for s_ in ["top", "right", "left"]:
        ax.spines[s_].set_visible(False)
    ax.tick_params(axis="y", length=0, labelsize=18)
    ax.tick_params(axis="x", labelsize=15)
    fig.tight_layout()
    fig.savefig(OUT / "model_simple.png", dpi=110, bbox_inches="tight", facecolor="white")
    plt.close(fig)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    g = tracts()
    trend_simple(g)
    developed_simple(g)
    groups_simple(g)
    payoff_simple(g)
    growth_simple(g)
    three_pass(g)
    model_simple()
    for f in ["trend_simple.png", "developed_simple.png", "groups_simple.png", "payoff_simple.png", "growth_simple.png", "three_pass.png", "model_simple.png"]:
        print(OUT / f)
