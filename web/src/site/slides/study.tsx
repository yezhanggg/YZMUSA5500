// The study slides, one idea each: the purpose, how (data and method), then each notebook step with its chart and
// its test result. Numbers come from the saved results (datasets/processed/5500/*.json and *.csv, docs/results.md),
// checked Dec 2, 2026.
import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cx } from '../../lib/cx';
import { BLUE, Frame, GOLD, MINT, ROSE } from './parts';
import type { SlideProps } from './content';
import { asset } from '../config';
import { HEADLINE } from '../../lib/numbers';

const fmt = (v: number) => v.toLocaleString('en-US');
const GROW = { duration: 0.8, ease: [0.22, 1, 0.36, 1] } as const;

/** A small label over a block. */
function Head({ children }: { children: ReactNode }) {
  return <p className="text-[16px] font-semibold uppercase tracking-[0.12em] text-white/50">{children}</p>;
}

/** Horizontal bars: a label, a bar that grows, and the value. */
function Bars({ rows, max, w = 150 }: { rows: { k: string; v: number; color: string; text?: string }[]; max: number; w?: number }) {
  return (
    <ul className="space-y-4">
      {rows.map((r, i) => (
        <li key={r.k} className="flex items-center gap-4">
          <span className="shrink-0 text-[21px] text-white/80" style={{ width: w }}>
            {r.k}
          </span>
          <div className="relative h-8 flex-1">
            <motion.div className="absolute inset-y-0 left-0 rounded-[3px]" style={{ background: r.color }} initial={{ width: 0 }} animate={{ width: `${Math.max(0.5, (r.v / max) * 100)}%` }} transition={{ ...GROW, delay: 0.1 + i * 0.06 }} />
          </div>
          <span className="w-[100px] shrink-0 text-right text-[22px] font-semibold text-white tnum">{r.text ?? fmt(r.v)}</span>
        </li>
      ))}
    </ul>
  );
}

/** A figure from the notebook's data (web/build_slide_figs.py writes public/slides/fig), on a white panel. */
function Figure({ src, alt }: { src: string; alt: string; file?: string }) {
  return (
    <figure className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 rounded-[10px] bg-white p-3">
        <img src={asset(`slides/fig/${src}`)} alt={alt} className="h-full w-full select-none object-contain" draggable={false} />
      </div>
    </figure>
  );
}

/** Results in one row under a figure: a number and what it means. */
function Results({ rows }: { rows: [string, string][] }) {
  return (
    <ul className="mt-5 flex flex-wrap gap-x-12 gap-y-4">
      {rows.map(([v, k]) => (
        <li key={k} className="max-w-[400px]">
          <div className="text-[34px] font-semibold leading-none text-white tnum">{v}</div>
          <div className="mt-1.5 text-[17px] leading-snug text-white/60">{k}</div>
        </li>
      ))}
    </ul>
  );
}

const split = (portrait: boolean, cols = 'grid-cols-[1.4fr_0.6fr]') => cx('grid h-full gap-x-16 gap-y-10', portrait ? 'content-center' : `${cols} items-center`);

// ------------------------------------------------------------------ Purpose

/** A house and its backyard ADU, small (the title slide draws the large one). */
function MiniHouse() {
  return (
    <svg viewBox="0 0 200 84" className="h-[84px] w-auto" aria-hidden>
      <line x1="4" y1="81" x2="196" y2="81" stroke="rgb(255 255 255 / 0.35)" strokeWidth="2" />
      <path d="M12 40 L56 10 L100 40 Z" fill="#e9f1ef" />
      <rect x="21" y="39" width="70" height="42" fill="#e9f1ef" />
      <rect x="31" y="50" width="12" height="11" fill="#2b5e5a" />
      <rect x="69" y="50" width="12" height="11" fill="#2b5e5a" />
      <rect x="50" y="61" width="12" height="20" fill="#2b5e5a" />
      <path d="M128 57 L153 40 L178 57 Z" fill={GOLD} />
      <rect x="134" y="56" width="38" height="25" fill={GOLD} />
      <rect x="147" y="65" width="11" height="16" fill="#4a3d12" />
    </svg>
  );
}

/** One beat of the story: a label, one picture or number, one bold line, one quiet line. */
function Beat({ label, visual, line, quiet, first, last, portrait }: { label: string; visual: ReactNode; line: string; quiet: string; first?: boolean; last?: boolean; portrait: boolean }) {
  // Room on both sides of each divider line, so no text or bar touches it.
  return (
    <section className={cx('flex min-w-0 flex-col', !portrait && (first ? 'pr-9' : last ? 'pl-9' : 'px-9'))}>
      <Head>{label}</Head>
      <div className="mt-4 flex h-[92px] flex-col justify-end">{visual}</div>
      <p className="mt-4 text-[21px] font-semibold leading-snug text-white">{line}</p>
      <p className="mt-1 text-[16px] leading-snug text-white/55">{quiet}</p>
    </section>
  );
}

export function PurposeSlide({ portrait, n, total }: SlideProps) {
  const yes = 139;
  const no = 62;
  const three = [
    { k: 'Demand', v: 'People want to live there', c: BLUE },
    { k: 'Payoff', v: 'The rent pays back the cost', c: GOLD },
    { k: 'Room', v: 'The yard has space for it', c: MINT },
  ];
  return (
    <Frame n={n} total={total} label="Purpose" title="ADU (Accessory Dwelling Unit)" note="My project checks all three for every one of Pennsylvania’s 3,445 census tracts.">
      <div className="flex h-full flex-col justify-center gap-9">
        <div className={cx('grid gap-y-8', portrait ? 'grid-cols-1' : 'grid-cols-3 divide-x divide-white/10')}>
          <Beat first portrait={portrait} label="What it is" visual={<MiniHouse />} line="A small second home on a house lot" quiet="A backyard cottage or a garage apartment" />
          <Beat
            portrait={portrait}
            label="The bill"
            visual={
              <>
                <p className="text-[30px] font-semibold leading-none text-white">HB 2186</p>
                <div className="mt-3 flex h-8 w-full overflow-hidden rounded-[4px] text-[15px] font-semibold">
                  <motion.div className="flex items-center whitespace-nowrap pl-3 text-[#0f2b2a]" style={{ background: MINT }} initial={{ width: '0%' }} animate={{ width: `${(yes / (yes + no)) * 100}%` }} transition={{ ...GROW, delay: 0.2 }}>
                    House yes {yes}
                  </motion.div>
                  <div className="flex flex-1 items-center justify-end bg-white/15 pr-3 text-white/70">{no}</div>
                </div>
              </>
            }
            line="One ADU on every home lot"
            quiet="Passed the House. The Senate never voted. Not law."
          />
          <Beat
            last
            portrait={portrait}
            label="The catch"
            visual={<span className="text-[84px] font-semibold leading-[0.85] tracking-[-0.03em] tnum" style={{ color: ROSE }}>~10</span>}
            line="Legal ADUs in Philadelphia since 2012"
            quiet="Legal does not mean built"
          />
        </div>
        <div className="rounded-[12px] bg-white/[0.05] px-7 py-5">
          <Head>So an ADU gets built only where all three are true</Head>
          <ol className={cx('mt-4 grid gap-6', portrait ? 'grid-cols-1' : 'grid-cols-3')}>
            {three.map((t) => (
              <li key={t.k} className="border-l-4 pl-4" style={{ borderColor: t.c }}>
                <p className="text-[24px] font-semibold leading-tight text-white">{t.k}</p>
                <p className="mt-1 text-[17px] text-white/65">{t.v}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Data

export function DataSlide({ portrait, n, total }: SlideProps) {
  const rows = [
    ['Census ACS', 'Census API', 'People, homes, rent, margins of error'],
    ['Decennial census', 'Census API', 'Homes in 2010 and 2020'],
    ['LEHD LODES', 'Download', 'Jobs in each tract'],
    ['Building permits', 'Download', 'New homes built in each town'],
    ['IRS migration', 'Download', 'People moving in and out of counties'],
    ['Freddie Mac', 'Download', 'Mortgage rates'],
    ['NLCD land cover', 'Raster download', 'Developed land, 2010 to 2025'],
    ['OpenStreetMap', 'OSMnx', 'Roads, for drive time to jobs'],
    ['Town zoning codes', 'Scraped', 'Which towns allow ADUs today'],
  ];
  return (
    <Frame n={n} total={total} label="Data" title="Nine free, public sources" note="One script, get_data.py, downloads everything.">
      <div className="flex h-full items-center">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/25 text-[15px] uppercase tracking-[0.12em] text-white/50">
              <th className="pb-2 font-semibold">Data</th>
              <th className="pb-2 font-semibold">How I got it</th>
              {!portrait && <th className="pb-2 font-semibold">What it tells me</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {rows.map(([d, how, what]) => (
              <tr key={d}>
                <td className="py-[7px] pr-6 text-[20px] font-semibold text-white">
                  {d}
                  {portrait && <span className="block text-[17px] font-normal text-white/60">{what}</span>}
                </td>
                <td className="py-[7px] pr-6 text-[19px] text-[#8fd1c0]">{how}</td>
                {!portrait && <td className="py-[7px] text-[19px] text-white/75">{what}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ How: data and method in one

export function HowSlide({ portrait, n, total }: SlideProps) {
  const steps = [
    { k: 'Trends', tool: 'Census API', data: 'ACS · LODES jobs' },
    { k: 'Groups', tool: 'K-means', data: 'Growth rates' },
    { k: 'Land', tool: 'Raster · OSMnx', data: 'NLCD · streets' },
    { k: 'Payoff', tool: 'Rent vs cost', data: 'Rent · loan rates' },
    { k: 'Forecast', tool: 'Gradient boosting', data: 'Homes · permits' },
  ];
  return (
    <Frame n={n} total={total} label="How" title="3,445 tracts. Five steps." note="Every number is on 2020 census tracts.">
      <ol className={cx('grid h-full content-center gap-x-6 gap-y-10', portrait ? 'grid-cols-2' : 'grid-cols-5')}>
        {steps.map((s, i) => (
          <li key={s.k} className="border-t-2 border-white/30 pt-4">
            <span className="text-[18px] font-semibold text-white/45 tnum">{String(i + 1).padStart(2, '0')}</span>
            <p className="mt-1 text-[32px] font-semibold text-white">{s.k}</p>
            <p className="mt-2 text-[20px] font-medium text-[#8fd1c0]">{s.tool}</p>
            <p className="mt-1 text-[18px] text-white/55">{s.data}</p>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

// ------------------------------------------------------------------ Step 1. Trends

export function TrendsSlide({ n, total }: SlideProps) {
  return (
    <Frame n={n} total={total} label="Step 1 · Trends" title="Jobs slowed after 2019. People picked up." how="Census API and LODES, by tract, in pandas. Growth a year, before vs after 2019." note="About the same = within 1 point a year." next="Growth rates go into K-means">
      <div className="flex h-full flex-col">
        <div className="min-h-0 flex-1">
          <Figure src="trend_simple.png" file="trends_tract.csv" alt="Maps of tracts where jobs and people slowed down, stayed about the same, or sped up after 2019" />
        </div>
        <Results
          rows={[
            ['0.95% → 0.31%', 'Job growth'],
            ['0.05% → 0.35%', 'People growth'],
            ['71–85%', 'of tract changes within the margin of error'],
          ]}
        />
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Step 2. Groups

export function GroupsSlide({ portrait, n, total }: SlideProps) {
  const rates = ['Jobs', 'People', 'Rent'];
  return (
    <Frame n={n} total={total} label="Step 2 · Clustering" title="Most places grow at a steady pace" how="scikit-learn KMeans on 6 growth rates." note="K-means found 7 groups, shown here as 3. Tested 2 to 10 groups." next="Next: developed land">
      <div className={cx('grid h-full gap-x-12 gap-y-6', portrait ? 'grid-rows-[1fr_auto]' : 'grid-cols-[1.15fr_0.85fr] items-center')}>
        <div className="h-full min-h-0">
          <Figure src="groups_simple.png" file="trends_tract.csv" alt="Map of Pennsylvania tracts grouped as steady, shrinking or growing" />
        </div>
        <div className="space-y-9">
          <div>
            <Head>6 growth rates, before and after 2019</Head>
            <ul className="mt-3 space-y-1.5">
              {rates.map((k) => (
                <li key={k} className="border-b border-white/10 pb-1.5 text-[22px] font-semibold text-white">
                  {k}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Head>Test</Head>
            <div className="mt-2 text-[44px] font-semibold leading-none text-white tnum">0.95</div>
            <p className="mt-2 text-[18px] leading-snug text-white/65">Same groups across 20 runs (1 = identical)</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Step 3. Land and job access

export function LandSlide({ portrait, n, total }: SlideProps) {
  const nums: [string, string][] = [
    ['14.4% → 15.3%', 'Developed land, 2010 to 2025'],
    ['1.4 M jobs', 'Philadelphia, 30 min drive'],
    ['0.7 M jobs', 'Pittsburgh, 30 min drive'],
    ['0.4 M jobs', 'Harrisburg, 30 min drive'],
  ];
  return (
    <Frame n={n} total={total} label="Step 3 · Raster and street network" title="Growth is at the suburban edge" how="Zonal statistics on NLCD rasters. 30 min drive time with OSMnx." note="Jobs: the typical tract in each metro. Context only." next="Developed land feeds room and the model">
      <div className={cx('grid h-full gap-x-10 gap-y-6', portrait ? 'grid-rows-[1fr_auto]' : 'grid-cols-[1.45fr_0.55fr] items-center')}>
        <div className="h-full min-h-0">
          <Figure src="developed_simple.png" alt="Map of developed land in 2025 by tract, from NLCD rasters" />
        </div>
        <ul className="space-y-6">
          {nums.map(([v, k], i) => (
            <li key={k} className={cx(i === 1 && 'border-t border-white/15 pt-6')}>
              <div className="text-[34px] font-semibold leading-none text-white tnum">{v}</div>
              <div className="mt-1.5 text-[17px] text-white/60">{k}</div>
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Step 4. Payoff

export function PayoffSlide({ portrait, n, total }: SlideProps) {
  const steps: [string, string, string][] = [
    ['Cost to build', '600 sq ft × $250, plus 15% fees', '$172,500'],
    ['Loan payment', '30 years at 6.53%', '$1,094 / mo'],
    ['Rent kept', 'Median 1-bedroom rent, minus 30% upkeep', ''],
    ['Pays off if', 'Rent kept covers the loan', 'rent ≥ $1,562'],
  ];
  return (
    <Frame n={n} total={total} label="Step 4 · Payoff" title="An ADU pays off in about 1 tract in 10" how="Loan payment formula vs each tract’s ACS 1-bedroom rent." note="356 tracts pay off, mostly around Philadelphia." next="Next: is there room?">
      <div className={cx('grid h-full gap-x-10 gap-y-6', portrait ? 'grid-rows-[1fr_auto]' : 'grid-cols-[1.1fr_0.9fr] items-center')}>
        <div className="h-full min-h-0">
          <Figure src="payoff_simple.png" file="payoff_tract.csv" alt="Map of Pennsylvania tracts where a 600 sq ft ADU pays off, comes close, or does not pay" />
        </div>
        <div>
          <Head>The test</Head>
          <ol className="mt-4 space-y-4">
            {steps.map(([k, how, v], i) => (
              <li key={k} className="flex gap-3 border-b border-white/10 pb-3">
                <span className="w-5 shrink-0 text-[18px] font-semibold text-white/45 tnum">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[20px] font-semibold text-white">{k}</span>
                    {v && <span className={cx('shrink-0 text-[20px] font-semibold tnum', i === 3 ? 'text-[#e3c25b]' : 'text-[#8fd1c0]')}>{v}</span>}
                  </div>
                  <p className="mt-0.5 text-[16px] leading-snug text-white/60">{how}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Step 4. Lots with room

export function RoomSlide({ portrait, n, total }: SlideProps) {
  const methods: [string, string, string][] = [
    ['1', 'Measured: Philadelphia and Pittsburgh', 'Vector GIS test on every lot: does a 600 sq ft box fit after the house and 4 ft setbacks?'],
    ['2', 'Modelled: the rest of the state', 'Ridge regression trained on the two cities, using density, home types and developed land'],
  ];
  return (
    <Frame n={n} total={total} label="Step 4 · Lots with room" title="The yard also needs space" note="Room = a 600 sq ft unit fits under HB 2186 setbacks." next="Next: where housing grows">
      <div className={split(portrait, 'grid-cols-[1fr_1fr]')}>
        <div>
          <Head>How</Head>
          <ol className="mt-4 space-y-5">
            {methods.map(([k, t, d]) => (
              <li key={k} className="flex gap-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-[16px] font-semibold text-white tnum">{k}</span>
                <div>
                  <p className="text-[20px] font-semibold text-white">{t}</p>
                  <p className="mt-1 text-[16px] leading-snug text-white/65">{d}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-6 border-l-4 pl-4" style={{ borderColor: GOLD }}>
            <p className="text-[18px] font-semibold text-white">Test: trained on one city, tested on the other</p>
            <p className="mt-1 text-[16px] text-white/60">Much closer than a simple average</p>
          </div>
        </div>
        <div>
          <Head>Lots with room, measured</Head>
          <div className="mt-5">
            <Bars
              w={150}
              max={50}
              rows={[
                { k: 'Philadelphia', v: 7.7, color: BLUE, text: '7.7%' },
                { k: 'Pittsburgh', v: 46.4, color: MINT, text: '46.4%' },
              ]}
            />
          </div>
          <div className="mt-8 border-l-4 pl-5" style={{ borderColor: MINT }}>
            <div className="text-[44px] font-semibold leading-none text-white tnum">~2.9 M lots</div>
            <div className="mt-2 text-[18px] text-white/60">with room statewide, estimated (1.5 to 3.6 M)</div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Step 5. The forecast model

export function ModelSlide({ portrait, n, total }: SlideProps) {
  /** The 10 variables the trials picked (pipeline/tract/permit_model.py, set T5) and where each comes from. */
  const vars: [string, string][] = [
    ['Permits, all homes', 'Census BPS'],
    ['Permits, 1-unit', 'Census BPS'],
    ['Permits, 5+ units', 'Census BPS'],
    ['County permits', 'Census BPS'],
    ['Neighbors’ permits', 'Census BPS'],
    ['Urban share of homes', 'Census'],
    ['Distance to a big city', 'TIGER'],
    ['Homes', 'ACS'],
    ['Longitude', 'Tract center'],
    ['Latitude', 'Tract center'],
  ];
  const pm = HEADLINE.permit_model;
  return (
    <Frame n={n} total={total} label="Step 5 · Machine learning" title="Where will new homes be built?" how={`scikit-learn. ${pm?.trials ?? 30} trials: 6 variable sets × 5 models. Picked on 2015-19 with whole counties held out. Tested once on 2020-24.`} note="Building permits are real counts, so the model predicts homes permitted per 1,000 homes a year." next="Next: the model’s map">
      <div className={cx('grid h-full gap-x-8 gap-y-6', portrait ? 'grid-rows-[1fr_auto]' : 'grid-cols-[1.05fr_0.95fr] items-center')}>
        <div className="h-full min-h-0">
          <Figure src="model_simple.png" alt={`Forward test R2 by town: old model 0.02, old variables with the permit target ${pm?.old_features_town_r2}, past permits alone ${pm?.baseline_town_r2}, new model ${pm?.test_town_r2}`} />
        </div>
        <div className="space-y-5">
          <div>
            <Head>Random forest, 10 variables per tract</Head>
            <ol className="mt-3 grid grid-cols-2 gap-1.5">
              {vars.map(([k, src]) => (
                <li key={k} className="flex items-baseline justify-between gap-2 rounded-[6px] bg-white/[0.07] px-3 py-1.5">
                  <span className="truncate text-[15px] font-semibold text-white">{k}</span>
                  <span className="shrink-0 text-[12px] text-white/45">{src}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Step 5. The model's map

export function GrowthMapSlide({ n, total }: SlideProps) {
  const pm = HEADLINE.permit_model;
  const homes = pm ? `About ${pm.new_homes_per_year.toLocaleString('en-US')} new homes a year statewide (${pm.actual_new_homes_per_year_2020_24.toLocaleString('en-US')} in 2020-24).` : '';
  return (
    <Frame n={n} total={total} label="Step 5 · The model’s answer" title="New homes go to the suburban edge" how="Random forest predictions for all 3,445 tracts, 2025-29." note={`Darker green: more new homes a year per 1,000 homes. ${homes}`} next="Next: where all three meet">
      <div className="h-full min-h-0">
        <Figure src="growth_simple.png" alt="Map of predicted new homes a year per 1,000 homes for every Pennsylvania tract: fastest north of Pittsburgh, around State College, from Harrisburg to Lancaster and in Chester County" />
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Conclusion

/** 843 -> "800", 4213 -> "4,200" */
const about = (v: number) => (Math.round(v / 100) * 100).toLocaleString('en-US');

export function FindingsSlide({ portrait, n, total }: SlideProps) {
  const f = [
    { v: '0.95% → 0.31%', k: 'Demand is slowing', why: 'Job growth a year fell by two thirds after 2019.', c: BLUE },
    { v: '1 in 10', k: 'Rent decides where it pays', why: '356 tracts, mostly around Philadelphia.', c: GOLD },
    { v: '93 tracts', k: 'All three line up in few places', why: 'Demand, payoff and room meet mostly in the Philadelphia suburbs.', c: MINT },
    { v: `~${about(HEADLINE.adus_by_2031.current.mid)} → ~${about(HEADLINE.adus_by_2031.hb2186.mid)}`, k: 'A statewide rule helps a lot', why: `About ${Math.round(HEADLINE.adus_by_2031.hb2186.mid / HEADLINE.adus_by_2031.current.mid)} times more ADUs by 2031 under a rule like HB 2186.`, c: ROSE },
  ];
  const limits = [
    'Build cost is a guess, and it moves the answer most',
    'Tract survey numbers are noisy',
    'Room is measured in only 2 cities',
    'Most of the model’s skill is past permits',
    'How many ADUs rests on stated settings',
  ];
  return (
    <Frame n={n} total={total} label="Conclusion" title="Legal is not enough: rent and cost decide" note="Estimates, not legal advice. HB 2186 is not law.">
      <div className={cx('grid h-full gap-x-12 gap-y-6', portrait ? 'content-start' : 'grid-cols-[1.45fr_0.55fr] items-center')}>
        <ul className={cx('grid gap-x-10 gap-y-7', portrait ? 'grid-cols-1' : 'grid-cols-2')}>
          {f.map((x) => (
            <li key={x.k} className="border-l-4 pl-5" style={{ borderColor: x.c }}>
              <p className="text-[34px] font-semibold leading-none text-white tnum">{x.v}</p>
              <p className="mt-2 text-[19px] font-semibold text-white">{x.k}</p>
              <p className="mt-1 text-[16px] leading-snug text-white/65">{x.why}</p>
            </li>
          ))}
        </ul>
        <div className="rounded-[10px] bg-white/[0.06] px-5 py-4">
          <Head>Limitations</Head>
          <ul className="mt-3 space-y-2.5">
            {limits.map((t) => (
              <li key={t} className="flex gap-2 text-[16px] leading-snug text-white/80">
                <span className="text-[#e3c25b]">•</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Frame>
  );
}
