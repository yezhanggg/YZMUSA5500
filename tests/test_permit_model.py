"""Building permit model checks on made-up frames: town rates, tract mixing, the pick rule, calibration."""

import numpy as np
import pandas as pd
import pytest

from pipeline.tract import permit_model as PM


def toy_src() -> dict:
    """Two towns, three tracts. Tract t2 is split 50/50 between the towns."""
    d = pd.DataFrame({"GEOID": ["t1", "t2", "t3"], "housing_units_2019": [1000.0, 1000.0, 2000.0]})
    xw = pd.DataFrame(
        {"tract": ["t1", "t2", "t2", "t3"], "town_geoid": ["a", "a", "b", "b"], "homes_share": [1.0, 0.5, 0.5, 1.0]}
    )
    # Town a: 1,500 homes. Town b: 2,500 homes.
    pt = pd.DataFrame(
        {
            "town_geoid": ["a", "a", "b", "b", "b"],
            "year": [2020, 2021, 2020, 2021, 2022],
            "units_total": [15, 15, 50, 0, 1000],
            "units_1": [15, 15, 50, 0, 0],
        }
    )
    return {"d": d, "xw": xw, "pt": pt}


def test_town_rate_is_per_1000_homes_a_year():
    r = PM.town_rate(toy_src(), 2019, 2020, 2021)
    assert r["a"] == pytest.approx(30 / 1500 / 2 * 1000)  # 10 a year per 1,000 homes
    assert r["b"] == pytest.approx(50 / 2500 / 2 * 1000)  # 2022 is outside the window


def test_town_rate_can_drop_a_year():
    r = PM.town_rate(toy_src(), 2019, 2020, 2022, drop=(2022,))
    assert r["b"] == pytest.approx(50 / 2500 / 2 * 1000)


def test_to_tract_mixes_by_homes():
    src = toy_src()
    t = PM.to_tract(src, pd.Series({"a": 10.0, "b": 2.0}))
    assert t.tolist() == pytest.approx([10.0, 6.0, 2.0])


def test_pick_uses_training_cv_only():
    trials = pd.DataFrame(
        {
            "features": ["baseline", "A", "A", "B"],
            "model": ["past permits only", "ridge", "forest", "ridge"],
            "cv_r2": [np.nan, 0.30, 0.50, 0.40],
            "town_r2": [0.9, 0.99, 0.10, 0.95],  # test scores must not matter
        }
    )
    assert PM.pick(trials) == ("A", "forest")


def test_calibration_matches_totals():
    y = pd.Series(np.log1p([10.0, 2.0, 4.0]))
    pred = np.log1p([5.0, 1.0, 2.0])  # half of every rate
    homes = np.array([100.0, 200.0, 300.0])
    k = PM.calibration(y, pred, homes)
    assert k == pytest.approx(2.0)
    assert np.sum(np.expm1(pred) * k * homes) == pytest.approx(np.sum(np.expm1(y) * homes))


def test_feature_sets_hold_known_groups():
    every = set().union(*PM.GROUPS.values())
    for name, cols in PM.FEATURE_SETS.items():
        assert set(cols) <= every, name
        assert len(cols) == len(set(cols)), name
    assert len(PM.FEATURE_SETS) * 5 == 30  # 6 sets x 5 models


def test_ensemble_averages_its_parts():
    rng = np.random.default_rng(0)
    X = pd.DataFrame({"a": rng.normal(size=200), "b": rng.normal(size=200)})
    y = pd.Series(2 * X.a + rng.normal(scale=0.1, size=200))
    e = PM.Ensemble().fit(X, y)
    parts = np.mean([m.predict(X) for m in e.fitted], axis=0)
    assert np.allclose(e.predict(X), parts)
