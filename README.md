# Housing Demand and ADU Potential Across Pennsylvania

Ye Zhang. MUSA 5500 Geospatial Data Science in Python, Fall 2026.

**Website:** https://yezhanggg.github.io/YZMUSA5500/ (GitHub Pages)

Same site on Vercel: https://musa5500.vercel.app/

![The website home page: a map of every Pennsylvania census tract, colored by whether a backyard home pays off](docs/images/home.png)

## Where to find things

| What | Where |
|---|---|
| Website | https://yezhanggg.github.io/YZMUSA5500/ |
| Website (Vercel copy) | https://musa5500.vercel.app/ |
| Notebook | [`notebooks/adu_analysis.ipynb`](notebooks/adu_analysis.ipynb) |
| Data collection code | [`get_data.py`](get_data.py) |
| Analysis code | [`pipeline/`](pipeline) |
| Datasets | [`datasets/`](datasets) |
| Figures | [`docs/figures/`](docs/figures) |
| Slides | [`docs/talk.pptx`](docs/talk.pptx) |
| Website code | [`web/`](web) |

## The question

House Bill 2186 would allow a small backyard home (an ADU) on every home lot in Pennsylvania. It passed the House but is not law. Legal does not mean built. Across all 3,445 census tracts, this project asks:

1. Where are people, homes, jobs and rents growing?
2. Did that change after 2019?
3. Where would a new ADU pay for itself?
4. How many ADUs could be built by 2031?

## Main findings

- Growth slowed after 2019. Job growth fell from 0.95% a year to 0.31%.
- An ADU pays off in about 1 tract in 10 (356 tracts), mostly around Philadelphia.
- With realistic financing, that drops to 173 tracts.
- Demand, payoff and room all line up in only 93 tracts, mostly in the Philadelphia suburbs.
- Building permits can be forecast: a model picked on 2015-19 explains 49% of where towns built in 2020-24 (past permits alone: 44%). The older survey-based growth model scored 2%, because its target was mostly a Census correction.
- By 2031: about 800 ADUs under today's rules, about 4,200 under HB 2186. The permit model decides where they go.

## Data

Free public data, downloaded through APIs by `get_data.py`: Census ACS and decennial counts, LEHD LODES jobs, Census building permits, IRS migration, Freddie Mac mortgage rates, NLCD land cover rasters and OpenStreetMap streets. Town ADU rules were scraped from online town codes such as eCode360 (`shared/rules/`).

The processed tables and results are in [`datasets/`](datasets). The raw downloads are 4.5 GB, too big for GitHub.

## Methods

- Census tract joins and margin of error checks
- Clustering with scikit-learn (K-means, Gaussian mixture, Ward)
- Raster zonal statistics on land cover (rasterio, rasterstats)
- Street network job access (OSMnx)
- A rent vs cost payoff test
- Machine learning forecast (gradient boosting, spatial cross-validation)

More detail: [`docs/methods.md`](docs/methods.md) and [`docs/results.md`](docs/results.md).

## Folders

```
notebooks/   the analysis notebook (adu_analysis.ipynb) and its four parts (01 to 04)
get_data.py  downloads every data source
pipeline/    Python functions the notebook calls
shared/      costs, rates and town rule files
datasets/    processed tables and results
docs/        methods, results, figures and talk slides
tests/       tests (pytest)
web/         the website (React)
```

## Run it

Analysis:

```bash
pip install -r requirements.txt
python shared/get_boundaries.py
python get_data.py        # needs a free CENSUS_API_KEY in .env
jupyter lab notebooks/adu_analysis.ipynb
python -m pytest tests -q
```

Website (Node 22+):

```bash
python web/build_slide_figs.py   # the slide maps and charts, after the notebook
cd web
npm install
npm run dev               # opens at http://localhost:5191
```

Estimates, not legal advice. Apache-2.0 license.
