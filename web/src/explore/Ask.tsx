// Ask: the chat card. Desktop and laptop, bottom left (AskDock): one box takes an address or a question, and the card
// opens on top of it. Built like the lot tool's assistant (MUSA 6950): the model picks tools, the page runs them on the
// map's own files (agent/tools.ts), so every number in an answer is one the map has. Answers can move the map.
// An answer waits at least MIN_THINK_MS behind the thinking field, so a fast reply does not flash.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Eraser, ListPlus, X } from 'lucide-react';
import { cx } from '../lib/cx';
import { ask, ASK_OFF, type Turn } from '../agent/client';
import { askContext, runAskTool } from '../agent/browser';
import { CHAT_W_DEFAULT, useChatOpen } from './layout';
import { useTool } from './store';

export const MIN_THINK_MS = 1500;
export const EXPLAIN_MORE = 'Explain more';

const TOPICS = ['Where would an ADU pay off?', 'Which counties gain the most ADUs under HB 2186?', 'What would HB 2186 change?', 'How was ADUs by 2031 estimated?', 'Show me Pittsburgh'];
const PICKED_TOPICS = ['Does an ADU pay off here?', 'Can I build an ADU in this town?', 'How has this tract changed since 2019?', 'What if build costs were low?'];

const TOOL_TEXT: Record<string, string> = {
  get_area: 'Reading the area',
  get_town_rule: 'Checking the town rule',
  test_payoff: 'Running the payoff test',
  rank_areas: 'Ranking places',
  state_summary: 'Reading the state totals',
  get_methods: 'Reading the methods',
  set_map: 'Moving the map',
};

interface Msg {
  role: 'user' | 'assistant';
  text: string;
  tools?: string[];
  error?: boolean;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** The conversation, kept while the card is closed and opened again. */
const memory: { msgs: Msg[]; history: Turn[]; asked: number } = { msgs: [], history: [], asked: 0 };

export default function Ask({ style, onClose, width, maxW, onWidth }: { style?: CSSProperties; onClose: () => void; width: number; maxW: number; onWidth: (w: number, save?: boolean) => void }) {
  const [msgs, setMsgsState] = useState<Msg[]>(memory.msgs);
  const [history, setHistoryState] = useState<Turn[]>(memory.history);
  const [busy, setBusy] = useState<string | null>(null);
  const picked = useTool((s) => s.spot?.label ?? null);
  const reduce = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const setMsgs = (f: (m: Msg[]) => Msg[]) =>
    setMsgsState((m) => {
      const next = f(m);
      memory.msgs = next;
      return next;
    });
  const setHistory = (h: Turn[]) => {
    memory.history = h;
    setHistoryState(h);
  };

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: msgs.length ? el.scrollHeight : 0, behavior: reduce || !msgs.length ? 'auto' : 'smooth' });
  }, [msgs.length, busy, reduce]);

  // Escape closes the card first (the page's own Escape lets go of the picked area).
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener('keydown', esc, true);
    return () => window.removeEventListener('keydown', esc, true);
  }, [onClose]);

  const queue = useRef<string[]>([]);
  const busyRef = useRef(false);
  const historyRef = useRef(history);
  historyRef.current = history;
  const send = async (text: string) => {
    const question = text.trim();
    if (!question) return;
    if (busyRef.current) return void queue.current.push(question);
    busyRef.current = true;
    setMsgs((m) => [...m, { role: 'user', text: question }]);
    setBusy('Thinking');
    const started = Date.now();
    const out = await ask(question, historyRef.current, askContext(), runAskTool, { onTool: (n) => setBusy(TOOL_TEXT[n] ?? 'Working') });
    if (out.ok) await wait(Math.max(0, MIN_THINK_MS - (Date.now() - started)));
    if (out.ok) setHistory(out.history);
    setMsgs((m) => [...m, { role: 'assistant', text: !out.ok && out.notConfigured ? ASK_OFF : out.text, tools: out.tools, error: !out.ok }]);
    setBusy(null);
    busyRef.current = false;
    const next = queue.current.shift();
    if (next) void send(next);
  };

  // A question from the box below (useChatOpen.ask), once each.
  const question = useChatOpen((s) => s.question);
  useEffect(() => {
    if (!question || question.n <= memory.asked) return;
    memory.asked = question.n;
    void send(question.text);
  }, [question]); // eslint-disable-line react-hooks/exhaustive-deps

  const lastAnswer = [...msgs].reverse().find((m) => m.role === 'assistant');
  const topics = picked ? PICKED_TOPICS : TOPICS;

  return (
    <motion.section
      role="dialog"
      aria-label="Ask"
      initial={{ opacity: 0, y: 10, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.985 }}
      transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex flex-col rounded-t-[24px] bg-white/95 shadow-[0_18px_50px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-900/[0.06] backdrop-blur-xl [clip-path:inset(-60px_-60px_0_-60px)]"
      style={style}
    >
      <WidthHandle width={width} maxW={maxW} onWidth={onWidth} />
      <AnimatePresence>
        {busy && (
          <motion.div key="field" className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-[24px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.35 }}>
            <ThinkingField />
          </motion.div>
        )}
      </AnimatePresence>
      <header className="relative flex shrink-0 items-center gap-3 border-b border-stone-100 px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold leading-5 tracking-[-0.01em] text-slate-900">Ask the map</h2>
          <p className="truncate text-[12px] leading-4 text-slate-500">{busy ? `${busy}…` : 'Answers from this project’s data'}</p>
        </div>
        {msgs.length > 0 && (
          <button type="button" onClick={() => (setMsgs(() => []), setHistory([]))} title="Clear the conversation" className="tap inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-slate-600 ring-1 ring-stone-200 transition-colors hover:bg-stone-50 hover:text-slate-900">
            <Eraser className="h-3.5 w-3.5" /> Clear
          </button>
        )}
        <button type="button" onClick={onClose} aria-label="Close Ask" title="Close (Esc)" className="tap grid h-8 w-8 place-items-center rounded-full text-slate-400 transition-colors hover:bg-stone-100 hover:text-slate-800">
          <X className="h-4 w-4" />
        </button>
      </header>

      <div ref={listRef} className="scroll-quiet relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
        {msgs.length === 0 ? (
          <div className="flex min-h-full flex-col justify-end gap-5 pb-1">
            <div className="flex flex-col gap-1.5 px-1">
              <p className="text-[19px] font-semibold leading-7 tracking-[-0.02em] text-slate-900">Hi there!</p>
              <p className="text-[13px] leading-5 text-slate-500">{picked ? `Ask about ${picked}, or anywhere in Pennsylvania.` : 'Search an address, or ask about any tract, town or county.'}</p>
            </div>
            <div role="group" aria-label="Suggested questions" className="flex flex-col gap-1.5">
              {topics.map((t, i) => (
                <button key={t} type="button" onClick={() => void send(t)} className={cx('tap group flex min-h-10 items-center justify-between gap-3 rounded-2xl px-3.5 py-2 text-left text-[13px] font-medium transition-all duration-150 active:scale-[0.99]', i === 0 ? 'bg-violet-600 text-white shadow-[0_6px_16px_-8px_rgba(109,40,217,0.7)] hover:bg-violet-700' : 'bg-white text-slate-700 ring-1 ring-stone-200 hover:text-violet-800 hover:ring-violet-300')}>
                  <span>{t}</span>
                  <ArrowUpRight className={cx('h-3.5 w-3.5 shrink-0 transition-transform group-hover:-translate-y-px group-hover:translate-x-px', i === 0 ? 'text-violet-200' : 'text-slate-300 group-hover:text-violet-500')} />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {msgs.map((m, i) =>
              m.role === 'user' ? (
                <motion.div key={i} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="ml-10 self-end rounded-2xl rounded-br-md bg-violet-100 px-3.5 py-2 text-[13.5px] leading-[1.45] text-violet-950 ring-1 ring-violet-200/80">
                  {m.text}
                </motion.div>
              ) : (
                <motion.div key={i} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mr-6 self-start" data-answer>
                  <div className={cx('rounded-2xl rounded-tl-md px-3.5 py-2.5 text-[13.5px] leading-[1.5]', m.error ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200' : 'bg-white text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.05)] ring-1 ring-stone-200/80')}>
                    <Answer text={m.text} />
                  </div>
                  {m === lastAnswer && !m.error && !busy && (
                    <button type="button" onClick={() => void send(EXPLAIN_MORE)} className="tap mt-2 inline-flex h-7 items-center gap-1 rounded-full bg-violet-50 px-3 text-[12px] font-semibold text-violet-700 ring-1 ring-violet-200/70 transition hover:bg-violet-100">
                      <ListPlus className="h-3.5 w-3.5" /> {EXPLAIN_MORE}
                    </button>
                  )}
                </motion.div>
              ),
            )}
            {busy && (
              <div role="status" className="self-start px-1 text-[12.5px] font-medium text-violet-700">
                {busy}…
              </div>
            )}
          </div>
        )}
      </div>
    </motion.section>
  );
}

/** Web links in a run of text: [label](https://...) opens in a new tab. */
function Links({ text }: { text: string }) {
  const parts = text.split(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g);
  return (
    <>
      {parts.map((p, i) =>
        i % 3 === 1 ? (
          <a key={i} href={parts[i + 1]} target="_blank" rel="noreferrer" className="font-semibold text-violet-700 underline decoration-violet-300 underline-offset-2 hover:decoration-violet-700">
            {p}
          </a>
        ) : i % 3 === 2 ? null : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

/** An answer: **bold** runs in bold, web links, "- " lines as a list. A stray ** is dropped. */
export function Answer({ text }: { text: string }) {
  const bold = (s: string) =>
    s
      .split(/\*\*([\s\S]+?)\*\*/g)
      .map((t, i) => (i % 2 ? <strong key={i} className="font-semibold text-slate-900"><Links text={t.replace(/\*\*/g, '')} /></strong> : <Links key={i} text={t.replace(/\*\*/g, '')} />));
  const lines = text.split('\n');
  return (
    <div className="space-y-1">
      {lines.map((l, i) => {
        const item = /^\s*(?:[-*•]|\d+\.)\s+(.*)$/.exec(l);
        if (item) return <div key={i} className="flex gap-2 pl-0.5"><span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-violet-400" aria-hidden /><span>{bold(item[1])}</span></div>;
        return l.trim() ? <p key={i}>{bold(l.replace(/^#+\s*/, ''))}</p> : null;
      })}
    </div>
  );
}

/** The right edge drags the card's width (or the arrow keys when focused). A double-click goes back to the default. */
function WidthHandle({ width, maxW, onWidth }: { width: number; maxW: number; onWidth: (w: number, save?: boolean) => void }) {
  const drag = useRef<{ x: number; w: number; next: number } | null>(null);
  const clamp = (w: number) => Math.round(Math.min(maxW, Math.max(320, w)));
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize Ask"
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize. Double-click for the default width."
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, w: width, next: width };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        d.next = clamp(d.w + e.clientX - d.x);
        onWidth(d.next, false);
      }}
      onPointerUp={() => {
        const d = drag.current;
        drag.current = null;
        if (d) onWidth(d.next);
      }}
      onPointerCancel={() => (drag.current = null)}
      onDoubleClick={() => onWidth(CHAT_W_DEFAULT)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          onWidth(clamp(width + (e.key === 'ArrowRight' ? 24 : -24)));
        }
      }}
      className="group absolute inset-y-6 -right-1.5 z-10 flex w-3 cursor-col-resize touch-none items-center justify-center outline-none"
    >
      <span aria-hidden className="h-10 w-1 rounded-full bg-stone-300 opacity-0 transition group-hover:h-14 group-hover:bg-violet-500 group-hover:opacity-100 group-focus-visible:bg-violet-500 group-focus-visible:opacity-100" />
    </div>
  );
}

const SHADES = ['#c4b5fd', '#a78bfa', '#8b5cf6', '#7c3aed', '#818cf8'];
const hash = (i: number, n: number) => ((i * 7919 + 104729) % 997) % n;

/** Behind the card while an answer is on its way: faint dots with a slow wave of light across them. CSS only, and still
 *  under reduced motion. */
function ThinkingField() {
  const STEP = 14;
  const box = useRef<HTMLDivElement>(null);
  const [grid, setGrid] = useState({ cols: 0, rows: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setGrid({ cols: Math.max(1, Math.floor((el.clientWidth - 7) / STEP)), rows: Math.ceil((el.clientHeight - 16) / STEP) + 1 });
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} aria-hidden className="absolute inset-0" data-thinking>
      <style>{`@keyframes m5500-wave{0%,100%{opacity:.06;transform:scale(.8)}50%{opacity:.34;transform:scale(1)}}@media (prefers-reduced-motion:reduce){[data-thinking] i{animation:none!important;opacity:.16}}`}</style>
      <div className="grid justify-center gap-[9px] p-2" style={{ gridTemplateColumns: `repeat(${grid.cols}, 5px)` }}>
        {Array.from({ length: grid.cols * grid.rows }, (_, i) => {
          const col = i % grid.cols;
          const row = Math.floor(i / grid.cols);
          const delay = -(((col * 0.7 + row) * 95 + hash(i, 7) * 45) % 2800);
          return <i key={i} className="block h-[5px] w-[5px] rounded-full" style={{ background: SHADES[hash(i, SHADES.length)], animation: `m5500-wave 2800ms cubic-bezier(.45,0,.55,1) ${delay}ms infinite` }} />;
        })}
      </div>
    </div>
  );
}
