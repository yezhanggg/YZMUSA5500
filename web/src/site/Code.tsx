// Code: the project's source in an editor window. A file tree on the left (the four notebooks, the pipeline modules
// they call, the scripts that build this site), the file with line numbers and colours on the right, and the
// commands to run it all in a terminal below. Notebooks show as scripts (# %% per cell). Their outputs are one click
// away (Outputs, the rendered notebook at #/notebooks/<id>). The text comes from public/code (web/build_code.py).
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronRight, Copy, ExternalLink, FileCode2, FileText, FolderOpen, Folder, NotebookText, Play, X } from 'lucide-react';
import { cx } from '../lib/cx';
import { highlightPython, plainLines, type Kind, type Piece } from '../lib/highlight';
import { NOTEBOOKS, REPO_URL, asset, repoFile } from './config';
import { href } from './route';

interface Entry {
  path: string;
  file: string;
  lines: number;
  bytes: number;
  cells?: number;
}

/** Colours for each kind of piece: a dark teal editor theme with the site's gold. */
const INK: Record<Kind, string> = {
  plain: 'text-[#d6e4e1]',
  kw: 'text-[#7fd6c9]',
  str: 'text-[#e8d9a0]',
  com: 'text-[#6c8784] italic',
  md: 'text-[#a9c6c0]',
  num: 'text-[#f4a582]',
  def: 'text-[#9cc8ff] font-semibold',
  call: 'text-[#bfe3d6]',
  builtin: 'text-[#c8b5f2]',
  deco: 'text-[#f4a582]',
  self: 'text-[#f0a3bd] italic',
  op: 'text-[#8fb1ac]',
  cell: 'text-[#c9b458] font-semibold',
};

const DEFAULT = 'notebooks/01_trends.ipynb';
const nameOf = (p: string) => p.split('/').pop()!;
const dirOf = (p: string) => p.split('/').slice(0, -1).join('/');
const notebookOf = (p: string) => NOTEBOOKS.find((n) => p === `notebooks/${n.id}.ipynb`);

function FileIcon({ path, className }: { path: string; className?: string }) {
  if (path.endsWith('.ipynb')) return <NotebookText className={cx('text-[#f0b27a]', className)} aria-hidden />;
  if (path.endsWith('.py')) return <FileCode2 className={cx('text-[#7fb2ff]', className)} aria-hidden />;
  return <FileText className={cx('text-[#9fb5b2]', className)} aria-hidden />;
}

/** The file list as folders (in first-seen order) with their files. */
function folders(tree: Entry[]) {
  const out: { dir: string; files: Entry[] }[] = [];
  for (const e of tree) {
    const d = dirOf(e.path);
    const f = out.find((x) => x.dir === d) ?? (out.push({ dir: d, files: [] }), out[out.length - 1]);
    f.files.push(e);
  }
  return out;
}

const cache = new Map<string, string>();

export default function Code() {
  const [tree, setTree] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [sel, setSel] = useState(DEFAULT);
  const [tabs, setTabs] = useState<string[]>([DEFAULT]);
  const [text, setText] = useState<string | null>(null);
  const [shut, setShut] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(asset('code/tree.json'))
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((t: Entry[]) => setTree(t))
      .catch(() => setFailed(true));
  }, []);

  const entry = tree?.find((e) => e.path === sel);
  useEffect(() => {
    if (!entry) return;
    let live = true;
    const hit = cache.get(entry.file);
    if (hit != null) setText(hit);
    else {
      setText(null);
      fetch(asset(`code/${entry.file}`))
        .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
        .then((t) => {
          cache.set(entry.file, t);
          if (live) setText(t);
        })
        .catch(() => live && setText('# This file did not load. Refresh the page to try again.\n'));
    }
    scroller.current?.scrollTo({ top: 0 });
    return () => {
      live = false;
    };
  }, [entry]);

  const lines: Piece[][] = useMemo(() => {
    if (text == null) return [];
    const l = sel.endsWith('.txt') ? plainLines(text) : highlightPython(text);
    if (l.length && !l[l.length - 1].length) l.pop();
    return l;
  }, [text, sel]);

  const open = (p: string) => {
    setSel(p);
    setTabs((t) => (t.includes(p) ? t : [...t.slice(-4), p]));
  };
  const close = (p: string) => {
    setTabs((t) => {
      const next = t.filter((x) => x !== p);
      if (p === sel) setSel(next[next.length - 1] ?? DEFAULT);
      return next.length ? next : [DEFAULT];
    });
  };
  const copy = async () => {
    if (text == null) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };

  const nb = notebookOf(sel);
  const groups = tree ? folders(tree) : [];

  return (
    <div className="mx-auto max-w-6xl px-3 py-8 sm:px-5 sm:py-10">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 26 }} className="flex flex-wrap items-end justify-between gap-4 px-1">
        <div>
          <h1 className="font-display text-[36px] font-semibold leading-tight tracking-tight text-slate-900 sm:text-[44px]">Code</h1>
          <p className="mt-2 max-w-2xl text-body text-slate-600">Four notebooks run the analysis. The Python modules hold the logic they call. The last scripts build this site.</p>
        </div>
        <a href={REPO_URL} target="_blank" rel="noreferrer" className="tap inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-small font-semibold text-white shadow-[0_10px_24px_-12px_rgb(15_23_42/0.8)] hover:bg-slate-800">
          <Github className="h-4 w-4" /> GitHub
        </a>
      </motion.div>

      <motion.section
        aria-label="Source code"
        initial={{ opacity: 0, y: 24, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 160, damping: 24, delay: 0.08 }}
        className="mt-6 overflow-hidden rounded-[22px] bg-[#0b1919] shadow-[0_40px_80px_-40px_rgb(8_30_30/0.85),0_0_0_1px_rgb(255_255_255/0.06)_inset] ring-1 ring-black/40"
      >
        {/* Title bar */}
        <div className="flex h-11 items-center gap-3 border-b border-white/[0.06] bg-[#0e2020] px-4">
          <span className="flex gap-1.5" aria-hidden>
            <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          </span>
          <span className="min-w-0 flex-1 truncate text-center font-mono text-[12px] text-[#7d9b97]">
            YZMUSA5500 <span className="text-[#4d6c68]">/</span> {sel}
          </span>
          <span className="hidden w-[52px] sm:block" aria-hidden />
        </div>

        <div className="grid md:grid-cols-[236px_minmax(0,1fr)]">
          {/* File tree */}
          <nav aria-label="Files" className="hidden h-[min(70vh,720px)] overflow-y-auto border-r border-white/[0.06] bg-[#0c1c1c] py-3 md:block">
            <p className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5f7d79]">Explorer</p>
            {failed && <p className="px-4 text-[12px] text-rose-300">The file list did not load.</p>}
            {groups.map((g) => {
              const isShut = shut.has(g.dir);
              return (
                <div key={g.dir || 'root'} className="mb-1">
                  {g.dir && (
                    <button type="button" onClick={() => setShut((s) => { const n = new Set(s); if (n.has(g.dir)) n.delete(g.dir); else n.add(g.dir); return n; })} aria-expanded={!isShut} className="flex w-full items-center gap-1.5 px-3 py-1 text-left font-mono text-[12.5px] text-[#a7c0bc] hover:bg-white/[0.04]">
                      <ChevronRight className={cx('h-3.5 w-3.5 text-[#5f7d79] transition-transform', !isShut && 'rotate-90')} aria-hidden />
                      {isShut ? <Folder className="h-3.5 w-3.5 text-[#c9b458]" aria-hidden /> : <FolderOpen className="h-3.5 w-3.5 text-[#c9b458]" aria-hidden />}
                      {g.dir}
                    </button>
                  )}
                  <AnimatePresence initial={false}>
                    {!isShut && (
                      <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 32 }} className="overflow-hidden">
                        {g.files.map((f) => {
                          const on = f.path === sel;
                          return (
                            <li key={f.path} className="relative">
                              {on && <motion.span layoutId="code-file" className="absolute inset-y-0 left-2 right-2 rounded-md bg-[#1d3b39]" transition={{ type: 'spring', stiffness: 500, damping: 40 }} aria-hidden />}
                              <button type="button" onClick={() => open(f.path)} aria-current={on ? 'true' : undefined} className={cx('relative flex w-full items-center gap-1.5 py-1 pr-3 text-left font-mono text-[12.5px] transition-colors', g.dir ? 'pl-9' : 'pl-4', on ? 'text-white' : 'text-[#8fa9a5] hover:text-[#d6e4e1]')}>
                                <FileIcon path={f.path} className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{nameOf(f.path)}</span>
                              </button>
                            </li>
                          );
                        })}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </nav>

          <div className="flex min-w-0 flex-col">
            {/* Tabs (wide) or a file menu (narrow), and the file's actions */}
            <div className="flex h-10 items-stretch border-b border-white/[0.06] bg-[#0c1c1c]">
              <div className="hidden min-w-0 flex-1 items-stretch overflow-x-auto md:flex" role="tablist" aria-label="Open files">
                {tabs.map((t) => (
                  <div key={t} className={cx('group relative flex items-center border-r border-white/[0.05]', t === sel ? 'bg-[#0b1919] text-white' : 'text-[#7d9b97] hover:text-[#d6e4e1]')}>
                    {t === sel && <motion.span layoutId="code-tab" className="absolute inset-x-0 top-0 h-[2px] bg-[#c9b458]" aria-hidden />}
                    <button type="button" role="tab" aria-selected={t === sel} onClick={() => setSel(t)} className="flex items-center gap-1.5 py-2 pl-3 pr-1.5 font-mono text-[12px]">
                      <FileIcon path={t} className="h-3.5 w-3.5" />
                      {nameOf(t)}
                    </button>
                    <button type="button" onClick={() => close(t)} aria-label={`Close ${nameOf(t)}`} className="mr-1.5 grid h-5 w-5 place-items-center rounded text-[#5f7d79] opacity-0 transition group-hover:opacity-100 hover:bg-white/10 hover:text-white focus-visible:opacity-100">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <label className="flex min-w-0 flex-1 items-center px-3 md:hidden">
                <span className="sr-only">File</span>
                <select value={sel} onChange={(e) => open(e.target.value)} className="w-full truncate rounded-md bg-[#132a29] px-2 py-1 font-mono text-[12px] text-[#d6e4e1] ring-1 ring-white/10">
                  {tree?.map((e) => (
                    <option key={e.path} value={e.path}>
                      {e.path}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex shrink-0 items-center gap-1 px-2">
                {nb && (
                  <a href={href('notebooks', nb.id)} className="inline-flex items-center gap-1.5 rounded-md bg-[#c9b458] px-2.5 py-1 text-[12px] font-semibold text-[#14201f] hover:bg-[#d8c46a]" title="The notebook as it was run, with every chart and map">
                    <Play className="h-3 w-3 fill-current" /> Outputs
                  </a>
                )}
                <button type="button" onClick={copy} aria-label="Copy the file" title="Copy the file" className="grid h-7 w-7 place-items-center rounded-md text-[#8fa9a5] hover:bg-white/10 hover:text-white">
                  {copied ? <Check className="h-3.5 w-3.5 text-[#7fd6c9]" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <a href={repoFile(sel)} target="_blank" rel="noreferrer" aria-label="Open on GitHub" title="Open on GitHub" className="grid h-7 w-7 place-items-center rounded-md text-[#8fa9a5] hover:bg-white/10 hover:text-white">
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* The file */}
            <div ref={scroller} className="code-scroll relative h-[min(64vh,680px)] overflow-auto md:h-[calc(min(70vh,720px)-40px-28px)]" tabIndex={0} aria-label={`${sel}, ${entry?.lines ?? 0} lines`}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={sel + (text == null ? ':loading' : '')} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="min-w-max py-3 font-mono text-[12.5px] leading-[1.7]">
                  {text == null ? (
                    <div className="space-y-2 px-6 pt-2" aria-hidden>
                      {[62, 44, 78, 30, 56, 70, 38].map((w, i) => (
                        <div key={i} className="h-3 animate-pulse rounded bg-white/[0.06]" style={{ width: `${w * 6}px` }} />
                      ))}
                    </div>
                  ) : (
                    lines.map((l, i) => {
                      const cell = l.some((p) => p.k === 'cell');
                      return (
                        <div key={i} className={cx('flex', cell && 'mt-2 bg-[#c9b458]/[0.06]')}>
                          <span className="sticky left-0 w-14 shrink-0 select-none bg-[#0b1919] pr-4 text-right text-[#3d5b58]" aria-hidden>
                            {i + 1}
                          </span>
                          <code className="whitespace-pre pr-8">
                            {l.length ? l.map((p, j) => <span key={j} className={INK[p.k]}>{p.t}</span>) : ' '}
                          </code>
                        </div>
                      );
                    })
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Status bar */}
            <div className="flex h-7 items-center justify-between gap-3 border-t border-white/[0.06] bg-[#123432] px-3 font-mono text-[11px] text-[#9fc2bd]">
              <span className="truncate">{sel.endsWith('.txt') ? 'Plain text' : 'Python 3.12'}{entry ? ` · ${entry.lines.toLocaleString('en-US')} lines` : ''}{entry?.cells ? ` · ${entry.cells} code cells` : ''}</span>
              <span className="shrink-0">UTF-8 · main</span>
            </div>
          </div>
        </div>
      </motion.section>

      <Terminal />
    </div>
  );
}

const RUN: { cmd: string; note?: string }[] = [
  { cmd: 'pip install -r requirements.txt', note: 'Python 3.12+' },
  { cmd: 'python shared/get_boundaries.py' },
  { cmd: 'python get_data.py', note: 'free Census API key in .env' },
  { cmd: 'jupyter lab notebooks/', note: 'run 01 to 04 in order' },
  { cmd: 'python web/build_data.py' },
  { cmd: 'cd web && npm install && npm run build' },
];

/** How to run it all: the commands type out once the terminal scrolls into view. */
function Terminal() {
  return (
    <motion.section aria-label="Run it yourself" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ type: 'spring', stiffness: 160, damping: 24 }} className="mt-8 overflow-hidden rounded-[22px] bg-[#0b1414] ring-1 ring-black/40 shadow-[0_30px_60px_-36px_rgb(8_30_30/0.8)]">
      <div className="flex h-10 items-center gap-3 border-b border-white/[0.06] bg-[#101c1c] px-4">
        <span className="flex gap-1.5" aria-hidden>
          <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
          <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
          <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        </span>
        <span className="flex-1 text-center font-mono text-[12px] text-[#6f8b88]">Run it yourself · zsh</span>
        <span className="w-[52px]" aria-hidden />
      </div>
      <motion.ol initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.4 }} transition={{ staggerChildren: 0.28, delayChildren: 0.2 }} className="space-y-1.5 overflow-x-auto px-5 py-4 font-mono text-[13px] leading-relaxed">
        {RUN.map((r) => (
          <motion.li key={r.cmd} variants={{ hidden: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }} className="flex whitespace-pre">
            <span className="select-none text-[#7fd6c9]">~/YZMUSA5500 $ </span>
            <span className="text-[#e6efed]">{r.cmd}</span>
            {r.note && <span className="text-[#5f7d79]">{'  '}# {r.note}</span>}
          </motion.li>
        ))}
        <motion.li variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }} className="flex">
          <span className="select-none text-[#7fd6c9]">~/YZMUSA5500 $ </span>
          <span className="ml-1 inline-block h-[1.1em] w-2 animate-pulse bg-[#e6efed]/80" aria-hidden />
        </motion.li>
      </motion.ol>
    </motion.section>
  );
}

/** The GitHub mark. */
function Github({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
