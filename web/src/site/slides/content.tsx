// The slides, in the order of the notebook: purpose, setup, data, the five steps with their tests, the results and
// the conclusion. Most step slides are in study.tsx. Each is drawn on a fixed design canvas (1200 x 720, or 600 x 1040 on a phone: `portrait`) in the
// same template (parts.tsx Frame): title at the top left, content, a footer with a note and the slide number. Cards
// waiting at the side of the ring are blank, so no words are cut off at the screen edge.
import { useState, type ComponentType } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { cx } from '../../lib/cx';
import { HEADLINE } from '../../lib/numbers';
import { href } from '../route';
import { asset } from '../config';
import { CountyRace, PaySwarm } from './charts';
import { BG, BLUE, Count, ENTER, Frame, GOLD, Key, MINT, Pills } from './parts';
import { ChecksSlide, FindingsSlide, GroupsSlide, HowSlide, LandSlide, ModelSlide, PurposeSlide, TrendsSlide } from './study';

/** Where the bills stand: the Senate never voted on HB 2186, so it is not law (the 2025-26 session ended Nov 30, 2026). */
export const SENATE_STATUS = 'Senate: no vote. Not law';

const a = HEADLINE.adus_by_2031;

export interface SlideProps {
  portrait: boolean;
  /** This slide's number and the deck's length, for the footer. */
  n: number;
  total: number;
}

export interface SlideDef {
  label: string;
  Body: ComponentType<SlideProps>;
}

// ------------------------------------------------------------------ 1. Title

function House() {
  return (
    <svg viewBox="0 0 360 180" className="w-full" aria-hidden>
      <line x1="10" y1="158" x2="350" y2="158" stroke="rgb(255 255 255 / 0.4)" strokeWidth="2" />
      <g>
        <path d="M40 86 L110 36 L180 86 Z" fill="#e9f1ef" />
        <rect x="52" y="84" width="116" height="74" fill="#e9f1ef" />
        <rect x="70" y="102" width="22" height="20" fill="#2b5e5a" />
        <rect x="128" y="102" width="22" height="20" fill="#2b5e5a" />
        <rect x="100" y="122" width="20" height="36" fill="#2b5e5a" />
      </g>
      <motion.g initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...ENTER, delay: 0.35 }}>
        <path d="M230 116 L270 90 L310 116 Z" fill={GOLD} />
        <rect x="238" y="114" width="64" height="44" fill={GOLD} />
        <rect x="262" y="130" width="16" height="28" fill="#4a3d12" />
        <text x="270" y="78" textAnchor="middle" fontSize="15" fontWeight="700" letterSpacing="2" fill={GOLD} fontFamily="inherit">
          ADU
        </text>
      </motion.g>
    </svg>
  );
}

function TitleSlide({ portrait }: SlideProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className={portrait ? 'w-[420px]' : 'w-[360px]'}>
        <House />
      </div>
      <motion.h1 className={cx('mt-10 font-semibold leading-[1.04] tracking-[-0.03em] text-white', portrait ? 'text-[64px]' : 'text-[80px]')} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={ENTER}>
        Backyard homes for
        <br />
        <span style={{ color: GOLD }}>Pennsylvania?</span>
      </motion.h1>
      <p className="mt-6 text-[26px] text-white/70">Where would an ADU actually get built?</p>
      <p className="mt-12 text-[20px] font-medium text-white/50">Ye Zhang · MUSA 5500 · Fall 2026</p>
    </div>
  );
}

// ------------------------------------------------------------------ 4. The test (three circles)

/** Tract counts from web/public/data/tracts.geojson (3,445 tracts), recounted Nov 29, 2026. Demand counts any growth
 *  above zero. Only 319 of the 942 have population growth beyond the margin of error (39 of the 93 that pass all three). */
const VENN = { demand: 942, payoff: 356, room: 2253, dp: 148, dr: 624, pr: 220, all: 93 };

const CIRCLES = [
  { k: 'Demand', sub: 'People and jobs grew', n: VENN.demand, cx: 222, cy: 214, lx: 160, ly: 170, color: MINT, how: 'People and jobs both grew after 2019. Census population and LEHD jobs, on 2020 tracts.' },
  { k: 'Payoff', sub: 'Rent covers the cost', n: VENN.payoff, cx: 378, cy: 214, lx: 440, ly: 170, color: GOLD, how: 'Rent covers a 600 sq ft unit at $250 per sq ft, borrowed over 30 years at 6.53%.' },
  { k: 'Room', sub: 'Space in the yard', n: VENN.room, cx: 300, cy: 348, lx: 300, ly: 420, color: BLUE, how: 'At least half the lots have room for a 600 sq ft unit. Measured in two cities, modelled elsewhere.' },
] as const;
const R = 152;

function TestSlide({ portrait, n, total }: SlideProps) {
  const [on, setOn] = useState<string | null>(null);
  const pick = CIRCLES.find((c) => c.k === on);
  const dim = (k: string) => (on && on !== k ? 0.3 : 1);
  const f = portrait ? 1.2 : 1;
  const venn = (
    <svg viewBox="40 40 520 480" className="h-full max-h-full w-auto max-w-full" role="group" aria-label={`Demand ${VENN.demand} tracts, payoff ${VENN.payoff}, room ${VENN.room}. All three meet in ${VENN.all} tracts.`}>
      {CIRCLES.map((c, i) => (
        <motion.circle key={c.k} cx={c.cx} cy={c.cy} r={R} fill={c.color} fillOpacity={0.14} stroke={c.color} strokeWidth={on === c.k ? 3 : 2} initial={{ opacity: 0 }} animate={{ opacity: dim(c.k) }} transition={{ duration: 0.3, delay: on === null ? 0.08 * i : 0 }} />
      ))}
      {CIRCLES.map((c) => (
        <motion.g key={c.k + 'l'} pointerEvents="none" animate={{ opacity: dim(c.k) }} transition={{ duration: 0.25 }}>
          <text x={c.lx} y={c.ly} textAnchor="middle" fontSize={24 * f} fontWeight="700" fill="#ffffff" fontFamily="inherit">
            {c.k}
          </text>
          <text x={c.lx} y={c.ly + 26 * f} textAnchor="middle" fontSize={20 * f} fontWeight="600" fill={c.color} fontFamily="inherit" className="tnum">
            {c.n.toLocaleString('en-US')}
          </text>
        </motion.g>
      ))}
      {[
        { x: 300, y: 140, n: VENN.dp },
        { x: 200, y: 322, n: VENN.dr },
        { x: 400, y: 322, n: VENN.pr },
      ].map((p, i) => (
        <motion.text key={i} x={p.x} y={p.y} textAnchor="middle" fontSize={17 * f} fontWeight="600" fill="rgb(255 255 255 / 0.7)" fontFamily="inherit" className="tnum" pointerEvents="none" animate={{ opacity: on ? 0.35 : 1 }}>
          {p.n}
        </motion.text>
      ))}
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
      <g pointerEvents="none">
        <circle cx="300" cy="262" r="36" fill="#f4ead0" />
        <text x="300" y="271" textAnchor="middle" fontSize={portrait ? 28 : 26} fontWeight="700" fill="#0f2b2a" fontFamily="inherit" className="tnum">
          {VENN.all}
        </text>
      </g>
    </svg>
  );
  const list = (
    <div>
      <ul className={cx('mt-5 divide-y divide-white/10 border-y border-white/10', portrait && 'mt-4')}>
        {CIRCLES.map((c) => (
          <li key={c.k} className={cx('flex items-center gap-4 py-2.5 transition-opacity', on && on !== c.k && 'opacity-40')}>
            <i className="h-4 w-4 shrink-0 rounded-[3px]" style={{ background: c.color }} />
            <span className="flex-1 text-[24px] font-semibold text-white">{c.k}</span>
            <span className="text-[24px] font-semibold text-white tnum">{c.n.toLocaleString('en-US')}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 min-h-[56px] text-[18px] leading-snug text-white/65 [.portrait_&]:min-h-[78px] [.portrait_&]:text-[19px]">{pick?.how ?? ''}</p>
    </div>
  );
  return (
    <Frame n={n} total={total} label="Result" title="All three meet in 93 tracts" note="Counts are census tracts. A screen, not a forecast.">
      {portrait ? (
        <div className="flex h-full flex-col">
          <div className="flex min-h-0 flex-1 items-center justify-center">{venn}</div>
          {list}
        </div>
      ) : (
        <div className="grid h-full grid-cols-[1fr_1fr] items-center gap-12">
          {list}
          <div className="flex h-full min-h-0 justify-center">{venn}</div>
        </div>
      )}
    </Frame>
  );
}

// ------------------------------------------------------------------ 7. Payoff

const COSTS = [
  { value: 'low', label: '$175', share: 36.4 },
  { value: 'mid', label: '$250', share: 10.3 },
  { value: 'high', label: '$300', share: 4.0 },
] as const;
type Cost = (typeof COSTS)[number]['value'];

function PayoffSlide({ portrait, n, total }: SlideProps) {
  const [cost, setCost] = useState<Cost>('mid');
  const share = COSTS.find((c) => c.value === cost)!.share;
  return (
    <Frame
      n={n}
      total={total}
      label="Step 4 · Payoff"
      title={
        <>
          <Count to={share} decimals={1} suffix="%" /> of tracts pay off
        </>
      }
      note="Each dot is a tract. 600 sq ft unit, 30-year loan at 6.53%. Rent must reach $1,562."
    >
      <div className="flex h-full flex-col">
        <div className={cx('flex gap-x-8 gap-y-3', portrait ? 'flex-col' : 'items-center justify-between')}>
          <div className="flex items-center gap-4">
            <span className="text-[19px] font-semibold text-white/70 [.portrait_&]:text-[20px]">Build cost per sq ft</span>
            <Pills<Cost> label="Build cost" value={cost} onChange={setCost} options={COSTS.map((c) => ({ value: c.value, label: c.label }))} />
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-[18px] text-white/75 [.portrait_&]:text-[19px]">
            <Key color={MINT}>Pays</Key>
            <Key color={GOLD}>Close</Key>
            <Key color="rgb(255 255 255 / 0.3)">Does not</Key>
          </div>
        </div>
        <div className={portrait ? 'mt-12' : 'mt-auto'}>
          <PaySwarm level={cost} width={portrait ? 512 : 1056} height={portrait ? 360 : 200} />
        </div>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ 8. By 2031

const RULE_PILLS = [
  { value: 'current', label: 'Today' },
  { value: 'hb2186', label: 'HB 2186' },
  { value: 'sb1346', label: 'SB 1346' },
] as const;
type RulePick = (typeof RULE_PILLS)[number]['value'];

function ByYearSlide({ portrait, n, total }: SlideProps) {
  const [rule, setRule] = useState<RulePick>('hb2186');
  const r = a[rule];
  return (
    <Frame n={n} total={total} label="Result · By 2031" title="A rule like the bill: about 6× more" note="Scenario, not a forecast. Bills are not law.">
      <div className={cx('grid h-full gap-x-14 gap-y-8', portrait ? 'grid-rows-[auto_1fr]' : 'grid-cols-[0.8fr_1.2fr] items-center')}>
        <div>
          <Pills<RulePick> label="Rules" value={rule} onChange={setRule} options={RULE_PILLS.map((p) => ({ value: p.value, label: p.label }))} />
          <p className="mt-8 text-[88px] font-semibold leading-none tracking-[-0.03em] text-white">
            <Count to={r.mid} />
          </p>
          <p className="mt-3 text-[21px] leading-snug text-white/70 tnum [.portrait_&]:text-[22px]">
            ADUs statewide by 2031
          </p>
        </div>
        <div>
          <p className="mb-4 text-[17px] font-semibold uppercase tracking-[0.12em] text-white/55">Top counties</p>
          <CountyRace rule={rule} top={portrait ? 7 : 8} />
        </div>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ 9. Try it

/** Tract counts on the map (build_slide_map.py prints them). */
const PAYS = { yes: 356, maybe: 897, no: 2192 };

function TryItSlide({ portrait, n, total }: SlideProps) {
  const legend = (
    <ul className="divide-y divide-white/10 border-y border-white/10 text-[20px] text-white/85">
      {[
        { c: '#6be3c2', k: 'Pays off', n: PAYS.yes },
        { c: '#e8c75a', k: 'Close', n: PAYS.maybe },
        { c: 'rgb(255 255 255 / 0.25)', k: 'Does not pay', n: PAYS.no },
      ].map((l) => (
        <li key={l.k} className="flex items-center gap-3 py-2.5">
          <i className="h-4 w-4 shrink-0 rounded-[3px]" style={{ background: l.c }} />
          <span className="flex-1">{l.k}</span>
          <span className="font-semibold text-white tnum">{l.n.toLocaleString('en-US')}</span>
        </li>
      ))}
    </ul>
  );
  const button = (
    <a href={href('map')} className="inline-flex items-center gap-3 rounded-lg bg-white px-7 py-4 text-[23px] font-semibold text-[#0f2b2a] transition-colors hover:bg-[#e6f2ef]">
      Open the tool <ArrowRight className="h-6 w-6" />
    </a>
  );
  const map = <img src={asset('slides/pa_payoff.png')} alt="Map of Pennsylvania's census tracts. A backyard home pays off mostly in Philadelphia and its suburbs." className="h-full w-full select-none object-contain" draggable={false} />;
  return (
    <Frame n={n} total={total} label="Try it" title="Find your town" note="Census tracts, at $250 per sq ft.">
      {portrait ? (
        <div className="flex h-full flex-col">
          <div className="-mx-2 min-h-0 flex-1">{map}</div>
          <div className="mt-6">{legend}</div>
          <div className="mt-8">{button}</div>
        </div>
      ) : (
        <div className="grid h-full grid-cols-[300px_1fr] items-center gap-10">
          <div>
            {legend}
            <div className="mt-10">{button}</div>
          </div>
          <div className="h-full min-h-0">{map}</div>
        </div>
      )}
    </Frame>
  );
}

// ------------------------------------------------------------------ the deck

export const SLIDES: SlideDef[] = [
  { label: 'Backyard homes for Pennsylvania?', Body: TitleSlide },
  { label: 'Purpose', Body: PurposeSlide },
  { label: 'How', Body: HowSlide },
  { label: 'Step 1: Trends', Body: TrendsSlide },
  { label: 'Step 2: Groups', Body: GroupsSlide },
  { label: 'Step 3: Land and access', Body: LandSlide },
  { label: 'Step 4: Payoff', Body: PayoffSlide },
  { label: 'Step 4: Stress test', Body: ChecksSlide },
  { label: 'Step 5: Model', Body: ModelSlide },
  { label: 'Where all three pass', Body: TestSlide },
  { label: 'By 2031', Body: ByYearSlide },
  { label: 'Conclusion', Body: FindingsSlide },
  { label: 'Try it', Body: TryItSlide },
];

export { BG };
