// The line at the foot of every page but the map and a notebook.
import { REPO_URL, TOOL_URL } from './config';

export default function Footer() {
  return (
    <footer className="px-3 pb-3 sm:px-5">
      <div className="glass mx-auto flex max-w-6xl flex-col gap-2 rounded-[28px] px-5 py-5 text-caption text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <p>
          MUSA 5500 Geospatial Data Science in Python, Fall 2026. Part of{' '}
          <a className="font-semibold text-violet-700 hover:text-violet-900" href={TOOL_URL}>
            Backyard Homes PA
          </a>
          .
        </p>
        <p>
          Estimates, not legal advice. Bills are not law.{' '}
          <a className="font-semibold text-violet-700 hover:text-violet-900" href={REPO_URL} target="_blank" rel="noreferrer">
            Code
          </a>
        </p>
      </div>
    </footer>
  );
}
