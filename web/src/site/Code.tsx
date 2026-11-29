// Code: the analysis notebook, shown the way the course's Quarto lab pages show one. A title, the prose, each code
// cell with its outputs right below it, and an "On this page" list of the parts and sections that follows the reading.
// web/render_notebooks.py renders it with Quarto into public/notebooks/: the body (adu_analysis.json), the figures and
// one small page per folium map or Altair chart. Those pages load only when they scroll near.
// #/notebooks/<section id> opens the page at that section. The old #/notebooks/adu_analysis opens it at the top.
import { memo, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, Check, ChevronDown, Copy, Download, ListTree } from 'lucide-react';
import { cx } from '../lib/cx';
import { SPRING_TAB } from '../components/primitives';
import { NOTEBOOKS, asset, repoFile } from './config';
import { href } from './route';
import './notebook.css';

interface TocItem {
  id: string;
  text: string;
  level: number;
}
interface NotebookPage {
  title: string;
  file: string;
  python: string;
  cells: { code: number; markdown: number; maps: number; charts: number };
  toc: TocItem[];
  html: string;
}

const NB = NOTEBOOKS[0];
const FILE = `notebooks/${NB.id}.ipynb`;
/** The raw .ipynb on GitHub. */
const RAW_FILE = repoFile(FILE).replace('https://github.com/', 'https://raw.githubusercontent.com/').replace('/blob/', '/');

/** The closing section with the commands, added after the notebook's own sections. */
const RUN_ID = 'run-it-yourself';
const RUN: { cmd: string; note?: string }[] = [
  { cmd: 'pip install -r requirements.txt', note: 'Python 3.12 or newer' },
  { cmd: 'python shared/get_boundaries.py' },
  { cmd: 'python get_data.py', note: 'needs a free Census API key in .env' },
  { cmd: 'jupyter lab notebooks/adu_analysis.ipynb', note: 'run all cells' },
  { cmd: 'python web/render_notebooks.py', note: 'renders this page again' },
];

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** How far below the top of the window a heading counts as the one being read (under the sticky bars). */
const spyLine = () => (window.innerWidth >= 1280 ? 56 : window.innerWidth >= 1024 ? 112 : 160);

/** Scrolls to a section (or 'top'). A short way glides. A long way jumps, like Quarto's pages: a glide across the maps
 *  and charts would load each one on the way. */
function go(id: string) {
  const el = id === 'top' ? null : document.getElementById(id);
  if (id !== 'top' && !el) return;
  const dist = el ? el.getBoundingClientRect().top : window.scrollY;
  const behavior = !reduced() && Math.abs(dist) < window.innerHeight * 1.5 ? 'smooth' : 'auto';
  if (el) el.scrollIntoView({ behavior, block: 'start' });
  else window.scrollTo({ top: 0, behavior });
}

/** The notebook body: Quarto's HTML, set once. Its own buttons and frames are wired up in wire(). */
const Body = memo(function Body({ html, bodyRef }: { html: string; bodyRef: RefObject<HTMLDivElement | null> }) {
  return <div ref={bodyRef} className="nb-doc mt-8" dangerouslySetInnerHTML={{ __html: html }} />;
});

/** Copy buttons, in-page links and the map and chart frames, which load only when they come near the window. */
function wire(root: HTMLElement): () => void {
  const timers: number[] = [];
  const onClick = (e: MouseEvent) => {
    const t = e.target as HTMLElement;
    const copy = t.closest<HTMLButtonElement>('.nb-copy');
    if (copy) {
      const text = (copy.parentElement?.querySelector('pre code')?.textContent ?? '').replace(/\s+$/, '');
      navigator.clipboard?.writeText(text).then(
        () => {
          copy.classList.add('is-done');
          timers.push(window.setTimeout(() => copy.classList.remove('is-done'), 1400));
        },
        () => undefined,
      );
      return;
    }
    const shield = t.closest<HTMLElement>('.nb-shield');
    if (shield) {
      shield.remove();
      return;
    }
    // A link to a heading scrolls there. The hash holds the page, not the section.
    const a = t.closest<HTMLAnchorElement>('a[href^="#"]');
    const to = a?.getAttribute('href') ?? '';
    if (a && !to.startsWith('#/')) {
      e.preventDefault();
      go(decodeURIComponent(to.slice(1)));
    }
  };
  root.addEventListener('click', onClick);

  // A chart page tells its size, so its frame fits its height. A chart wider than the page gets a note under it.
  const frames = new Map<MessageEventSource, HTMLElement>();
  const onMessage = (e: MessageEvent) => {
    const d = e.data as { nbFrame?: boolean; h?: number; w?: number } | null;
    if (!d || d.nbFrame !== true || typeof d.h !== 'number' || !e.source) return;
    const box = frames.get(e.source);
    if (!box || box.dataset.kind !== 'chart') return;
    box.style.height = `${Math.round(Math.min(Math.max(d.h, 120), 4000))}px`;
    box.classList.add('is-ready');
    const wide = typeof d.w === 'number' && d.w > box.clientWidth + 8;
    const note = box.nextElementSibling?.classList.contains('nb-wide') ? box.nextElementSibling : null;
    if (wide && !note) {
      const p = document.createElement('p');
      p.className = 'nb-wide';
      p.append('This chart is wider than the page. Scroll it sideways or ');
      const a = document.createElement('a');
      a.href = asset(box.dataset.src ?? '');
      a.target = '_blank';
      a.rel = 'noreferrer';
      a.textContent = 'open it full size';
      p.append(a, '.');
      box.after(p);
    } else if (!wide && note) note.remove();
  };
  window.addEventListener('message', onMessage);

  const boxes = Array.from(root.querySelectorAll<HTMLElement>('.nb-embed'));
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const load = (box: HTMLElement) => {
    if (box.dataset.loaded) return;
    box.dataset.loaded = '1';
    const f = document.createElement('iframe');
    f.src = asset(box.dataset.src ?? '');
    f.title = box.dataset.title ?? 'Interactive output';
    f.addEventListener('load', () => {
      box.querySelector('.nb-embed-note')?.remove();
      if (box.dataset.kind === 'map') box.classList.add('is-ready');
    });
    box.appendChild(f);
    if (f.contentWindow) frames.set(f.contentWindow, box);
  };
  for (const box of boxes) {
    const f = box.querySelector('iframe');
    if (f?.contentWindow) frames.set(f.contentWindow, box);
    if (box.dataset.loaded) continue;
    if (box.dataset.kind === 'chart' && box.dataset.h) box.style.height = `${box.dataset.h}px`;
    if (!box.querySelector('.nb-embed-note')) {
      const note = document.createElement('span');
      note.className = 'nb-embed-note';
      note.textContent = box.dataset.kind === 'map' ? 'Loading the map…' : 'Loading the chart…';
      box.appendChild(note);
    }
    // On a touch screen a map would catch the finger that scrolls the page. It waits for a tap.
    if (coarse && box.dataset.kind === 'map' && !box.querySelector('.nb-shield')) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nb-shield';
      b.setAttribute('aria-label', 'Use the map');
      b.innerHTML = '<span>Tap to use the map</span>';
      box.appendChild(b);
    }
  }
  const io =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            for (const en of entries) {
              if (!en.isIntersecting) continue;
              load(en.target as HTMLElement);
              io?.unobserve(en.target);
            }
          },
          { rootMargin: '900px 0px' },
        )
      : null;
  for (const box of boxes) if (!box.dataset.loaded) (io ? io.observe(box) : load(box));

  return () => {
    root.removeEventListener('click', onClick);
    window.removeEventListener('message', onMessage);
    io?.disconnect();
    timers.forEach((t) => window.clearTimeout(t));
  };
}

/** For each heading, the ids of the headings it sits under. */
function parents(toc: TocItem[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const stack: TocItem[] = [];
  for (const t of toc) {
    while (stack.length && stack[stack.length - 1].level >= t.level) stack.pop();
    out.set(
      t.id,
      stack.map((s) => s.id),
    );
    stack.push(t);
  }
  return out;
}

export default function Code({ sub }: { sub: string | null }) {
  const [page, setPage] = useState<NotebookPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const hold = useRef(0);

  useEffect(() => {
    let live = true;
    fetch(asset(`notebooks/${NB.id}.json`))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((p: NotebookPage) => live && setPage(p))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const toc = useMemo<TocItem[]>(() => (page ? [...page.toc, { id: RUN_ID, text: 'Run it yourself', level: 1 }] : []), [page]);
  const under = useMemo(() => parents(toc), [toc]);

  useEffect(() => {
    const root = bodyRef.current;
    if (!page || !root) return;
    return wire(root);
  }, [page]);

  // The section being read: the last heading above the line. At the very bottom, the last one.
  useEffect(() => {
    if (!toc.length) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      if (Date.now() < hold.current) return;
      const line = spyLine();
      let cur: string | null = null;
      for (const t of toc) {
        const el = document.getElementById(t.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top - line <= 0) cur = t.id;
        else break;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = toc[toc.length - 1].id;
      setActive(cur);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [toc]);

  // #/notebooks/<section id>: open at that section once the body is in.
  useEffect(() => {
    if (!page || !sub) return;
    const t = window.setTimeout(() => document.getElementById(sub)?.scrollIntoView({ block: 'start' }), 80);
    return () => window.clearTimeout(t);
  }, [page, sub]);

  const pick = (id: string) => {
    hold.current = Date.now() + 900;
    setActive(id === 'top' ? null : id);
    go(id);
  };

  return (
    <div className="mx-auto w-full max-w-[1200px] px-3 pb-10 pt-4 sm:px-5 lg:pt-8">
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_236px] xl:gap-8">
        <motion.article
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 28 }}
          className="min-w-0 rounded-[26px] bg-white px-4 py-7 shadow-[0_1px_2px_rgb(15_23_42/0.04),0_24px_60px_-32px_rgb(20_60_60/0.35)] ring-1 ring-black/[0.05] sm:px-10 sm:py-10 xl:px-14 xl:py-12"
        >
          <TitleBlock page={page} />
          {toc.length > 0 && <TocBar toc={toc} under={under} active={active} onPick={pick} />}
          {failed ? (
            <p className="py-10 text-body text-slate-600">The notebook did not load. Refresh the page to try again.</p>
          ) : page ? (
            <>
              <Body html={page.html} bodyRef={bodyRef} />
              <RunIt />
            </>
          ) : (
            <Skeleton />
          )}
        </motion.article>
        {toc.length > 0 && (
          <aside className="hidden xl:block">
            <TocPanel toc={toc} under={under} active={active} onPick={pick} />
          </aside>
        )}
      </div>
    </div>
  );
}

/** The title block, as Quarto sets one: the title, then small labelled facts, then the links. */
function TitleBlock({ page }: { page: NotebookPage | null }) {
  const facts: [string, ReactNode][] = [
    ['Notebook', <span className="font-mono text-[13px]">{FILE}</span>],
    ['Cells', page ? `${page.cells.code} code, ${page.cells.markdown} text` : '…'],
    ['Python', page?.python ? page.python.split('.').slice(0, 2).join('.') : '…'],
    ['Outputs', 'As saved. Nothing runs here.'],
  ];
  return (
    <header className="border-b border-slate-900/[0.08] pb-7">
      <p className="text-caption font-semibold uppercase tracking-[0.14em] text-violet-700">Code</p>
      {page ? (
        <h1 className="mt-2 text-balance font-display text-[32px] font-semibold leading-[1.12] tracking-tight text-slate-900 sm:text-[42px]">{page.title}</h1>
      ) : (
        <div className="mt-3 h-10 w-3/4 animate-pulse rounded-lg bg-slate-100" aria-hidden />
      )}
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:flex sm:flex-wrap sm:gap-x-10">
        {facts.map(([k, v], i) => (
          <div key={k} className={cx('min-w-0', i === 0 && 'col-span-2')}>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{k}</dt>
            <dd className="mt-1 text-small text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap gap-2">
        <a href={repoFile(FILE)} target="_blank" rel="noreferrer" className="tap inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-small font-semibold text-white shadow-[0_10px_24px_-12px_rgb(15_23_42/0.8)] hover:bg-slate-800">
          <Github className="h-4 w-4" /> View on GitHub
        </a>
        <a href={RAW_FILE} download={`${NB.id}.ipynb`} className="tap inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-small font-semibold text-slate-800 ring-1 ring-slate-900/15 hover:bg-slate-50 hover:text-slate-900">
          <Download className="h-4 w-4" /> Download .ipynb
        </a>
        <a href={href('map')} className="tap inline-flex items-center gap-2 rounded-full px-3 py-2 text-small font-semibold text-violet-700 hover:text-violet-900">
          Open the tool →
        </a>
      </div>
    </header>
  );
}

interface TocProps {
  toc: TocItem[];
  under: Map<string, string[]>;
  active: string | null;
  onPick: (id: string) => void;
}

/** "On this page" on wide screens: every part and section, and the subsections of the section being read. */
function TocPanel({ toc, under, active, onPick }: TocProps) {
  const chain = new Set(active ? [active, ...(under.get(active) ?? [])] : []);
  const shown = toc.filter((t) => t.level < 3 || chain.has(t.id) || chain.has((under.get(t.id) ?? []).at(-1) ?? ''));
  return (
    <nav aria-label="On this page" className="glass scroll-quiet sticky top-6 max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-[24px] px-4 pb-3 pt-4">
      <p className="mb-2.5 pl-1 text-caption font-semibold uppercase tracking-[0.14em] text-slate-500">On this page</p>
      <ul className="border-l border-slate-900/10">
        <AnimatePresence initial={false}>
          {shown.map((t) => {
            const on = t.id === active;
            return (
              <motion.li
                key={t.id}
                layout="position"
                initial={t.level === 3 ? { opacity: 0, height: 0 } : false}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
                className={cx('relative', t.level === 1 && 'mt-2 first:mt-0')}
              >
                {on && <motion.span layoutId="nb-toc-bar" className="absolute -left-px bottom-1 top-1 w-[2px] rounded-full bg-violet-600" transition={SPRING_TAB} aria-hidden />}
                <a
                  href={href('notebooks', t.id)}
                  onClick={(e) => {
                    e.preventDefault();
                    onPick(t.id);
                  }}
                  aria-current={on ? 'location' : undefined}
                  className={cx(
                    'block py-[5px] pr-1 text-[13px] leading-snug transition-colors',
                    t.level === 1 ? 'pl-3 font-semibold' : t.level === 2 ? 'pl-5' : 'pl-8 text-[12.5px]',
                    on ? 'text-violet-700' : chain.has(t.id) ? 'text-slate-900' : t.level === 1 ? 'text-slate-700 hover:text-slate-900' : 'text-slate-500 hover:text-slate-900',
                  )}
                >
                  {t.text}
                </a>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      <button type="button" onClick={() => onPick('top')} className="mt-3 inline-flex items-center gap-1.5 pl-1 text-caption font-semibold text-slate-500 hover:text-slate-900">
        <ArrowUp className="h-3.5 w-3.5" /> Back to top
      </button>
    </nav>
  );
}

/** "On this page" on smaller screens: a bar that stays in view and opens the full list. */
function TocBar({ toc, under, active, onPick }: TocProps) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const cur = toc.find((t) => t.id === active);
  const part = active ? toc.find((t) => t.level === 1 && (t.id === active || (under.get(active) ?? []).includes(t.id))) : undefined;

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div ref={box} className="sticky top-[72px] z-30 mt-5 lg:top-4 xl:hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2.5 rounded-full bg-white/90 py-2 pl-3.5 pr-3 text-left text-small shadow-[0_10px_30px_-14px_rgb(20_60_60/0.45)] ring-1 ring-slate-900/10 backdrop-blur-xl"
      >
        <ListTree className="h-4 w-4 shrink-0 text-violet-700" aria-hidden />
        <span className="shrink-0 font-semibold text-slate-900">On this page</span>
        <span className="min-w-0 flex-1 truncate text-slate-500">{cur ? (part && part.id !== cur.id ? `${part.text} · ${cur.text}` : cur.text) : ''}</span>
        <ChevronDown className={cx('h-4 w-4 shrink-0 text-slate-500 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="On this page"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="scroll-quiet absolute inset-x-0 top-full mt-2 max-h-[min(60dvh,520px)] origin-top overflow-y-auto rounded-[20px] bg-white/[0.97] p-2 shadow-[0_24px_48px_-20px_rgb(20_60_60/0.45)] ring-1 ring-slate-900/10 backdrop-blur-xl"
          >
            <ul>
              {toc.map((t) => (
                <li key={t.id}>
                  <a
                    href={href('notebooks', t.id)}
                    onClick={(e) => {
                      e.preventDefault();
                      setOpen(false);
                      onPick(t.id);
                    }}
                    aria-current={t.id === active ? 'location' : undefined}
                    className={cx(
                      'block rounded-xl py-1.5 pr-2 text-small leading-snug',
                      t.level === 1 ? 'mt-1 pl-2.5 font-semibold first:mt-0' : t.level === 2 ? 'pl-5' : 'pl-8 text-[12.5px]',
                      t.id === active ? 'bg-violet-50 text-violet-800' : t.level === 1 ? 'text-slate-800' : 'text-slate-600',
                    )}
                  >
                    {t.text}
                  </a>
                </li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}

/** How to run it, closing the page in the notebook's own code style. */
function RunIt() {
  const [copied, setCopied] = useState(false);
  const text = RUN.map((r) => r.cmd).join('\n');
  const copy = () => {
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      },
      () => undefined,
    );
  };
  return (
    <div className="nb-doc">
      <section id={RUN_ID}>
        <h1>Run it yourself</h1>
        <p>Every output above is as saved in the notebook. To run it again, clone the repository and run these lines from its folder.</p>
        <div className="cell">
          <div className="code-copy-outer-scaffold">
            <div className="sourceCode">
              <pre className="sourceCode">
                <code>
                  {RUN.map((r) => (
                    <span key={r.cmd} className="block">
                      {r.cmd}
                      {r.note && <span className="co">{`   # ${r.note}`}</span>}
                    </span>
                  ))}
                </code>
              </pre>
            </div>
            <button type="button" onClick={copy} className={cx('nb-copy', copied && 'is-done')} aria-label="Copy the commands" title="Copy the commands">
              {copied ? <Check className="h-[15px] w-[15px]" /> : <Copy className="h-[15px] w-[15px]" />}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-3 pt-8" aria-label="Loading the notebook">
      {[92, 80, 86, 40].map((w, i) => (
        <div key={i} className="h-3.5 animate-pulse rounded bg-slate-100" style={{ width: `${w}%` }} />
      ))}
      <div className="!mt-6 h-28 animate-pulse rounded bg-slate-100/80" />
      {[88, 70].map((w, i) => (
        <div key={i} className="h-3.5 animate-pulse rounded bg-slate-100" style={{ width: `${w}%` }} />
      ))}
    </div>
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
