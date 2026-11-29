// The line at the foot of every page but the map, the slides and a notebook.
import { REPO_URL } from './config';

export default function Footer() {
  return (
    <footer className="px-4 pb-6 pt-2 sm:px-6">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 border-t border-slate-900/10 pt-4 text-caption text-slate-500">
        <p>Estimates, not legal advice. Bills are not law.</p>
        <a className="font-semibold text-slate-600 hover:text-slate-900" href={REPO_URL} target="_blank" rel="noreferrer">
          Code on GitHub
        </a>
      </div>
    </footer>
  );
}
