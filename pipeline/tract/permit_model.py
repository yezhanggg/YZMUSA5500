"""Building permit model: where will new homes be built?

Why this model. The first model predicted the change in homes from one ACS 5-year survey to the
next. Most of that change is the Census correcting its estimates to the 2020 count, not new homes,
so no model could predict it (forward R2 0.02). Building permits are real counts, filed by every
town every year (Census Building Permits Survey). This model predicts them.

Target: new homes permitted per 1,000 existing homes a year, over the 5 years after a base year,
log(1 + rate). Permits are reported by town, so a tract gets the rate of its town (split by homes
when a tract crosses towns). Tracts with under 100 homes are left out of training.

Design (no peeking at the test years):
    train  : features at 2014, past permits 2010-14  -> permits 2015-19
    test   : features at 2019, past permits 2015-19  -> permits 2020-24   (forward backtest)
    final  : fit on both periods, features at 2024, past permits 2020-24 -> permits 2025-29

Trials: 6 feature sets x 5 models. The winner is picked by county-held-out CV on the training
period only. The forward backtest is then reported for every trial, so the choice can be checked.
Robustness: 5 seeds, a town bootstrap, the test without 2021 (a one-year spike, mostly
Philadelphia before its tax abatement changed), without Philadelphia, and the 2021-25 window.

Run:  python -m pipeline.tract.permit_model
"""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from scipy.stats import spearmanr
from sklearn.base import clone
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.inspection import permutation_importance
from sklearn.linear_model import RidgeCV
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import GroupKFold
from sklearn.neighbors import NearestNeighbors
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from threadpoolctl import threadpool_limits

from pipeline.tract import forecast as F
from pipeline.tract.io import PROCESSED, out_dir, write_json

SEED = 0
FOLDS = 5
MIN_UNITS = 100
MIN_TOWN_HOMES = 500  # towns scored in the town-level test
ALPHA = 0.1
WINDOW = 5
BASES = (2014, 2019)  # training and test bases. 2024 is the forecast base.
CITY_CENTERS = {  # EPSG:5070 km, City Hall in each city
    "philadelphia": (1750.3, 2074.3),
    "pittsburgh": (1339.6, 2049.4),
}

ACS = F.ACS_FEATS
GROUPS = {
    "core": F.CORE,
    "acs": ACS,
    "permits": ["past_perm", "past_perm_1unit", "past_perm_5plus", "county_perm"],
    "momentum": ["perm_trend", "jobs_g", "workers_g", "town_pop_g", "county_net_mig"],
    "place": ["past_perm_nb", "urban_share", "log_dist_city"],
}
FEATURE_SETS = {
    "T0 old features": GROUPS["core"],
    "T1 + ACS": GROUPS["core"] + GROUPS["acs"],
    "T2 + past permits": GROUPS["core"] + GROUPS["acs"] + GROUPS["permits"],
    "T3 + momentum": GROUPS["core"] + GROUPS["acs"] + GROUPS["permits"] + GROUPS["momentum"],
    "T4 + place": GROUPS["core"] + GROUPS["acs"] + GROUPS["permits"] + GROUPS["momentum"] + GROUPS["place"],
    "T5 permits + place only": GROUPS["permits"] + GROUPS["place"] + ["log_units", "x", "y"],
}


# ------------------------------------------------------------------ models
def models(seed: int = SEED) -> dict[str, Any]:
    ridge = make_pipeline(StandardScaler(), RidgeCV(alphas=np.logspace(-3, 3, 13)))
    rf = RandomForestRegressor(n_estimators=400, min_samples_leaf=5, max_features=0.5, n_jobs=-1, random_state=seed)
    gb = HistGradientBoostingRegressor(
        max_iter=500, learning_rate=0.02, max_depth=3, min_samples_leaf=40, l2_regularization=1.0, random_state=seed
    )
    gb_abs = HistGradientBoostingRegressor(
        loss="absolute_error", max_iter=300, learning_rate=0.05, min_samples_leaf=20, random_state=seed
    )
    return {"ridge": ridge, "random_forest": rf, "gradient_boosting": gb, "gb_absolute": gb_abs}


class Ensemble:
    """Average of ridge, random forest and gradient boosting."""

    def __init__(self, seed: int = SEED):
        m = models(seed)
        self.parts = [m["ridge"], m["random_forest"], m["gradient_boosting"]]

    def fit(self, X: pd.DataFrame, y: pd.Series) -> Ensemble:
        self.fitted = [clone(p).fit(X, y) for p in self.parts]
        return self

    def predict(self, X: pd.DataFrame) -> np.ndarray:
        return np.mean([m.predict(X) for m in self.fitted], axis=0)

    def get_params(self, deep: bool = False) -> dict[str, Any]:
        return {}


def all_models(seed: int = SEED) -> dict[str, Any]:
    return {**models(seed), "ensemble": Ensemble(seed)}


def fresh(m: Any) -> Any:
    return Ensemble() if isinstance(m, Ensemble) else clone(m)


# ------------------------------------------------------------------ data
def load() -> dict[str, Any]:
    d = F.load_frame()
    acc = pd.read_csv(PROCESSED / "access_tract.csv", dtype={"GEOID": str})
    urb = pd.read_csv(PROCESSED / "urban_tract.csv", dtype={"GEOID": str})
    d = d.merge(acc[["GEOID", "dev_2025", "devhi_2025"]], on="GEOID", how="left")
    d = d.merge(urb[["GEOID", "urban_home_share"]], on="GEOID", how="left")
    return {
        "d": d,
        "xw": pd.read_csv(PROCESSED / "tract_town_xwalk.csv", dtype={"tract": str, "town_geoid": str}),
        "pt": pd.read_csv(PROCESSED / "permits_town.csv", dtype={"town_geoid": str}),
        "pc": pd.read_csv(PROCESSED / "permits_county.csv", dtype={"county_geoid": str}),
        "pop": pd.read_csv(PROCESSED / "pop_town.csv", dtype={"GEOID": str}),
        "mig": pd.read_csv(PROCESSED / "migration_county.csv", dtype={"county_geoid": str}),
    }


def units_col(base: int) -> str:
    return f"housing_units_{base}"


def town_homes(src: dict[str, Any], base: int) -> tuple[pd.DataFrame, pd.Series]:
    """Crosswalk rows with the tract's homes at the base year, and homes per town."""
    d, xw = src["d"], src["xw"]
    u = d.set_index("GEOID")[units_col(base)]
    x = xw.assign(u=xw.tract.map(u).fillna(0) * xw.homes_share)
    return x, x.groupby("town_geoid").u.sum()


def town_rate(src: dict[str, Any], base: int, y0: int, y1: int, col: str = "units_total", drop: tuple[int, ...] = ()) -> pd.Series:
    """Homes permitted per 1,000 homes a year in each town, years y0..y1 (minus `drop`)."""
    _, tu = town_homes(src, base)
    years = [y for y in range(y0, y1 + 1) if y not in drop]
    pt = src["pt"]
    n = pt[pt.year.isin(years)].groupby("town_geoid")[col].sum().reindex(tu.index).fillna(0)
    return (n / tu.clip(lower=1) / len(years) * 1000).where(tu > 0)


def to_tract(src: dict[str, Any], rate: pd.Series) -> pd.Series:
    """Town values to tracts, weighted by the tract's homes in each town."""
    xw = src["xw"]
    z = xw.join(rate.rename("r"), on="town_geoid").dropna(subset=["r"])
    w = z.homes_share
    out = (z.r * w).groupby(z.tract).sum() / w.groupby(z.tract).sum()
    return out.reindex(src["d"].GEOID).reset_index(drop=True)


def neighbor_mean(d: pd.DataFrame, v: pd.Series, k: int = 8) -> pd.Series:
    xy = d[["x", "y"]].to_numpy()
    _, idx = NearestNeighbors(n_neighbors=k + 1).fit(xy).kneighbors(xy)
    vals = v.fillna(v.median()).to_numpy()
    return pd.Series(vals[idx[:, 1:]].mean(axis=1))


def base_features(d: pd.DataFrame, base: int) -> pd.DataFrame:
    """The old model's features plus ACS at a base year (2014, 2019 or 2024)."""
    if base == 2024:
        b = F.Base("housing_units_2024", 2024, 2019, 2024)
        F.BASES.setdefault(2024, b)
    return F.features(d, base, acs=True)


def features(src: dict[str, Any], base: int) -> pd.DataFrame:
    """All candidate features at a base year. Only years up to the base are used."""
    d = src["d"]
    f = base_features(d, base).reset_index(drop=True)
    y0 = base - WINDOW + 1
    lg = np.log1p
    f["past_perm"] = lg(to_tract(src, town_rate(src, base, y0, base)))
    f["past_perm_1unit"] = lg(to_tract(src, town_rate(src, base, y0, base, "units_1")))
    f["past_perm_5plus"] = lg(to_tract(src, town_rate(src, base, y0, base, "units_5plus")))
    last2 = lg(to_tract(src, town_rate(src, base, base - 1, base)))
    f["perm_trend"] = last2 - f.past_perm
    cu = d.groupby("county")[units_col(base)].sum()
    pc = src["pc"]
    cp = pc[(pc.year >= y0) & (pc.year <= base)].groupby("county_geoid").units_total.sum()
    f["county_perm"] = lg((d.county.map(cp) / d.county.map(cu) / WINDOW * 1000).to_numpy())
    jy0 = {2014: 2010, 2019: 2014, 2024: 2019}[base]
    f["jobs_g"] = (lg(d[f"jobs_here_{base}"]) - lg(d[f"jobs_here_{jy0}"])).to_numpy()
    f["workers_g"] = (lg(d[f"workers_living_here_{base}"]) - lg(d[f"workers_living_here_{jy0}"])).to_numpy()
    pop = src["pop"].pivot_table(index="GEOID", columns="year", values="pop")
    pg = np.log(pop[base].clip(lower=1) / pop[base - 4].clip(lower=1))
    f["town_pop_g"] = to_tract(src, pg)
    mig = src["mig"]
    m = mig[(mig.year >= max(y0, mig.year.min())) & (mig.year <= min(base, mig.year.max()))]
    net = m.groupby("county_geoid").net.sum()
    pop_c = d.groupby("county")[f"pop_{base}"].sum()
    f["county_net_mig"] = (d.county.map(net) / d.county.map(pop_c) * 1000).to_numpy()
    f["past_perm_nb"] = neighbor_mean(d, f.past_perm)
    f["urban_share"] = d.urban_home_share.to_numpy()
    dist = np.min([np.hypot(d.x - cx, d.y - cy) for cx, cy in CITY_CENTERS.values()], axis=0)
    f["log_dist_city"] = np.log1p(dist)
    return f.replace([np.inf, -np.inf], np.nan)


def target(src: dict[str, Any], base: int, years: tuple[int, int] | None = None, drop: tuple[int, ...] = ()) -> pd.Series:
    y0, y1 = years or (base + 1, base + WINDOW)
    return np.log1p(to_tract(src, town_rate(src, base, y0, y1, drop=drop)))


def trainable(d: pd.DataFrame, base: int) -> pd.Series:
    return (d[units_col(base)] >= MIN_UNITS).reset_index(drop=True)


def filled(f: pd.DataFrame, d: pd.DataFrame, rows: pd.Series, ref: pd.DataFrame | None = None) -> pd.DataFrame:
    county = d.county.reset_index(drop=True)
    return F.fill(f[rows.to_numpy()], county[rows.to_numpy()], ref=ref)


# ------------------------------------------------------------------ scoring
def town_scores(src: dict[str, Any], base: int, pred: pd.Series, actual_rate: pd.Series) -> dict[str, float]:
    """Homes-weighted town mean of tract predictions against the town's actual rate (log1p)."""
    x, tu = town_homes(src, base)
    s = pd.Series(pred.to_numpy(), index=src["d"].GEOID.to_numpy()[pred.index])
    z = x.assign(p=x.tract.map(s)).dropna(subset=["p"])
    t = (z.p * z.u).groupby(z.town_geoid).sum() / z.u.groupby(z.town_geoid).sum()
    big = tu[tu >= MIN_TOWN_HOMES].index
    t = t.reindex(big).dropna()
    a = np.log1p(actual_rate.reindex(t.index))
    keep = a.notna()
    t, a = t[keep], a[keep]
    return {
        "town_r2": float(r2_score(a, t)),
        "town_spearman": float(spearmanr(a, t).statistic),
        "town_mae": float(mean_absolute_error(a, t)),
        "towns": int(len(t)),
    }


def tract_scores(y: pd.Series, p: np.ndarray) -> dict[str, float]:
    return {
        "tract_r2": float(r2_score(y, p)),
        "tract_spearman": float(spearmanr(y, p).statistic),
        "tract_mae": float(mean_absolute_error(y, p)),
    }


def cv_score(m: Any, X: pd.DataFrame, y: pd.Series, groups: pd.Series) -> dict[str, float]:
    """County-held-out CV on the training period."""
    pred = np.full(len(y), np.nan)
    r2s = []
    for tr, te in GroupKFold(FOLDS).split(X, y, groups):
        pred[te] = fresh(m).fit(X.iloc[tr], y.iloc[tr]).predict(X.iloc[te])
        r2s.append(r2_score(y.iloc[te], pred[te]))
    return {"cv_r2": float(r2_score(y, pred)), "cv_r2_fold_mean": float(np.mean(r2s)), "cv_mae": float(mean_absolute_error(y, pred))}


# ------------------------------------------------------------------ run
def periods(src: dict[str, Any]) -> dict[str, Any]:
    d = src["d"]
    tr_b, te_b = BASES
    f1, f2 = features(src, tr_b), features(src, te_b)
    y1, y2 = target(src, tr_b), target(src, te_b)
    r1 = trainable(d, tr_b) & y1.notna()
    r2 = trainable(d, te_b) & y2.notna()
    return {"f1": f1, "f2": f2, "y1": y1, "y2": y2, "r1": r1, "r2": r2}


def trials(src: dict[str, Any], p: dict[str, Any]) -> tuple[pd.DataFrame, dict[tuple[str, str], np.ndarray]]:
    d = src["d"]
    rows, preds = [], {}
    county = d.county.reset_index(drop=True)[p["r1"].to_numpy()]
    actual = town_rate(src, BASES[1], BASES[1] + 1, BASES[1] + WINDOW)
    y1, y2 = p["y1"][p["r1"]], p["y2"][p["r2"]]
    # Baselines on the forward test
    past = p["f2"].past_perm[p["r2"]].fillna(0)
    for name, pr in {"state median": pd.Series(y1.median(), index=y2.index), "past permits only": past}.items():
        rows.append({"features": "baseline", "model": name, **tract_scores(y2, pr.to_numpy()), **town_scores(src, BASES[1], pr, actual)})
    for fs, cols in FEATURE_SETS.items():
        X1 = filled(p["f1"][cols], d, p["r1"])
        X2 = filled(p["f2"][cols], d, p["r2"], ref=X1)
        for mn, m in all_models().items():
            cvs = cv_score(m, X1, y1.reset_index(drop=True), county.reset_index(drop=True))
            pr = fresh(m).fit(X1, y1).predict(X2)
            preds[(fs, mn)] = pr
            prs = pd.Series(pr, index=y2.index)
            rows.append({"features": fs, "model": mn, **cvs, **tract_scores(y2, pr), **town_scores(src, BASES[1], prs, actual)})
    return pd.DataFrame(rows), preds


def pick(trial_table: pd.DataFrame) -> tuple[str, str]:
    """Highest county-held-out CV R2 on the training period. Test scores play no part."""
    t = trial_table[trial_table.features != "baseline"]
    best = t.loc[t.cv_r2.idxmax()]
    return str(best.features), str(best.model)


def robustness(src: dict[str, Any], p: dict[str, Any], fs: str, mn: str) -> pd.DataFrame:
    d = src["d"]
    cols = FEATURE_SETS[fs]
    X1 = filled(p["f1"][cols], d, p["r1"])
    X2 = filled(p["f2"][cols], d, p["r2"], ref=X1)
    y1 = p["y1"][p["r1"]]
    b = BASES[1]
    rows = []
    # Seeds
    for s in range(5):
        m = Ensemble(s) if mn == "ensemble" else models(s)[mn]
        pr = pd.Series(fresh(m).fit(X1, y1).predict(X2), index=X2.index)
        rows.append({"check": f"seed {s}", **town_scores(src, b, pr, town_rate(src, b, b + 1, b + WINDOW))})
    m = Ensemble() if mn == "ensemble" else models()[mn]
    pr = pd.Series(fresh(m).fit(X1, y1).predict(X2), index=X2.index)
    # Without 2021
    rows.append({"check": "test without 2021", **town_scores(src, b, pr, town_rate(src, b, b + 1, b + WINDOW, drop=(2021,)))})
    # 2021-25
    rows.append({"check": "test window 2021-25", **town_scores(src, b, pr, town_rate(src, b, 2021, 2025))})
    # Without Philadelphia (its tracts out of the town score)
    phl = d.GEOID.str.startswith("42101").to_numpy()
    keep = ~phl[pr.index]
    rows.append({"check": "without Philadelphia", **town_scores(src, b, pr[keep], town_rate(src, b, b + 1, b + WINDOW))})
    # Town bootstrap of the main score
    x, tu = town_homes(src, b)
    s = pd.Series(pr.to_numpy(), index=d.GEOID.to_numpy()[pr.index])
    z = x.assign(p=x.tract.map(s)).dropna(subset=["p"])
    t = ((z.p * z.u).groupby(z.town_geoid).sum() / z.u.groupby(z.town_geoid).sum()).reindex(tu[tu >= MIN_TOWN_HOMES].index).dropna()
    a = np.log1p(town_rate(src, b, b + 1, b + WINDOW).reindex(t.index))
    ok = a.notna()
    t, a = t[ok].to_numpy(), a[ok].to_numpy()
    rng = np.random.default_rng(SEED)
    boots = [r2_score(a[i], t[i]) for i in (rng.integers(0, len(t), len(t)) for _ in range(500))]
    rows.append(
        {"check": "town bootstrap, 90% range", "town_r2": float(np.median(boots)), "town_r2_lo": float(np.quantile(boots, 0.05)), "town_r2_hi": float(np.quantile(boots, 0.95)), "towns": int(len(t))}
    )
    return pd.DataFrame(rows)


def importance(src: dict[str, Any], p: dict[str, Any], fs: str, mn: str) -> pd.DataFrame:
    d = src["d"]
    cols = FEATURE_SETS[fs]
    X1 = filled(p["f1"][cols], d, p["r1"])
    X2 = filled(p["f2"][cols], d, p["r2"], ref=X1)
    m = fresh(Ensemble() if mn == "ensemble" else models()[mn]).fit(X1, p["y1"][p["r1"]])
    r = permutation_importance(m, X2, p["y2"][p["r2"]], n_repeats=5, random_state=SEED, scoring="r2")
    return pd.DataFrame({"importance": r.importances_mean, "sd": r.importances_std}, index=cols).sort_values("importance", ascending=False)


def calibration(y_log: pd.Series, pred_log: np.ndarray, homes: np.ndarray) -> float:
    """Actual homes permitted over the homes the predictions imply.

    A model fit on log(1 + rate) predicts something like a median, which is below the mean.
    One factor, from out-of-fold predictions, puts the total back on the right scale.
    """
    implied = float(np.sum(np.expm1(pred_log).clip(min=0) * homes))
    actual = float(np.sum(np.expm1(y_log.to_numpy()) * homes))
    return actual / implied


def final_forecast(src: dict[str, Any], p: dict[str, Any], fs: str, mn: str, halfwidth: float) -> tuple[pd.DataFrame, float]:
    """Fit on both periods, predict permits a year per 1,000 homes for 2025-29 from 2024.
    Also returns the calibration factor."""
    d = src["d"]
    cols = FEATURE_SETS[fs]
    X1 = filled(p["f1"][cols], d, p["r1"])
    X2 = filled(p["f2"][cols], d, p["r2"], ref=X1)
    X = pd.concat([X1, X2], ignore_index=True)
    y = pd.concat([p["y1"][p["r1"]], p["y2"][p["r2"]]], ignore_index=True)
    m0 = Ensemble() if mn == "ensemble" else models()[mn]
    # Calibration from out-of-fold predictions (whole counties held out) on both periods
    dd = d.reset_index(drop=True)
    county = pd.concat([dd.county[p["r1"].to_numpy()], dd.county[p["r2"].to_numpy()]], ignore_index=True)
    homes = np.concatenate([dd.housing_units_2014.to_numpy()[p["r1"].to_numpy()], dd.housing_units_2019.to_numpy()[p["r2"].to_numpy()]])
    oof = np.full(len(y), np.nan)
    for tr, te in GroupKFold(FOLDS).split(X, y, county):
        oof[te] = fresh(m0).fit(X.iloc[tr], y.iloc[tr]).predict(X.iloc[te])
    scale = calibration(y, oof, homes)
    m = fresh(m0).fit(X, y)
    f24 = features(src, 2024)[cols]
    X24 = F.fill(f24, d.county.reset_index(drop=True), ref=X)
    lp = m.predict(X24)
    hu = d.housing_units_2024.to_numpy()
    out = pd.DataFrame({"GEOID": d.GEOID.to_numpy()})
    out["pred_permit_rate"] = np.expm1(lp).clip(min=0) * scale
    out["pred_permit_rate_lo"] = np.expm1(lp - halfwidth).clip(min=0) * scale
    out["pred_permit_rate_hi"] = np.expm1(lp + halfwidth) * scale
    out["pred_new_homes_yr"] = out.pred_permit_rate * hu / 1000
    out["past_permit_rate"] = np.expm1(features(src, 2024).past_perm.to_numpy())
    return out, scale


def run(save: bool = True) -> dict[str, Any]:
    with threadpool_limits(limits=1, user_api="openmp"):
        src = load()
        p = periods(src)
        tt, preds = trials(src, p)
        fs, mn = pick(tt)
        y2 = p["y2"][p["r2"]]
        res = y2.to_numpy() - preds[(fs, mn)]
        half = F.conformal_halfwidth(res)
        cover = float(np.mean(np.abs(res) <= half))
        rob = robustness(src, p, fs, mn)
        imp = importance(src, p, fs, mn)
        fc, scale = final_forecast(src, p, fs, mn, half)
    row = tt[(tt.features == fs) & (tt.model == mn)].iloc[0]
    base = tt[(tt.features == "baseline") & (tt.model == "past permits only")].iloc[0]
    old = tt[(tt.features == "T0 old features") & (tt.model == "gb_absolute")].iloc[0]
    summary = {
        "target": "homes permitted per 1,000 homes a year, next 5 years, log(1 + rate)",
        "chosen_features": fs,
        "chosen_model": mn,
        "n_features": len(FEATURE_SETS[fs]),
        "features": FEATURE_SETS[fs],
        "rule": "highest county-held-out CV R2 on the 2014 -> 2015-19 training period",
        "training_tracts": int(p["r1"].sum()),
        "test_tracts": int(p["r2"].sum()),
        "cv_r2": float(row.cv_r2),
        "test_town_r2": float(row.town_r2),
        "test_town_spearman": float(row.town_spearman),
        "test_tract_r2": float(row.tract_r2),
        "test_towns": int(row.towns),
        "baseline_past_permits_town_r2": float(base.town_r2),
        "baseline_past_permits_town_spearman": float(base.town_spearman),
        "old_features_town_r2": float(old.town_r2),
        "old_features_town_spearman": float(old.town_spearman),
        "conformal_halfwidth_log": half,
        "conformal_coverage_test": cover,
        "calibration_factor": scale,
        "trials": int(len(tt) - 2),
        "forecast_new_homes_per_year": float(fc.pred_new_homes_yr.sum()),
        "actual_new_homes_per_year_2020_24": float(src["pt"][src["pt"].year.between(2020, 2024)].units_total.sum() / 5),
        "actual_new_homes_per_year_2015_19": float(src["pt"][src["pt"].year.between(2015, 2019)].units_total.sum() / 5),
        "top_features": list(imp.index[:5]),
    }
    out = {"trials": tt, "robust": rob, "importance": imp, "forecast": fc, "summary": summary, "src": src}
    if save:
        o = out_dir()
        tt.to_csv(o / "permit_model_trials.csv", index=False)
        rob.to_csv(o / "permit_model_robust.csv", index=False)
        imp.to_csv(o / "permit_model_importance.csv")
        write_json(summary, o / "permit_model_summary.json")
        fc.to_csv(PROCESSED / "permit_forecast_tract.csv", index=False)
    return out


def main() -> None:
    r = run()
    pd.set_option("display.width", 200)
    cols = ["features", "model", "cv_r2", "tract_r2", "town_r2", "town_spearman", "towns"]
    print(r["trials"][cols].round(3).to_string(index=False))
    print(r["robust"].round(3).to_string(index=False))
    print(r["importance"].round(4).head(12))
    print({k: v for k, v in r["summary"].items() if k != "features"})


if __name__ == "__main__":
    main()
