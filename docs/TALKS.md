# Talk notes: MUSA 5500

Speaking notes for the MUSA 5500 talk (Fri Dec 4, 2026, in class. The report is due Mon Dec 8, 2026 at 11:59 PM). They are notes, not slides. Each number has its source file in a comment. Moved here from the Backyard Homes PA repository on Nov 22, 2026.

**Reminder, Tue Dec 1, 2026:** confirm on palegis.us that neither bill was enacted before the session ended Nov 30. The notes say: HB 2186 passed the House 139 to 62 on June 1, 2026. The Senate never voted on it. It is not law. SB 1346 cleared a Senate committee 10 to 1 on July 12, 2026 and was laid on the table on Nov 17, 2026. It is not law. The scenarios are "a statewide by-right rule like HB 2186" and "like SB 1346".

Say once: not legal advice, not a zoning determination.

---

## MUSA 5500: geospatial data science in Python (about 10 minutes)

### 1. The question (1 min)

- Where in Pennsylvania is there demand for backyard homes, where would one pay off, and what stops them today?
- Unit: 3,445 census tracts (2020), towns and counties. Lot-level answers in six lot places (625,687 lots). The tract analysis measured lots in Philadelphia and Pittsburgh only.

### 2. Data sources (1 min)

<!-- source: docs/data.md -->

- Census: ACS 5-year (rent, rent by bedrooms, units in structure), decennial housing units, population estimates, TIGER tracts.
- LEHD LODES jobs, the Census building permits survey, IRS migration, Freddie Mac mortgage rates, Annual NLCD land cover, OpenStreetMap streets via OSMnx.
- HUD Small Area Fair Market Rents by ZIP.
- The town rule files and the lot records from the lot tool. The tract analysis was rerun on Nov 29 with every rule file then in the repository (225 county subdivisions, see section 8).
- Figure: `docs/figures/01_moe.png` (margins of error).

### 3. The payoff test (1.5 min)

<!-- source: ~/musa-drive/processed/5500/payoff_summary.json, payoff_bases.csv -->

- A 600 sq ft 1-bedroom unit. Mid build cost $172,500, borrowed over 30 years at 6.53 %. It pays when the tract's 1-bedroom rent, less running costs, covers the payment.
- **10.3 %** of tracts pay off (356 of 3,445). 26.0 % are close. 63.6 % do not.
- **Why 10.3 % replaced 20 %.** The first draft used the median rent of all units (20.3 %). A backyard unit rents like a 1-bedroom, which is lower. Using HUD Small Area FMR instead gives 16.5 %. At the latest weekly rate (7.18 %) it drops to 7.3 %.
- A 10% change in cost or in rent moves the result by the same amount. Cost is the least certain input, so it moves the answer most in the tests here.
- Rent has a margin of error (median 14 %). With rent cut by it, 171 tracts still pass. With rent raised by it, up to 689 pass.
- Figures: `04_payoff_map.png`, `04_payoff_sensitivity.png`.

### 4. Clustering, stated as descriptive (1 min)

<!-- source: ~/musa-drive/processed/5500/groups_summary.json, groups_methods.csv -->

- Six growth rates (jobs, people, real rent, before and after 2019). k from 2 to 10, three methods.
- K-means with k = 7, silhouette 0.136. Stable across seeds (ARI 0.95) and subsamples (0.91), but the methods disagree with each other (ARI 0.24 against GMM, 0.20 against Ward, 0.16 between GMM and Ward).
- Say it: the tracts do not fall into natural clusters. The groups describe the spread. They are not a discovery.
- Figures: `02_k_metrics.png`, `02_groups_map.png`.

### 5. Model validation, including the weak backtest (1.5 min)

<!-- source: ~/musa-drive/processed/5500/forecast_cv.csv, forecast_backtest.csv, forecast_conformal.csv -->

- Target: housing growth per tract. Gradient boosting, chosen by lowest error with whole counties held out.
- With whole counties held out, about 14 % lower error (MAE) than a constant guess (0.092 against 0.107).
- County-held-out R2 0.202 (fold mean 0.256). The median baseline scores about 0.
- Temporal backtest (train 2014 to 2019, test 2019 to 2024): R2 0.021 for gradient boosting. Last period's rate scores -0.086. Five-year ACS changes per tract are mostly noise.
- Conformal 90 % intervals cover 85 % to 95 % of tracts by held-out county.
- So the model ranks places a little. It does not predict a tract's growth well.
- **Update, Dec 3, after the talk.** Why the backtest failed: 89 % of the variance of the ACS change from 2015-19 to 2020-24 is the Census correcting its estimates to the 2020 count. A new building permit model (`permit_model.py`) predicts permits per 1,000 homes, which are real counts. 30 trials, picked on 2015-19 with whole counties held out, tested once on 2020-24: town R2 0.49, Spearman 0.70. Past permits alone: 0.44. It now decides where ADUs go.
- Figures: `04_model_compare.png`, `04_backtest.png`, `04_importance_pdp.png`.

### 6. Measured room in two cities against the old estimate (1.5 min)

<!-- source: data/processed/lots_city_v2.csv, ~/musa-drive/processed/5500/room_cross_city.csv, lots_compare_pilot.json -->

- The lot tool measured every 1 to 4 unit lot. Share with room for a 600 sq ft unit under state-reform setbacks:
  - Philadelphia: 7.7 % (35,318 of 459,998)
  - Pittsburgh: 46.4 % (42,675 of 92,081)
- The old estimate used one pilot rate, 0.719, for nearly every tract. It is far off in both cities.
- In the matched Philadelphia pilot lots the old raster test said 48.6 % fit and the vector test says 39.5 %. They agree on 79.2 % of lots. By tract the shares do not correlate (0.03).
- Figure: `05_lots_old_vs_new.png`.

### 7. The statewide estimate with its range (1 min)

<!-- source: ~/musa-drive/processed/5500/room_summary.json, room_cross_city.csv -->

- A ridge model, trained on one city and tested on the other: R2 0.486 on Philadelphia and 0.458 on Pittsburgh.
- Statewide lots with room for 600 sq ft: about **2.88 million**, range 1.49 to 3.55 million. The old estimate was 2.59 million.
- 1,780 of the 2,932 modelled tracts are outside the range of the two cities. The suburban and rural numbers are an extrapolation.
- Figure: `05_room_model.png`.

### 8. Legal classes from the town files (1 min)

<!-- source: ~/musa-drive/processed/5500/legal_class_coverage.csv (Nov 29 rerun), shared/rules/towns_index.json and the town files (Nov 16), web/public/data/pa_places_meta.json (built 2026-11-16) -->

- Now (Nov 16): 155 towns beyond the two cities have rule files. With the two cities, 101 are verified by an independent second reading and 56 stay first readings. 60 of the 155 town codes have no ADU text at all. Reading bans ADUs.
- 46.0 % of Pennsylvanians live in a place with a rule file (35.1 % verified, 10.9 % drafted).
- The answer ladder gives every one of the 2,572 places one answer and says how good the evidence is: rule file, a dated agency report or no zoning on record, a search of public zoning text, or the statewide baseline. A status is known for 52 % of people.
- The tract numbers below come from the Nov 29 rerun with 225 county subdivisions that have a rule file.
- By people, in that run: 49.5 % live in towns with no rule file yet ("unknown"). 14.9 % none, 13.1 % conversion only (Philadelphia and four others), 11.5 % family only, 8.9 % by right, 2.1 % discretionary.
- Why not today: in Philadelphia the law is the limit (1.2 % of lots have any path). In Pittsburgh every lot has a path, and the yard is the limit.

### 9. ADUs by 2031: scenario arithmetic (1 min)

<!-- source: ~/musa-drive/processed/5500/forecast_summary.json totals -->

| Scenario | Low | Mid | High |
|---|---|---|---|
| Today's rules | 316 | 844 | 2,257 |
| Like HB 2186 | 1,914 | 4,213 | 8,814 |
| Like SB 1346 | 1,872 | 4,126 | 8,646 |

(Dec 3 rerun with the building permit model. The talk used 711 and 4,095.)

- This is arithmetic on stated assumptions (payoff, room, legal class, a permit rate and a slow start). It is not a fitted forecast. There is no ADU permit series to fit it to.
- The permit rate: 26 per 100,000 a year at full pace (12 to 53). That is Pew's 2025 rate for permissive big cities outside California. The high end is California statewide five years after its law. The first run used 81, Pew's big-city rate with California, which is too high for a whole state.
- The slow start: what a bill adds counts 25 % of full pace in 2027, up to 85 % in 2031, as in California and Seattle. Without it the bill gives about 6,650 (Dec 3 rerun).
- Say it: the total is mostly set by these settings. The analysis mainly decides where. Across the settings tested the HB 2186 mid runs from about 1,100 to 8,800. Failing tracts give 26 % of it (Dec 3 rerun). The today vs bill gap comes mostly from the 0.05 factor for towns with no rule file (49 % of people) and for family-only, conversion-only and discretionary towns (27 %).
- The range shows the assumptions, not statistical error.
- Figure: `04_forecast_map.png`.

### 10. The interactive pieces (30 s)

- The tool's Projecting mode: tract, town and county maps, payoff controls, the room map (measured tracts solid, modelled lighter, outside the training range hatched).
- The linked tract explorer: `figures/tract_explorer.html` (click counties, brush the scatter).

### 11. Limits (30 s)

- ACS tract data is noisy. Most single-tract changes are inside the margin of error.
- The room model rests on two cities.
- The "today" scenario rests on a default for the 49 % of people in towns whose code has not been read (Nov 29 rerun).
- What the test leaves out, measured: realistic financing halves the payoff count (173). Philadelphia's build cost takes off 28 tracts, septic 10. In the two cities 19 % and 38 % of lots with room are on flood, steep or landslide land.
- Not modelled: which septic systems can take a unit, owners who cannot borrow, deed and HOA limits.

### 12. Likely questions

1. **"Is 10.3 % low because you were strict?"** It uses the mid cost and a 1-bedroom rent, which is what a 600 sq ft unit rents for. With all-unit rent it is 20.3 %. With HUD Small Area FMR it is 16.5 %. The sensitivity figure shows cost moves it most in these tests. A 10 % change in cost or in rent moves it by the same amount.
2. **"Why report a model with R2 0.02 on the backtest?"** Because that is the honest test of predicting forward. Since Dec 3 the answer is better: that target was mostly the Census correcting its estimates to the 2020 count. The building permit model, tested the same honest way, scores R2 0.49 by town (past permits alone 0.44). It decides where the 2031 ADUs go. How many still rests on the stated settings.
3. **"Where does the permit rate come from?"** Pew's 2025 study of big US cities: 26 permits per 100,000 people a year where ADU rules are permissive, outside California. California statewide reached 53 five years after its law. Massachusetts was about 17 in its first by-right year. A whole state, older and slower-growing, should sit at or below the big-city rate.
4. **"How can you give a statewide room number from two cities?"** With a range, and with a warning: 61 % of modelled tracts are outside the cities' range. The measured numbers are the two cities. The rest is a model.

---

## Live demo (about 2 minutes)

1. **Home.** The question and the four numbers: 10.3% of tracts pay off, about 700 ADUs by 2031 today (check what the Home page shows), about 4,100 with a rule like HB 2186, about 2.9 million lots with room.
2. **The map, address search.** Search "1818 E Moyamensing Ave, Philadelphia". The map switches to Pays Off and Details opens: Maybe, close to paying off, allowed with limits in Philadelphia. Open the Pays off row: the rent needed, the most it could cost per sq ft, and the highest loan rate.
3. **Towns by Year.** Pick Towns by Year and press Play: 2010 to 2025, one year a second. Hover a few towns as it plays. Switch to New Homes for permits per 1,000 people. Click a town for its line.
4. **Today against the bill.** Pick ADU Rules and switch Today to HB 2186. Then ADUs by 2031: Today, HB 2186, SB 1346, and Show: Bill Adds. In the table, sort by Bill adds and click Philadelphia. Say again: neither bill is law.
5. **Lots with Room.** The two cities drawn solid (measured), the rest lighter (modelled), hatching outside the training range.
6. **Notebooks & Code.** Open notebook 01 and drag a box on the scatter. Then notebook 04: the model menu and the linked view.

Backup if the network is slow: open the map once before the talk so the tract and town files are cached.
