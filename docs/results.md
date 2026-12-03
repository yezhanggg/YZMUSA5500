---
title: "MUSA 5500 Results"
---

Every number below comes from the modules in `pipeline/tract/` as run by the executed notebooks in `notebooks/`. The tables they write are in `data/processed/` and `processed/5500/` on the data drive.

## Introduction

- HB 2186 would have allowed an ADU (backyard home) on every home lot in Pennsylvania. SB 1346 would have done the same outside Philadelphia and Pittsburgh
- HB 2186 passed the House 139 to 62 on June 1, 2026. The Senate never voted on it. It is not law. SB 1346 cleared a Senate committee 10 to 1 on July 12, 2026 and was laid on the table on Nov 17, 2026. It is not law
- So the scenarios are a statewide by-right rule like HB 2186, and one like SB 1346
- Legal does not mean built. Philadelphia has allowed ADUs in parts of the city since 2012 and only about 10 were built legally
- This half of the project asks four things
  - Where are people and jobs growing?
  - Did that change after 2019?
  - Where would a new ADU pay for itself?
  - How many ADUs could be built by 2031, under today's rules and under the state bills?
- Unit: 2020 census tracts (3,445) and towns (2,572 county subdivisions)

## What changed since the first draft

- **One payoff number.** The first draft priced a 600 sq ft unit with the all-unit tract median rent and found 20.3% of tracts pay. The tool used a 1-bedroom rent and showed 10.3%. A 600 sq ft unit is a 1-bedroom, so the 1-bedroom rent is the honest basis. The report now uses the tool's column. The answer is 10.3% of tracts. The all-unit number is kept as a cross-check
- **Trend groups.** The first draft used K-means with k = 5. Rerun with 20 seeds, k = 5 gives different groups each time (adjusted Rand 0.38). The new rule picks k = 7, which is stable (0.95). All k have weak structure, so the groups are now called a description, not a finding
- **Forecast.** The model is compared with a baseline, ridge, a random forest and gradient boosting, under county and grid block cross-validation, with a temporal backtest and 90% intervals. Gradient boosting has the lowest held-out error and replaces the random forest. The ADU totals fall because fewer tracts pass the payoff test
- **Building permit model (Dec 3).** The growth model's forward backtest scored R2 0.02, because its target is mostly the Census correcting its estimates to the 2020 count. A new model predicts building permits, which are real counts. 30 trials, picked on the training years only. Forward test by town: R2 0.49 (past permits alone 0.44). It now decides where ADUs go (section 5b)
- **ACS windows.** "Before" and "after" now say which 5-year windows they compare. Tract changes smaller than their margin of error are flagged
- **IRS migration** was downloaded but unused. It is now tested as a model feature (no gain, so not kept) and shown as a context map
- **Lots with room.** The forecast used the retired raster pilot: one fit rate per area type times ACS single-family homes. It now uses the lot tool's vector results in Philadelphia and Pittsburgh (measured, every 1 to 4 unit lot) and a model trained on them everywhere else, with a range (section 9)
- **Town rules.** The 12-town list is replaced by the town rule files, each mapped to a legal class. The first run (Nov 11) had 38 municipalities with a file. The Nov 29 rerun has 225 county subdivisions with a file. Every other town is "unknown" (section 9)
- **Permit rate and ramp.** The permit rate was 26 / 53.5 / 81 per 100,000, credited to Pew with no page. Those are Pew's big-city rates, too high for a whole state. It is now 12 / 26 / 53 with sources (Pew, California HCD, Massachusetts). What a bill adds now starts slowly, as it did in California and Seattle. The HB 2186 mid fell from about 13,500 to about 4,100
- **Checks for what the test leaves out.** Philadelphia's higher build cost, septic costs off public sewer, realistic financing, flood and steep lots, and local rules beyond zoning are now measured (sections 4, 9 and Limits)

## Methods (short)

Full detail is in [methods](methods.md). In short:

- Growth: ACS 2010-14, 2015-19 and 2020-24 on 2020 tracts (block crosswalk), dollars in 2024 terms (CPI-U), margins of error from the Census summary files. Jobs from LODES
- Groups: six growth rates, standardized. k from 2 to 10 scored by silhouette, Davies-Bouldin, gap and stability. K-means vs Gaussian mixture vs Ward
- Payoff: 600 sq ft 1-bedroom unit, $175 / $250 / $300 per sq ft plus 15%, all borrowed for 30 years at 6.53%, 30% of rent to running costs
- Forecast: housing growth 2010-20 by tract, models scored with spatial block CV and a temporal backtest (kept for comparison). Building permits per 1,000 homes, 30 trials, picked on 2015-19 and tested on 2020-24. ADUs by 2031 = ADU permit rate x people, spread by the permit model's new homes, x payoff x lots x town rule, with a slow start for what a bill adds

## Results

### 1. Growth before and after 2019

Notebook `01_trends`. Statewide, from summed tract counts. Yearly rates in %.

- ACS before = 2010-14 to 2015-19 (midpoints 2012 to 2017). ACS after = 2015-19 to 2020-24 (midpoints 2017 to 2022). The "after" step starts two years before 2019
- Jobs before = 2010 to 2019. Jobs after = 2019 to 2024

<!-- source: ~/musa-drive/processed/5500/growth_summary.json -->
| Measure | Before | After | Change |
|---|---|---|---|
| Population (ACS) | 0.05 | 0.35 | +0.30 |
| Housing units (ACS) | 0.41 | 0.39 | -0.01 |
| Jobs (LODES) | 0.95 | 0.31 | -0.64 |
| Real rent, median tract | 0.76 | 0.41 | -0.35 |

- Job growth slowed the most
- Population looks like it sped up. Part of this is not real. The 2020-24 ACS is weighted to post-2020 census estimates, which came in higher than the 2010s estimates
- Housing growth held flat at about 0.4% a year
- Share of tracts that sped up: population 54%, homes 48%, jobs 42%, rent 43%

Inflation. Median tract values, nominal and in 2024 dollars:

<!-- source: notebooks/01_trends.ipynb (executed) -->
| Measure | 2010-14 nominal | 2015-19 nominal | 2020-24 nominal | 2010-14 real | 2015-19 real | 2020-24 real |
|---|---|---|---|---|---|---|
| Gross rent | $820 | $917 | $1,149 | $1,087 | $1,125 | $1,149 |
| Home value | $153,000 | $163,400 | $230,200 | $202,734 | $200,490 | $230,200 |
| Household income | $52,083 | $60,016 | $74,844 | $69,013 | $73,639 | $74,844 |

- Nominal rent rose 40% from the first window to the last. Real rent rose 6%

Margins of error. Share of tracts whose change is smaller than its 90% margin:

<!-- source: ~/musa-drive/processed/5500/growth_summary.json (moe) -->
| Measure | Before | After | Change in trend |
|---|---|---|---|
| Population | 72.0% | 68.6% | 71.4% |
| Housing units | 78.5% | 71.6% | 75.4% |
| Median rent | 80.9% | 80.1% | 84.9% |

- Most single-tract changes cannot be told apart from no change. Statewide sums and group medians are much firmer than any one tract
- The flags are in `trends_tract.csv` so the tool can say when a tract number is within the noise

![Share of tract changes inside the margin of error](figures/01_moe.png)

![Yearly growth by tract, before vs after](figures/01_growth_hist.png)

![Change in growth, jobs and population](figures/01_trend_change_map.png)

### 2. Trend groups

Notebook `02_groups`. 3,163 tracts have all six rates. 282 do not (tiny bases or no rent data) and are labeled "Not enough data".

How many groups? K-means for k = 2 to 10:

<!-- source: ~/musa-drive/processed/5500/groups_k_metrics.csv -->
| k | Silhouette | Davies-Bouldin | Gap | ARI across seeds | ARI on 80% subsamples | Smallest group |
|---|---|---|---|---|---|---|
| 2 | 0.131 | 2.33 | 1.159 | 0.88 | 0.85 | 46.7% |
| 3 | 0.117 | 2.14 | 1.146 | 0.39 | 0.50 | 30.5% |
| 4 | 0.134 | 1.81 | 1.153 | 0.42 | 0.63 | 3.2% |
| 5 | 0.133 | 1.72 | 1.172 | 0.38 | 0.78 | 3.1% |
| 6 | 0.121 | 1.71 | 1.182 | 0.55 | 0.44 | 2.9% |
| 7 | 0.136 | 1.58 | 1.202 | 0.95 | 0.91 | 2.9% |
| 8 | 0.110 | 1.65 | 1.200 | 0.63 | 0.69 | 2.9% |
| 9 | 0.118 | 1.58 | 1.204 | 0.60 | 0.82 | 2.7% |
| 10 | 0.119 | 1.53 | 1.204 | 0.55 | 0.79 | 2.7% |

- Silhouette stays between 0.11 and 0.14 for every k. Values this low mean the groups overlap a lot. The elbow has no bend and the gap statistic has no clear peak
- Only k = 2, 7 and 9 are stable (subsample ARI at least 0.8). The rule then takes the best silhouette: k = 7. It also has the second lowest Davies-Bouldin
- The first draft's k = 5 was not stable: K-means runs with different seeds agree only 0.38 on average (ARI)

Three methods at k = 7:

<!-- source: ~/musa-drive/processed/5500/groups_methods.csv -->
| Method | Silhouette | Davies-Bouldin | ARI with K-means |
|---|---|---|---|
| K-means | 0.136 | 1.58 | 1.00 |
| Gaussian mixture | 0.059 | 3.24 | 0.24 |
| Ward | 0.085 | 1.88 | 0.20 |

- The three methods split the tracts very differently (ARI 0.16 to 0.24). If the data had real clusters, they would agree
- K-means is kept because it scores best and is stable. But the honest reading is that Pennsylvania tracts form a smooth spread of growth paths. The groups below summarize that spread. They are not a discovery

Median yearly growth in each group (%):

<!-- source: ~/musa-drive/processed/5500/groups_profile.csv -->
| Group | Tracts | Jobs before | Jobs after | People before | People after | Rent before | Rent after |
|---|---|---|---|---|---|---|---|
| Steady: close to the state median | 1,001 | -0.40 | -0.76 | -0.63 | 0.31 | 0.47 | -0.02 |
| Steady: people grew fast before 2019 | 490 | 0.65 | -0.15 | 2.04 | -0.84 | 1.49 | 0.81 |
| Steady: rents rose fast after 2019 | 478 | 1.11 | 0.54 | -0.11 | 0.45 | -2.27 | 4.78 |
| Shrinking: jobs grew fast before 2019 | 433 | 6.83 | -0.99 | 0.07 | -0.15 | 0.57 | -0.03 |
| Steady: rents rose fast before 2019 | 404 | 1.11 | 0.28 | -0.04 | 0.28 | 4.34 | -3.68 |
| Growing: jobs jumped after 2019 | 265 | -1.35 | 8.50 | -0.27 | 0.10 | 0.82 | 1.02 |
| Growing: population jump after 2019 | 92 | 1.93 | 0.65 | 0.41 | 15.72 | 1.27 | 0.72 |

- Most groups are defined by one measure that stands out. The largest group is the middle of the spread
- "Steady: rents rose fast after 2019" (478 tracts) is the group to watch for ADUs. Real rent fell before and rose 4.8% a year after. But only 41% of its tracts have a rent change bigger than the margin of error
- "Growing: population jump after 2019" is small. All 92 tracts have a population change bigger than the margin of error, so the jump is measured. Some of it may still come from the crosswalk, which can put people in the wrong 2020 tract when an old tract was split
- The groups are spread across the state, not in neat regions

![Choosing k](figures/02_k_metrics.png)

![Trend groups](figures/02_groups_map.png)

### 3. Land and job access

Notebook `03_land_access`.

Developed land (NLCD, all 3,445 tracts):

<!-- source: notebooks/03_land_access.ipynb (executed) -->
| Year | Developed km2 | Share of PA land |
|---|---|---|
| 2010 | 16,745 | 14.42% |
| 2019 | 17,374 | 14.97% |
| 2025 | 17,812 | 15.34% |

- PA added about 1,070 km2 of developed land from 2010 to 2025
- 72% of tracts had more developed land in 2025 than in 2010
- The median tract changed only 0.4 points. Most change is in a few edge-of-suburb tracts. The top 10 gains (14 to 41 points) are in Cumberland, York, Northampton, Montgomery, Luzerne, Butler, and Dauphin counties. Three of the top five are in Cumberland County
- The first 2019 mosaic had two empty tiles. They were downloaded again and pasted in. Details are in notebook 03

![Developed land](figures/03_developed.png)

Jobs within 30 minutes by car (OSMnx, LODES 2024 jobs), three metros (924 tracts):

| Metro | Tracts | Median jobs in 30 min | Range | Median share of area jobs |
|---|---|---|---|---|
| Philadelphia | 408 | 1,407,502 | 1,071,537 to 1,521,510 | 90% |
| Pittsburgh (Allegheny) | 394 | 717,547 | 130,386 to 841,926 | 75% |
| Harrisburg (Cumberland, Dauphin) | 122 | 364,860 | 11,471 to 403,239 | 77% |

- The network area is the metro counties plus 15 km, inside PA
- Center City and North Philadelphia reach the most. In Pittsburgh and Harrisburg the reach falls off fast toward the rural edges of the counties
- Download history: on Nov 10 and Nov 26, 2026 the public Overpass servers were full or timed out, so only Philadelphia downloaded. On Nov 29, 2026 the VK Maps mirror answered and Harrisburg and Pittsburgh downloaded. Philadelphia's numbers did not change on the rerun
- These are free-flow speeds and miss New Jersey, Ohio and Delaware jobs, so they are upper bounds inside PA and lower bounds overall
- Job access is not used in the forecast. It covers 924 of 3,445 tracts and is shown as context

![Job access, three metros](figures/03_job_access.png)

### 4. Where an ADU pays off

Notebook `04_payoff_forecast`. 600 sq ft 1-bedroom unit, 15% soft costs, all borrowed over 30 years at 6.53% (2026 PMMS average).

<!-- source: ~/musa-drive/processed/5500/payoff_summary.json -->
| Build cost | Total | Monthly payment | Rent needed |
|---|---|---|---|
| Low, $175 / sq ft | $120,750 | $766 | $1,094 |
| Mid, $250 / sq ft | $172,500 | $1,094 | $1,562 |
| High, $300 / sq ft | $207,000 | $1,312 | $1,875 |

- "Rent needed" covers the payment after 30% for vacancy, repairs, tax and insurance
- Rent = 1-bedroom rent for the tract (ACS 2020-24, B25031 county ratio applied to the tract median). Every tract has one

Result for all 3,445 tracts:

<!-- source: ~/musa-drive/processed/5500/payoff_summary.json -->
| Pays | Tracts | Share of tracts | Share of people |
|---|---|---|---|
| yes | 356 | 10.3% | 11.6% |
| maybe | 897 | 26.0% | 28.5% |
| no | 2,192 | 63.6% | 59.9% |

- **An ADU pays at the mid cost in about one tract in ten.** This is the number the tool shows
- The tracts that pay are in the Philadelphia suburbs and parts of the city. Chester has the highest share (67 of 124 tracts). Montgomery has the most (76 of 219), then Philadelphia (73 of 408), Bucks (48 of 147) and Delaware (29 of 152). Allegheny has 22 of 394

Rent bases compared:

<!-- source: ~/musa-drive/processed/5500/payoff_bases.csv -->
| Rent basis | Tracts | Median | vs headline (median ratio) | Correlation with headline |
|---|---|---|---|---|
| 1-bedroom, tract x county ratio (headline, the tool) | 3,445 | $956 | 1.00 | 1.00 |
| 1-bedroom, raw tract B25031 | 2,146 | $906 | 1.04 | 0.88 |
| 1-bedroom, HUD SAFMR FY2026 by ZIP | 3,445 | $1,178 | 1.25 | 0.78 |
| All units, tract B25064 (first draft) | 3,261 | $1,149 | 1.22 | 0.99 |

- The all-unit median is about 18% above the 1-bedroom rent. That is the whole gap between 20.3% and 10.3%
- HUD SAFMRs are higher because they track recent movers, while ACS medians include long-time tenants. A new unit would rent to a new tenant, so the SAFMR answer (16.5%) is a fair upper check on the headline

Sensitivity. Share of tracts where the unit pays (yes), in %:

<!-- source: ~/musa-drive/processed/5500/payoff_sensitivity.csv -->
| Rent basis | Rate | $175 | $250 | $300 |
|---|---|---|---|---|
| 1-bedroom (headline) | 6.53% | 36.4 | **10.3** | 4.0 |
| 1-bedroom (headline) | 7.18% | 30.6 | 7.3 | 2.8 |
| 1-bedroom, raw tract | 6.53% | 33.7 | 11.8 | 4.3 |
| 1-bedroom, raw tract | 7.18% | 27.7 | 9.0 | 3.4 |
| 1-bedroom, SAFMR | 6.53% | 60.8 | 16.5 | 6.6 |
| 1-bedroom, SAFMR | 7.18% | 50.8 | 11.7 | 4.1 |
| All units | 6.53% | 55.9 | 20.3 | 9.2 |
| All units | 7.18% | 48.1 | 15.8 | 6.8 |

- A 10% change in cost or in rent moves the result by the same amount (cost 10% higher: 225 yes tracts. Rent 10% lower: 215). Cost is the least certain input, so it moves the answer most in the tests here. Going from $250 to $175 per sq ft takes the headline from 10.3% to 36.4%
- At the run's latest weekly rate (7.18%) the headline falls to 7.3%
- Cheaper building (prefab, smaller units, lower fees) may matter as much as the zoning change

How sure is the yes count? Tract median rent has a 90% margin of error (`acs_moe_tract.csv`, ACS 2020-24). The median margin is 14.2% of the rent. `rent_b1` is the tract median times a county ratio, so it carries the same relative margin. 25 yes tracts have no tract margin (rent top-coded at $3,501, or the county rent) and keep their central rent.

<!-- source: notebooks/04_payoff_forecast.ipynb (payoff-moe cell) -->
| Case | Yes tracts | Of which with no tract margin |
|---|---|---|
| Sure: rent cut by its margin | 171 | 25 |
| Central (headline) | 356 | 25 |
| Possible: rent raised by its margin | 689 | 25 |

- Only 171 of the 356 yes tracts (146 of the 331 with a tract margin) still pass with rent cut by its margin. Up to 689 pass with rent raised by it

Other things that move the yes count:

- Rent is ACS 2020-24 in 2024 dollars. Costs are 2026 prices. Rents have risen since, so this understates rent
- Gross rent includes utilities the tenant pays. The owner gets less, so this overstates rent
- The 30-year purchase rate is lower than the home equity rates most owners would pay. Freddie Mac was 7.21% in the week of Nov 25, 2026. Home equity loans were about 8.75% (Bankrate, Nov 2026). At 7.21%, 250 tracts pass. At 8.75%, 118 pass

Checks for what the headline test leaves out. Each adds one thing at the mid cost (`payoff.extra_checks`):

<!-- source: ~/musa-drive/processed/5500/payoff_checks.csv -->
| Check | Yes | Close | No |
|---|---|---|---|
| Headline | 356 | 897 | 2,192 |
| Philadelphia build cost 7.3% higher (area cost factor 1.17 vs 1.09) | 328 | 888 | 2,229 |
| Septic: $18,000 more for the share of homes outside urban blocks | 346 | 852 | 2,247 |
| Realistic financing: 35% running costs, 7.18% | 173 | 627 | 2,645 |
| All three | 159 | 563 | 2,723 |

- Septic: Pennsylvania has no statewide sewer map. Homes in 2020 Census rural blocks stand in for homes on septic (`sewer.py`). That is 24% of PA homes, close to the 26% of households on septic that PA DEP reports. It costs few yes tracts, because rural tracts rarely pass anyway
- Realistic financing: lenders count only 75% of rent (Fannie Mae), which leaves 25% for vacancy and repairs. Tax and insurance add about 10%. With that and the latest rate, the yes count halves
- Owners who cannot borrow at all, or who have no equity, are not in the test. It assumes every owner can get the loan
- The test only counts rent. Some owners build for a parent or a grown child. In California surveys 16% to 29% of ADUs house family or friends. The forecast keeps that in by giving tracts that fail a weight of 0.2, not 0

![Payoff map](figures/04_payoff_map.png)

![Sensitivity](figures/04_payoff_sensitivity.png)

### 5. Where did housing grow? The model

- Target: log of decennial homes 2020 / 2010, crosswalked. 3,394 tracts. The median tract grew 1.31% over the decade
- Features from 2010 only. Five folds in each scheme

<!-- source: ~/musa-drive/processed/5500/forecast_cv.csv -->
| CV scheme | Model | R2 | MAE (log points) | R2, mean of folds |
|---|---|---|---|---|
| Random 5-fold | random forest | 0.225 | 0.093 | |
| Random 5-fold | gradient boosting | 0.164 | 0.088 | |
| Counties held out | median baseline | -0.003 | 0.107 | -0.008 |
| Counties held out | ridge | 0.194 | 0.120 | 0.214 |
| Counties held out | random forest | 0.216 | 0.100 | 0.202 |
| Counties held out | **gradient boosting** | 0.202 | **0.092** | 0.256 |
| 40 km blocks held out | median baseline | -0.002 | 0.107 | -0.007 |
| 40 km blocks held out | ridge | 0.197 | 0.116 | 0.205 |
| 40 km blocks held out | random forest | 0.212 | 0.097 | 0.202 |
| 40 km blocks held out | gradient boosting | 0.194 | 0.091 | 0.233 |

- With counties held out, gradient boosting has about 14% lower error (MAE) than a constant guess, the training median (0.092 against 0.107). Its R2 is 0.20
- All three models beat the baseline by about 0.2 R2 in places they have not seen. That is real but modest skill. Four fifths of the tract-to-tract spread is left unexplained
- Gradient boosting has the lowest held-out error (MAE 0.092) and is used. The random forest has a slightly higher pooled R2. The ranking of tracts is close either way
- Random CV flatters only the random forest (0.225 vs 0.216 with counties held out). For gradient boosting the random R2 is lower (0.164 vs 0.202). Grid blocks give the same picture as counties
- Tuning with GridSearchCV (counties held out, in a Pipeline) barely moves either model. Gradient boosting: MAE 0.0916 tuned against 0.0920 fixed (best: learning rate 0.03, min leaf 10). Random forest: 0.100 either way. Gradient boosting still wins, so the fixed settings stay

Temporal backtest. Trained on the change from 2010-14 to 2015-19, scored on the change from 2015-19 to 2020-24 (ACS homes, 3,385 tracts with at least 100 homes):

<!-- source: ~/musa-drive/processed/5500/forecast_backtest.csv -->
| Model | R2 | MAE | Correlation | R2 where the change beats its margin (958 tracts) |
|---|---|---|---|---|
| Earlier median | -0.002 | 0.120 | 0.00 | -0.009 |
| Last-period rate | -0.086 | 0.133 | 0.01 | -0.043 |
| Ridge | 0.025 | 0.117 | 0.19 | 0.020 |
| Random forest | 0.019 | 0.118 | 0.14 | 0.019 |
| Gradient boosting | 0.021 | 0.118 | 0.15 | 0.020 |

- **Five years ahead, nothing predicts the ACS tract change well.** A tract's own earlier change says nothing about its next one (correlation 0.01)
- Models add a little (correlation 0.15 to 0.19) but explain only about 2% of the spread
- Part of this is noise: 72% of tract changes in homes are inside the ACS margin of error. The 10-year decennial target above is much cleaner, which is why the model trains on it

![Model comparison](figures/04_model_compare.png)

![Temporal backtest](figures/04_backtest.png)

Prediction intervals (90%, split conformal on county-held-out errors, `forecast_conformal.csv` and `forecast_summary.json`):

- Half-width 0.204 log points. A tract predicted to grow 5% over ten years gets an interval of about -14% to +29%
- Coverage by held-out county fold: 0.85, 0.93, 0.95, 0.86, 0.92 (mean 0.90)
- Quantile gradient boosting gives narrower bands but covers only 76% of held-out tracts. The conformal bands are honest, and wide

What drives the prediction (permutation importance on held-out counties, drop in R2):

<!-- source: ~/musa-drive/processed/5500/forecast_importance.csv -->
| Feature | Importance | Spread across folds |
|---|---|---|
| Homes in 2010 (log) | 0.691 | 0.364 |
| Workers living in the tract 2010 (log) | 0.522 | 0.231 |
| Homes per km2 | 0.041 | 0.009 |
| Developed share of land | 0.028 | 0.023 |

- Small tracts are predicted to grow faster, and tracts with more workers per home grow faster. Growth is low in tracts with little developed land
- The size effect is partly real (new subdivisions start small) and partly the land-area crosswalk, which is roughest in small tracts

![Importance and partial dependence](figures/04_importance_pdp.png)

IRS migration:

- Net movers per 1,000 residents a year: the median county went from -1.3 (2012-19) to +1.1 (2020-23). Counties gaining movers went from 22 to 47 of 67
- As a model feature it adds 0.006 to the held-out R2 (rule: at least 0.02), so it is left out. It stays as context

![IRS county net migration](figures/04_migration_map.png)

### 5b. Where will new homes be built? The building permit model

<!-- source: ~/musa-drive/processed/5500/permit_model_trials.csv, permit_model_robust.csv, permit_model_summary.json -->

**Why a new model.** The backtest above scores 0.02. The ACS change in homes from 2015-19 to 2020-24 has two parts: the 2015-19 estimate to the 2020 census count (variance 0.048) and the 2020 count to 2020-24 (variance 0.006). The first part is the Census correcting its estimate. It explains 89% of the variance of the target. ACS sampling error explains about 12%. No model can predict a correction.

**The target.** Homes permitted per 1,000 existing homes a year, over the 5 years after the base year (Census Building Permits Survey, every town, 2010 to 2025). Real counts. Permits are by town, so a tract gets its town's rate. Train on 2014 (permits 2015-19), test on 2019 (permits 2020-24), forecast from 2024 (permits 2025-29). The winner is picked by county-held-out CV on the training period only. The test is scored once for every trial.

30 trials and 2 baselines. Town scores use the 1,784 towns with 500+ homes:

| Variable set | Model | CV R2 (used to pick) | Test R2, towns | Test Spearman, towns | Test R2, tracts |
|---|---|---|---|---|---|
| baseline | state median |  | -0.037 | 0.026 | -0.011 |
| baseline | past permits only |  | 0.437 | 0.703 | 0.531 |
| T0 old features | ridge | -0.157 | 0.080 | 0.340 | 0.116 |
| T0 old features | random forest | -0.159 | 0.387 | 0.639 | 0.498 |
| T0 old features | gradient boosting | -0.160 | 0.285 | 0.534 | 0.401 |
| T0 old features | gb absolute | -0.249 | 0.336 | 0.581 | 0.463 |
| T0 old features | average of 3 | -0.105 | 0.294 | 0.585 | 0.388 |
| T1 + ACS | ridge | -0.083 | 0.166 | 0.445 | 0.197 |
| T1 + ACS | random forest | -0.028 | 0.375 | 0.614 | 0.479 |
| T1 + ACS | gradient boosting | -0.084 | 0.327 | 0.564 | 0.429 |
| T1 + ACS | gb absolute | -0.118 | 0.348 | 0.592 | 0.475 |
| T1 + ACS | average of 3 | -0.017 | 0.323 | 0.582 | 0.410 |
| T2 + past permits | ridge | 0.355 | 0.489 | 0.706 | 0.564 |
| T2 + past permits | random forest | 0.417 | 0.497 | 0.711 | 0.509 |
| T2 + past permits | gradient boosting | 0.402 | 0.488 | 0.703 | 0.550 |
| T2 + past permits | gb absolute | 0.423 | 0.481 | 0.707 | 0.478 |
| T2 + past permits | average of 3 | 0.414 | 0.505 | 0.714 | 0.560 |
| T3 + momentum | ridge | 0.391 | 0.487 | 0.700 | 0.588 |
| T3 + momentum | random forest | 0.480 | 0.518 | 0.722 | 0.481 |
| T3 + momentum | gradient boosting | 0.488 | 0.506 | 0.713 | 0.538 |
| T3 + momentum | gb absolute | 0.441 | 0.499 | 0.717 | 0.434 |
| T3 + momentum | average of 3 | 0.475 | 0.521 | 0.723 | 0.558 |
| T4 + place | ridge | 0.461 | 0.501 | 0.711 | 0.606 |
| T4 + place | random forest | 0.522 | 0.516 | 0.721 | 0.495 |
| T4 + place | gradient boosting | 0.495 | 0.501 | 0.709 | 0.544 |
| T4 + place | gb absolute | 0.494 | 0.496 | 0.714 | 0.464 |
| T4 + place | average of 3 | 0.514 | 0.521 | 0.723 | 0.570 |
| T5 permits + place only | ridge | 0.515 | 0.487 | 0.705 | 0.589 |
| T5 permits + place only | random forest | 0.538 | 0.485 | 0.703 | 0.527 |
| T5 permits + place only | gradient boosting | 0.475 | 0.481 | 0.698 | 0.581 |
| T5 permits + place only | gb absolute | 0.471 | 0.471 | 0.702 | 0.536 |
| T5 permits + place only | average of 3 | 0.535 | 0.500 | 0.713 | 0.585 |

- Past permits are the big step. CV R2 goes from about 0 to 0.42 when they are added. Momentum and place add a little more
- Chosen by the rule: random forest on 10 variables (T5). CV R2 0.54. Test by town: R2 0.49, Spearman 0.70. The T3 and T4 averages score 0.52 on the test, but picking on the test would be cheating, and the gap is inside the bootstrap range
- The step 5 variables with the permit target reach 0.34. Last period's permits alone reach 0.44 (Spearman 0.70)
- **Most of the skill is past permits.** The model beats the baseline on level, not on rank. Places that built keep building
- The tract R2 (0.53) flatters, because tracts in one town share a target

Robustness of the chosen model (town R2):

| Check | R2 | Spearman |
|---|---|---|
| Seeds 0 to 4 | 0.483 to 0.485 | 0.701 to 0.703 |
| Test without 2021 (a one-year spike, mostly Philadelphia) | 0.466 | 0.692 |
| Test window 2021-25 | 0.448 | 0.686 |
| Town bootstrap, 500 draws, 90% range | 0.44 to 0.52 | |

- Top variables (permutation importance on the test): past permits, past 1-unit permits, neighbors' past permits, county permits, latitude
- Scale: a log model predicts close to a median. One factor (1.37) from out-of-fold predictions of the final model fixes the total. Forecast: about 31,500 new homes a year for 2025-29, against 30,400 a year in 2020-24 and 23,100 in 2015-19
- Intervals: split conformal from the test errors, half-width 0.96 log points, 90% coverage on the test. Wide

![Building permit model trials](figures/04_permit_trials.png)

![Predicted new homes, 2025-29](figures/04_permit_map.png)

### 6. ADUs by 2031

- Lots with room: `room_tract.csv`, all 3,445 tracts. Measured lot by lot in Philadelphia and Pittsburgh (77,993 lots with room), modelled elsewhere (section 9). The old pilot estimate (2,586,637 lots) is kept beside it
- Today's rules: legal classes from the town rule files (section 9). 225 county subdivisions had a rule file in this run. The other towns count as "unknown" and keep the old "limited" factor. The forecast was rerun on Nov 29, 2026 with every rule file then in `shared/rules` (225 county subdivisions, files last edited Nov 18). The website map's ADU Rules layer uses the Nov 16 statewide list
- Pittsburgh's "today" ADUs count internal and attached units as by right. A detached unit there needs an Administrator's Exception (section 8), so today's Pittsburgh number is generous for backyard cottages
- Permit rate at full pace: 12 / 26 / 53 per 100,000 people a year (low / mid / high). Mid is Pew's 2025 rate for big cities with permissive ADU rules outside California. High is California statewide in 2021, five years after its 2017 law (20,635 permits, 39.2 million people). Low is half the mid, near Massachusetts in its first by-right year (about 17 with partial reporting). Sources are in `tract.forecast.permits_per_100k`
- The first run used 26 / 53.5 / 81, credited to Pew. Those are Pew's two big-city figures (outside California, and with California). 53.5 was only their midpoint, and 81 is too high for a whole state
- Ramp: what a bill adds starts slowly. It counts 25%, 45%, 60%, 75% and 85% of the full pace in 2027 to 2031, 2.9 full-pace years instead of 5 (`tract.forecast.ramp`). California reached 28%, 41%, 41% and 66% of its 2024-25 pace in years 2 to 5. Seattle reached 52% and 83% in years 1 and 2. Today's rules run at full pace
- Each tract is capped at its lots with room. At these rates the cap does not bind
- Forecast covers 2,571 of 2,572 towns. Wheatland borough (Mercer) has no blocks in the LODES crosswalk and no population estimate after 2019

Statewide ADUs, 2027 to 2031:

<!-- source: ~/musa-drive/processed/5500/forecast_summary.json, forecast_totals.csv -->
| Scenario | Low | Mid | High | Mid per year | Mid per 100k people per year |
|---|---|---|---|---|---|
| Today's rules | 316 | 844 | 2,257 | 169 | 1.3 |
| Like HB 2186 | 1,914 | 4,213 | 8,814 | 843 | 6.5 |
| Like SB 1346 | 1,872 | 4,126 | 8,646 | 825 | 6.3 |

The Dec 3 rerun spreads ADUs by the permit model's predicted new homes (section 5b), not by people times a growth rank. Before: today 711, HB 2186 4,095, SB 1346 4,033.

**The total is scenario arithmetic, mostly set by the settings below. The analysis mainly decides where the ADUs go.** One setting at a time from the central case (mid permit rate, ramp on, no-weight 0.2, limited factor 0.05, permit model on). Mid ADUs by 2031:

<!-- source: notebooks/04_payoff_forecast.ipynb (adu-sensitivity cell), from forecast.run() tract inputs -->
| Setting | HB 2186 mid | Today mid | Today / HB 2186 |
|---|---|---|---|
| Central | 4,213 | 844 | 20.0% |
| Permit rate low (12) | 1,944 | 390 | 20.0% |
| Permit rate high (53) | 8,588 | 1,720 | 20.0% |
| No ramp (full pace from 2027) | 6,653 | 844 | 12.7% |
| No-weight 0 | 3,120 | 683 | 21.9% |
| No-weight 0.1 | 3,666 | 763 | 20.8% |
| Limited factor 0.02 | 4,148 | 689 | 16.6% |
| Limited factor 0.10 | 4,322 | 1,103 | 25.5% |
| Permit model off (spread by people) | 3,817 | 657 | 17.2% |

- No-weight is the payoff weight for tracts that fail the test. Tracts that fail give 26% of the HB 2186 mid
- With no ramp, the bill would give about 6,650 by 2031. The ramp takes off about 2,440
- Spreading by the permit model, not by people, adds about 400 under HB 2186 and 190 today. It moves ADUs toward towns that are building
- The limited factor applies today to towns with no rule file (49% of people) and to discretionary, family-only and conversion-only towns (27% more). It sets most of the gap between today and the bill
- Across all 54 combinations of permit rate, no-weight, limited factor and the permit model on or off, the HB 2186 mid runs from 1,099 to 8,810 and today from 166 to 2,248

Old vs new inputs (mid, by 2031):

<!-- source: ~/musa-drive/processed/5500/forecast_old_vs_new.csv -->
| Inputs | Today | HB 2186 | SB 1346 |
|---|---|---|---|
| Old: pilot room, 12-town list | 436 | 3,872 | 3,747 |
| New room, 12-town list | 428 | 4,039 | 3,952 |
| Pilot room, rule-file classes | 837 | 4,040 | 3,915 |
| New: new room, rule-file classes | 844 | 4,213 | 4,126 |

- **New room** adds about 89 under HB 2186 and 114 under SB 1346, and changes today by -4. The lots index is relative to the state ratio, so better room data moves ADUs between places more than it changes the total. The two cities fall, because their measured room is far below the old pilot rate
- **Rule-file classes** add about 287 today and about 121 under HB 2186. Towns found to be by right today run at full pace from 2027 instead of ramping up. The 94 towns with no ADU text or a ban drop to near zero today
- The low to high range comes from the permit rate (12 to 53 per 100,000) and the rule factors. It shows the assumptions, not statistical error. The room range (section 9) is not carried into these totals. They use the mid room estimate
- **This is scenario arithmetic, not a fitted forecast. ADU permit data is thin.** The Census permit survey does not count ADUs on their own, and Pennsylvania has no ADU permit series. So the scenario cannot be fit or tested against real ADU counts. The permit model (section 5b) predicts all new homes, not ADUs. It decides where ADUs go. Treat the totals as "what the stated assumptions imply"
- The permit rate alone would give PA 1,562 to 6,900 a year at full pace (12 and 53 per 100,000 times 13,018,639 people). The HB 2186 mid case (843 a year) is below that, because of the ramp and because most tracts fail the payoff test and take a weight of 0.5 or 0.2
- HB 2186 mid is about 2.8% of the new homes PA permits each year now (30,400 a year in 2020-24, 24,810 to 47,894 a year in 2021-2025)
- Under today's rules the mid case is about 5 times smaller. 1,916 of the 4,213 HB 2186 mid comes from the towns with no rule file. Reading more town codes would change "today" the most
- SB 1346 is close to HB 2186 because it reaches every town but the two big cities. Philadelphia stays at 8 mid under SB 1346 vs 95 under HB 2186

Mid ADUs by 2031, by the town's legal class today:

<!-- source: ~/musa-drive/processed/5500/forecast_by_rule_today.csv -->
| Legal class | Rule file? | Today | HB 2186 | SB 1346 |
|---|---|---|---|---|
| by right | yes | 581 | 581 | 581 |
| conversion only | yes | 16 | 190 | 103 |
| discretionary | yes | 12 | 139 | 139 |
| family only | yes | 72 | 864 | 864 |
| none | yes | 4 | 523 | 523 |
| unknown | no | 159 | 1,916 | 1,916 |

Top towns under HB 2186 (mid):

<!-- source: data/processed/forecast_town.csv -->
| Town | Class today | Rule file | People | Low | Mid | High | Today, mid |
|---|---|---|---|---|---|---|---|
| Cranberry township | by right | drafted | 34,098 | 48.6 | 105.3 | 214.7 | 105.3 |
| Philadelphia city | conversion only | verified | 1,579,706 | 42.9 | 94.9 | 200.1 | 7.9 |
| Pittsburgh city | by right | verified | 304,759 | 29.7 | 64.4 | 131.2 | 64.4 |
| Marshall township | by right | verified | 10,226 | 29.5 | 63.9 | 130.2 | 63.9 |
| Upper Merion township | none | drafted | 34,977 | 28.2 | 61.4 | 125.7 | 0.5 |
| Upper Macungie township | conversion only | verified | 27,850 | 25.7 | 56.8 | 119.9 | 4.7 |
| Adams township | family only | drafted | 15,164 | 25.6 | 56.7 | 119.6 | 4.7 |
| Lower Paxton township | by right | drafted | 54,657 | 25.7 | 55.7 | 113.5 | 55.7 |
| Upper Uwchlan township | family only | drafted | 13,010 | 23.9 | 52.8 | 111.4 | 4.4 |
| West Goshen township | family only | verified | 23,553 | 23.7 | 52.4 | 110.6 | 4.4 |

- Philadelphia check. Today's class gives 2 to 32 ADUs by 2031 (8 mid), about 2 a year. The real record is about 10 in 12+ years
- Pittsburgh is 64 of the 844 "today" mid case. The bills change nothing there or in the other by-right towns
- 1 of the top ten towns under HB 2186 has no ADU text in its code today, and 4 are by right already. By-right towns rank high because they run at full pace from 2027, while what the bill adds ramps up. Fast-building suburbs (Cranberry, Marshall, Upper Merion, Upper Macungie) rank higher than before because the permit model now decides where

![ADUs by 2031 under HB 2186](figures/04_forecast_map.png)

County totals are in `data/processed/county_rollup.csv` (one row per county, sums of tracts).

### 7. Explore the results

[Open the linked view](../figures/tract_explorer.html). Click counties on the map and drag a box on the scatter. The trend groups, the margin histogram and the table of the best tracts follow the selection.

### 8. Why not today: law, yard space and missing town rules

The tract results say where demand and payoff are. They do not say why so few ADUs get built where both look good. The lot tool and the town rule files give the rest of the answer. The limit is different in each place.

**Philadelphia: the law is the limit.**

<!-- source: ~/musa-drive/lots/philadelphia/stats.json all.paths, data version philadelphia-20261111-b7fa7bda07, stats.json written 2026-11-11 22:50 -->

| Philadelphia, 459,998 lots | Today | Local reform (Bill 250042) | State reform (HB 2186) |
|---|---|---|---|
| Any legal ADU path | 1.2% (5,469 lots) | 53.3% (245,114 lots) | 100% |
| Legal path for a new detached unit | 0% | 0% | 100% |
| A detached unit fits the yard | 0% | 0% | 26.0% (119,401 lots) |

- Today almost no lot has a legal path, and no lot can add a new detached unit by right. The bars come from zoning overlays in the code, not from any test of the yard
- 73 of Philadelphia's 408 tracts pass the payoff test (section 4). So demand and payoff exist in the city, and the law stops them first
- Bill 250042 is in committee. It is not law

**Pittsburgh: yard space is the limit.**

<!-- source: ~/musa-drive/lots/pittsburgh/stats.json (all, all.paths) and manifest.json counts, data version pittsburgh-20261111-bdeb5697ae, built 2026-11-11T20:30:22 -->

| Pittsburgh, 92,081 lots | Today | Local reform | State reform (HB 2186) |
|---|---|---|---|
| Any legal ADU path | 100% | 100% | 100% |
| New detached unit by right | 0% | 0% | 100% |
| A detached unit fits the yard (any legal path) | 65.8% (60,559 lots) | 65.8% | 70.0% (64,432 lots) |

- Ordinance 31-2026, signed Oct 29, 2026, allows internal and attached units by right on every lot. A detached unit in a side or rear yard needs an Administrator's Exception. Local reform equals today in Pittsburgh
- The forecast's "today" scenario counts Pittsburgh as by right, because internal and attached units are by right. A detached unit still needs an Administrator's Exception, so today's Pittsburgh ADUs lean on internal and attached units
- Room for a 600 sq ft unit (the room model's measure): 41.5% of lots under today's setbacks, 46.4% under state-reform setbacks (lot results rerun on Nov 29). The 65.8% in the table is a detached unit of any size by any legal path
- So the law opens every lot. What stops a detached unit is the yard. The top reason a detached unit does not fit, or cannot grow, today:

| Top limit today | Share of lots |
|---|---|
| Room in the yard after setbacks (`yard_space`) | 41.4% |
| No room for any unit (`no_room`) | 34.2% |
| The 1,000 sq ft size cap (`size_cap`) | 24.4% |

- Only 22 of Allegheny County's 394 tracts pass the payoff test. In Pittsburgh the yard and the rent both limit what gets built, not the law

**The rest of the state: most large towns have no ADU rule.**

<!-- source: shared/rules/towns_index.json (status, population, pop_rank) and adu.status.value in each shared/rules/pa_*.json, computed -->

The table below reads the rule files as of Nov 11: the 36 largest municipalities after the two cities (population ranks 3 to 38, 2020 Census). 21 files were verified. 15 were drafted, each with a stated open point. A statewide baseline file covers what applies in every town.

Since then the rule files grew. On Nov 15, 131 towns beyond the two cities have one. With the two cities, 88 are verified by an independent second reading and 45 stay first readings. 49 of the 131 have no ADU text, 45 allow family only and 23 allow a unit by right. The table below is from the Nov 11 files. The tract forecast in section 6 was rerun on Nov 29, 2026 with every rule file then in `shared/rules` (225 county subdivisions).

| ADU status in the town code | Towns | Verified | Drafted | People (2020) |
|---|---|---|---|---|
| Not addressed (no ADU text) | 17 | 11 | 6 | 684,436 |
| Allowed by right | 8 | 4 | 4 | 518,164 |
| Family members only | 8 | 3 | 5 | 436,944 |
| Prohibited (Reading) | 1 | 1 | 0 | 95,112 |
| Special exception (Bristol township) | 1 | 1 | 0 | 54,291 |
| Conversion only (York) | 1 | 1 | 0 | 44,800 |
| **Total** | **36** | **21** | **15** | **1,833,747** |

- 17 of the 36 have no ADU text at all, and Reading bans ADUs. So 18 of 36 offer no ADU path in their own code. Another 8 allow a unit only for family
- A town with no ADU text gives no direct path. The usual routes are a variance or a code change (the statewide baseline file cites the Municipalities Planning Code sections). There is no statewide ADU zoning rule today. HB 2186 and SB 1346 would have added one. HB 2186 passed the House 139 to 62 on June 1, 2026. The Senate never voted on it. SB 1346 cleared a Senate committee 10 to 1 on July 12, 2026 and was laid on the table on Nov 17, 2026. Neither is law
- The tract forecast (section 6) now reads these files. Towns with no ADU text or a ban count as "none" (near zero today), by-right towns count fully

Not legal advice. Not a zoning determination. Parcel lines are not a survey. Check with the town before you plan a unit.

### 9. Lots with room: measured in two cities, modelled elsewhere

**Measured (lot tool, every 1 to 4 unit lot).**

<!-- source: data/processed/lots_city_v2.csv (pipeline/tract/lot_rollup.py) -->
| | Philadelphia | Pittsburgh |
|---|---|---|
| Lots | 459,998 | 92,081 |
| Any legal path today | 5,469 (1.2%) | 92,081 (100%) |
| Any legal path, local reform | 245,114 (53.3%) | 92,081 (100%) |
| By right today | 5,469 (1.2%) | 92,081 (100%) |
| Detached unit fits today: 400 / 600 / 800 / 1,000 sq ft | 0 / 0 / 0 / 0 | 50,131 / 38,193 / 29,169 / 22,744 |
| Detached unit fits, state reform: 400 / 600 / 800 / 1,000 sq ft | 60,156 / 35,318 / 22,952 / 206 | 54,496 / 42,675 / 32,820 / 25,473 |
| Share with room for 600 sq ft (state-reform setbacks) | 7.7% | 46.4% |
| Garage-size accessory building | 7,979 (1.7%) | 20,958 (22.8%) |
| Garage conversion fits today | 143 | 20,448 |

- Philadelphia has 0 detached fits today because the law bars new detached units, not because no yard has room. Under state reform 7.7% of lots have room for 600 sq ft. Only 206 for 1,000 sq ft, because few rowhouse yards are that big
- Tract and county files: `lots_tract_v2.csv`, `lots_county_v2.csv`

**Old pilot vs new lot results (Philadelphia).**

<!-- source: ~/musa-drive/processed/5500/lots_compare_pilot.json -->
- Lot by lot: 25,367 of the 26,269 pilot lots match a new lot (same parcel, area within 20%). 96% are single-family detached. The raster said a 600 sq ft box fits on 48.6% of them, the vector test on 39.5%. They agree on 79.2%. 14.9% are "yes" in the old test and "no" in the new one, 5.9% the other way
- By tract (385 tracts): the old counts and the new counts of lots with room correlate 0.72, but the new count is lower by 26 lots per tract on average. The old estimate sums to 45,469 lots with room. The new one finds 35,318 among all 1 to 4 unit lots, 14,435 of them single-family
- The shares do not correlate at all (0.03 across 303 tracts with single-family lots). The old share is the same 0.72 almost everywhere (standard deviation 0.005), the new share runs from 0 to 1 (standard deviation 0.32, mean 0.37)
- Why they differ:
  - The old estimate used one fit rate per area type, so it could not tell one Philadelphia tract from another. Its counts track the new ones only because both grow with the number of homes
  - It counted ACS single-family detached homes (63,206 in these tracts). The parcel data calls only 26,949 lots single-family detached. The new count covers every 1 to 4 unit lot
  - The tests differ. The raster test looked for open land in a land cover image. The vector test uses lot lines, setbacks, 10 ft from the house and 5 ft from garages
  - The urban rate (0.72) was higher than the raster's own answer on the matched Philadelphia pilot lots (48.6%)

![Old pilot vs new lot results](figures/05_lots_old_vs_new.png)

**Modelled (every other tract).**

<!-- source: ~/musa-drive/processed/5500/room_cross_city.csv, room_block_cv.csv, room_summary.json -->
Share of lots with room for 600 sq ft, predicted for a city the model never saw:

| Held-out city | Model | R2 | MAE | Pooled share, true | Pooled share, predicted |
|---|---|---|---|---|---|
| Philadelphia | lot-weighted mean | -6.43 | 0.378 | 0.077 | 0.464 |
| Philadelphia | old pilot rate | -18.42 | 0.625 | 0.077 | 0.719 |
| Philadelphia | ridge | 0.480 | 0.068 | 0.077 | 0.049 |
| Philadelphia | gradient boosting | 0.017 | 0.119 | 0.077 | 0.152 |
| Pittsburgh | lot-weighted mean | -2.63 | 0.356 | 0.464 | 0.077 |
| Pittsburgh | old pilot rate | -1.76 | 0.305 | 0.464 | 0.719 |
| Pittsburgh | ridge | 0.472 | 0.127 | 0.464 | 0.496 |
| Pittsburgh | gradient boosting | 0.386 | 0.139 | 0.464 | 0.408 |

- Ridge is used. Trained on Pittsburgh alone it gets Philadelphia's overall share about right (4.9% vs 7.7%), and the other way round (49.6% vs 46.4%). Gradient boosting does worse across cities
- Within the cities, 2 km block cross-validation gives ridge R2 0.762 (MAE 0.076) and gradient boosting 0.751 (0.070). The cross-city numbers are the honest ones for the rest of the state
- The old pilot rate (0.72) is far off in both cities
- What drives it: the share of detached single-family homes raises room, the share of attached homes and housing density lower it
- 90% band: plus or minus 0.218 from the cross-city errors, doubled to 0.436 where a tract is outside the two cities' range

Statewide estimate of 1 to 4 unit lots with room for a 600 sq ft unit:

<!-- source: ~/musa-drive/processed/5500/room_summary.json -->
| | Low | Mid | High |
|---|---|---|---|
| All PA (4,482,651 small-building lots) | 1,504,476 | 2,890,096 | 3,556,745 |
| Of which measured (513 city tracts) | 77,993 | 77,993 | 77,993 |
| Old pilot estimate, for comparison | | 2,586,637 | |

| Old area type (modelled tracts) | Tracts | Outside training range | Share with room, low | Mid | High |
|---|---|---|---|---|---|
| Urban | 1,804 | 789 | 0.28 | 0.60 | 0.83 |
| Suburban | 491 | 457 | 0.50 | 0.93 | 0.99 |
| Rural | 637 | 534 | 0.46 | 0.87 | 0.96 |

- **Measured:** the 513 tracts in Philadelphia and Pittsburgh. **Modelled:** the other 2,932 tracts
- 1,780 of the 2,932 modelled tracts (61%) are outside the range of the two cities, almost all suburban and rural ones. Two cities are a thin basis for the state. The model has never seen a rural lot, so the suburban and rural shares are an extrapolation from city neighborhoods with many detached homes. 459 modelled tracts hit the ceiling of 1.0
- The lot count outside the cities is an ACS building count, not a parcel count. In the two cities it runs 9 to 13% above the real count (median tract)

Terrain. The room model does not screen out flood zones or steep lots. The lot build flags them, so the two measured cities show how much it matters:

<!-- source: ~/musa-drive/processed/5500/room_terrain_check.json (lot_rollup.terrain_check) -->
| City | Lots with room | Flood | Steep slope | Landslide | Any flag | Share of lots with room flagged | Share of all lots with room and no flag |
|---|---|---|---|---|---|---|---|
| Philadelphia | 35,318 | 262 | 6,568 | 0 | 6,821 | 19.3% | 6.2% (vs 7.7%) |
| Pittsburgh | 42,675 | 144 | 14,564 | 5,843 | 16,254 | 38.1% | 28.7% (vs 46.3%) |

- Flood means at least 10% of the lot is in the FEMA 1% flood zone. Steep slope and landslide mean at least 25% of the lot. A flag does not bar a unit, but it makes one harder and costlier to build
- So the statewide room estimate is likely too high, by about a fifth in flat places and more in hilly ones. It matters little for the ADU totals, because the cap at lots with room does not bind and the lots index is relative to the state average

![Room model](figures/05_room_model.png)

**Legal classes from the town rule files.**

<!-- source: data/processed/town_legal_class.csv, ~/musa-drive/processed/5500/legal_class_coverage.csv. People = ACS 2020-24, split to towns -->
| Legal class | County subdivisions | Of which drafted | People | Share of PA | People in drafted towns |
|---|---|---|---|---|---|
| Unknown (no rule file) | 2,347 | | 6,438,167 | 49.5% | |
| None (no ADU text, or a ban) | 94 | 20 | 1,945,741 | 14.9% | 404,070 |
| Conversion only (Philadelphia and others) | 5 | 1 | 1,699,348 | 13.1% | 20,621 |
| Family only | 75 | 38 | 1,502,104 | 11.5% | 773,675 |
| By right | 33 | 13 | 1,156,451 | 8.9% | 341,708 |
| Discretionary | 18 | 6 | 276,829 | 2.1% | 77,462 |

- Nov 29 rerun. The rule files cover 6,580,473 people, 50.5% of PA, in 225 county subdivisions
- Drafted files hold 1,617,535 people. Their class may still change

Local rules beyond the class. Of the 128 rule files that allow some kind of ADU, 117 (91%) also ask for at least one of these: owner occupancy (50), family members only (74), or at least one more parking space (79). Of the 32 that allow ADUs by right, 22 do. The forecast gives every by-right town the full rate, so "today" is a little high. A rule like HB 2186 bars all three. SB 1346 bars owner occupancy and parking rules. Private deed limits and HOA rules are not in any data here, and no bill overrides them

## Conclusion

- Demand: job growth slowed after 2019 across most of PA. Real rent growth slowed too. Most single-tract changes are inside the ACS margin of error, so tract stories need care
- Groups: tracts do not fall into natural clusters. Seven stable K-means groups summarize the spread. One (478 tracts) saw real rents rise fast in the latest five years
- Payoff: a new 600 sq ft 1-bedroom unit pays for itself at $250 / sq ft and 6.53% in about 10% of tracts (356), mostly around Philadelphia. With rent moved by its margin of error the count runs from 171 to 689. With realistic financing (35% running costs, 7.18%) it halves to 173. A 10% change in cost or in rent moves the result by the same amount. Cost is the least certain input, so it moves the answer most in the tests here
- Why not today: in Philadelphia the law is the binding limit. In Pittsburgh every lot has a legal path and the yard is the limit. 17 of the 36 largest other towns have no ADU text
- Room: measured lot by lot, 7.7% of Philadelphia lots and 46.4% of Pittsburgh lots have room for a 600 sq ft unit under state-reform setbacks. Elsewhere the model gives about 2.9 million lots with room (1.5 to 3.6 million), and most of that is extrapolation beyond the two cities. In the two cities 19% and 38% of lots with room are on flood, steep or landslide land, so the estimate is likely high
- Forecast: survey-based housing growth is only modestly predictable (R2 about 0.2 over ten years, about 0.02 over five, because the five-year target is mostly a Census correction). Building permits are predictable: the permit model explains 49% of where towns built in 2020-24 (past permits alone 44%). Under a statewide by-right rule like HB 2186 the forecast gives about 4,200 ADUs by 2031 (1,900 to 8,800), with a sourced permit rate and a slow start. Under today's rules, about 840 (316 to 2,257), and that number rests on a default for the 49% of people in towns whose code has not been read. The totals are mostly set by the settings (1,099 to 8,810 for the HB 2186 mid across the settings tested). The permit model decides where the ADUs go

## Limits

- ACS tract data is noisy, and the 2020-24 ACS uses a new population base. The population speed-up is partly an artifact
- The 2010 to 2020 crosswalk uses land area, not where people live
- The payoff test is a screen. It uses one cost per sq ft and one share for running costs. The lot-level money model in the tool itemizes cost, rent, taxes and financing
- Tract rent has a margin of error (median 14%). The yes count runs from 171 to 689 within it
- Rent is ACS 2020-24 in 2024 dollars, while costs are 2026 prices. Gross rent includes utilities the tenant pays
- The 30-year purchase rate is lower than the home equity rates most owners would pay (Freddie Mac 7.21% in the week of Nov 25, 2026. Home equity loans about 8.75%, Bankrate, Nov 2026)
- ACS gross rent is top-coded at $3,501, so the richest tracts tie
- The forecast factors (payoff weights, rule factors, demand range, ramp) are judgment calls. They are in `shared/assumptions.json` under `tract.forecast`. The permit rate now has sources (Pew, California HCD, Massachusetts), but they are big cities and other states, not Pennsylvania. These settings set most of the size of the totals
- The forecast's legal classes come from 225 county subdivisions with rule files (Nov 29 rerun), 78 of them drafted. The website map's ADU Rules layer uses the Nov 16 statewide list. Pittsburgh counts as by right today, though a detached unit there needs an Administrator's Exception. 49% of people live in towns that count as "unknown". Reading more town codes would change the "today" numbers the most
- Lots with room are measured only in Philadelphia and Pittsburgh. Everywhere else they come from a model trained on those two cities, and 61% of the other tracts are outside their range. The forecast uses the mid room estimate. The room range is not carried into the ADU totals

What the numbers do not model, and what each check found:

- Sewer and septic. There is no statewide sewer map. Rural Census blocks stand in for septic (24% of PA homes). Adding an $18,000 septic upgrade there takes the yes count from 356 to 346. The forecast does not cut ADUs where a septic system cannot take a second unit, and no study gives that share
- Build cost by place. One cost is used statewide. Philadelphia's area cost factor (7.3% higher) takes 28 tracts off. No factor is found for rural counties, which may be cheaper
- Financing. Every owner is assumed to borrow the full cost at the 2026 average rate. Realistic financing halves the yes count (173). Owners who cannot borrow are not in the test
- Family use. The test counts rent only. Family use (16% to 29% of ADUs in California surveys) is kept in only through the 0.2 weight for tracts that fail
- Local rules beyond zoning. 117 of the 128 rule files that allow some ADU add owner occupancy, family-only or parking rules. A rule like HB 2186 bars them. Deed limits and HOA rules are not in the data
- Terrain. The room model keeps flood zones and steep lots. In the two cities 19% and 38% of lots with room carry a flag
- Timing. A new rule now ramps up (2.9 full-pace years out of 5). The ramp comes from California and Seattle, and neither bill is law, so a 2027 start is itself a scenario. Pittsburgh became by right in Oct 2026 but is counted at full pace
