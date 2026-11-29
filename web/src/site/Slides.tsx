// The slides: a short, visual deck on why (the House Bill) and how (the method). One idea per slide, few words, and
// something to touch on most slides. Slides swing in from the side you are heading (3D, no blank gap between them).
// Arrow keys, the buttons or a swipe move between slides. The slide number lives in the hash (#/slides/3).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useTransform } from 'motion/react';
import { ArrowLeft, ArrowRight, Database, Map as MapIcon, MousePointerClick, Satellite, Shapes, TrendingUp, X } from 'lucide-react';
import { cx } from '../lib/cx';
import { HEADLINE } from '../lib/numbers';
import { WarpCarousel, type WarpCard } from '../components/ui/warp-carousel';
import Tilt from '../components/Tilt';
import { href } from './route';
import { asset } from './config';

/** Where the bills stand. Change this one line when the Senate acts (session ends Nov 30, 2026). */
const SENATE_STATUS = 'Senate: in committee';

const TEAL = '#143c3c';
const GOLD = '#c9b458';
const a = HEADLINE.adus_by_2031;
const round500 = (v: number) => (Math.round(v / 500) * 500).toLocaleString('en-US');
const SPRING = { type: 'spring', stiffness: 220, damping: 24 } as const;

function Kicker({ children }: { children: ReactNode }) {
  return <p className="inline-flex w-fit rounded-full bg-white/55 px-3 py-1 text-[12px] font-semibold uppercase tracking-[0.18em] text-violet-700 ring-1 ring-white/70 backdrop-blur sm:text-[13px]">{children}</p>;
}
function Big({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cx('font-display font-semibold leading-[1.02] tracking-tight text-slate-900', className ?? 'mt-4 text-[44px] sm:text-[76px]')}>{children}</h2>;
}
function Line({ children }: { children: ReactNode }) {
  return <p className="mt-5 max-w-2xl text-[20px] leading-snug text-slate-600 sm:text-[26px]">{children}</p>;
}
function Hint({ children }: { children: ReactNode }) {
  return (
    <p className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-stone-500 sm:text-[14px]">
      <MousePointerClick className="h-4 w-4" /> {children}
    </p>
  );
}

/** A number that counts to its value. */
function Count({ to, decimals = 0, prefix = '', suffix = '' }: { to: number; decimals?: number; prefix?: string; suffix?: string }) {
  const v = useMotionValue(0);
  const text = useTransform(v, (x) => `${prefix}${x.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`);
  useEffect(() => {
    const c = animate(v, to, { duration: 0.9, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [to, v]);
  return <motion.span>{text}</motion.span>;
}

/** Glass pills: pick one. */
function Pills<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="glass inline-flex rounded-full p-1">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={cx('relative rounded-full px-4 py-2 text-[15px] font-semibold sm:px-5 sm:text-[17px]', value === o.value ? 'text-white' : 'text-slate-600 hover:text-slate-900')}>
          {value === o.value && <motion.span layoutId={`pill-${label}`} className="absolute inset-0 rounded-full bg-violet-800 shadow-[0_8px_18px_-8px_rgb(20_60_60/0.8)]" transition={SPRING} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ slides

function TitleSlide() {
  const [k, setK] = useState(0);
  return (
    <div className="grid items-center gap-8 md:grid-cols-[1.1fr_1fr]">
      <div>
        <Kicker>Pennsylvania · HB 2186</Kicker>
        <Big className="mt-5 text-[54px] sm:text-[92px]">
          {['One lot.', 'Two homes.'].map((w, i) => (
            <motion.span key={w} className="block" initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ ...SPRING, delay: 0.15 + i * 0.25 }}>
              {i ? <span className="bg-gradient-to-r from-violet-800 via-violet-500 to-[#b39b3c] bg-clip-text text-transparent">{w}</span> : w}
            </motion.span>
          ))}
        </Big>
        <p className="mt-6 text-[16px] text-stone-500 sm:text-[18px]">Ye Zhang · MUSA 5500 · Fall 2026</p>
      </div>
      <Tilt className="rounded-[36px]">
        <button type="button" onClick={() => setK(k + 1)} aria-label="Play the house animation again" className="glass block w-full rounded-[36px] p-6 sm:p-8">
          <svg key={k} viewBox="0 0 360 170" className="w-full" aria-hidden>
            <line x1="10" y1="150" x2="350" y2="150" stroke="#a8a29e" strokeWidth="2" strokeLinecap="round" />
            <motion.g initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...SPRING, delay: 0.1 }}>
              <path d="M40 80 L110 30 L180 80 Z" fill={TEAL} strokeLinejoin="round" />
              <rect x="52" y="78" width="116" height="72" rx="4" fill={TEAL} />
              <rect x="70" y="96" width="22" height="20" rx="4" fill="#f4f2ec" />
              <rect x="128" y="96" width="22" height="20" rx="4" fill="#f4f2ec" />
              <rect x="100" y="116" width="20" height="34" rx="4" fill="#f4f2ec" />
            </motion.g>
            <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.9, type: 'spring', stiffness: 260, damping: 12 }} style={{ originX: '270px', originY: '150px' }}>
              <path d="M230 108 L270 82 L310 108 Z" fill={GOLD} />
              <rect x="238" y="106" width="64" height="44" rx="4" fill={GOLD} />
              <rect x="262" y="122" width="16" height="28" rx="3" fill="#f4f2ec" />
            </motion.g>
            {[0, 1, 2].map((i) => (
              <motion.circle key={i} cx={270} cy={120} r="10" fill="none" stroke={GOLD} strokeWidth="2" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 4, opacity: [0, 0.6, 0] }} transition={{ delay: 1 + i * 0.18, duration: 1.1 }} style={{ originX: '270px', originY: '120px' }} />
            ))}
            <motion.text x="270" y="70" textAnchor="middle" fontSize="15" fontWeight="700" fill="#78716c" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4 }}>
              ADU
            </motion.text>
          </svg>
        </button>
      </Tilt>
    </div>
  );
}

function BillSlide() {
  return (
    <div>
      <Kicker>The bill</Kicker>
      <Big className="mt-4 text-[76px] sm:text-[150px]">
        <motion.span className="inline-block bg-gradient-to-br from-slate-900 via-violet-800 to-violet-500 bg-clip-text text-transparent" initial={{ letterSpacing: '0.2em', opacity: 0 }} animate={{ letterSpacing: '-0.02em', opacity: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
          HB 2186
        </motion.span>
      </Big>
      <Line>One backyard home, allowed on every home lot in the state.</Line>
      <div className="glass mt-10 max-w-xl rounded-[28px] p-4 sm:p-5">
        <div className="flex h-11 overflow-hidden rounded-full bg-stone-200/60 text-[15px] font-semibold sm:h-12 sm:text-[17px]">
          <motion.div className="flex items-center whitespace-nowrap rounded-full pl-5 text-white" style={{ background: `linear-gradient(90deg, ${TEAL}, #2f746f)` }} initial={{ width: '0%' }} animate={{ width: `${(139 / 201) * 100}%` }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}>
            <Count to={139} />
            &nbsp;yes
          </motion.div>
          <div className="flex flex-1 items-center justify-end pr-5 text-slate-600">62 no</div>
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-[15px] text-stone-500 sm:text-[16px]">
          <span className="rounded-full bg-emerald-100/80 px-2.5 py-0.5 font-semibold text-emerald-800">House: passed</span>
          <span className="rounded-full bg-amber-100/80 px-2.5 py-0.5 font-semibold text-amber-800">{SENATE_STATUS}</span>
        </p>
      </div>
    </div>
  );
}

function CatchSlide() {
  return (
    <div className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
      <motion.div className="glass-dark grid aspect-square w-56 place-items-center rounded-[48px] sm:w-80" initial={{ rotate: -8, scale: 0.7, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
        <span className="font-display text-[140px] font-semibold leading-none text-white sm:text-[210px]">
          <Count to={10} />
        </span>
      </motion.div>
      <div>
        <Kicker>The catch</Kicker>
        <Line>About how many legal ADUs Philadelphia has built since it allowed them in 2012.</Line>
        <motion.p className="mt-8 font-display text-[40px] font-semibold text-slate-900 sm:text-[60px]" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ ...SPRING, delay: 0.6 }}>
          Legal ≠ built.
        </motion.p>
      </div>
    </div>
  );
}

const CIRCLES = [
  { k: 'Demand', sub: 'people + jobs', how: 'Growth in people, jobs and rent, before and after 2019. Grouped with K-means.', x: 150, y: 115, lx: 105, ly: 95, c: '#7fb2ad' },
  { k: 'Payoff', sub: 'rent > cost', how: 'Does the rent cover a 600 sq ft unit, borrowed over 30 years?', x: 250, y: 115, lx: 295, ly: 95, c: '#aed0cc' },
  { k: 'Room', sub: 'space in the yard', how: 'Lots with space for a unit, measured in Philadelphia and Pittsburgh.', x: 200, y: 200, lx: 200, ly: 262, c: '#d5e7e5' },
];

function TestSlide() {
  const [on, setOn] = useState<string | null>(null);
  const pick = CIRCLES.find((c) => c.k === on);
  return (
    <div className="grid items-center gap-6 md:grid-cols-[1fr_1.1fr]">
      <div>
        <Kicker>The test</Kicker>
        <Big className="mt-4 text-[40px] sm:text-[64px]">Built only where all three meet.</Big>
        <div className="mt-6 min-h-[96px]">
          <AnimatePresence mode="wait">
            {pick ? (
              <motion.div key={pick.k} className="glass rounded-3xl px-5 py-4" initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={SPRING}>
                <div className="font-display text-[22px] font-semibold text-violet-800">{pick.k}</div>
                <div className="mt-1 text-[16px] text-slate-600 sm:text-[18px]">{pick.how}</div>
              </motion.div>
            ) : (
              <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Hint>Point at a circle to see how it was measured.</Hint>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <svg viewBox="0 0 400 300" className="w-full max-w-[540px] overflow-visible" role="group" aria-label="Demand, payoff and room overlap in the middle, where an ADU gets built">
        {CIRCLES.map((c, i) => (
          <motion.circle
            key={c.k}
            cx={c.x}
            cy={c.y}
            r="92"
            fill={c.c}
            style={{ mixBlendMode: 'multiply', cursor: 'pointer', originX: `${c.x}px`, originY: `${c.y}px` }}
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: on === c.k ? 1.06 : 1, opacity: on && on !== c.k ? 0.35 : 0.8 }}
            transition={{ delay: on === null ? 0.15 * i : 0, type: 'spring', stiffness: 160, damping: 16 }}
            onPointerEnter={() => setOn(c.k)}
            onPointerLeave={() => setOn(null)}
            onClick={() => setOn(on === c.k ? null : c.k)}
            tabIndex={0}
            aria-label={`${c.k}: ${c.how}`}
            onFocus={() => setOn(c.k)}
            onBlur={() => setOn(null)}
          />
        ))}
        {CIRCLES.map((c, i) => (
          <motion.g key={c.k + 't'} pointerEvents="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 + 0.1 * i }}>
            <text x={c.lx} y={c.ly} textAnchor="middle" fontSize="22" fontWeight="700" fill={TEAL} fontFamily="Source Serif 4, Georgia, serif">
              {c.k}
            </text>
            <text x={c.lx} y={c.ly + 20} textAnchor="middle" fontSize="13" fill="#475569">
              {c.sub}
            </text>
          </motion.g>
        ))}
        <motion.g pointerEvents="none" initial={{ scale: 0 }} animate={{ scale: [0, 1.15, 1] }} transition={{ delay: 1, duration: 0.6 }} style={{ originX: '200px', originY: '148px' }}>
          <motion.circle cx="200" cy="148" r="26" fill={GOLD} animate={{ r: [26, 29, 26] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }} />
          <text x="200" y="154" textAnchor="middle" fontSize="15" fontWeight="700" fill={TEAL}>
            ADU
          </text>
        </motion.g>
      </svg>
    </div>
  );
}

const STEPS = [
  { icon: Database, k: 'Collect', v: '8 sources · Census API', more: 'ACS and the census through the Census API, plus jobs, permits, migration, loan rates, land cover and OpenStreetMap. All moved to 2020 tracts.' },
  { icon: Shapes, k: 'Group', v: 'K-means', more: 'Growth before and after 2019, grouped into 7 trend groups with K-means. k from 2 to 10 was tested.' },
  { icon: Satellite, k: 'Measure', v: 'Rasters · OSMnx', more: 'Developed land from 30 m land cover rasters. Jobs within 30 minutes on the Philadelphia street network.' },
  { icon: TrendingUp, k: 'Predict', v: 'Machine learning', more: 'Rent against build cost, then gradient boosting tested with whole counties held out. ADUs by 2031 with a range.' },
];

function MethodSlide() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div>
      <Kicker>Method</Kicker>
      <Big className="mt-4 text-[40px] sm:text-[64px]">
        <Count to={HEADLINE.tracts} /> tracts. Four steps.
      </Big>
      <div className="relative mt-10">
        <svg className="absolute left-[12%] top-9 hidden h-1 w-[76%] md:block" viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden>
          <motion.line x1="0" y1="1" x2="100" y2="1" stroke="#a8a29e" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, delay: 0.2 }} vectorEffect="non-scaling-stroke" />
        </svg>
        <ol className="relative grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <motion.li key={s.k} initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...SPRING, delay: 0.15 * i }}>
              <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="group flex w-full flex-col items-center text-center">
                <motion.span className="grid h-[76px] w-[76px] place-items-center rounded-[26px] text-white ring-8 ring-white/40" style={{ background: `linear-gradient(150deg, #2f746f, ${TEAL})` }} whileHover={{ rotate: -6, scale: 1.08 }} animate={{ scale: open === i ? 1.1 : 1 }} transition={SPRING}>
                  <s.icon className="h-8 w-8" />
                </motion.span>
                <span className="mt-4 text-[22px] font-semibold text-slate-900 sm:text-[26px]">{s.k}</span>
                <span className="mt-1 text-[15px] text-slate-500 sm:text-[17px]">{s.v}</span>
              </button>
            </motion.li>
          ))}
        </ol>
      </div>
      <div className="mt-6 min-h-[84px]">
        <AnimatePresence mode="wait">
          {open !== null ? (
            <motion.p key={open} className="glass mx-auto max-w-3xl rounded-3xl px-6 py-4 text-center text-[16px] leading-snug text-slate-700 sm:text-[18px]" initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={SPRING}>
              {STEPS[open].more}
            </motion.p>
          ) : (
            <motion.div key="hint" className="text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Hint>Tap a step for the detail.</Hint>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** The four headline numbers on the warp ring (21st.dev Louis Studios warp-carousel), in the project colours. */
const CARDS: WarpCard[] = [
  { title: 'Census tracts\nstudied', value: '3,445', footer: 'All of Pennsylvania', detail: 'ring', numeral: ['#f4f2ec', '#c9e2d6'], accent: '#e8dca6', glow: '#4f918b', mesh: ['#06201f', '#0b2f2e', '#143c3c', '#1f5e5a', '#2f746f', '#4f918b', '#7fb2ad', '#1f5e5a', '#0b2f2e'] },
  { title: 'Tracts where\nan ADU pays', value: '10', unit: '%', footer: 'At $250 per sq ft', detail: 'slider', labels: ['0%', '100%'], numeral: ['#fff7d6', '#f1e3a4'], accent: '#f6e7a6', glow: '#c9b458', mesh: ['#221c08', '#3d3210', '#6a571c', '#a68f3a', '#c9b458', '#e8dca6', '#8a7426', '#3d3210', '#221c08'] },
  { title: 'ADUs by 2031\nunder HB 2186', value: '13.5', unit: 'k', footer: 'About 13 times today', detail: 'wave', numeral: ['#ffffff', '#c9e2d6'], accent: '#e8dca6', glow: '#7fb2ad', mesh: ['#0d3b3a', '#1f5e5a', '#2f746f', '#4f918b', '#7fb2ad', '#aed0cc', '#4f918b', '#1f5e5a', '#0d3b3a'] },
  { title: 'House vote\nfor HB 2186', value: '139', footer: '62 voted no', detail: 'cross', labels: ['House', 'yes', 'no'], numeral: ['#ffe9dc', '#ffffff'], accent: '#f2b8a0', glow: '#d99a7a', mesh: ['#2b1020', '#4a1a2f', '#7a2e3a', '#a8483f', '#d99a7a', '#b0523f', '#7a2e3a', '#4a1a2f', '#2b1020'] },
];

function NumbersSlide() {
  return (
    <div className="grid items-center gap-6 md:grid-cols-[0.8fr_1.2fr]">
      <div>
        <Kicker>What we found</Kicker>
        <Big className="mt-4 text-[40px] sm:text-[64px]">Four numbers.</Big>
        <Hint>Drag the cards, or click the side ones.</Hint>
      </div>
      <motion.div className="glass overflow-hidden rounded-[36px] p-2" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={SPRING} data-no-swipe>
        <WarpCarousel cards={CARDS} background="#eef1ec" ariaLabel="Four headline numbers" interval={3.2} step={1} font='"DM Sans", system-ui, sans-serif' style={{ borderRadius: 30, minHeight: 340, height: 'auto', aspectRatio: '5 / 4' }} />
      </motion.div>
    </div>
  );
}

const COSTS = [
  { value: '175', label: '$175', share: 36.4 },
  { value: '250', label: '$250', share: 10.3 },
  { value: '300', label: '$300', share: 4.0 },
] as const;
type Cost = (typeof COSTS)[number]['value'];

function PayoffSlide() {
  const [cost, setCost] = useState<Cost>('250');
  const share = COSTS.find((c) => c.value === cost)!.share;
  return (
    <div>
      <Kicker>Does it pay?</Kicker>
      <Big>
        <Count to={share} decimals={1} suffix="%" /> of tracts.
      </Big>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <span className="text-[15px] font-semibold text-slate-600 sm:text-[17px]">Build cost per sq ft</span>
        <Pills<Cost> label="Build cost" value={cost} onChange={setCost} options={COSTS.map((c) => ({ value: c.value, label: c.label }))} />
      </div>
      <div className="mt-8 flex flex-wrap gap-2 sm:gap-3" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => {
          const f = Math.max(0, Math.min(1, share / 10 - i));
          return (
            <motion.svg key={i} viewBox="0 0 40 40" className="h-12 w-12 sm:h-[76px] sm:w-[76px]" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...SPRING, delay: 0.05 * i }}>
              <defs>
                <clipPath id={`house-${i}`}>
                  <path d="M4 19 L20 5 L36 19 V36 H4 Z" />
                </clipPath>
              </defs>
              <path d="M4 19 L20 5 L36 19 V36 H4 Z" fill="rgb(255 255 255 / 0.6)" stroke="#d6d3d1" strokeWidth="2" strokeLinejoin="round" />
              <motion.rect x="0" y="0" height="40" fill={TEAL} clipPath={`url(#house-${i})`} initial={{ width: 0 }} animate={{ width: f * 40 }} transition={{ type: 'spring', stiffness: 140, damping: 20, delay: 0.04 * i }} />
            </motion.svg>
          );
        })}
      </div>
      <Line>Where rent covers a 600 sq ft unit. Build cost moves the answer most.</Line>
    </div>
  );
}

const RULES = [
  { k: "Today's rules", r: a.current, c: '#aed0cc' },
  { k: 'HB 2186', r: a.hb2186, c: TEAL },
  { k: 'SB 1346', r: a.sb1346, c: '#4f918b' },
];

function ByYearSlide() {
  const [on, setOn] = useState<number | null>(null);
  return (
    <div>
      <Kicker>ADUs by 2031</Kicker>
      <Big>The bill: about 13× more.</Big>
      <div className="glass mt-8 space-y-5 rounded-[32px] p-5 sm:mt-10 sm:p-7">
        {RULES.map((r, i) => (
          <button key={r.k} type="button" onClick={() => setOn(on === i ? null : i)} aria-expanded={on === i} className="block w-full text-left">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[17px] font-semibold text-slate-700 sm:text-[21px]">{r.k}</span>
              <span className="font-display text-[28px] font-semibold text-slate-900 tnum sm:text-[40px]">~{round500(r.r.mid)}</span>
            </div>
            <div className="mt-2 h-5 rounded-full bg-stone-200/60 sm:h-7">
              <motion.div className="h-full rounded-full" style={{ background: r.c }} initial={{ width: 0 }} animate={{ width: `${Math.max((r.r.mid / a.hb2186.mid) * 100, 1.5)}%` }} transition={{ delay: 0.3 + 0.25 * i, type: 'spring', stiffness: 80, damping: 18 }} />
            </div>
            <AnimatePresence initial={false}>
              {on === i && (
                <motion.span className="block overflow-hidden text-[15px] text-slate-600 sm:text-[16px]" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING}>
                  <span className="block pt-2">
                    Range {r.r.low.toLocaleString('en-US')} to {r.r.high.toLocaleString('en-US')}, from 2027 to 2031.
                  </span>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        ))}
      </div>
      <p className="mt-5 text-[15px] text-stone-500 sm:text-[17px]">Tap a bar for its range. Rent still decides where.</p>
    </div>
  );
}

function TryItSlide() {
  return (
    <div className="grid items-center gap-8 md:grid-cols-[1fr_1.15fr]">
      <div>
        <Kicker>Try it</Kicker>
        <Big className="mt-4 text-[48px] sm:text-[84px]">Find your town.</Big>
        <motion.a href={href('map')} className="mt-10 inline-flex items-center gap-2.5 rounded-full bg-violet-800 px-7 py-4 text-[18px] font-semibold text-white shadow-[0_14px_30px_-12px_rgb(20_60_60/0.8)]" whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.97 }} transition={SPRING}>
          <MapIcon className="h-5 w-5" /> Open the tool
        </motion.a>
      </div>
      <Tilt className="rounded-[32px]">
        <motion.img src={asset('docs/figures/04_payoff_map.png')} alt="Map of where a backyard home pays off in Pennsylvania" className="glass w-full rounded-[32px] p-3" initial={{ opacity: 0, x: 30, rotate: 2 }} animate={{ opacity: 1, x: 0, rotate: 0 }} transition={SPRING} />
      </Tilt>
    </div>
  );
}

const SLIDES: { label: string; Body: () => ReactNode }[] = [
  { label: 'One lot, two homes', Body: TitleSlide },
  { label: 'The bill', Body: BillSlide },
  { label: 'The catch', Body: CatchSlide },
  { label: 'The test', Body: TestSlide },
  { label: 'Method', Body: MethodSlide },
  { label: 'Four numbers', Body: NumbersSlide },
  { label: 'Payoff', Body: PayoffSlide },
  { label: 'By 2031', Body: ByYearSlide },
  { label: 'Try it', Body: TryItSlide },
];

// Slides swing like cards on a ring: in from the side you are heading, out the other side.
const swing = {
  enter: (d: number) => ({ opacity: 0, x: d * 160, rotateY: d * -24, scale: 0.9, filter: 'blur(8px)' }),
  center: { opacity: 1, x: 0, rotateY: 0, scale: 1, filter: 'blur(0px)' },
  exit: (d: number) => ({ opacity: 0, x: d * -160, rotateY: d * 24, scale: 0.9, filter: 'blur(8px)' }),
};

/** Inside the carousel, its own keys and drags win. */
const inCarousel = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.('[data-no-swipe]');

export default function Slides({ sub }: { sub: string | null }) {
  const at = Math.min(Math.max((Number(sub) || 1) - 1, 0), SLIDES.length - 1);
  const prev = useRef(at);
  const dir = at >= prev.current ? 1 : -1;
  useEffect(() => {
    prev.current = at;
  }, [at]);
  // The slide asked for last. Quick presses build on it, not on the slide still on screen, so none is lost.
  const target = useRef(at);
  useEffect(() => {
    target.current = at;
  }, [at]);
  const go = (i: number) => {
    const j = Math.min(Math.max(i, 0), SLIDES.length - 1);
    if (j === target.current) return;
    target.current = j;
    window.location.replace(href('slides', String(j + 1)));
  };
  const step = (d: number) => go(target.current + d);
  const goRef = useRef({ go, step });
  goRef.current = { go, step };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || inCarousel(e.target)) return;
      const { go: g, step: st } = goRef.current;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) st(1);
      else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) st(-1);
      else if (e.key === 'Home') g(0);
      else if (e.key === 'End') g(SLIDES.length - 1);
      else if (e.key === 'Escape') window.location.hash = href('home');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  // A swipe left or right on a phone.
  const touch = useRef<number | null>(null);
  const { Body } = SLIDES[at];

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="relative flex h-dvh flex-col overflow-hidden"
        onTouchStart={(e) => (touch.current = inCarousel(e.target) ? null : e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current == null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
        }}
      >
        <div className="absolute inset-x-0 top-0 z-10 h-1 bg-white/30">
          <motion.div className="h-full rounded-r-full bg-gradient-to-r from-violet-700 to-[#c9b458]" initial={false} animate={{ width: `${((at + 1) / SLIDES.length) * 100}%` }} transition={SPRING} />
        </div>
        <header className="flex h-16 shrink-0 items-center justify-between px-4 sm:px-8">
          <a href={href('home')} className="glass tap inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-small font-semibold text-slate-700 hover:text-slate-900">
            <X className="h-4 w-4" /> Close
          </a>
          <span className="glass rounded-full px-4 py-2 text-small font-semibold text-slate-600 tnum" aria-live="polite">
            {at + 1} / {SLIDES.length}
          </span>
        </header>

        <main className="relative flex min-h-0 flex-1 items-center overflow-y-auto overflow-x-hidden px-6 sm:px-16" style={{ perspective: 1600 }}>
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.section key={at} custom={dir} variants={swing} initial="enter" animate="center" exit="exit" transition={{ type: 'spring', stiffness: 170, damping: 24, mass: 0.9 }} aria-label={`Slide ${at + 1}: ${SLIDES[at].label}`} className="mx-auto w-full max-w-5xl py-6" data-slide={at + 1}>
              <Body />
            </motion.section>
          </AnimatePresence>
        </main>

        <footer className="flex h-20 shrink-0 items-center justify-center px-4 pb-2">
          <div className="glass flex items-center gap-3 rounded-full p-1.5">
            <button type="button" onClick={() => step(-1)} disabled={at === 0} aria-label="Previous slide" className="tap grid h-11 w-11 place-items-center rounded-full bg-white/70 text-slate-700 hover:bg-white disabled:opacity-30">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <nav aria-label="Slides" className="flex items-center gap-1.5 px-1">
              {SLIDES.map((s, i) => (
                <button key={s.label} type="button" onClick={() => go(i)} aria-label={`Slide ${i + 1}: ${s.label}`} aria-current={i === at ? 'step' : undefined} className="relative grid h-6 place-items-center transition-[width] duration-300" style={{ width: i === at ? 28 : 12 }}>
                  <span className={cx('block h-2.5 w-full rounded-full transition-colors', i === at ? 'bg-transparent' : 'bg-stone-400/50 hover:bg-stone-500/70')} />
                  {i === at && <motion.span layoutId="slide-dot" className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-violet-800" transition={SPRING} />}
                </button>
              ))}
            </nav>
            <button type="button" onClick={() => step(1)} disabled={at === SLIDES.length - 1} aria-label="Next slide" className="tap grid h-11 w-11 place-items-center rounded-full bg-violet-800 text-white shadow-[0_8px_18px_-8px_rgb(20_60_60/0.8)] hover:bg-violet-900 disabled:opacity-30">
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
