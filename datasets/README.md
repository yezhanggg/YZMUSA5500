# Datasets

The tables the analysis builds and uses. Every file here comes from free public data. `get_data.py` downloads the raw files, and the notebook turns them into these tables.

The raw downloads (about 4.5 GB: land cover rasters, Census files, OpenStreetMap) are too big for GitHub. They are not in the repo. Run `python get_data.py` to get them again.

One row is one census tract (`GEOID`), unless the file name says town or county.

## `processed/` (inputs built from the raw data)

| File | What it holds |
|---|---|
| `tracts_2020.gpkg` | Tract boundaries, 2020 (3,445 tracts) |
| `towns_2020.gpkg` | Town (municipality) boundaries, 2020 |
| `counties_2020.gpkg` | County boundaries, 2020 |
| `acs_tract.csv` | People, homes, rent, home value and income (Census API, ACS 5-year) |
| `acs_moe_tract.csv` | Margins of error for the ACS numbers |
| `tract_panel.csv` | ACS numbers for every year, one wide row per tract |
| `decennial_units_tract.csv` | Homes per tract in each decennial census |
| `jobs_tract.csv` | Jobs and workers per tract (LEHD LODES) |
| `permits_county.csv` | New homes permitted per county and year (Census building permits) |
| `permits_town.csv` | New homes permitted per town and year |
| `pop_town.csv` | People per town and year |
| `migration_county.csv` | People moving in and out of each county (IRS migration) |
| `mortgage_rate_year.csv` | 30-year mortgage rate per year (Freddie Mac) |
| `rent_bedrooms_tract.csv` | Rent by number of bedrooms |
| `urban_tract.csv` | Share of homes in urban blocks |
| `tract_town_xwalk.csv` | Which town each tract falls in, weighted by homes and people |
| `access_tract.csv` | Developed land 2010, 2019, 2025 (NLCD rasters) and jobs within 30 minutes (OSMnx) |
| `trends_tract.csv` | Growth before and after 2019, with margin of error checks and trend group |
| `town_legal_class.csv` | ADU rules in each town, read from the town codes |
| `lots_pilot.csv` | Lots in the pilot areas and whether a 600 sq ft unit fits |
| `sheds.csv` | Sheds and garages on pilot lots |
| `lots_tract.csv`, `lots_tract_v2.csv`, `lots_city_v2.csv`, `lots_county_v2.csv` | Lots with room, added up by tract, city and county |
| `room_tract.csv` | Estimated lots with room in every tract |
| `payoff_tract.csv` | Does a new ADU pay for itself here? Rent against monthly cost |
| `forecast_tract_inputs.csv` | Inputs to the ADUs by 2031 forecast |
| `permit_forecast_tract.csv` | Building permit model: predicted new homes a year per 1,000 homes, 2025-29, with a range |
| `forecast_town.csv` | ADUs by 2031 per town, low, middle and high |
| `county_rollup.csv` | County totals the website shows |
| `places/pa_places.csv` | ADU rule status for every town, with how sure it is |

## `processed/5500/` (results)

Summary tables and model checks from the notebook. For example `payoff_summary.json`, `payoff_sensitivity.csv`, `groups_k_metrics.csv`, `forecast_cv.csv`, `forecast_totals.csv` and `forecast_importance.csv`. The building permit model writes `permit_model_trials.csv` (all 30 trials), `permit_model_robust.csv`, `permit_model_importance.csv` and `permit_model_summary.json`.

## How to rebuild them

These are copies of what the notebook writes. To make them again from scratch, run `python get_data.py`, then run `notebooks/adu_analysis.ipynb` top to bottom. The notebook writes to `data/processed/`.
