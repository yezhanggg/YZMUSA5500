// One notebook as it was run (public/notebooks/<id>.html, made with jupyter nbconvert by render_notebooks.py, never
// run again here), in a frame that fills the window. The Code page (Code.tsx) opens it with its Outputs button.
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Download, ExternalLink } from 'lucide-react';
import { NOTEBOOKS, asset, repoFile, type Notebook } from './config';
import { href } from './route';

/** The GitHub mark, for links to the code. */
function Github({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/** The raw .ipynb file on GitHub, for download. */
const rawFile = (path: string) => repoFile(path).replace('https://github.com/', 'https://raw.githubusercontent.com/').replace('/blob/', '/');

const BAR_LINK = 'tap inline-flex items-center gap-1 rounded-full bg-white/50 px-3 py-1.5 font-semibold text-slate-700 ring-1 ring-white/70 hover:bg-white/80 hover:text-slate-900';

/** One notebook, as Jupyter shows it, in a frame that fills the window, with a bar to move between them. */
export function NotebookView({ nb }: { nb: Notebook }) {
  const i = NOTEBOOKS.indexOf(nb);
  const prev = NOTEBOOKS[i - 1];
  const next = NOTEBOOKS[i + 1];
  const file = `notebooks/${nb.id}.ipynb`;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-3 pb-3 pt-3 sm:px-5">
      <div className="glass mx-auto w-full max-w-6xl rounded-[24px]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
          <div className="min-w-0">
            <a href={href('notebooks')} className="text-caption font-semibold text-stone-500 hover:text-slate-900">
              ← Back to the code
            </a>
            <h1 className="truncate font-mono text-body font-semibold text-slate-900">{file}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-small">
            {prev && (
              <a href={href('notebooks', prev.id)} className={BAR_LINK} aria-label={`Notebook ${prev.n}`}>
                <ArrowLeft className="h-3.5 w-3.5" /> {prev.n}
              </a>
            )}
            {next && (
              <a href={href('notebooks', next.id)} className={BAR_LINK} aria-label={`Notebook ${next.n}`}>
                {next.n} <ArrowRight className="h-3.5 w-3.5" />
              </a>
            )}
            <a href={repoFile(file)} target="_blank" rel="noreferrer" className={BAR_LINK}>
              <Github className="h-3.5 w-3.5" /> View on GitHub
            </a>
            <a href={rawFile(file)} download={`${nb.id}.ipynb`} className={BAR_LINK}>
              <Download className="h-3.5 w-3.5" /> .ipynb
            </a>
            <a href={asset(`notebooks/${nb.id}.html`)} target="_blank" rel="noreferrer" className={BAR_LINK} aria-label="Open in a new tab">
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
      <motion.iframe key={nb.id} initial={{ opacity: 0, y: 16, scale: 0.99 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 28 }} title={`Notebook ${nb.n}: ${nb.title}`} src={asset(`notebooks/${nb.id}.html`)} className="glass-panel mx-auto min-h-0 w-full max-w-6xl flex-1 rounded-[24px] bg-white" />
    </div>
  );
}
