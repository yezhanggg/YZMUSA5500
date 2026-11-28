// The slides: a short, visual deck on why (the House Bill) and how (the method). One idea per slide, few words.
// Arrow keys, the buttons or a swipe move between slides. The slide number lives in the hash (#/slides/3).
import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Database, Map as MapIcon, Satellite, Shapes, TrendingUp, X } from 'lucide-react';
import { cx } from '../lib/cx';
import { HEADLINE } from '../lib/numbers';
import { href } from './route';
import { asset } from './config';

/** Where the bills stand. Change this one line when the Senate acts (session ends Nov 30, 2026). */
const SENATE_STATUS = 'Senate: in committee';

const TEAL = '#143c3c';
const GOLD = '#c9b458';
const a = HEADLINE.adus_by_2031;
const round500 = (v: number) => (Math.round(v / 500) * 500).toLocaleString('en-US');

function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-violet-600 sm:text-[15px]">{children}</p>;
}
function Big({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cx('font-display font-semibold leading-[1.02] tracking-tight text-slate-900', className ?? 'text-[44px] sm:text-[76px]')}>{children}</h2>;
}
function Line({ children }: { children: ReactNode }) {
  return <p className="mt-5 max-w-2xl text-[20px] leading-snug text-slate-600 sm:text-[26px]">{children}</p>;
}

/** A house, then a small backyard home that pops in beside it. */
function HouseAndAdu() {
  return (
    <svg viewBox="0 0 360 170" className="w-full max-w-[460px]" aria-hidden>
      <line x1="10" y1="150" x2="350" y2="150" stroke="#a8a29e" strokeWidth="2" />
      <motion.g initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5 }}>
        <path d="M40 80 L110 30 L180 80 Z" fill={TEAL} />
        <rect x="52" y="78" width="116" height="72" fill={TEAL} />
        <rect x="70" y="96" width="22" height="20" rx="2" fill="#f7f5f0" />
        <rect x="128" y="96" width="22" height="20" rx="2" fill="#f7f5f0" />
        <rect x="100" y="116" width="20" height="34" rx="2" fill="#f7f5f0" />
      </motion.g>
      <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.9, type: 'spring', stiffness: 260, damping: 14 }} style={{ originX: '270px', originY: '150px' }}>
        <path d="M230 108 L270 82 L310 108 Z" fill={GOLD} />
        <rect x="238" y="106" width="64" height="44" fill={GOLD} />
        <rect x="262" y="122" width="16" height="28" rx="2" fill="#f7f5f0" />
      </motion.g>
      <motion.text x="270" y="72" textAnchor="middle" fontSize="15" fontWeight="600" fill="#78716c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }}>
        ADU
      </motion.text>
    </svg>
  );
}

/** Three overlapping circles: an ADU gets built only in the middle. */
function ThreeCircles() {
  const C = [
    { x: 150, y: 115, label: 'Demand', sub: 'people + jobs', lx: 105, ly: 95, c: '#7fb2ad' },
    { x: 250, y: 115, label: 'Payoff', sub: 'rent > cost', lx: 295, ly: 95, c: '#aed0cc' },
    { x: 200, y: 200, label: 'Room', sub: 'space in the yard', lx: 200, ly: 262, c: '#d5e7e5' },
  ];
  return (
    <svg viewBox="0 0 400 300" className="w-full max-w-[520px]" aria-label="Demand, payoff and room overlap in the middle, where an ADU gets built">
      {C.map((c, i) => (
        <motion.circle key={c.label} cx={c.x} cy={c.y} r="92" fill={c.c} fillOpacity="0.75" style={{ mixBlendMode: 'multiply' }} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15 * i, type: 'spring', stiffness: 120, damping: 16 }} />
      ))}
      {C.map((c, i) => (
        <motion.g key={c.label + 't'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 + 0.1 * i }}>
          <text x={c.lx} y={c.ly} textAnchor="middle" fontSize="22" fontWeight="700" fill={TEAL} fontFamily="Source Serif 4, Georgia, serif">
            {c.label}
          </text>
          <text x={c.lx} y={c.ly + 20} textAnchor="middle" fontSize="13" fill="#475569">
            {c.sub}
          </text>
        </motion.g>
      ))}
      <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1, type: 'spring', stiffness: 300, damping: 12 }} style={{ originX: '200px', originY: '148px' }}>
        <circle cx="200" cy="148" r="26" fill={GOLD} />
        <text x="200" y="154" textAnchor="middle" fontSize="15" fontWeight="700" fill={TEAL}>
          ADU
        </text>
      </motion.g>
    </svg>
  );
}

/** Ten houses, one filled in: about one tract in ten pays off. */
function OneInTen() {
  return (
    <div className="mt-10 flex flex-wrap gap-2 sm:gap-4" aria-hidden>
      {Array.from({ length: 10 }, (_, i) => (
        <motion.svg key={i} viewBox="0 0 40 40" className="h-12 w-12 sm:h-20 sm:w-20" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.06 * i }}>
          <path d="M4 19 L20 5 L36 19 V36 H4 Z" fill={i === 0 ? TEAL : 'none'} stroke={i === 0 ? TEAL : '#d6d3d1'} strokeWidth="2.5" strokeLinejoin="round" />
        </motion.svg>
      ))}
    </div>
  );
}

/** Two bars: ADUs by 2031 under today's rules and under the bill. */
function TwoBars() {
  const rows = [
    { k: "Today's rules", v: a.current.mid, c: '#aed0cc' },
    { k: 'HB 2186', v: a.hb2186.mid, c: TEAL },
  ];
  return (
    <div className="mt-10 space-y-6 sm:mt-14">
      {rows.map((r, i) => (
        <div key={r.k}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[18px] font-semibold text-slate-700 sm:text-[22px]">{r.k}</span>
            <span className="font-display text-[30px] font-semibold text-slate-900 tnum sm:text-[44px]">~{round500(r.v)}</span>
          </div>
          <div className="mt-2 h-6 rounded-full bg-stone-200/70 sm:h-8">
            <motion.div className="h-full rounded-full" style={{ background: r.c }} initial={{ width: 0 }} animate={{ width: `${Math.max((r.v / a.hb2186.mid) * 100, 1.5)}%` }} transition={{ delay: 0.3 + 0.4 * i, duration: 0.9, ease: 'easeOut' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

const STEPS = [
  { icon: Database, k: 'Collect', v: '8 sources · Census API' },
  { icon: Shapes, k: 'Group', v: 'K-means' },
  { icon: Satellite, k: 'Measure', v: 'Rasters · OSMnx' },
  { icon: TrendingUp, k: 'Predict', v: 'Machine learning' },
];

/** Each slide: a short label for the dots, and what it shows. */
const SLIDES: { label: string; body: ReactNode }[] = [
  {
    label: 'One lot, two homes',
    body: (
      <div className="grid items-center gap-8 md:grid-cols-[1.1fr_1fr]">
        <div>
          <Kicker>Pennsylvania · HB 2186</Kicker>
          <Big className="mt-4 text-[52px] sm:text-[88px]">
            One lot.
            <br />
            Two homes.
          </Big>
          <p className="mt-6 text-[16px] text-stone-500 sm:text-[18px]">Ye Zhang · MUSA 5500 · Fall 2026</p>
        </div>
        <HouseAndAdu />
      </div>
    ),
  },
  {
    label: 'The bill',
    body: (
      <div>
        <Kicker>The bill</Kicker>
        <Big className="mt-3 text-[72px] sm:text-[140px]">HB 2186</Big>
        <Line>One backyard home, allowed on every home lot in the state.</Line>
        <div className="mt-10 max-w-xl">
          <div className="flex h-9 overflow-hidden rounded-full text-[14px] font-semibold sm:h-11 sm:text-[16px]">
            <motion.div className="flex items-center pl-4 text-white" style={{ background: TEAL }} initial={{ width: '50%' }} animate={{ width: `${(139 / 201) * 100}%` }} transition={{ duration: 0.8 }}>
              139 yes
            </motion.div>
            <div className="flex flex-1 items-center justify-end bg-stone-300 pr-4 text-slate-700">62 no</div>
          </div>
          <p className="mt-3 text-[15px] text-stone-500 sm:text-[17px]">
            House: passed · <span className="font-semibold text-slate-700">{SENATE_STATUS}</span>
          </p>
        </div>
      </div>
    ),
  },
  {
    label: 'The catch',
    body: (
      <div>
        <Kicker>The catch</Kicker>
        <div className="mt-2 flex items-end gap-5">
          <motion.span className="font-display text-[130px] font-semibold leading-none text-violet-800 sm:text-[220px]" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
            10
          </motion.span>
        </div>
        <Line>About how many legal ADUs Philadelphia has built since it allowed them in 2012.</Line>
        <p className="mt-10 font-display text-[34px] font-semibold text-slate-900 sm:text-[52px]">Legal ≠ built.</p>
      </div>
    ),
  },
  {
    label: 'The test',
    body: (
      <div className="grid items-center gap-6 md:grid-cols-[1fr_1.1fr]">
        <div>
          <Kicker>The test</Kicker>
          <Big className="mt-3 text-[40px] sm:text-[64px]">Built only where all three meet.</Big>
        </div>
        <ThreeCircles />
      </div>
    ),
  },
  {
    label: 'Method',
    body: (
      <div>
        <Kicker>Method</Kicker>
        <Big className="mt-3 text-[40px] sm:text-[64px]">{HEADLINE.tracts.toLocaleString('en-US')} tracts. Four steps.</Big>
        <div className="relative mt-12">
        <div className="absolute left-[12%] right-[12%] top-9 hidden h-[2px] bg-stone-300 md:block" aria-hidden />
        <ol className="relative grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <motion.li key={s.k} className="relative flex flex-col items-center text-center" initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 * i }}>
              <span className="grid h-[72px] w-[72px] place-items-center rounded-full text-white ring-8 ring-[#f7f5f0]" style={{ background: TEAL }}>
                <s.icon className="h-8 w-8" />
              </span>
              <span className="mt-4 text-[22px] font-semibold text-slate-900 sm:text-[26px]">{s.k}</span>
              <span className="mt-1 text-[15px] text-slate-500 sm:text-[17px]">{s.v}</span>
            </motion.li>
          ))}
        </ol>
        </div>
      </div>
    ),
  },
  {
    label: 'Payoff',
    body: (
      <div>
        <Kicker>Does it pay?</Kicker>
        <Big>1 in 10 tracts.</Big>
        <OneInTen />
        <Line>Where rent covers a 600 sq ft unit. Mostly around Philadelphia.</Line>
      </div>
    ),
  },
  {
    label: 'By 2031',
    body: (
      <div>
        <Kicker>ADUs by 2031</Kicker>
        <Big>The bill: about 13× more.</Big>
        <TwoBars />
        <p className="mt-8 text-[16px] text-stone-500 sm:text-[18px]">Estimates with a range. Rent still decides where.</p>
      </div>
    ),
  },
  {
    label: 'Try it',
    body: (
      <div className="grid items-center gap-8 md:grid-cols-[1fr_1.15fr]">
        <div>
          <Kicker>Try it</Kicker>
          <Big className="mt-3 text-[48px] sm:text-[80px]">Find your town.</Big>
          <a href={href('map')} className="mt-10 inline-flex items-center gap-2.5 rounded-xl bg-violet-800 px-6 py-3.5 text-[18px] font-semibold text-white transition hover:bg-violet-900">
            <MapIcon className="h-5 w-5" /> Open the tool
          </a>
        </div>
        <motion.img src={asset('docs/figures/04_payoff_map.png')} alt="Map of where a backyard home pays off in Pennsylvania" className="w-full rounded-xl bg-white p-2 ring-1 ring-stone-300" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }} />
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
    <MotionConfig reducedMotion="user">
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
            <motion.section key={at} aria-label={`Slide ${at + 1}: ${SLIDES[at].label}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }} className="mx-auto w-full max-w-5xl py-6" data-slide={at + 1}>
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
    </MotionConfig>
  );
}
