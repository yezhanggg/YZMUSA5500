# Housing Demand and ADU Potential Across Pennsylvania

Ye Zhang. MUSA 5500 Geospatial Data Science in Python, Fall 2026.

## Where to look

| What | Where |
|---|---|
| **Website** | https://yezhanggg.github.io/YZMUSA5500/ (GitHub Pages). Copy on Vercel: https://musa5500.vercel.app/ |
| **Notebook** (the whole analysis) | [`notebooks/adu_analysis.ipynb`](notebooks/adu_analysis.ipynb). The same notebook in four parts: [`01_trends`](notebooks/01_trends.ipynb), [`02_groups`](notebooks/02_groups.ipynb), [`03_land_access`](notebooks/03_land_access.ipynb), [`04_payoff_forecast`](notebooks/04_payoff_forecast.ipynb) |
| **Data collection code** | [`get_data.py`](get_data.py) downloads every source (Census API, LODES, permits, IRS, Freddie Mac, NLCD land cover, OpenStreetMap). [`shared/get_boundaries.py`](shared/get_boundaries.py) gets the tract, town and county boundaries |
| **Analysis code** | [`pipeline/`](pipeline) (the Python modules the notebook calls) and [`shared/`](shared) (costs, rates and town rule files) |
| **Datasets** | [`datasets/`](datasets). The tables the analysis builds and its results, with a list of every file |
| **Figures** | [`docs/figures/`](docs/figures) |
| **Website code** | [`web/`](web) (React + Vite) |
| **Tests** | [`tests/`](tests) (pytest) |

The website has four pages, linked from the menu at the top. **Home** is the start page. **Slides** has the bill and the method. **Tool** is the interactive map. **Code** shows the analysis notebook with each code cell and its outputs (tables, figures, Altair charts, folium maps). Quarto renders it (`web/render_notebooks.py`).

## What this project is

A state bill, HB 2186, would have allowed a backyard home (an accessory dwelling unit, or ADU) on every home lot in Pennsylvania. It is not law. Legal does not mean built. This project asks where ADUs would actually make sense, across all 3,445 census tracts in the state:

1. Where are people, homes, jobs and rents growing?
2. Did that change after 2019?
3. Where would a new ADU pay for itself?
4. How many ADUs could be built by 2031, under today's rules and under the state bills?

The results feed an interactive map on the website and a lot-level tool for homeowners (https://pa-adu.vercel.app, the MUSA 6950 half).

What you can do on the website map:

- Pick a layer, in three groups. Can an ADU work here: **Pays Off** (the first layer), **ADU Rules** and **Lots with Room**. Growth before and after 2019: **Jobs** (its switch shows the job growth shift, after 2019 against before), **People**, **Homes**, **Rent** and **Towns by Year**. By 2031: **ADUs by 2031**. The trend groups and the tracts over time are not map layers. They stay in the notebook.
- Hover any tract, town or county for its numbers. Click it for the details.
- Map any layer by tract, town or county: the Boundaries switches set the level (tract numbers are added up by town or county, weighted by people). "Pennsylvania Only" hides the map outside the state.
- Play the towns year by year, 2010 to 2025 (people and new homes permitted), in Towns by Year.
- Switch between today's rules and a statewide rule like HB 2186 (ADU Rules and ADUs by 2031), and map what the bill adds.
- Sort, search and download (CSV) every town and county by ADUs by 2031.
- Search an address and see if a unit pays off there, with the rent, build cost and loan rate it needs.
- Ask a question in plain words (bottom left), like "Which counties gain the most ADUs under HB 2186?" or "Does an ADU pay off here?". It answers only from the map's own data through seven tools (area facts, town rules, the payoff test, rankings, state totals, the methods write-up and map moves), and it can move the map. It is built the same way as the lot tool's assistant: the key stays on the server (`web/api/agent.ts`), and the tools run in the page (`web/src/agent/`).

The notebook pages are interactive too: Altair charts with menus and brushing, and folium maps.

## Main findings

- **Growth slowed after 2019.** Job growth fell from 0.95% a year to 0.31%. Most single-tract changes sit inside their margin of error.
- **An ADU pays off in about one tract in ten** (356 tracts, 10.3%), mostly in and around Philadelphia. With rent moved by its margin of error the count runs from 171 to 689. A 10% change in cost or in rent moves the result by the same amount. Cost is the least certain input, so it moves the answer most in the tests here.
- **Housing growth is only a little predictable.** Gradient boosting has about 14% lower error (MAE) than a constant guess with counties held out. Its R2 is 0.20.
- **With realistic financing it halves.** At 35% running costs and 7.18%, 173 tracts pass. Philadelphia's higher build cost takes off 28 more and septic costs 10.
- **ADUs by 2031:** about 700 under today's rules, about 4,100 under a statewide by-right rule like HB 2186, about 6 times as many. The permit rate comes from Pew and California (26 per 100,000 a year at full pace), and a new rule starts slowly. These totals are scenario arithmetic. The settings set most of their size (across the settings tested, 1,100 to 8,600 for the HB 2186 case). The analysis mainly decides where the ADUs go.

HB 2186 passed the House 139 to 62 on June 1, 2026. The Senate never voted on it. It is not law. SB 1346 cleared a Senate committee 10 to 1 on July 12, 2026 and was laid on the table on Nov 17, 2026. It is not law. Estimates, not legal advice.

## Data and methods

Free public data, downloaded by one script: Census API (ACS, decennial), LEHD LODES jobs, building permits, IRS migration, Freddie Mac rates, NLCD land cover rasters, OpenStreetMap (OSMnx), HUD rents and hand-read town zoning rules.

Methods: tract crosswalks and margin-of-error checks, clustering (K-means, Gaussian mixture, Ward), raster zonal statistics, street-network job access, a rent vs cost payoff test, and forecast models with spatial cross-validation and conformal intervals. Details in [`docs/methods.md`](docs/methods.md), full results in [`docs/results.md`](docs/results.md).

## Repository

```
README.md       this file
notebooks/      the analysis: adu_analysis.ipynb (all of it) and the four parts 01 to 04
get_data.py     downloads every data source
pipeline/       Python modules behind each notebook step
shared/         assumptions.json (every cost and rate) and the town rule files
datasets/       the processed tables and results (raw downloads are too big for GitHub)
tests/          pytest
docs/           methods, results, data notes, figures, talk slides
figures/        an interactive tract chart saved from the notebook
writeup/        Quarto pages for collection, analysis, visualization and results
web/            the website (React + Vite)
```

## Run it

To look at the results without downloading anything, use the tables in `datasets/` (see [`datasets/README.md`](datasets/README.md)). To rebuild everything from the raw data:

```bash
pip install -r requirements.txt
export ADU_DATA_DIR=/path/to/data      # default ~/musa-drive
ln -s "$ADU_DATA_DIR/data" data
python shared/get_boundaries.py
python get_data.py                     # needs CENSUS_API_KEY in .env
# then run notebooks/adu_analysis.ipynb top to bottom
python -m pytest tests -q
```

Website:

```bash
python web/build_data.py && python web/build_results.py && python web/build_home_map.py && python web/build_slide_map.py
python web/build_notebook.py             # after changing a part notebook
python web/render_notebooks.py           # after the notebook changes (needs Quarto 1.8)
cd web && npm install && npm run dev   # Node 22+
```

Ask needs `ANTHROPIC_API_KEY`, in the shell or in a `.env` file in `web/` or the repo root (git ignores both). Without it, the map works and Ask says it is not available. On Vercel, set the same variable in the project settings. The GitHub Pages copy sends its questions to the Vercel function, because Pages has no server.

Write-up (Quarto 1.8). It reads the figures and the saved notebook outputs, then renders into `web/public/writeup/`:

```bash
python writeup/prepare.py && quarto render writeup
```

The site is hosted on GitHub Pages (`.github/workflows/pages.yml`) at https://yezhanggg.github.io/YZMUSA5500/, with a mirror on Vercel at https://musa5500.vercel.app/.

Apache-2.0.
