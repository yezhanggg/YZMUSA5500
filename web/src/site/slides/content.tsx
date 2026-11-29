// The nine slides. Each is drawn on a fixed design canvas (1200 x 720, or 720 x 1100 on a phone: `portrait`), on a dark
// mesh card (mesh.ts). Each slide also has a cover: the static face it shows while it waits at the side of the ring.
import { useState, type ComponentType } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Database, Hammer, Map as MapIcon, Ruler, Satellite, Shapes, TrendingUp, Users } from 'lucide-react';
import { cx } from '../../lib/cx';
import { HEADLINE } from '../../lib/numbers';
import { href } from '../route';
import { asset } from '../config';
import type { Palette } from './mesh';
import { Big, Count, GLASS, GOLD, GOLD_LIGHT, Hint, Kicker, Line, MINT, Numeral, Pills, Rise, SPRING } from './parts';

/** Where the bills stand. Change this one line when the Senate acts (session ends Nov 30, 2026). */
export const SENATE_STATUS = 'Senate: in committee';

const a = HEADLINE.adus_by_2031;
const round500 = (v: number) => (Math.round(v / 500) * 500).toLocaleString('en-US');

export interface SlideProps {
  portrait: boolean;
}

export interface CoverInfo {
  kicker: string;
  /** The big numeral on the cover (optional). */
  big?: string;
  title: string;
}

export interface SlideDef {
  label: string;
  palette: Palette;
  cover: CoverInfo;
  Body: ComponentType<SlideProps>;
}

// ------------------------------------------------------------------ 1. One lot, two homes

function TitleSlide({ portrait }: SlideProps) {
  const [k, setK] = useState(0);
  const art = (
    <motion.button type="button" onClick={() => setK(k + 1)} aria-label="Play the house animation again" className={cx(GLASS, 'block w-full p-8')} initial={{ opacity: 0, scale: 0.92, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ ...SPRING, delay: 0.2 }} whileHover={{ y: -4 }}>
      <svg key={k} viewBox="0 0 360 180" className="w-full" aria-hidden>
        <defs>
          <linearGradient id="ttl-house" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#dfeeea" />
          </linearGradient>
          <linearGradient id="ttl-adu" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6e7a6" />
            <stop offset="1" stopColor={GOLD} />
          </linearGradient>
        </defs>
        <line x1="10" y1="158" x2="350" y2="158" stroke="rgb(255 255 255 / 0.35)" strokeWidth="2" strokeLinecap="round" />
        <motion.g initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...SPRING, delay: 0.3 }}>
          <path d="M40 86 L110 36 L180 86 Z" fill="url(#ttl-house)" strokeLinejoin="round" />
          <rect x="52" y="84" width="116" height="74" rx="5" fill="url(#ttl-house)" />
          <rect x="70" y="102" width="22" height="20" rx="4" fill="#1f5e5a" />
          <rect x="128" y="102" width="22" height="20" rx="4" fill="#1f5e5a" />
          <rect x="100" y="122" width="20" height="36" rx="4" fill="#1f5e5a" />
        </motion.g>
        <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1.1, type: 'spring', stiffness: 260, damping: 12 }} style={{ originX: '50%', originY: '100%' }}>
          <path d="M230 116 L270 90 L310 116 Z" fill="url(#ttl-adu)" />
          <rect x="238" y="114" width="64" height="44" rx="5" fill="url(#ttl-adu)" />
          <rect x="262" y="130" width="16" height="28" rx="3" fill="#3d3210" />
        </motion.g>
        {[0, 1, 2].map((i) => (
          <motion.circle key={i} cx={270} cy={128} r="10" fill="none" stroke={GOLD_LIGHT} strokeWidth="2" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 4, opacity: [0, 0.7, 0] }} transition={{ delay: 1.2 + i * 0.18, duration: 1.1 }} style={{ originX: '50%', originY: '50%' }} />
        ))}
        <motion.text x="270" y="76" textAnchor="middle" fontSize="16" fontWeight="700" letterSpacing="2" fill={GOLD_LIGHT} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }}>
          ADU
        </motion.text>
      </svg>
    </motion.button>
  );
  return (
    <div className={cx('grid h-full items-center', portrait ? 'grid-rows-[auto_auto] content-center gap-14' : 'grid-cols-[1.05fr_1fr] gap-14')}>
      <div>
        <Rise>
          <Kicker>Pennsylvania · HB 2186</Kicker>
        </Rise>
        <Big className={cx('mt-8', portrait ? 'text-[96px]' : 'text-[128px]')}>
          {['One lot.', 'Two homes.'].map((w, i) => (
            <motion.span key={w} className="block" initial={{ opacity: 0, y: 34, filter: 'blur(12px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ ...SPRING, delay: 0.15 + i * 0.28 }}>
              {i ? <span className="bg-gradient-to-r from-[#f6e7a6] via-[#e8dca6] to-[#9fe3cf] bg-clip-text text-transparent">{w}</span> : w}
            </motion.span>
          ))}
        </Big>
        <Rise delay={0.7}>
          <p className="mt-10 text-[24px] font-medium text-white/60 [.portrait_&]:mt-6">Ye Zhang</p>
        </Rise>
      </div>
      {art}
    </div>
  );
}

// ------------------------------------------------------------------ 2. The bill

function BillSlide({ portrait }: SlideProps) {
  return (
    <div className="flex h-full flex-col justify-center">
      <Rise>
        <Kicker>The bill</Kicker>
      </Rise>
      <motion.div className="mt-4" initial={{ letterSpacing: '0.18em', opacity: 0 }} animate={{ letterSpacing: '0em', opacity: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
        <Numeral from="#ffffff" to="#ffc9b0" className={portrait ? 'text-[134px]' : 'text-[210px]'}>
          HB 2186
        </Numeral>
      </motion.div>
      <Rise delay={0.25}>
        <Line className={cx('mt-4 text-[34px]', !portrait && 'max-w-[940px]')}>One backyard home, allowed on every home lot in the state.</Line>
      </Rise>
      <Rise delay={0.4} className={cx(GLASS, 'mt-12 p-6', portrait ? 'w-full' : 'max-w-[780px]')}>
        <div className="flex h-[68px] overflow-hidden rounded-full bg-black/25 text-[26px] font-semibold ring-1 ring-white/10">
          <motion.div className="flex items-center whitespace-nowrap rounded-full pl-7 text-[#4a1a2f]" style={{ background: 'linear-gradient(90deg, #ffd9c7, #ffffff)' }} initial={{ width: '0%' }} animate={{ width: `${(139 / 201) * 100}%` }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.5 }}>
            <Count to={139} />
            &nbsp;yes
          </motion.div>
          <div className="flex flex-1 items-center justify-end pr-7 text-white/70">62 no</div>
        </div>
        <p className="mt-5 flex flex-wrap items-center gap-3 text-[21px] [.portrait_&]:text-[22px]">
          <span className="rounded-full bg-emerald-300/20 px-4 py-1 font-semibold text-emerald-100 ring-1 ring-emerald-200/30">House: passed</span>
          <span className="rounded-full bg-amber-300/20 px-4 py-1 font-semibold text-amber-100 ring-1 ring-amber-200/30">{SENATE_STATUS}</span>
        </p>
      </Rise>
    </div>
  );
}

// ------------------------------------------------------------------ 3. The catch

function CatchSlide({ portrait }: SlideProps) {
  return (
    <div className={cx('grid h-full items-center', portrait ? 'content-center gap-14' : 'grid-cols-[auto_1fr] gap-16')}>
      <motion.div className={cx(GLASS, 'grid aspect-square place-items-center', portrait ? 'w-[320px]' : 'w-[390px]')} initial={{ rotate: -8, scale: 0.7, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
        <Numeral from="#ffffff" to="#a9b8ff" className={portrait ? 'text-[250px]' : 'text-[300px]'}>
          <Count to={10} />
        </Numeral>
      </motion.div>
      <div>
        <Rise delay={0.2}>
          <Kicker>The catch</Kicker>
        </Rise>
        <Rise delay={0.35}>
          <Line className="mt-8 text-[36px]">About how many legal ADUs Philadelphia has built since it allowed them in 2012.</Line>
        </Rise>
        <motion.p className={cx('font-display font-semibold leading-none', portrait ? 'mt-8 text-[72px]' : 'mt-12 text-[88px]')} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ ...SPRING, delay: 0.75 }}>
          <span className="bg-gradient-to-r from-[#f6e7a6] to-[#ffffff] bg-clip-text text-transparent">Legal ≠ built.</span>
        </motion.p>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 4. The test (three circles)

/** Tract counts from web/public/data/tracts.geojson (3,445 tracts). See the small print on the slide. */
const VENN = { demand: 942, payoff: 356, room: 2248, dp: 148, dr: 622, pr: 219, all: 93 };

const CIRCLES = [
  { k: 'Demand', sub: 'people and jobs grew', n: VENN.demand, icon: Users, cx: 222, cy: 214, lx: 152, ly: 150, color: '#6be3c2', how: 'People and jobs both grew after 2019. Census population and LEHD jobs, put on 2020 tracts.' },
  { k: 'Payoff', sub: 'rent covers the cost', n: VENN.payoff, icon: Hammer, cx: 378, cy: 214, lx: 448, ly: 150, color: '#f0cf62', how: 'Rent covers a 600 sq ft unit at $250 per sq ft, borrowed over 30 years at 6.53%.' },
  { k: 'Room', sub: 'space in the yard', n: VENN.room, icon: Ruler, cx: 300, cy: 348, lx: 300, ly: 420, color: '#9cc8ff', how: 'At least half the lots have room for a 600 sq ft unit. Measured in two cities, modelled elsewhere.' },
] as const;
const R = 152;

function TestSlide({ portrait }: SlideProps) {
  const [on, setOn] = useState<string | null>(null);
  const pick = CIRCLES.find((c) => c.k === on);
  const dim = (k: string) => (on && on !== k ? 0.25 : 1);
  // Phones show the diagram smaller, so its words are set larger there.
  const f = portrait ? 1.25 : 1;
  const venn = (
    <svg viewBox={portrait ? '50 50 500 470' : '0 0 600 540'} className={cx('w-full overflow-visible', portrait ? 'max-w-[512px]' : 'max-w-[600px]')} role="group" aria-label={`Demand ${VENN.demand} tracts, payoff ${VENN.payoff}, room ${VENN.room}. All three meet in ${VENN.all} tracts.`}>
      <defs>
        {CIRCLES.map((c) => (
          <radialGradient key={c.k} id={`venn-fill-${c.k}`} cx="50%" cy="45%" r="60%">
            <stop offset="0" stopColor={c.color} stopOpacity="0.06" />
            <stop offset="0.75" stopColor={c.color} stopOpacity="0.2" />
            <stop offset="1" stopColor={c.color} stopOpacity="0.34" />
          </radialGradient>
        ))}
        {CIRCLES.map((c) => (
          <linearGradient key={c.k} id={`venn-stroke-${c.k}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="0.5" stopColor={c.color} />
            <stop offset="1" stopColor={c.color} stopOpacity="0.5" />
          </linearGradient>
        ))}
        <radialGradient id="venn-core" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset="0.6" stopColor="#e8c75a" />
          <stop offset="1" stopColor="#b8962e" />
        </radialGradient>
        <filter id="venn-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      {/* A faint orbit behind everything. */}
      <motion.circle cx="300" cy="262" r="262" fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="1.5" strokeDasharray="2 10" animate={{ rotate: 360 }} transition={{ duration: 80, repeat: Infinity, ease: 'linear' }} style={{ originX: '50%', originY: '50%' }} />
      {CIRCLES.map((c, i) => (
        <motion.g key={c.k} animate={{ opacity: dim(c.k) }} transition={{ duration: 0.3 }}>
          <motion.circle cx={c.cx} cy={c.cy} r={R} fill={`url(#venn-fill-${c.k})`} style={{ mixBlendMode: 'screen', originX: '50%', originY: '50%' }} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: on === c.k ? 1.04 : 1, opacity: 1 }} transition={{ delay: on === null ? 0.15 * i : 0, type: 'spring', stiffness: 150, damping: 16 }} />
          <motion.circle cx={c.cx} cy={c.cy} r={R} fill="none" stroke={`url(#venn-stroke-${c.k})`} strokeWidth={on === c.k ? 3.5 : 2.2} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, delay: 0.1 + 0.15 * i, ease: [0.22, 1, 0.36, 1] }} transform={`rotate(-90 ${c.cx} ${c.cy})`} />
        </motion.g>
      ))}
      {/* Lobe labels: icon, name, measure, count. */}
      {CIRCLES.map((c, i) => (
        <motion.g key={c.k + 'l'} pointerEvents="none" initial={{ opacity: 0, y: 8 }} animate={{ opacity: dim(c.k), y: 0 }} transition={{ delay: on === null ? 0.6 + 0.1 * i : 0 }}>
          <c.icon x={c.lx - 17} y={c.ly - 62} width={34} height={34} color={c.color} strokeWidth={1.8} />
          <text x={c.lx} y={c.ly} textAnchor="middle" fontSize={31 * f} fontWeight="700" fill="#ffffff" fontFamily="Source Serif 4, Georgia, serif">
            {c.k}
          </text>
          <text x={c.lx} y={c.ly + 24 * f} textAnchor="middle" fontSize={15 * Math.min(f, 1.1)} fill="rgb(255 255 255 / 0.7)">
            {c.sub}
          </text>
          <text x={c.lx} y={c.ly + 52 * f} textAnchor="middle" fontSize={21 * f} fontWeight="700" fill={c.color} className="tnum">
            {c.n.toLocaleString('en-US')}
            <tspan fontSize={14 * f} fontWeight="500" fill="rgb(255 255 255 / 0.6)">
              {' '}
              tracts
            </tspan>
          </text>
        </motion.g>
      ))}
      {/* Pairs: tracts that pass both tests. */}
      {[
        { x: 300, y: 128, n: VENN.dp },
        { x: 196, y: 318, n: VENN.dr },
        { x: 404, y: 318, n: VENN.pr },
      ].map((p, i) => (
        <motion.text key={i} x={p.x} y={p.y} textAnchor="middle" fontSize={17 * f} fontWeight="600" fill="rgb(255 255 255 / 0.75)" className="tnum" pointerEvents="none" initial={{ opacity: 0 }} animate={{ opacity: on ? 0.35 : 1 }} transition={{ delay: on === null ? 1 + 0.08 * i : 0 }}>
          {p.n}
        </motion.text>
      ))}
      {/* Hit areas on top, so the labels never block a circle. */}
      {CIRCLES.map((c) => (
        <circle
          key={c.k + 'hit'}
          cx={c.cx}
          cy={c.cy}
          r={R}
          fill="transparent"
          style={{ cursor: 'pointer' }}
          tabIndex={0}
          role="button"
          aria-label={`${c.k}: ${c.how} ${c.n} tracts.`}
          aria-pressed={on === c.k}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setOn(c.k)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setOn(null)}
          onClick={() => setOn(on === c.k ? null : c.k)}
          onFocus={() => setOn(c.k)}
          onBlur={() => setOn(null)}
        />
      ))}
      <motion.g pointerEvents="none" initial={{ scale: 0 }} animate={{ scale: [0, 1.15, 1] }} transition={{ delay: 1.1, duration: 0.6 }} style={{ originX: '50%', originY: '50%' }}>
        <motion.circle cx="300" cy="262" r="50" fill="#e8c75a" filter="url(#venn-glow)" animate={{ opacity: [0.45, 0.85, 0.45] }} transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.circle cx="300" cy="262" r="44" fill="url(#venn-core)" stroke="rgb(255 255 255 / 0.7)" strokeWidth="1.5" animate={{ r: [44, 47, 44] }} transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }} />
        <text x="300" y="254" textAnchor="middle" fontSize="15" fontWeight="700" letterSpacing="2" fill="#3d3210">
          ADU
        </text>
        <text x="300" y="282" textAnchor="middle" fontSize="27" fontWeight="700" fill="#1f1a08" className="tnum">
          {VENN.all}
        </text>
      </motion.g>
    </svg>
  );
  const detail = (
    <div className={portrait ? 'min-h-[170px]' : 'min-h-[176px]'}>
      <AnimatePresence mode="wait">
        {pick ? (
          <motion.div key={pick.k} className={cx(GLASS, 'px-7 py-5')} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={SPRING}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-display text-[30px] font-semibold" style={{ color: pick.color }}>
                {pick.k}
              </span>
              <span className="text-[22px] font-semibold text-white tnum">{pick.n.toLocaleString('en-US')} tracts</span>
            </div>
            <div className="mt-2 text-[21px] leading-snug text-white/75 [.portrait_&]:text-[22px]">{pick.how}</div>
          </motion.div>
        ) : (
          <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <p className="text-[24px] leading-snug text-white/75">
              All three meet in <b className="font-semibold text-[#f0cf62]">{VENN.all}</b> of {HEADLINE.tracts.toLocaleString('en-US')} tracts.
            </p>
            <Hint className="mt-4">Point at a circle to see how it was measured.</Hint>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
  const fine = <p className="text-[15px] leading-snug text-white/45 [.portrait_&]:text-[18px]">Counts are census tracts. Overlaps count tracts that pass both tests.</p>;
  if (portrait)
    return (
      <div className="flex h-full flex-col">
        <Rise>
          <Kicker>The test</Kicker>
        </Rise>
        <Big className="mt-5 text-[58px]">Built only where all three meet.</Big>
        <div className="flex flex-1 items-center justify-center py-2">{venn}</div>
        {detail}
        {fine}
      </div>
    );
  return (
    <div className="grid h-full grid-cols-[0.92fr_1.08fr] items-center gap-10">
      <div className="flex h-full flex-col justify-center">
        <Rise>
          <Kicker>The test</Kicker>
        </Rise>
        <Big className="mt-6 text-[70px]">Built only where all three meet.</Big>
        <div className="mt-8">{detail}</div>
        <div className="mt-2">{fine}</div>
      </div>
      <div className="flex justify-center">{venn}</div>
    </div>
  );
}

// ------------------------------------------------------------------ 5. Method

const STEPS = [
  { icon: Database, k: 'Collect', v: '8 sources · Census API', more: 'ACS and the census through the Census API, plus jobs, permits, migration, loan rates, land cover and OpenStreetMap. All moved to 2020 tracts.' },
  { icon: Shapes, k: 'Group', v: 'K-means', more: 'Growth before and after 2019, grouped into 7 trend groups with K-means. k from 2 to 10 was tested.' },
  { icon: Satellite, k: 'Measure', v: 'Rasters · OSMnx', more: 'Developed land from 30 m land cover rasters. Jobs within 30 minutes on the Philadelphia street network.' },
  { icon: TrendingUp, k: 'Predict', v: 'Machine learning', more: 'Rent against build cost, then gradient boosting tested with whole counties held out. ADUs by 2031 with a range.' },
];

function MethodSlide({ portrait }: SlideProps) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="flex h-full flex-col justify-center">
      <Rise>
        <Kicker>Method</Kicker>
      </Rise>
      <Big className={cx('mt-6', portrait ? 'text-[64px]' : 'text-[80px]')}>
        <Numeral from="#ffffff" to="#bfe9dc">
          <Count to={HEADLINE.tracts} />
        </Numeral>{' '}
        tracts.{portrait ? <br /> : ' '}Four steps.
      </Big>
      <div className="relative mt-14">
        <ol className={cx('relative grid gap-x-6 gap-y-10', portrait ? 'grid-cols-2' : 'grid-cols-4')}>
          {STEPS.map((s, i) => (
            <motion.li key={s.k} className="relative" initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...SPRING, delay: 0.15 + 0.12 * i }}>
              {/* The link to the next step: from this icon's right edge to the next one's left edge. */}
              {!portrait && i < STEPS.length - 1 && (
                <motion.span aria-hidden className="absolute top-[51px] h-0.5 rounded-full bg-gradient-to-r from-white/40 to-white/10" style={{ left: 'calc(50% + 66px)', width: 'calc(100% + 24px - 132px)', originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6, delay: 0.4 + 0.15 * i }} />
              )}
              <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="group flex w-full flex-col items-center text-center">
                <motion.span className={cx('grid h-[104px] w-[104px] place-items-center rounded-[34px] text-white ring-1 ring-white/25', open === i ? 'bg-white/25' : 'bg-white/10')} style={{ boxShadow: open === i ? '0 0 0 10px rgb(255 255 255 / 0.08), 0 18px 40px -16px rgb(0 0 0 / 0.6)' : '0 18px 40px -20px rgb(0 0 0 / 0.6)' }} whileHover={{ rotate: -6, scale: 1.07 }} animate={{ scale: open === i ? 1.08 : 1 }} transition={SPRING}>
                  <s.icon className="h-11 w-11" strokeWidth={1.6} />
                </motion.span>
                <span className="mt-5 text-[32px] font-semibold text-white">{s.k}</span>
                <span className="mt-1 text-[20px] text-white/60 [.portrait_&]:text-[21px]">{s.v}</span>
              </button>
            </motion.li>
          ))}
        </ol>
      </div>
      <div className="mt-10 min-h-[110px]">
        <AnimatePresence mode="wait">
          {open !== null ? (
            <motion.p key={open} className={cx(GLASS, 'mx-auto max-w-[900px] px-8 py-5 text-center text-[23px] leading-snug text-white/85 [.portrait_&]:px-6 [.portrait_&]:text-[22px]')} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={SPRING}>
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

// ------------------------------------------------------------------ 6. Four numbers

type Detail = 'ring' | 'slider' | 'wave' | 'cross';
const TILES: { title: string; to: number; decimals?: number; unit?: string; footer: string; detail: Detail; tint: [string, string]; accent: string }[] = [
  { title: 'Census tracts studied', to: HEADLINE.tracts, footer: 'All of Pennsylvania', detail: 'ring', tint: ['#1f5e5a', '#0b2f2e'], accent: '#9fe3cf' },
  { title: 'Tracts where an ADU pays', to: 10, unit: '%', footer: 'At $250 per sq ft', detail: 'slider', tint: ['#8a7426', '#2b230a'], accent: '#f6e7a6' },
  { title: 'ADUs by 2031 under HB 2186', to: 13.5, decimals: 1, unit: 'k', footer: 'About 13 times today', detail: 'wave', tint: ['#2f746f', '#0d3b3a'], accent: '#c9f2e5' },
  { title: 'House vote for HB 2186', to: 139, footer: '62 voted no', detail: 'cross', tint: ['#7a2e3a', '#2b1020'], accent: '#ffc9b0' },
];

function TileDetail({ kind, accent }: { kind: Detail; accent: string }) {
  if (kind === 'ring')
    return (
      <svg viewBox="0 0 120 40" className="h-10 w-[120px]" aria-hidden>
        {Array.from({ length: 30 }, (_, i) => (
          <motion.line key={i} x1={4 + i * 3.9} y1={20} x2={4 + i * 3.9} y2={i % 5 === 0 ? 6 : 12} stroke={accent} strokeWidth="1.4" strokeLinecap="round" initial={{ opacity: 0 }} animate={{ opacity: 0.35 + 0.65 * (i / 29) }} transition={{ delay: 0.3 + i * 0.02 }} />
        ))}
        <line x1="4" y1="28" x2="117" y2="28" stroke="rgb(255 255 255 / 0.25)" strokeWidth="1" />
      </svg>
    );
  if (kind === 'slider')
    return (
      <svg viewBox="0 0 120 40" className="h-10 w-[120px]" aria-hidden>
        <rect x="4" y="18" width="112" height="4" rx="2" fill="rgb(255 255 255 / 0.18)" />
        <motion.rect x="4" y="18" height="4" rx="2" fill={accent} initial={{ width: 0 }} animate={{ width: 11.2 }} transition={{ delay: 0.4, duration: 0.9 }} />
        <motion.circle cy="20" r="7" fill={accent} style={{ filter: `drop-shadow(0 0 6px ${accent})` }} initial={{ cx: 4 }} animate={{ cx: 15.2 }} transition={{ delay: 0.4, duration: 0.9 }} />
        <text x="4" y="38" fontSize="8" fill="rgb(255 255 255 / 0.55)">0%</text>
        <text x="116" y="38" fontSize="8" textAnchor="end" fill="rgb(255 255 255 / 0.55)">100%</text>
      </svg>
    );
  if (kind === 'wave')
    return (
      <svg viewBox="0 0 120 40" className="h-10 w-[120px]" aria-hidden>
        <motion.path d="M2 34 C 20 34, 30 33, 42 30 S 70 18, 84 12 S 108 5, 118 4" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.3, duration: 1.2 }} />
        <motion.circle cx="118" cy="4" r="3.5" fill={accent} initial={{ scale: 0 }} animate={{ scale: [0, 1.4, 1] }} transition={{ delay: 1.4 }} />
      </svg>
    );
  return (
    <svg viewBox="0 0 120 40" className="h-10 w-[120px]" aria-hidden>
      <line x1="60" y1="2" x2="60" y2="38" stroke="rgb(255 255 255 / 0.3)" strokeWidth="1" />
      <line x1="10" y1="20" x2="110" y2="20" stroke="rgb(255 255 255 / 0.3)" strokeWidth="1" />
      <motion.rect x="38" y="13" width="44" height="14" rx="7" fill={accent} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5, type: 'spring', stiffness: 300, damping: 18 }} style={{ originX: '50%', originY: '50%' }} />
      <text x="60" y="23.5" fontSize="8" fontWeight="700" textAnchor="middle" fill="#4a1a2f">
        House
      </text>
      <text x="22" y="15" fontSize="8" textAnchor="middle" fill="rgb(255 255 255 / 0.7)">yes</text>
      <text x="98" y="15" fontSize="8" textAnchor="middle" fill="rgb(255 255 255 / 0.7)">no</text>
    </svg>
  );
}

function NumbersSlide({ portrait }: SlideProps) {
  return (
    <div className="flex h-full flex-col justify-center">
      <Rise>
        <Kicker>What we found</Kicker>
      </Rise>
      <Big className={cx('mt-6', portrait ? 'text-[60px]' : 'text-[70px]')}>Four numbers.</Big>
      <div className={cx('mt-10 grid gap-5', portrait ? 'grid-cols-2' : 'grid-cols-4')}>
        {TILES.map((t, i) => (
          <motion.div
            key={t.title}
            className={cx('relative flex flex-col overflow-hidden rounded-[30px] ring-1 ring-white/20', portrait ? 'h-[330px] p-5' : 'h-[340px] p-6')}
            style={{ background: `radial-gradient(120% 90% at 80% 100%, ${t.tint[0]}, ${t.tint[1]} 70%)`, boxShadow: `inset 0 1px 0 rgb(255 255 255 / 0.15), 0 30px 60px -30px rgb(0 0 0 / 0.7)` }}
            initial={{ opacity: 0, y: 40, rotateY: -18 }}
            animate={{ opacity: 1, y: 0, rotateY: 0 }}
            transition={{ ...SPRING, delay: 0.15 + 0.12 * i }}
            whileHover={{ y: -6 }}
          >
            <p className="max-w-[190px] text-[18px] font-semibold leading-tight text-white/85 [.portrait_&]:text-[20px]">{t.title}</p>
            <div className="flex flex-1 items-center">
              <Numeral from="#ffffff" to={t.accent} className={portrait ? 'text-[64px]' : 'text-[78px]'}>
                <Count to={t.to} decimals={t.decimals} />
                {t.unit && <sup className="ml-1 text-[34px] tracking-normal">{t.unit}</sup>}
              </Numeral>
            </div>
            <TileDetail kind={t.detail} accent={t.accent} />
            <p className="mt-3 text-[15px] text-white/60 [.portrait_&]:text-[18px]">{t.footer}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 7. Payoff

const COSTS = [
  { value: '175', label: '$175', share: 36.4 },
  { value: '250', label: '$250', share: 10.3 },
  { value: '300', label: '$300', share: 4.0 },
] as const;
type Cost = (typeof COSTS)[number]['value'];

function PayoffSlide({ portrait }: SlideProps) {
  const [cost, setCost] = useState<Cost>('250');
  const share = COSTS.find((c) => c.value === cost)!.share;
  return (
    <div className="flex h-full flex-col justify-center">
      <Rise>
        <Kicker>Does it pay?</Kicker>
      </Rise>
      <h2 className={cx('mt-6 font-display font-semibold leading-none tracking-tight text-white', portrait ? 'text-[84px]' : 'text-[96px]')}>
        <Numeral from="#ffffff" to="#f6e7a6" className={portrait ? 'text-[150px]' : 'text-[170px]'}>
          <Count to={share} decimals={1} suffix="%" duration={0.8} />
        </Numeral>
        {portrait ? <br /> : ' '}
        <span className="text-white/90">of tracts.</span>
      </h2>
      <div className="mt-10 flex flex-wrap items-center gap-5">
        <span className="text-[24px] font-semibold text-white/70">Build cost per sq ft</span>
        <Pills<Cost> label="Build cost" value={cost} onChange={setCost} options={COSTS.map((c) => ({ value: c.value, label: c.label }))} />
      </div>
      <div className={cx('mt-10 grid gap-3', portrait ? 'grid-cols-5 justify-items-center' : 'grid-cols-10')} aria-hidden>
        {Array.from({ length: 10 }, (_, i) => {
          const f = Math.max(0, Math.min(1, share / 10 - i));
          return (
            <motion.svg key={i} viewBox="0 0 40 40" className="h-[86px] w-[86px]" initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...SPRING, delay: 0.05 * i }}>
              <defs>
                <clipPath id={`pay-house-${i}`}>
                  <path d="M4 19 L20 5 L36 19 V36 H4 Z" />
                </clipPath>
              </defs>
              <path d="M4 19 L20 5 L36 19 V36 H4 Z" fill="rgb(255 255 255 / 0.08)" stroke="rgb(255 255 255 / 0.35)" strokeWidth="1.6" strokeLinejoin="round" />
              <motion.rect x="0" y="0" height="40" fill="#f1e3a4" clipPath={`url(#pay-house-${i})`} initial={{ width: 0 }} animate={{ width: f * 40 }} transition={{ type: 'spring', stiffness: 140, damping: 20, delay: 0.04 * i }} />
            </motion.svg>
          );
        })}
      </div>
      <Line className="mt-8 text-[26px]">Where rent covers a 600 sq ft unit. Build cost moves the answer most.</Line>
    </div>
  );
}

// ------------------------------------------------------------------ 8. By 2031

const RULES = [
  { k: "Today's rules", r: a.current, c: 'linear-gradient(90deg, #7fb2ad, #aed0cc)' },
  { k: 'HB 2186', r: a.hb2186, c: 'linear-gradient(90deg, #6be3c2, #ffffff)' },
  { k: 'SB 1346', r: a.sb1346, c: 'linear-gradient(90deg, #4f918b, #9fe3cf)' },
];

function ByYearSlide({ portrait }: SlideProps) {
  const [on, setOn] = useState<number | null>(null);
  return (
    <div className="flex h-full flex-col justify-center">
      <Rise>
        <Kicker>ADUs by 2031</Kicker>
      </Rise>
      <Big className={cx('mt-5', portrait ? 'text-[64px]' : 'text-[70px]')}>The bill: about 13× more.</Big>
      <Rise delay={0.15} className={cx(GLASS, 'mt-8 px-8 py-6', portrait ? 'space-y-8' : 'space-y-5')}>
        {RULES.map((r, i) => (
          <button key={r.k} type="button" onClick={() => setOn(on === i ? null : i)} aria-expanded={on === i} className="block w-full text-left">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[26px] font-semibold text-white/85">{r.k}</span>
              <Numeral from="#ffffff" to="#c9f2e5" className="text-[46px]">
                ~{round500(r.r.mid)}
              </Numeral>
            </div>
            <div className="mt-2 h-7 rounded-full bg-white/10 ring-1 ring-white/10">
              <motion.div className="h-full rounded-full" style={{ background: r.c }} initial={{ width: 0 }} animate={{ width: `${Math.max((r.r.mid / a.hb2186.mid) * 100, 2)}%` }} transition={{ delay: 0.35 + 0.25 * i, type: 'spring', stiffness: 80, damping: 18 }} />
            </div>
            <AnimatePresence initial={false}>
              {on === i && (
                <motion.span className="block overflow-hidden text-[21px] text-white/70" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING}>
                  <span className="block pt-3">
                    Range {r.r.low.toLocaleString('en-US')} to {r.r.high.toLocaleString('en-US')}, from 2027 to 2031.
                  </span>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        ))}
      </Rise>
      <p className="mt-5 text-[20px] text-white/55 [.portrait_&]:text-[21px]">Tap a bar for its range. Rent still decides where.</p>
    </div>
  );
}

// ------------------------------------------------------------------ 9. Try it

/** Tract counts on the map (build_slide_map.py prints them). */
const PAYS = { yes: 356, maybe: 897, no: 2192 };

function TryItSlide({ portrait }: SlideProps) {
  const legend = (
    <ul className="w-[300px] space-y-2.5 text-[20px] text-white/80">
      {[
        { c: MINT, k: 'Pays off', n: PAYS.yes },
        { c: '#e8c75a', k: 'Close', n: PAYS.maybe },
        { c: 'rgb(255 255 255 / 0.25)', k: 'Does not pay', n: PAYS.no },
      ].map((l) => (
        <li key={l.k} className="flex items-center gap-3">
          <span className="h-4 w-4 rounded-[5px] ring-1 ring-white/30" style={{ background: l.c }} />
          <span className="flex-1">{l.k}</span>
          <span className="font-semibold text-white tnum">{l.n.toLocaleString('en-US')}</span>
        </li>
      ))}
    </ul>
  );
  const button = (
    <motion.a href={href('map')} className="inline-flex items-center gap-3 rounded-full bg-white px-9 py-5 text-[26px] font-semibold text-[#143c3c] shadow-[0_20px_40px_-16px_rgb(0_0_0/0.7)]" whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.97 }} transition={SPRING}>
      <MapIcon className="h-7 w-7" /> Open the tool <ArrowRight className="h-6 w-6" />
    </motion.a>
  );
  const map = (
    <motion.img src={asset('slides/pa_payoff.png')} alt="Map of Pennsylvania's census tracts. A backyard home pays off mostly around Philadelphia and Pittsburgh." className="w-full select-none drop-shadow-[0_30px_40px_rgb(0_0_0/0.45)]" draggable={false} initial={{ opacity: 0, scale: 0.92, x: 40 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ ...SPRING, delay: 0.15 }} />
  );
  if (portrait)
    return (
      <div className="flex h-full flex-col justify-center">
        <Rise>
          <Kicker>Try it</Kicker>
        </Rise>
        <Big className="mt-6 text-[80px]">Find your town.</Big>
        <div className="-mx-4 mt-6">{map}</div>
        <div className="mt-6">{legend}</div>
        <div className="mt-10">{button}</div>
      </div>
    );
  return (
    <div className="relative h-full">
      <div className="relative z-10 flex h-full w-[340px] flex-col justify-center">
        <Rise>
          <Kicker>Try it</Kicker>
        </Rise>
        <Big className="mt-6 text-[86px]">Find your town.</Big>
        <Rise delay={0.3} className="mt-8">
          {legend}
          <p className="mt-3 w-[300px] text-[15px] leading-snug text-white/50">Census tracts. A 600 sq ft unit at $250 per sq ft and a 6.53% loan.</p>
        </Rise>
        <div className="mt-10">{button}</div>
      </div>
      <div className="absolute right-[-36px] top-1/2 w-[730px] -translate-y-1/2">{map}</div>
    </div>
  );
}

// ------------------------------------------------------------------ the deck

export const SLIDES: SlideDef[] = [
  { label: 'One lot, two homes', Body: TitleSlide, cover: { kicker: 'Pennsylvania · HB 2186', title: 'One lot. Two homes.' }, palette: { dark: '#041615', mid: '#123b39', light: '#5fa89f', spot: [0.95, 1], spot2: [0.1, 0.05], glow: '#4f918b' } },
  { label: 'The bill', Body: BillSlide, cover: { kicker: 'The bill', big: 'HB 2186', title: 'One backyard home on every home lot.' }, palette: { dark: '#1c0812', mid: '#4a1a2f', light: '#c27a62', spot: [1, 0.95], spot2: [0.05, 0], glow: '#d99a7a' } },
  { label: 'The catch', Body: CatchSlide, cover: { kicker: 'The catch', big: '10', title: 'Legal ≠ built.' }, palette: { dark: '#060a18', mid: '#1b2448', light: '#5d6fb0', spot: [0.05, 1], spot2: [1, 0.1], glow: '#8fa3e0' } },
  { label: 'The test', Body: TestSlide, cover: { kicker: 'The test', big: String(VENN.all), title: 'Built only where all three meet.' }, palette: { dark: '#03131a', mid: '#0d3340', light: '#2f8590', spot: [0.85, 0.5], spot2: [0.1, 1], glow: '#7fb2ad' } },
  { label: 'Method', Body: MethodSlide, cover: { kicker: 'Method', big: HEADLINE.tracts.toLocaleString('en-US'), title: 'Tracts. Four steps.' }, palette: { dark: '#07120f', mid: '#173a31', light: '#4f8f79', spot: [0.5, 1.05], spot2: [1, 0], glow: '#aed0cc' } },
  { label: 'Four numbers', Body: NumbersSlide, cover: { kicker: 'What we found', big: '4', title: 'Four numbers.' }, palette: { dark: '#061412', mid: '#0f2f2d', light: '#3b6f60', spot: [0, 1], spot2: [1, 0.05], glow: '#c9b458' } },
  { label: 'Payoff', Body: PayoffSlide, cover: { kicker: 'Does it pay?', big: '10.3%', title: 'Of tracts.' }, palette: { dark: '#140f03', mid: '#3d3210', light: '#a68f3a', spot: [1, 1], spot2: [0, 0], glow: '#e8dca6' } },
  { label: 'By 2031', Body: ByYearSlide, cover: { kicker: 'ADUs by 2031', big: '13×', title: 'The bill: about 13× more.' }, palette: { dark: '#04121a', mid: '#0f3a44', light: '#3e8f8a', spot: [0.1, 1], spot2: [1, 0.1], glow: '#7fb2ad' } },
  { label: 'Try it', Body: TryItSlide, cover: { kicker: 'Try it', title: 'Find your town.' }, palette: { dark: '#031110', mid: '#0f3533', light: '#3f7d70', spot: [0.8, 0.55], spot2: [0, 1], glow: '#6be3c2' } },
];

/** The static face a slide shows at the side of the ring: like a warp card, title top left, a big numeral, a footer. */
export function Cover({ info, n, portrait }: { info: CoverInfo; n: number; portrait: boolean }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-start justify-between gap-6">
        <Kicker>{info.kicker}</Kicker>
        <span className="text-[22px] font-semibold text-white/50 tnum">{String(n).padStart(2, '0')}</span>
      </div>
      {info.big ? (
        <Numeral from="#ffffff" to="#cfe7e2" className={portrait ? 'text-[200px]' : 'text-[220px]'}>
          {info.big}
        </Numeral>
      ) : (
        <span />
      )}
      <p className={cx('font-display font-semibold leading-[1.05] text-white', info.big ? 'text-[56px]' : portrait ? 'text-[104px]' : 'text-[112px]')}>{info.title}</p>
    </div>
  );
}

