// Desktop and laptop, bottom left: one box for an address or a question, and Ask joined on top of it once the box is
// clicked (the lot tool's layout, MUSA 6950). A question is not looked up as an address. The list above the box shows
// the addresses found, with "Ask" as the last row, so Enter on a plain phrase can still go either way.
// Ask reaches up to just under the Controls panel and follows it as cards open and close.
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, Loader2, MapPin, Search as SearchIcon, Sparkles, X } from 'lucide-react';
import { cx } from '../lib/cx';
import Ask from './Ask';
import { find, type Hit } from './AddressSearch';
import { pickSpot, clearSpot } from './actions';
import { useTool } from './store';
import { CHAT_H_MIN, CHAT_W_MIN, GUTTER, PANEL_TOP, useChatOpen, useChatSize, useSides } from './layout';

/** The box with the card's footer around it. */
export const DOCK_BAR_H = 64;
const SHOW_BTN_H = 44;

const ASK_WORDS = new Set(['what', 'whats', "what's", 'where', 'which', 'why', 'how', 'who', 'when', 'is', 'are', 'can', 'could', 'would', 'should', 'does', 'do', 'did', 'will', 'tell', 'show', 'compare', 'explain', 'list', 'rank', 'find', 'take', 'zoom', 'go', 'top', 'most']);
export const looksLikeAddress = (t: string) => /^\s*\d+[a-z]?\s+\S/i.test(t);
export function looksLikeQuestion(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (t.endsWith('?')) return true;
  if (looksLikeAddress(t)) return false;
  const words = t.toLowerCase().split(/\s+/);
  return ASK_WORDS.has(words[0].replace(/[^a-z']/g, '')) || words.length >= 6;
}

/** The bottom edge of the Controls panel on screen, kept current as it grows, shrinks or hides. */
function useControlsBottom(): number {
  const leftOpen = useSides((s) => s.left);
  const [bottom, setBottom] = useState(PANEL_TOP + SHOW_BTN_H);
  useEffect(() => {
    if (!leftOpen) return void setBottom(GUTTER + SHOW_BTN_H);
    let el: Element | null = null;
    const read = () => el && setBottom(Math.round(el.getBoundingClientRect().bottom));
    const ro = new ResizeObserver(read);
    let t = 0;
    const findPanel = () => {
      el = document.querySelector('aside[aria-label="Map controls"]');
      if (el) {
        ro.observe(el);
        read();
      } else t = window.setTimeout(findPanel, 100);
    };
    t = window.setTimeout(findPanel, 0);
    window.addEventListener('resize', read);
    const settle = window.setTimeout(read, 700);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(settle);
      ro.disconnect();
      window.removeEventListener('resize', read);
    };
  }, [leftOpen]);
  return bottom;
}

export default function AskDock({ maxW, vh }: { maxW: number; vh: number }) {
  const open = useChatOpen((s) => s.open && !s.hidden);
  const w = useChatSize((s) => s.w);
  const setW = useChatSize((s) => s.setW);
  const top = useControlsBottom() + GUTTER;
  const max = Math.max(CHAT_W_MIN, maxW);
  const width = Math.round(Math.min(max, Math.max(CHAT_W_MIN, w)));
  const height = Math.max(CHAT_H_MIN, vh - GUTTER - DOCK_BAR_H - top);
  return (
    <div className="pointer-events-none absolute z-40 flex flex-col justify-end [&>*]:pointer-events-auto" style={{ left: GUTTER, bottom: GUTTER, width }} data-ask-dock>
      <AnimatePresence>{open && <Ask key="ask" style={{ height }} width={width} maxW={max} onWidth={setW} onClose={() => useChatOpen.getState().setOpen(false)} />}</AnimatePresence>
      <div className={open ? 'rounded-b-[24px] bg-white/95 px-3 pb-3 pt-1 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-900/[0.06] backdrop-blur-xl [clip-path:inset(0_-60px_-60px_-60px)]' : undefined}>
        <DockSearch joined={open} />
      </div>
    </div>
  );
}

/** The box: an address (Photon, the same search as the panel's) or a question for Ask. */
function DockSearch({ joined }: { joined: boolean }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [active, setActive] = useState(0);
  const [listOpen, setListOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const ready = useTool((s) => s.status === 'ready');
  const spot = useTool((s) => !!s.spot);
  const ctl = useRef<AbortController | null>(null);
  const picked = useRef<string | null>(null);
  const text = q.trim();
  const question = looksLikeQuestion(text);

  const run = async (t: string) => {
    ctl.current?.abort();
    const c = (ctl.current = new AbortController());
    setLoading(true);
    try {
      const r = await find(t, c.signal);
      if (ctl.current !== c) return [];
      setHits(r);
      setActive(0);
      setListOpen(picked.current === null);
      setNote(null);
      return r;
    } catch {
      if (ctl.current === c) setNote('The address search is not answering. Click the map instead.');
      return [];
    } finally {
      if (ctl.current === c) {
        setLoading(false);
        setSearched(t);
      }
    }
  };

  useEffect(() => {
    if (picked.current !== null && text === picked.current) return;
    if (text.length < 3 || question) {
      ctl.current?.abort();
      setHits([]);
      setLoading(false);
      return;
    }
    const t = setTimeout(() => void run(text), 350);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  // A real address with matches: the card steps aside so the list shows.
  const addressing = looksLikeAddress(text) && hits.length > 0 && listOpen;
  useEffect(() => {
    useChatOpen.getState().setHidden(addressing);
  }, [addressing]);

  const pick = (h: Hit) => {
    picked.current = h.label;
    ctl.current?.abort();
    setQ(h.label);
    setHits([]);
    setListOpen(false);
    setLoading(false);
    useChatOpen.setState({ open: false, hidden: false });
    useTool.getState().set({ resultsOpen: true, sheetOpen: true });
    void pickSpot(h.pt, h.label);
  };
  const askNow = (t: string) => {
    ctl.current?.abort();
    picked.current = null;
    setQ('');
    setHits([]);
    setListOpen(false);
    setLoading(false);
    setNote(null);
    useChatOpen.getState().ask(t);
  };

  const askRow = text.length > 0 && (question || (!loading && searched === text));
  const rows = hits.length + (askRow ? 1 : 0);
  const askAt = hits.length;

  const enter = async () => {
    if (!text) return;
    if (question || (askRow && active === askAt && hits.length > 0)) return askNow(text);
    let list = hits;
    if (!list.length && looksLikeAddress(text)) list = await run(text);
    if (list.length) pick(list[Math.min(active, list.length - 1)]);
    else askNow(text);
  };

  const showList = listOpen && rows > 0;
  return (
    <div className="relative">
      <div className={cx('flex items-center gap-2 pl-4 pr-1.5 ring-1 transition-shadow', joined ? 'h-11 rounded-full bg-stone-100 ring-stone-200' : 'h-12 rounded-full bg-white/95 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.45)] backdrop-blur', showList ? 'ring-violet-400' : 'ring-stone-300 hover:ring-stone-400 focus-within:shadow-[0_0_0_4px_rgba(124,58,237,0.12)] focus-within:ring-violet-400')}>
        {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-violet-600" /> : question ? <Sparkles className="h-4 w-4 shrink-0 text-violet-600" /> : <SearchIcon className="h-4 w-4 shrink-0 text-slate-500" />}
        <input
          value={q}
          onChange={(e) => {
            picked.current = null;
            setQ(e.target.value);
            setListOpen(true);
            setNote(null);
          }}
          onFocus={() => {
            if (picked.current === null) setListOpen(true);
            useChatOpen.getState().setOpen(true);
          }}
          onClick={() => useChatOpen.getState().setOpen(true)}
          onBlur={() => setTimeout(() => setListOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setListOpen(true);
              // The list opens upward: Up moves toward the first row.
              setActive((a) => Math.max(0, Math.min(rows - 1, a + (e.key === 'ArrowUp' ? -1 : 1))));
            } else if (e.key === 'Enter') {
              e.preventDefault();
              void enter();
            } else if (e.key === 'Escape') setListOpen(false);
          }}
          disabled={!ready}
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-autocomplete="list"
          aria-label="Search an address in Pennsylvania, or ask a question"
          placeholder={ready ? 'Search an address or ask a question' : 'Loading map data…'}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-body text-slate-900 outline-none placeholder:text-slate-500 disabled:cursor-wait [&::-webkit-search-cancel-button]:hidden"
        />
        {(q || spot) && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              picked.current = null;
              setQ('');
              setHits([]);
              setNote(null);
              clearSpot();
            }}
            className="tap grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-stone-200/70 hover:text-slate-900"
            aria-label="Clear the box and the picked area"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {text && (
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => void enter()} aria-label={question ? 'Ask' : 'Search'} title={question ? 'Ask' : 'Search'} className="tap grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-600 text-white shadow-sm transition hover:bg-violet-700">
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
      </div>
      <AnimatePresence>
        {showList && (
          <motion.ul role="listbox" initial={{ opacity: 0, y: 4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.14 }} style={{ transformOrigin: 'bottom center' }} className="scroll-quiet absolute inset-x-0 bottom-full z-50 mb-1.5 max-h-80 overflow-auto rounded-2xl bg-white p-1 shadow-2xl ring-1 ring-black/5">
            {hits.map((h, i) => (
              <li key={`${h.label}-${i}`}>
                <button type="button" role="option" aria-selected={i === active} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(h)} onMouseEnter={() => setActive(i)} className={cx('flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left', i === active && 'bg-violet-50')}>
                  <MapPin className={cx('h-4 w-4 shrink-0', i === active ? 'text-violet-600' : 'text-slate-400')} />
                  <span className="min-w-0 flex-1 truncate text-small font-medium text-slate-900">{h.label}</span>
                </button>
              </li>
            ))}
            {askRow && (
              <li className={cx(hits.length > 0 && 'mt-1 border-t border-stone-100 pt-1')}>
                <button type="button" role="option" aria-selected={active === askAt} onMouseDown={(e) => e.preventDefault()} onClick={() => askNow(text)} onMouseEnter={() => setActive(askAt)} className={cx('flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left', active === askAt && 'bg-violet-50')} data-ask-row>
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-violet-600 text-white" aria-hidden>
                    <Sparkles className="h-3 w-3" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-small font-semibold text-violet-800">Ask</span>
                    <span className="block truncate text-caption text-slate-500">{text}</span>
                  </span>
                </button>
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
      {note && <p role="status" className="absolute inset-x-0 bottom-full mb-1.5 rounded-xl bg-white px-3 py-2 text-small text-rose-700 shadow-lg ring-1 ring-rose-200">{note}</p>}
    </div>
  );
}
