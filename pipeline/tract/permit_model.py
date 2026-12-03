"""Building permit model: where will new homes be built?

The first model predicted the ACS change in homes. That change is mostly the Census fixing its
estimates to the 2020 count, so no model could predict it (forward R2 0.02). Building permits are
real counts, so this model predicts them.

Target: homes permitted per 1,000 homes a year, over the next 5 years, log(1 + rate).
Permits are by town, so each tract gets its town's rate.

    train : variables at 2014 -> permits 2015-19
    test  : variables at 2019 -> permits 2020-24   (scored once, never used to pick)
    final : fit on both, variables at 2024 -> permits 2025-29

30 trials (6 variable sets x 5 models). The pick is the best county-held-out CV score on the
training years.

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
TRAIN, TEST = 2014, 2019  # base years. The forecast starts from 2024.
MIN_HOMES = 100  # tracts used in training
MIN_TOWN_HOMES = 500  # towns used in the town score
CITIES = [(1750.3, 2074.3), (1339.6, 2049.4)]  # Philadelphia and Pittsburgh City Hall, km (EPSG:5070)

GROUPS = {
    "core": F.CORE,  # the old model's 10 variables
    "acs": F.ACS_FEATS,
    "permits": ["past_perm", "past_perm_1unit", "past_perm_5plus", "county_perm"],
    "momentum": ["perm_trend", "jobs_g", "workers_g", "town_pop_g", "county_net_mig"],
    "place": ["past_perm_nb", "urban_share", "log_dist_city"],
}
G = GROUPS
FEATURE_SETS = {
    "T0 old features": G["core"],
    "T1 + ACS": G["core"] + G["acs"],
    "T2 + past permits": G["core"] + G["acs"] + G["permits"],
    "T3 + momentum": G["core"] + G["acs"] + G["permits"] + G["momentum"],
    "T4 + place": G["core"] + G["acs"] + G["permits"] + G["momentum"] + G["place"],
    "T5 permits + place only": G["permits"] + G["place"] + ["log_units", "x", "y"],
}


# ------------------------------------------------------------------ models
class Ensemble:
    """Average of ridge, random forest and gradient boosting."""

    def __init__(self, seed: int = SEED):
        self.seed = seed

    def get_params(self, deep: bool = False) -> dict[str, Any]:
        return {"seed": self.seed}

    def fit(self, X: pd.DataFrame, y: pd.Series) -> Ensemble:
        m = models(self.seed)
        self.fitted = [clone(m[k]).fit(X, y) for k in ("ridge", "random_forest", "gradient_boosting")]
        return self

    def predict(self, X: pd.DataFrame) -> np.ndarray:
        return np.mean([m.predict(X) for m in self.fitted], axis=0)


def models(seed: int = SEED) -> dict[str, Any]:
    return {
        "ridge": make_pipeline(StandardScaler(), RidgeCV(alphas=np.logspace(-3, 3, 13))),
        "random_forest": RandomForestRegressor(
            n_estimators=400, min_samples_leaf=5, max_features=0.5, n_jobs=-1, random_state=seed
        ),
        "gradient_boosting": HistGradientBoostingRegressor(
            max_iter=500, learning_rate=0.02, max_depth=3, min_samples_leaf=40, l2_regularization=1.0, random_state=seed
        ),
        "gb_absolute": HistGradientBoostingRegressor(
            loss="absolute_error", max_iter=300, learning_rate=0.05, min_samples_leaf=20, random_state=seed
        ),
        "ensemble": Ensemble(seed),
    }


# ------------------------------------------------------------------ data
def load() -> dict[str, Any]:
    d = F.load_frame()
    urban = pd.read_csv(PROCESSED / "urban_tract.csv", dtype={"GEOID": str})
    d = d.merge(urban[["GEOID", "urban_home_share"]], on="GEOID", how="left").reset_index(drop=True)
    return {
        "d": d,
        "xw": pd.read_csv(PROCESSED / "tract_town_xwalk.csv", dtype={"tract": str, "town_geoid": str}),
        "pt": pd.read_csv(PROCESSED / "permits_town.csv", dtype={"town_geoid": str}),
        "pc": pd.read_csv(PROCESSED / "permits_county.csv", dtype={"county_geoid": str}),
        "pop": pd.read_csv(PROCESSED / "pop_town.csv", dtype={"GEOID": str}),
        "mig": pd.read_csv(PROCESSED / "migration_county.csv", dtype={"county_geoid": str}),
    }


def town_homes(src: dict[str, Any], base: int) -> tuple[pd.DataFrame, pd.Series]:
    """Crosswalk rows with each tract's homes in the town (column u), and homes per town."""
    homes = src["d"].set_index("GEOID")[f"housing_units_{base}"]
    x = src["xw"].assign(u=lambda t: t.tract.map(homes).fillna(0) * t.homes_share)
    return x, x.groupby("town_geoid").u.sum()


def town_rate(src: dict[str, Any], base: int, y0: int, y1: int, col: str = "units_total", drop: tuple[int, ...] = ()) -> pd.Series:
    """Homes permitted per 1,000 homes a year in each town, years y0 to y1."""
    _, homes = town_homes(src, base)
    years = [y for y in range(y0, y1 + 1) if y not in drop]
    pt = src["pt"]
    n = pt[pt.year.isin(years)].groupby("town_geoid")[col].sum().reindex(homes.index).fillna(0)
    return (n / homes.clip(lower=1) / len(years) * 1000).where(homes > 0)


def to_tract(src: dict[str, Any], town_values: pd.Series) -> pd.Series:
    """Town values to tracts, mixed by the tract's homes in each town."""
    z = src["xw"].join(town_values.rename("v"), on="town_geoid").dropna(subset=["v"])
    out = (z.v * z.homes_share).groupby(z.tract).sum() / z.homes_share.groupby(z.tract).sum()
    return out.reindex(src["d"].GEOID).reset_index(drop=True)


def features(src: dict[str, Any], base: int) -> pd.DataFrame:
    """Every candidate variable at a base year. Only years up to the base are used."""
    d = src["d"]
    if base == 2024:
        F.BASES.setdefault(2024, F.Base("housing_units_2024", 2024, 2019, 2024))
    f = F.features(d, base, acs=True).reset_index(drop=True)
    log, y0 = np.log1p, base - 4  # the 5 years up to the base
    rate = lambda col="units_total", start=y0: log(to_tract(src, town_rate(src, base, start, base, col)))  # noqa: E731

    # Permits
    f["past_perm"] = rate()
    f["past_perm_1unit"] = rate("units_1")
    f["past_perm_5plus"] = rate("units_5plus")
    pc = src["pc"]
    county_permits = pc[pc.year.between(y0, base)].groupby("county_geoid").units_total.sum()
    county_homes = d.groupby("county")[f"housing_units_{base}"].sum()
    f["county_perm"] = log(d.county.map(county_permits) / d.county.map(county_homes) / 5 * 1000)

    # Momentum
    f["perm_trend"] = rate(start=base - 1) - f.past_perm  # last 2 years against the 5
    jobs_from = {2014: 2010, 2019: 2014, 2024: 2019}[base]
    f["jobs_g"] = log(d[f"jobs_here_{base}"]) - log(d[f"jobs_here_{jobs_from}"])
    f["workers_g"] = log(d[f"workers_living_here_{base}"]) - log(d[f"workers_living_here_{jobs_from}"])
    pop = src["pop"].pivot_table(index="GEOID", columns="year", values="pop")
    f["town_pop_g"] = to_tract(src, np.log(pop[base].clip(lower=1) / pop[y0].clip(lower=1)))
    mig = src["mig"]
    net = mig[mig.year.between(y0, base)].groupby("county_geoid").net.sum()
    people = d.groupby("county")[f"pop_{base}"].sum()
    f["county_net_mig"] = d.county.map(net) / d.county.map(people) * 1000

    # Place
    xy = d[["x", "y"]].to_numpy()
    _, nearest = NearestNeighbors(n_neighbors=9).fit(xy).kneighbors(xy)
    past = f.past_perm.fillna(f.past_perm.median()).to_numpy()
    f["past_perm_nb"] = past[nearest[:, 1:]].mean(axis=1)  # the 8 nearest tracts
    f["urban_share"] = d.urban_home_share
    f["log_dist_city"] = log(np.min([np.hypot(d.x - cx, d.y - cy) for cx, cy in CITIES], axis=0))
    return f.replace([np.inf, -np.inf], np.nan)


def period(src: dict[str, Any], base: int) -> dict[str, Any]:
    """Variables, target and the rows to use for one base year."""
    y = np.log1p(to_tract(src, town_rate(src, base, base + 1, base + 5)))
    rows = ((src["d"][f"housing_units_{base}"] >= MIN_HOMES) & y.notna()).to_numpy()
    return {"base": base, "f": features(src, base), "y": y[rows], "rows": rows}


def matrices(src: dict[str, Any], train: dict, test: dict, cols: list[str]) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Blanks filled with the county median, then the training median."""
    county = src["d"].county
    X1 = F.fill(train["f"][cols][train["rows"]], county[train["rows"]])
    X2 = F.fill(test["f"][cols][test["rows"]], county[test["rows"]], ref=X1)
    return X1, X2


# ------------------------------------------------------------------ scores
def town_mean(src: dict[str, Any], base: int, pred: pd.Series) -> pd.Series:
    """Homes-weighted town mean of tract predictions, for towns with 500+ homes."""
    x, homes = town_homes(src, base)
    p = pd.Series(pred.to_numpy(), index=src["d"].GEOID[pred.index])
    z = x.assign(p=x.tract.map(p)).dropna(subset=["p"])
    t = (z.p * z.u).groupby(z.town_geoid).sum() / z.u.groupby(z.town_geoid).sum()
    return t.reindex(homes[homes >= MIN_TOWN_HOMES].index).dropna()


def town_scores(src: dict[str, Any], base: int, pred: pd.Series, actual_rate: pd.Series) -> dict[str, float]:
    t = town_mean(src, base, pred)
    a = np.log1p(actual_rate.reindex(t.index))
    t, a = t[a.notna()], a[a.notna()]
    return {
        "town_r2": float(r2_score(a, t)),
        "town_spearman": float(spearmanr(a, t).statistic),
        "town_mae": float(mean_absolute_error(a, t)),
        "towns": len(t),
    }


def cv_r2(model: Any, X: pd.DataFrame, y: pd.Series, county: pd.Series) -> float:
    """R2 with whole counties held out (5 folds)."""
    pred = np.full(len(y), np.nan)
    for tr, te in GroupKFold(5).split(X, y, county):
        pred[te] = clone(model).fit(X.iloc[tr], y.iloc[tr]).predict(X.iloc[te])
    return float(r2_score(y, pred))


def pick(trials: pd.DataFrame) -> tuple[str, str]:
    """Highest CV R2 on the training years. Test scores play no part."""
    best = trials.loc[trials[trials.features != "baseline"].cv_r2.idxmax()]
    return str(best.features), str(best.model)


def calibration(y_log: pd.Series, pred_log: np.ndarray, homes: np.ndarray) -> float:
    """Actual homes permitted over the homes the predictions imply.
    A log model predicts close to a median, so its total is too low. This factor fixes the total."""
    implied = np.sum(np.expm1(pred_log).clip(min=0) * homes)
    actual = np.sum(np.expm1(np.asarray(y_log)) * homes)
    return float(actual / implied)


# ------------------------------------------------------------------ steps
def trials(src: dict[str, Any], train: dict, test: dict) -> tuple[pd.DataFrame, dict]:
    """Every variable set with every model, plus two baselines."""
    actual = town_rate(src, TEST, TEST + 1, TEST + 5)
    county = src["d"].county[train["rows"]].reset_index(drop=True)
    y1, y2 = train["y"], test["y"]
    rows, preds = [], {}
    baselines = {"state median": pd.Series(y1.median(), index=y2.index), "past permits only": test["f"].past_perm[test["rows"]].fillna(0)}
    for name, p in baselines.items():
        rows.append({"features": "baseline", "model": name, "tract_r2": r2_score(y2, p), **town_scores(src, TEST, p, actual)})
    for fs, cols in FEATURE_SETS.items():
        X1, X2 = matrices(src, train, test, cols)
        for name, m in models().items():
            p = pd.Series(clone(m).fit(X1, y1).predict(X2), index=y2.index)
            preds[(fs, name)] = p
            score = cv_r2(m, X1.reset_index(drop=True), y1.reset_index(drop=True), county)
            rows.append({"features": fs, "model": name, "cv_r2": score, "tract_r2": r2_score(y2, p), **town_scores(src, TEST, p, actual)})
    return pd.DataFrame(rows), preds


def robustness(src: dict[str, Any], train: dict, test: dict, fs: str, name: str) -> pd.DataFrame:
    """The chosen model under other seeds, other test windows, and a town bootstrap."""
    X1, X2 = matrices(src, train, test, FEATURE_SETS[fs])
    fit = lambda seed=SEED: pd.Series(clone(models(seed)[name]).fit(X1, train["y"]).predict(X2), index=X2.index)  # noqa: E731
    actual = town_rate(src, TEST, TEST + 1, TEST + 5)
    rows = [{"check": f"seed {s}", **town_scores(src, TEST, fit(s), actual)} for s in range(5)]
    p = fit()
    rows.append({"check": "test without 2021", **town_scores(src, TEST, p, town_rate(src, TEST, 2020, 2024, drop=(2021,)))})
    rows.append({"check": "test window 2021-25", **town_scores(src, TEST, p, town_rate(src, TEST, 2021, 2025))})
    not_phl = ~src["d"].GEOID[p.index].str.startswith("42101").to_numpy()
    rows.append({"check": "without Philadelphia", **town_scores(src, TEST, p[not_phl], actual)})
    # Bootstrap the towns: draw 1,784 towns with replacement, 500 times
    t = town_mean(src, TEST, p)
    a = np.log1p(actual.reindex(t.index))
    t, a = t[a.notna()].to_numpy(), a[a.notna()].to_numpy()
    rng = np.random.default_rng(SEED)
    boots = [r2_score(a[i], t[i]) for i in (rng.integers(0, len(t), len(t)) for _ in range(500))]
    rows.append({"check": "town bootstrap, 90% range", "town_r2": float(np.median(boots)),
                 "town_r2_lo": float(np.quantile(boots, 0.05)), "town_r2_hi": float(np.quantile(boots, 0.95)), "towns": len(t)})
    return pd.DataFrame(rows)


def importance(src: dict[str, Any], train: dict, test: dict, fs: str, name: str) -> pd.DataFrame:
    """Permutation importance on the test years (drop in R2)."""
    X1, X2 = matrices(src, train, test, FEATURE_SETS[fs])
    m = clone(models()[name]).fit(X1, train["y"])
    r = permutation_importance(m, X2, test["y"], n_repeats=5, random_state=SEED, scoring="r2")
    return pd.DataFrame({"importance": r.importances_mean, "sd": r.importances_std}, index=X2.columns).sort_values("importance", ascending=False)


def final_forecast(src: dict[str, Any], train: dict, test: dict, fs: str, name: str, halfwidth: float) -> tuple[pd.DataFrame, float]:
    """Fit on both periods and predict 2025-29 from 2024. Returns the forecast and the calibration factor."""
    d = src["d"]
    X1, X2 = matrices(src, train, test, FEATURE_SETS[fs])
    X = pd.concat([X1, X2], ignore_index=True)
    y = pd.concat([train["y"], test["y"]], ignore_index=True)
    county = pd.concat([d.county[train["rows"]], d.county[test["rows"]]], ignore_index=True)
    homes = np.concatenate([d.housing_units_2014[train["rows"]], d.housing_units_2019[test["rows"]]])

    # Calibration from out-of-fold predictions, whole counties held out
    oof = np.full(len(y), np.nan)
    for tr, te in GroupKFold(5).split(X, y, county):
        oof[te] = clone(models()[name]).fit(X.iloc[tr], y.iloc[tr]).predict(X.iloc[te])
    scale = calibration(y, oof, homes)

    f24 = features(src, 2024)
    log_pred = clone(models()[name]).fit(X, y).predict(F.fill(f24[FEATURE_SETS[fs]], d.county, ref=X))
    out = pd.DataFrame({"GEOID": d.GEOID})
    out["pred_permit_rate"] = np.expm1(log_pred).clip(min=0) * scale
    out["pred_permit_rate_lo"] = np.expm1(log_pred - halfwidth).clip(min=0) * scale
    out["pred_permit_rate_hi"] = np.expm1(log_pred + halfwidth) * scale
    out["pred_new_homes_yr"] = out.pred_permit_rate * d.housing_units_2024 / 1000
    out["past_permit_rate"] = np.expm1(f24.past_perm)
    return out, scale


def run(save: bool = True) -> dict[str, Any]:
    with threadpool_limits(limits=1, user_api="openmp"):
        src = load()
        train, test = period(src, TRAIN), period(src, TEST)
        tt, preds = trials(src, train, test)
        fs, name = pick(tt)
        errors = test["y"] - preds[(fs, name)]
        half = F.conformal_halfwidth(errors.to_numpy())
        rob = robustness(src, train, test, fs, name)
        imp = importance(src, train, test, fs, name)
        fc, scale = final_forecast(src, train, test, fs, name, half)

    row = lambda f, m: tt[(tt.features == f) & (tt.model == m)].iloc[0]  # noqa: E731
    best, base, old = row(fs, name), row("baseline", "past permits only"), row("T0 old features", "gb_absolute")
    built = lambda y0, y1: float(src["pt"][src["pt"].year.between(y0, y1)].units_total.sum() / 5)  # noqa: E731
    summary = {
        "target": "homes permitted per 1,000 homes a year, next 5 years, log(1 + rate)",
        "rule": "highest county-held-out CV R2 on the 2014 -> 2015-19 training period",
        "chosen_features": fs,
        "chosen_model": name,
        "n_features": len(FEATURE_SETS[fs]),
        "features": FEATURE_SETS[fs],
        "trials": len(FEATURE_SETS) * len(models()),
        "training_tracts": int(train["rows"].sum()),
        "test_tracts": int(test["rows"].sum()),
        "cv_r2": float(best.cv_r2),
        "test_town_r2": float(best.town_r2),
        "test_town_spearman": float(best.town_spearman),
        "test_tract_r2": float(best.tract_r2),
        "test_towns": int(best.towns),
        "baseline_past_permits_town_r2": float(base.town_r2),
        "baseline_past_permits_town_spearman": float(base.town_spearman),
        "old_features_town_r2": float(old.town_r2),
        "old_features_town_spearman": float(old.town_spearman),
        "conformal_halfwidth_log": half,
        "conformal_coverage_test": float(np.mean(np.abs(errors) <= half)),
        "calibration_factor": scale,
        "forecast_new_homes_per_year": float(fc.pred_new_homes_yr.sum()),
        "actual_new_homes_per_year_2020_24": built(2020, 2024),
        "actual_new_homes_per_year_2015_19": built(2015, 2019),
        "top_features": list(imp.index[:5]),
    }
    if save:
        o = out_dir()
        tt.to_csv(o / "permit_model_trials.csv", index=False)
        rob.to_csv(o / "permit_model_robust.csv", index=False)
        imp.to_csv(o / "permit_model_importance.csv")
        write_json(summary, o / "permit_model_summary.json")
        fc.to_csv(PROCESSED / "permit_forecast_tract.csv", index=False)
    return {"trials": tt, "robust": rob, "importance": imp, "forecast": fc, "summary": summary}


if __name__ == "__main__":
    r = run()
    pd.set_option("display.width", 200)
    print(r["trials"][["features", "model", "cv_r2", "tract_r2", "town_r2", "town_spearman"]].round(3).to_string(index=False))
    print(r["robust"].round(3).to_string(index=False))
    print({k: v for k, v in r["summary"].items() if k != "features"})
