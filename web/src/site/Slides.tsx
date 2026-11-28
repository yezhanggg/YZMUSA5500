// The slides: a short deck on why (the House Bill) and how (the method). Arrow keys, a click on the sides, or a swipe
// move between slides. The slide number lives in the hash (#/slides/3), so a link can open any slide.
import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Map as MapIcon, X } from 'lucide-react';
import { cx } from '../lib/cx';
import { HEADLINE } from '../lib/numbers';
import { href } from './route';

const n = (v: number) => Math.round(v).toLocaleString('en-US');
const rounded = (v: number) => `~${(Math.round(v / 500) * 500).toLocaleString('en-US')}`;

function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-violet-700 sm:text-[15px]">{children}</p>;
}
function Title({ children }: { children: ReactNode }) {
  return <h2 className="mt-3 font-display text-[34px] font-semibold leading-[1.1] tracking-tight text-slate-900 sm:text-[52px]">{children}</h2>;
}
function Points({ items }: { items: ReactNode[] }) {
  return (
    <ul className="mt-8 space-y-4 sm:mt-10 sm:space-y-5">
      {items.map((x, i) => (
        <li key={i} className="flex gap-4 text-[19px] leading-snug text-slate-700 sm:text-[24px]">
          <span className="mt-[0.55em] h-2 w-2 shrink-0 rounded-full bg-violet-700" aria-hidden />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

const a = HEADLINE.adus_by_2031;

/** Each slide: a short label for the dots, and what it shows. */
const SLIDES: { label: string; body: ReactNode }[] = [
  {
    label: 'Title',
    body: (
      <div>
        <Kicker>MUSA 5500 · Fall 2026 · Ye Zhang</Kicker>
        <h1 className="mt-4 font-display text-[40px] font-semibold leading-[1.05] tracking-tight text-slate-900 sm:text-[68px]">Backyard homes for Pennsylvania?</h1>
        <p className="mt-6 max-w-2xl text-[20px] leading-snug text-slate-600 sm:text-[26px]">Housing demand and ADU potential across the state.</p>
      </div>
    ),
  },
  {
    label: 'The bill',
    body: (
      <div>
        <Kicker>Why this project</Kicker>
        <Title>House Bill 2186</Title>
        <Points
          items={[
            <>It would allow one <b className="text-slate-900">ADU</b> on every home lot in Pennsylvania.</>,
            'An ADU is a small second home on a house lot. Think backyard cottage or garage unit.',
            'Every town with zoning, Philadelphia and Pittsburgh included.',
            'It passed the House 139 to 62. It now sits in a Senate committee.',
          ]}
        />
      </div>
    ),
  },
  {
    label: 'The problem',
    body: (
      <div>
        <Kicker>The problem</Kicker>
        <Title>Legal does not mean built</Title>
        <p className="mt-6 max-w-3xl text-[19px] leading-snug text-slate-700 sm:text-[24px]">Philadelphia has allowed ADUs since 2012. Only about 10 have been built legally.</p>
        <p className="mt-8 text-[17px] font-semibold text-slate-900 sm:text-[20px]">An ADU gets built where three things line up:</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3 sm:gap-4">
          {[
            ['Demand', 'People and jobs are growing.'],
            ['Payoff', 'The rent covers the cost to build.'],
            ['Room', 'The yard has space for a unit.'],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-white px-5 py-4 ring-1 ring-stone-300">
              <div className="font-display text-[24px] font-semibold text-violet-800 sm:text-[28px]">{k}</div>
              <div className="mt-1 text-[16px] text-slate-600 sm:text-[18px]">{v}</div>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    label: 'Question',
    body: (
      <div>
        <Kicker>The question</Kicker>
        <Title>If the bill passes, where would ADUs actually get built?</Title>
        <Points
          items={[
            'Where are people and jobs growing?',
            'Where would an ADU pay for itself?',
            "How many by 2031, under today's rules and under the bill?",
          ]}
        />
        <p className="mt-8 text-[16px] text-stone-500 sm:text-[18px]">All {n(HEADLINE.tracts)} census tracts in Pennsylvania, 2010 to today.</p>
      </div>
    ),
  },
  {
    label: 'Method',
    body: (
      <div>
        <Kicker>Method</Kicker>
        <Title>Four steps</Title>
        <ol className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-4">
          {[
            ['Collect', 'Census API, jobs, permits, migration, loan rates, land cover and OpenStreetMap. All joined to tracts.'],
            ['Group', 'Compare growth before and after 2019. Group tracts by trend with K-means.'],
            ['Measure', 'Developed land from satellite rasters. Jobs within 30 minutes on the street network (OSMnx).'],
            ['Predict', 'Test where rent covers the cost. A machine learning model forecasts ADUs by 2031.'],
          ].map(([k, v], i) => (
            <li key={k} className="flex gap-4 rounded-xl bg-white px-5 py-4 ring-1 ring-stone-300">
              <span className="font-display text-[30px] font-semibold leading-none text-violet-800 tnum">{i + 1}</span>
              <span>
                <span className="block text-[20px] font-semibold text-slate-900 sm:text-[22px]">{k}</span>
                <span className="mt-1 block text-[15px] leading-snug text-slate-600 sm:text-[17px]">{v}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    ),
  },
  {
    label: 'Result',
    body: (
      <div>
        <Kicker>What it shows</Kicker>
        <Title>The bill opens the door. The rent decides.</Title>
        <dl className="mt-8 grid gap-6 sm:mt-12 sm:grid-cols-3 sm:gap-8">
          {[
            [`${Math.round(HEADLINE.pays_share * 100)}%`, 'of tracts where an ADU pays off today'],
            [rounded(a.current.mid), "ADUs by 2031 under today's rules"],
            [rounded(a.hb2186.mid), 'ADUs by 2031 under HB 2186'],
          ].map(([v, k]) => (
            <div key={k}>
              <dd className="font-display text-[44px] font-semibold leading-none tracking-tight text-violet-800 sm:text-[60px]">{v}</dd>
              <dt className="mt-3 text-[17px] leading-snug text-slate-700 sm:text-[20px]">{k}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-10 text-[16px] text-stone-500 sm:text-[18px]">Estimates with a range. The bill is not law yet.</p>
      </div>
    ),
  },
  {
    label: 'Try it',
    body: (
      <div>
        <Kicker>Try it</Kicker>
        <Title>See your town on the map</Title>
        <p className="mt-6 max-w-2xl text-[19px] leading-snug text-slate-700 sm:text-[24px]">Switch between today's rules and the bill. Play growth year by year. Click any place to see if an ADU pays off.</p>
        <a href={href('map')} className="mt-10 inline-flex items-center gap-2.5 rounded-xl bg-violet-800 px-6 py-3.5 text-[18px] font-semibold text-white transition hover:bg-violet-900">
          <MapIcon className="h-5 w-5" /> Open the tool
        </a>
      </div>
    ),
  },
];

export default function Slides({ sub }: { sub: string | null }) {
  const at = Math.min(Math.max((Number(sub) || 1) - 1, 0), SLIDES.length - 1);
  const go = (i: number) => {
    const j = Math.min(Math.max(i, 0), SLIDES.length - 1);
    if (j !== at) window.location.replace(href('slides', String(j + 1)));
  };
  const goRef = useRef(go);
  goRef.current = go;

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const g = goRef.current;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) g(at + 1);
      else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) g(at - 1);
      else if (e.key === 'Home') g(0);
      else if (e.key === 'End') g(SLIDES.length - 1);
      else if (e.key === 'Escape') window.location.hash = href('home');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [at]);

  // A swipe left or right on a phone.
  const touch = useRef<number | null>(null);

  return (
    <div
      className="relative flex h-dvh flex-col overflow-hidden bg-[#f7f5f0]"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 50) go(at + (dx < 0 ? 1 : -1));
      }}
    >
      <header className="flex h-14 shrink-0 items-center justify-between px-4 sm:px-8">
        <a href={href('home')} className="tap inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-small font-semibold text-slate-600 hover:text-slate-900">
          <X className="h-4 w-4" /> Close
        </a>
        <span className="text-small font-semibold text-stone-500 tnum" aria-live="polite">
          {at + 1} / {SLIDES.length}
        </span>
      </header>

      <main className="flex min-h-0 flex-1 items-center overflow-y-auto px-6 sm:px-16">
        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={at}
            aria-label={`Slide ${at + 1}: ${SLIDES[at].label}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="mx-auto w-full max-w-5xl py-6"
            data-slide={at + 1}
          >
            {SLIDES[at].body}
          </motion.section>
        </AnimatePresence>
      </main>

      <footer className="flex h-16 shrink-0 items-center justify-between gap-4 px-4 sm:px-8">
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous slide" className="tap grid h-11 w-11 place-items-center rounded-full bg-white text-slate-700 ring-1 ring-stone-300 transition hover:text-slate-900 disabled:opacity-30">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <nav aria-label="Slides" className="flex items-center gap-2">
          {SLIDES.map((s, i) => (
            <button key={s.label} type="button" onClick={() => go(i)} aria-label={`Slide ${i + 1}: ${s.label}`} aria-current={i === at ? 'step' : undefined} className={cx('h-2.5 rounded-full transition-all', i === at ? 'w-7 bg-violet-800' : 'w-2.5 bg-stone-300 hover:bg-stone-400')} />
          ))}
        </nav>
        <button type="button" onClick={() => go(at + 1)} disabled={at === SLIDES.length - 1} aria-label="Next slide" className="tap grid h-11 w-11 place-items-center rounded-full bg-violet-800 text-white transition hover:bg-violet-900 disabled:opacity-30">
          <ArrowRight className="h-5 w-5" />
        </button>
      </footer>
    </div>
  );
}
