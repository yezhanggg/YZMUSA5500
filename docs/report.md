---
title: "MUSA 5500 Report"
---

Ye Zhang. MUSA 5500 Geospatial Data Science in Python, Fall 2026. Website: https://musa5500.vercel.app/. Code: https://github.com/yezhanggg/YZMUSA5500

## Introduction

A state bill, HB 2186, would have allowed a backyard home (an accessory dwelling unit, or ADU) on every home lot in Pennsylvania. SB 1346 would have done the same outside Philadelphia and Pittsburgh. HB 2186 passed the House 139 to 62 on June 1, 2026. The Senate never voted on it. It is not law. SB 1346 cleared a Senate committee 10 to 1 on July 12, 2026 and was laid on the table on Nov 17, 2026. It is not law. So the scenarios here are a statewide by-right rule like HB 2186, and one like SB 1346. And legal does not mean built. Philadelphia has allowed ADUs in parts of the city since 2012, and only about 10 have been built legally. ADUs get built where people want to live, where the rent covers the cost, and where the yard has room.

This project asks four questions about the whole state, by 2020 census tract (3,445 tracts) and by town (2,572 county subdivisions):

1. Where are people, homes, jobs and rents growing?
2. Did that change after 2019?
3. Where would a new ADU pay for itself?
4. How many ADUs could be built by 2031, under today's rules and under the state bills?

The results feed a public map and a lot tool for homeowners and planners (https://pa-adu.vercel.app). The lot side, which measures room on each lot, is the MUSA 6950 half of the project.

## Data

All data is free and public, and one script (`get_data.py`) downloads it:

- ACS 5-year (2010-14, 2015-19, 2020-24) and the 2010 and 2020 decennial counts, through the Census API
- LEHD LODES jobs (2010 to 2024), the Census Building Permits Survey, IRS county migration and the Freddie Mac mortgage rate, by scripted download
- Annual NLCD land cover rasters (2010, 2019, 2025) and the OpenStreetMap street network through OSMnx
- HUD Small Area Fair Market Rents, Census TIGER boundaries and a 2010 to 2020 block crosswalk
- Town zoning codes, read by hand into rule files, and the lot records of Philadelphia and Pittsburgh from the 6950 half

## Methods

The four notebooks run in order. The logic of each step is a tested Python module in `pipeline/tract/`.

1. **Trends.** Every source is put on 2020 tracts with the block crosswalk. Dollars are in 2024 terms (CPI-U). Growth is compared before and after 2019 (ACS 2010-14 to 2015-19 against 2015-19 to 2020-24, jobs 2010 to 2019 against 2019 to 2024). Each tract change is checked against its 90% margin of error.
2. **Trend groups.** Six yearly growth rates are standardized and clustered. k from 2 to 10 is scored by silhouette, Davies-Bouldin, the gap statistic and stability across seeds and subsamples (adjusted Rand index). K-means is compared with a Gaussian mixture and Ward clustering.
3. **Land and job access.** Zonal statistics on the NLCD rasters give the developed share of each tract. OSMnx builds the street networks of three metros (Harrisburg, Philadelphia and Pittsburgh, 924 tracts) and counts the jobs within 30 minutes by car. Job access is context. No model uses it.
4. **Payoff.** A 600 sq ft 1-bedroom unit costs $175, $250 or $300 per sq ft plus 15% soft costs, all borrowed for 30 years at 6.53% (the 2026 average). After 30% of rent goes to vacancy, repairs, tax and insurance, the tract's 1-bedroom rent must cover the payment. Extra checks add what this leaves out one at a time: Philadelphia's higher build cost, a septic upgrade where homes are outside Census urban blocks (a stand-in for no public sewer), and realistic financing.
5. **Forecast.** A first model predicts housing growth from 2010 to 2020 by tract from 2010 features only. A baseline, ridge, random forest and gradient boosting are compared with counties held out and with 40 km grid blocks held out, plus a five-year backtest and 90% conformal intervals. A second model predicts building permits per 1,000 homes over the next five years. Its 30 trials (6 variable sets times 5 models) are picked on 2015-19 with whole counties held out, then tested once on 2020-24. ADUs by 2031 spread a statewide ADU permit rate by the permit model's predicted new homes, scaled by payoff, lots with room and the town's rule. The permit rate is 26 per 100,000 people a year at full pace (12 to 53). That is Pew's 2025 rate for big cities with permissive ADU rules outside California, and the high end is California statewide five years after its law. What a bill adds starts slowly, as in California and Seattle: 25% of the full pace in 2027, rising to 85% in 2031.

## Results

**Growth slowed after 2019.** Statewide, job growth fell from 0.95% a year to 0.31%. Real rent growth fell from 0.76% to 0.41%. Housing held near 0.4% a year. Population seems to speed up (0.05% to 0.35%), but part of that comes from the new population base of the 2020-24 ACS. Most single-tract changes are not real signal: about 69% to 85% of them are inside their margin of error. Statewide sums and group medians are firm. One tract alone is not.

![Change in growth, jobs and population](figures/01_trend_change_map.png)

**No natural clusters.** Silhouette stays between 0.11 and 0.14 for every k, and the three methods split the tracts very differently (ARI 0.16 to 0.24). K-means with k = 7 is the stable choice (ARI 0.95 across seeds). The groups summarize a smooth spread of growth paths. They are a description, not a finding. One group stands out for ADUs: 478 tracts where real rent fell before 2019 and then rose 4.8% a year.

**An ADU pays in about one tract in ten.** At $250 per sq ft the unit needs $1,562 a month in rent. 356 tracts (10.3%, home to 11.6% of people) pass. Another 26% might. Most passing tracts are in and around Philadelphia: Montgomery has the most (76), then Philadelphia (73) and Chester (67). Tract rent has a margin of error (median about 14%). With rent cut by its margin, 171 tracts still pass. With rent raised by it, up to 689 pass. A 10% change in cost or in rent moves the result by the same amount. Cost is the least certain input, so it moves the answer most in the tests here. At $175 per sq ft the share is 36%. At the run's latest weekly rate of 7.18% it falls to 7.3%. Three things to keep in mind: rent is ACS 2020-24 in 2024 dollars while costs are 2026 prices, gross rent includes utilities the tenant pays, and the 30-year purchase rate is lower than the home equity rates most owners would pay (Freddie Mac 7.21% in the week of Nov 25, 2026, home equity loans about 8.75%, Bankrate, Nov 2026). At 8.75% only 118 tracts pass. With realistic financing (35% of rent to running costs, as lenders count it, at 7.18%) the count halves to 173. Philadelphia's build cost, 7.3% above the rest of the state, takes off 28 tracts. A septic upgrade where homes are off public sewer takes off 10.

![Where a new ADU pays off](figures/04_payoff_map.png)

**Housing growth is only a little predictable.** With counties held out, gradient boosting has about 14% lower error (MAE) than a constant guess (0.092 against 0.107 log points). Its R2 is 0.20, against about 0 for the constant guess. It was picked over the random forest named in the proposal. Tuning both with GridSearchCV changed the error by less than 0.001. Five years ahead the backtest explains only about 2% of the spread. The reason is the target: 89% of the variance of the ACS change from 2015-19 to 2020-24 is the Census correcting its estimates to the 2020 count, not new homes.

**Building permits are predictable.** Permits are real counts. The permit model, picked on the training years only, explains 49% of the spread across 1,784 towns in the forward test (2020-24, Spearman 0.70). The old variables reach 34%. Last period's permits alone reach 44%, so most of the skill is past permits: places that built keep building. The score holds across seeds, without the 2021 spike (47%), on 2021-25 (45%) and in a town bootstrap (44% to 52%). It predicts about 31,500 new homes a year for 2025-29, against 30,400 in 2020-24.

![Predicted new homes, 2025-29](figures/04_permit_map.png)

**Why so few get built today.** The limit differs by place. In Philadelphia the law is the limit: only 1.2% of lots have any legal ADU path, and none can add a new detached unit, even though 73 of its tracts pass the payoff test. In Pittsburgh every lot has a legal path since Oct 2026, and the yard is the limit. A detached unit of any size fits by some legal path on 66% of lots. A 600 sq ft unit has room on 41% of lots under today's setbacks and 46% under the state bill's (the room model's measure). A detached unit there still needs an Administrator's Exception, but the "today" forecast counts Pittsburgh as by right, because internal and attached units are by right. Of the 36 largest other towns, 17 have no ADU text in their code and Reading bans them.

**ADUs by 2031.** The permit model decides where ADUs go. Under today's rules the forecast gives about 840 ADUs from 2027 to 2031 (316 to 2,257). Under a statewide by-right rule like HB 2186 it gives about 4,200 (1,900 to 8,800), about 840 a year, or 2.8% of the homes Pennsylvania permits each year now. That is about 5 times today. A rule like SB 1346 gives almost the same total, because it reaches every town but the two cities. The first run gave about 13,500, but its permit rate used Pew's big-city figures for the whole state and had no slow start. How many still rests on stated settings. The ADU permit rate alone moves the HB 2186 mid from 1,944 to 8,588. Without the slow start it would be 6,653. Tracts that fail the payoff test still give 26% of it. Spreading by people instead of the permit model would give 3,817. The gap between today and the bill comes mostly from the 0.05 factor given to towns with no rule file (49% of people) and to discretionary, family-only and conversion-only towns (27%). Across all the settings tested the HB 2186 mid runs from 1,099 to 8,810. So the analysis mainly decides where the ADUs go, not how many. The town rules are the rule files in `shared/rules` at the Nov 29 rerun (225 county subdivisions). Of the 128 that allow some ADU, 117 also ask for owner occupancy, family members only or a parking space, which a rule like HB 2186 would bar. Pennsylvania has no ADU permit series, so the totals cannot be tested against real counts.

![ADUs by 2031 under HB 2186](figures/04_forecast_map.png)

## Conclusion

Demand for new homes in Pennsylvania grew more slowly after 2019, and most tract-level changes are too noisy to read alone. A small backyard unit pays for itself in about one tract in ten, mostly around Philadelphia (171 to 689 tracts with rent moved by its margin of error). A 10% change in cost or in rent moves the result by the same amount. Cost is the least certain input, so it moves the answer most in the tests here. Survey-based housing growth cannot be forecast well, but building permits can: a model picked on past years explains about half of where towns built next. A statewide by-right rule would open many more lots. Under the stated assumptions it gives about five times today's number of ADUs by 2031, about 4,200, yet the total stays small next to all new housing because most places fail the payoff test and a new rule starts slowly. The size of that total rests on owner assumptions. Where the ADUs go rests on the analysis.

Three things would change the answer the most. Lower build costs would help the most, since cost is the least certain input. Reading more town codes matters too: 49% of people live in towns whose code was not read in this run, so "today" rests on a default. And measuring lots with room beyond the two cities would replace an extrapolation (61% of other tracts are outside the range of the training cities).

**Limits.** ACS tract data is noisy and the 2020-24 base changed. The crosswalk splits by land area. The payoff test is a screen with one cost and one running cost share. Rent is in 2024 dollars against 2026 costs, gross rent includes tenant utilities, and the purchase rate is below home equity rates. Permits are by town, so tracts in one town share a target, and permits count all new homes, not ADUs. The forecast factors are judgment calls, written down in `shared/assumptions.json`. Job access covers three metros (924 tracts), so it is not in the model. The permit rate and the ramp come from big cities and other states, not Pennsylvania. Not modelled: which septic systems can take a second unit, cheaper rural building, owners who cannot borrow, family use beyond the 0.2 weight, deed and HOA limits, and terrain. In the two measured cities 19% and 38% of lots with room sit on flood, steep or landslide land, so lots with room are likely overstated.

The website map is interactive: hover any area, play the towns year by year from 2010 to 2025, switch between today's rules and HB 2186, and sort or download the town and county table. The notebooks carry interactive charts and maps too. Full tables and figures are in [docs/results.md](https://github.com/yezhanggg/YZMUSA5500/blob/main/docs/results.md) and every step can be rerun from the [notebooks](https://musa5500.vercel.app/#/notebooks).
