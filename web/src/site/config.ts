// Site-wide links and the notebook list. Change REPO_URL here when the code moves to its own repository.
import { HEADLINE } from '../lib/numbers';

/** The code on GitHub (the notebooks' .ipynb files are linked from there). */
export const REPO_URL = 'https://github.com/yezhanggg/YZMUSA5500';
/** The folder of this project inside REPO_URL ('' once it is the repository root). */
export const REPO_DIR = '';
/** The lot-level tool this project feeds. */
export const TOOL_URL = 'https://pa-adu.vercel.app/';
/** Where this site is published (Vercel). */
export const SITE_URL = 'https://musa5500.vercel.app/';

/** Files next to the page (the site uses a relative base, so it works at any address). */
export const asset = (path: string) => new URL(`${import.meta.env.BASE_URL}${path}`, window.location.href).href;
export const repoFile = (path: string) => `${REPO_URL}/blob/main/${REPO_DIR ? `${REPO_DIR}/` : ''}${path}`;

export interface Notebook {
  id: string;
  n: string;
  title: string;
  what: string;
  saves: string[];
}

/** The analysis notebook (web/build_notebook.py joins the four part notebooks into it). web/render_notebooks.py
 *  renders it with Quarto into public/notebooks/ for the Code page (site/Code.tsx). */
export const NOTEBOOKS: Notebook[] = [
  { id: 'adu_analysis', n: '1', title: 'The analysis', what: `Four parts in one notebook. Trends before and after 2019, ${HEADLINE.groups_k} trend groups, developed land and job access, then the payoff test and ADUs by 2031.`, saves: ['trends_tract.csv', 'access_tract.csv', 'payoff_tract.csv', 'forecast_town.csv', 'county_rollup.csv'] },
];
