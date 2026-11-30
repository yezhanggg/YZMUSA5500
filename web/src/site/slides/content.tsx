// The nine slides. Each is drawn on a fixed design canvas (1200 x 720, or 600 x 1040 on a phone: `portrait`) in the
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
import { BG, BLUE, Count, ENTER, Frame, GOLD, Key, MINT, Pills, ROSE } from './parts';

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
    <div className={cx('grid h-full', portrait ? 'grid-rows-[1fr_auto_1fr] gap-10' : 'grid-cols-[1.1fr_0.9fr] items-center gap-12')}>
      <motion.div className={cx(portrait && 'row-start-2')} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={ENTER}>
        <p className="text-[17px] font-semibold uppercase tracking-[0.14em] text-[#8fd1c0] [.portrait_&]:text-[18px]">Pennsylvania · House Bill 2186</p>
        <h1 className={cx('mt-5 font-semibold leading-[1.02] tracking-[-0.03em] text-white', portrait ? 'text-[84px]' : 'text-[96px]')}>
          One lot.
          <br />
          <span style={{ color: GOLD }}>Two homes.</span>
        </h1>
        <p className="mt-6 max-w-[520px] text-[26px] leading-snug text-white/75">Where would backyard homes actually get built?</p>
        <div className="mt-10 border-t border-white/20 pt-5 text-[22px] font-medium text-white/70">Ye Zhang</div>
      </motion.div>
      <div className={cx(portrait ? 'row-start-3 self-start' : '')}>
        <House />
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 2. The bill

function BillSlide({ n, total }: SlideProps) {
  const yes = 139;
  const no = 62;
  return (
    <Frame n={n} total={total} label="The bill · HB 2186" title="One backyard home on every home lot" sub="It passed the House. The Senate never voted, so it is not law." note="Source: Pennsylvania General Assembly">
      <div className="flex h-full flex-col justify-center">
        <p className="text-[20px] font-semibold text-white/70 [.portrait_&]:text-[21px]">House vote</p>
        <div className="mt-3 flex items-baseline gap-4">
          <span className="text-[88px] font-semibold leading-none tracking-[-0.03em] text-white tnum">{yes}</span>
          <span className="text-[30px] text-white/60">to</span>
          <span className="text-[56px] font-semibold leading-none text-white/60 tnum">{no}</span>
        </div>
        <div className="mt-6 flex h-12 w-full overflow-hidden text-[19px] font-semibold">
          <motion.div className="flex items-center pl-4 text-[#0f2b2a]" style={{ background: MINT }} initial={{ width: '0%' }} animate={{ width: `${(yes / (yes + no)) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}>
            Yes
          </motion.div>
          <div className="flex flex-1 items-center justify-end bg-white/15 pr-4 text-white/75">No</div>
        </div>
        <ul className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-[21px] text-white/85">
          <li className="flex items-center gap-3">
            <i className="h-3 w-3 rounded-full" style={{ background: MINT }} /> House: passed
          </li>
          <li className="flex items-center gap-3">
            <i className="h-3 w-3 rounded-full border-2" style={{ borderColor: GOLD }} /> {SENATE_STATUS}
          </li>
        </ul>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ 3. The catch

function CatchSlide({ portrait, n, total }: SlideProps) {
  return (
    <Frame n={n} total={total} label="The catch" title="Legal ≠ built" note="Philadelphia has allowed ADUs in limited forms since 2012">
      <div className={cx('grid h-full items-center', portrait ? 'content-center gap-8' : 'grid-cols-[auto_1fr] gap-16')}>
        <div className="border-l-4 pl-8" style={{ borderColor: BLUE }}>
          <span className={cx('block font-semibold leading-none tracking-[-0.04em] text-white tnum', portrait ? 'text-[200px]' : 'text-[240px]')}>10</span>
          <span className="mt-2 block text-[22px] font-medium text-white/60">legal ADUs since 2012</span>
        </div>
        <div>
          <p className="text-[34px] leading-snug text-white/90 [.portrait_&]:text-[32px]">About how many legal ADUs Philadelphia has built since it allowed them, in limited forms, in 2012.</p>
          <p className="mt-6 text-[24px] leading-snug text-white/60">Allowing a backyard home does not mean one gets built. Rent, cost and space decide.</p>
        </div>
      </div>
    </Frame>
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
      <p className="text-[24px] leading-snug text-white/85 [.portrait_&]:text-[24px]">
        All three meet in <b className="font-semibold text-white">{VENN.all}</b> of {HEADLINE.tracts.toLocaleString('en-US')} tracts.
      </p>
      <ul className={cx('mt-5 divide-y divide-white/10 border-y border-white/10', portrait && 'mt-4')}>
        {CIRCLES.map((c) => (
          <li key={c.k} className={cx('flex items-center gap-4 py-2.5 transition-opacity', on && on !== c.k && 'opacity-40')}>
            <i className="h-4 w-4 shrink-0 rounded-[3px]" style={{ background: c.color }} />
            <span className="w-[110px] text-[21px] font-semibold text-white">{c.k}</span>
            <span className="flex-1 text-[19px] text-white/65 [.portrait_&]:text-[19px]">{c.sub}</span>
            <span className="text-[21px] font-semibold text-white tnum">{c.n.toLocaleString('en-US')}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 min-h-[56px] text-[18px] leading-snug text-white/65 [.portrait_&]:min-h-[78px] [.portrait_&]:text-[19px]">{pick ? pick.how : 'Point at a circle to see how it was measured.'}</p>
    </div>
  );
  return (
    <Frame n={n} total={total} label="The test" title="Where all three tests pass" note="A screen, not a forecast. Counts are census tracts. Demand is any growth, and most changes are inside the margin of error.">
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

// ------------------------------------------------------------------ 5. Method

const STEPS = [
  { k: 'Collect', v: '8 sources · Census API', more: 'ACS and the census through the Census API, plus jobs, permits, migration, loan rates, land cover and OpenStreetMap. All moved to 2020 tracts.' },
  { k: 'Group', v: 'K-means', more: 'Growth before and after 2019, grouped into 7 trend groups with K-means. k from 2 to 10 was tested.' },
  { k: 'Measure', v: 'Rasters · OSMnx', more: 'Developed land from 30 m land cover rasters. Jobs within 30 minutes on the street networks of three metros.' },
  { k: 'Predict', v: 'Model + scenarios', more: 'Gradient boosting ranks where housing grows, tested with whole counties held out (about 14% less error than a guess, R² 0.20). ADUs by 2031 are scenario arithmetic.' },
];

function MethodSlide({ portrait, n, total }: SlideProps) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Frame n={n} total={total} label="Method" title={`${HEADLINE.tracts.toLocaleString('en-US')} tracts. Four steps.`} note="Every number is on 2020 census tracts.">
      <ol className={cx('grid h-full content-center gap-x-8 gap-y-10', portrait ? 'grid-cols-2' : 'grid-cols-4')}>
        {STEPS.map((s, i) => (
          <li key={s.k} className={cx('transition-opacity', open !== null && open !== i && 'opacity-40')}>
            <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-pressed={open === i} className="block w-full text-left">
              <span className="flex items-center gap-3 border-t-2 pt-4" style={{ borderColor: open === i ? GOLD : 'rgb(255 255 255 / 0.35)' }}>
                <span className="text-[20px] font-semibold text-white/50 tnum">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-[30px] font-semibold text-white">{s.k}</span>
              </span>
              <span className="mt-1 block text-[18px] font-medium text-[#8fd1c0] [.portrait_&]:text-[19px]">{s.v}</span>
              <span className="mt-3 block text-[18px] leading-snug text-white/70 [.portrait_&]:text-[19px]">{s.more}</span>
            </button>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

// ------------------------------------------------------------------ 6. Four numbers

const TILES: { title: string; to: number; decimals?: number; unit?: string; footer: string; color: string }[] = [
  { title: 'Census tracts studied', to: HEADLINE.tracts, footer: 'All of Pennsylvania', color: '#8fd1c0' },
  { title: 'Tracts where an ADU pays', to: 10, unit: '%', footer: 'At $250 per sq ft', color: GOLD },
  { title: 'ADUs by 2031, a rule like HB 2186', to: Math.round(HEADLINE.adus_by_2031.hb2186.mid / 100) / 10, decimals: 1, unit: 'k', footer: 'Scenario. A sourced permit rate and a slow start', color: MINT },
  { title: 'House vote for HB 2186', to: 139, footer: '62 voted no', color: ROSE },
];

function NumbersSlide({ portrait, n, total }: SlideProps) {
  return (
    <Frame n={n} total={total} label="What we found" title="Four numbers" note="Mid estimates. The tool shows the ranges.">
      <div className={cx('grid h-full content-center gap-5', portrait ? 'grid-cols-2' : 'grid-cols-4')}>
        {TILES.map((t) => (
          <div key={t.title} className={cx('flex flex-col border-t-4 bg-white/[0.06] p-6', portrait ? 'h-[300px] p-5' : 'h-[300px]')} style={{ borderColor: t.color }}>
            <p className="text-[19px] font-semibold leading-tight text-white/85 [.portrait_&]:text-[20px]">{t.title}</p>
            <div className="flex flex-1 items-center">
              <span className={cx('font-semibold leading-none tracking-[-0.03em] text-white', portrait ? 'text-[64px]' : 'text-[72px]')}>
                <Count to={t.to} decimals={t.decimals} />
                {t.unit && <span className="ml-1 text-[36px] tracking-normal text-white/70">{t.unit}</span>}
              </span>
            </div>
            <p className="text-[16px] text-white/60 [.portrait_&]:text-[18px]">{t.footer}</p>
          </div>
        ))}
      </div>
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
      label="Does it pay?"
      title={
        <>
          <Count to={share} decimals={1} suffix="%" /> of tracts pay off
        </>
      }
      note="Each dot is a census tract. 1-bedroom rent, a 600 sq ft unit, a 30-year loan at 6.53%."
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
    <Frame n={n} total={total} label="ADUs by 2031" title="A rule like the bill: about 6× more" note="Scenario arithmetic, 2027 to 2031. 26 permits per 100,000 a year at full pace (Pew), with a slow start. Half of Pennsylvanians live in towns whose code was not read.">
      <div className={cx('grid h-full gap-x-14 gap-y-8', portrait ? 'grid-rows-[auto_1fr]' : 'grid-cols-[0.8fr_1.2fr] items-center')}>
        <div>
          <Pills<RulePick> label="Rules" value={rule} onChange={setRule} options={RULE_PILLS.map((p) => ({ value: p.value, label: p.label }))} />
          <p className="mt-8 text-[88px] font-semibold leading-none tracking-[-0.03em] text-white">
            <Count to={r.mid} />
          </p>
          <p className="mt-3 text-[21px] leading-snug text-white/70 tnum [.portrait_&]:text-[22px]">
            ADUs statewide, 2027 to 2031.
            <br />
            Range {r.low.toLocaleString('en-US')} to {r.high.toLocaleString('en-US')}.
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
    <Frame n={n} total={total} label="Try it" title="Find your town" note="Census tracts. A 600 sq ft unit at $250 per sq ft and a 6.53% loan.">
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

export { BG };
