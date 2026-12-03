// The slides, in the order of the notebook: purpose, setup, data, the five steps with their tests, the results and
// the conclusion. Most step slides are in study.tsx. Each is drawn on a fixed design canvas (1200 x 720, or 600 x 1040 on a phone: `portrait`) in the
// same template (parts.tsx Frame): title at the top left, content, a footer with a note and the slide number. Cards
// waiting at the side of the ring are blank, so no words are cut off at the screen edge.
import { useState, type ComponentType } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { cx } from '../../lib/cx';
import { HEADLINE } from '../../lib/numbers';
import RESULTS from '../../lib/results.json' with { type: 'json' };
import { href } from '../route';
import { asset } from '../config';
import { BG, BLUE, ENTER, Frame, GOLD, MINT } from './parts';
import { DataSlide, FindingsSlide, GroupsSlide, GrowthMapSlide, HowSlide, PayoffSlide, RoomSlide, LandSlide, ModelSlide, PurposeSlide, TrendsSlide } from './study';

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
      <p className="mt-10 text-[20px] font-medium text-white/50">Ye Zhang · MUSA 5500 · Fall 2026</p>
    </div>
  );
}

// ------------------------------------------------------------------ 4. The test (three circles)

/** Tract counts from web/public/data/tracts.geojson (3,445 tracts), recounted Dec 2, 2026 (web/build_slide_figs.py three_pass). Demand counts any growth
 *  above zero. Only 319 of the 942 have population growth beyond the margin of error (39 of the 93 that pass all three). */
const VENN = { demand: 942, payoff: 356, room: 2272, dp: 148, dr: 631, pr: 221, all: 93 };

const CIRCLES = [
  { k: 'Demand', sub: 'People and jobs grew', n: VENN.demand, cx: 222, cy: 214, lx: 160, ly: 170, color: MINT, how: 'People and jobs both grew after 2019. Census population and LEHD jobs, on 2020 tracts.' },
  { k: 'Payoff', sub: 'Rent covers the cost', n: VENN.payoff, cx: 378, cy: 214, lx: 440, ly: 170, color: GOLD, how: 'Rent covers a 600 sq ft unit at $250 per sq ft, borrowed over 30 years at 6.53%.' },
  { k: 'Room', sub: 'Space in the yard', n: VENN.room, cx: 300, cy: 348, lx: 300, ly: 420, color: BLUE, how: 'At least half the lots have room for a 600 sq ft unit. Measured in two cities, modelled elsewhere.' },
] as const;
const R = 152;

function TestSlide({ portrait, n, total }: SlideProps) {
  const [on, setOn] = useState<string | null>(null);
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
  return (
    <Frame n={n} total={total} label="Result" title="All three meet in 93 tracts" note="Demand: people and jobs grew. Payoff: rent ≥ $1,562. Room: half the lots fit a unit.">
      {portrait ? (
        <div className="flex h-full flex-col gap-4">
          <div className="min-h-0 flex-1">{venn}</div>
          <img src={asset('slides/fig/three_pass.png')} alt="Map of the 93 tracts that pass all three tests, mostly in the Philadelphia suburbs" className="w-full rounded-[10px] bg-white p-2" />
        </div>
      ) : (
        <div className="grid h-full grid-cols-[2.4fr_1fr] items-center gap-6">
          <div className="rounded-[10px] bg-white p-3">
            <img src={asset('slides/fig/three_pass.png')} alt="Map of the 93 tracts that pass all three tests, mostly in the Philadelphia suburbs" className="w-full select-none" draggable={false} />
          </div>
          <div className="flex h-full min-h-0 justify-center">{venn}</div>
        </div>
      )}
    </Frame>
  );
}

// ------------------------------------------------------------------ 8. By 2031

/** ADUs by 2031 in the counties with the most under a rule like HB 2186: today's rules next to HB 2186 (mid estimates). */
const TOP_COUNTIES = [...(RESULTS.counties as { name: string; mid_current: number; mid_hb2186: number }[])].sort((x, y) => y.mid_hb2186 - x.mid_hb2186).slice(0, 6);

function ByYearSlide({ n, total }: SlideProps) {
  const times = Math.round(a.hb2186.mid / a.current.mid);
  const max = Math.max(...TOP_COUNTIES.map((c) => c.mid_hb2186));
  return (
    <Frame
      n={n}
      total={total}
      label="Result · By 2031"
      title={`A rule like HB 2186: about ${times}× more ADUs`}
      how="Scenario math: people × permit rate × payoff × room × demand × town rule."
      note={`Statewide: about ${a.current.mid.toLocaleString('en-US')} under today’s rules, about ${a.hb2186.mid.toLocaleString('en-US')} under a rule like HB 2186. Middle estimates. HB 2186 is not law.`}
    >
      <div className="flex h-full flex-col justify-center">
        <div className="mb-3 flex items-center gap-6 text-[17px] text-white/75">
          <span className="text-[15px] font-semibold uppercase tracking-[0.12em] text-white/50">Top 6 counties, ADUs by 2031</span>
          <span className="ml-auto flex items-center gap-2"><i className="h-3.5 w-3.5 rounded-[2px]" style={{ background: BLUE }} /> Today’s rules</span>
          <span className="flex items-center gap-2"><i className="h-3.5 w-3.5 rounded-[2px]" style={{ background: GOLD }} /> A rule like HB 2186</span>
        </div>
        <ul className="space-y-2">
          {TOP_COUNTIES.map((c, i) => (
            <li key={c.name} className="flex items-center gap-4">
              <span className="w-[150px] shrink-0 text-[19px] font-semibold text-white">{c.name}</span>
              <div className="flex-1 space-y-1">
                {[
                  { v: c.mid_current, color: BLUE },
                  { v: c.mid_hb2186, color: GOLD },
                ].map((b, k) => (
                  <div key={k} className="flex items-center gap-2">
                    <motion.div className="h-[13px] rounded-[2px]" style={{ background: b.color }} initial={{ width: 0 }} animate={{ width: `${(b.v / max) * 88}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 + i * 0.04 }} />
                    <span className="text-[15px] font-semibold text-white/85 tnum">{b.v.toLocaleString('en-US')}</span>
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>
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
  { label: 'Data', Body: DataSlide },
  { label: 'How', Body: HowSlide },
  { label: 'Step 1: Trends', Body: TrendsSlide },
  { label: 'Step 2: Groups', Body: GroupsSlide },
  { label: 'Step 3: Land and access', Body: LandSlide },
  { label: 'Step 4: Payoff', Body: PayoffSlide },
  { label: 'Step 4: Lots with room', Body: RoomSlide },
  { label: 'Step 5: Model', Body: ModelSlide },
  { label: 'Step 5: The model’s map', Body: GrowthMapSlide },
  { label: 'Where all three pass', Body: TestSlide },
  { label: 'By 2031', Body: ByYearSlide },
  { label: 'Conclusion', Body: FindingsSlide },
  { label: 'Try it', Body: TryItSlide },
];

export { BG };
