// The study slides, one idea each: the purpose, how (data and method), then each notebook step with its chart and
// its test result. Numbers come from the saved results (datasets/processed/5500/*.json and *.csv, docs/results.md),
// checked Dec 2, 2026.
import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cx } from '../../lib/cx';
import { BLUE, Frame, GOLD, MINT, ROSE } from './parts';
import type { SlideProps } from './content';

const fmt = (v: number) => v.toLocaleString('en-US');
const GROW = { duration: 0.8, ease: [0.22, 1, 0.36, 1] } as const;
const GREY = 'rgb(255 255 255 / 0.3)';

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

/** The test results: one or two short lines, each a number and what it means. */
function Tests({ rows }: { rows: [string, string][] }) {
  return (
    <div>
      <Head>Test</Head>
      <ul className="mt-4 space-y-6">
        {rows.map(([v, k]) => (
          <li key={k}>
            <div className="text-[44px] font-semibold leading-none text-white tnum">{v}</div>
            <div className="mt-2 text-[19px] leading-snug text-white/60">{k}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const split = (portrait: boolean, cols = 'grid-cols-[1.4fr_0.6fr]') => cx('grid h-full gap-x-16 gap-y-10', portrait ? 'content-center' : `${cols} items-center`);

// ------------------------------------------------------------------ Purpose

export function PurposeSlide({ portrait, n, total }: SlideProps) {
  const qs = ['Where is growth happening?', 'Did it change after 2019?', 'Where does an ADU pay off?', 'How many by 2031?'];
  const yes = 139;
  const no = 62;
  return (
    <Frame n={n} total={total} label="Purpose" title="Legal does not mean built" note="Philadelphia has allowed ADUs since 2012 and has about 10.">
      <div className={split(portrait, 'grid-cols-[1fr_1fr]')}>
        <div>
          <Head>Background · House Bill 2186</Head>
          <p className="mt-3 text-[30px] font-semibold leading-tight text-white">One backyard home (ADU) allowed on every home lot in Pennsylvania</p>
          <div className="mt-6 flex h-10 w-full overflow-hidden rounded-[4px] text-[18px] font-semibold">
            <motion.div className="flex items-center pl-3 text-[#0f2b2a]" style={{ background: MINT }} initial={{ width: '0%' }} animate={{ width: `${(yes / (yes + no)) * 100}%` }} transition={{ ...GROW, delay: 0.2 }}>
              House yes {yes}
            </motion.div>
            <div className="flex flex-1 items-center justify-end bg-white/15 pr-3 text-white/70">No {no}</div>
          </div>
          <p className="mt-4 text-[21px] text-white/65">Passed the House, June 2026. The Senate never voted. Not law.</p>
        </div>
        <ol className="space-y-5">
          {qs.map((q, i) => (
            <li key={q} className="flex gap-5 text-[28px] leading-tight text-white">
              <span className="w-8 shrink-0 font-semibold text-[#8fd1c0] tnum">{i + 1}</span>
              {q}
            </li>
          ))}
        </ol>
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
    <Frame n={n} total={total} label="How" title="3,445 tracts. Five steps." note="9 public sources, one download script. Every number on 2020 census tracts.">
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

export function TrendsSlide({ portrait, n, total }: SlideProps) {
  const m = [
    { k: 'Jobs', before: 0.95, after: 0.31 },
    { k: 'People', before: 0.05, after: 0.35 },
    { k: 'Homes', before: 0.41, after: 0.39 },
    { k: 'Rent', before: 0.76, after: 0.41 },
  ];
  return (
    <Frame n={n} total={total} label="Step 1 · Trends" title="Job growth slowed after 2019" note="Statewide growth a year. Rent after inflation.">
      <div className={split(portrait)}>
        <div>
          <div className="mb-5 flex gap-6 text-[18px] text-white/65">
            <span className="flex items-center gap-2">
              <i className="h-3.5 w-3.5 rounded-[2px]" style={{ background: GREY }} /> Before 2019
            </span>
            <span className="flex items-center gap-2">
              <i className="h-3.5 w-3.5 rounded-[2px]" style={{ background: MINT }} /> After
            </span>
          </div>
          <ul className="space-y-6">
            {m.map((r, i) => (
              <li key={r.k} className="flex items-center gap-4">
                <span className="w-[100px] shrink-0 text-[22px] text-white/85">{r.k}</span>
                <div className="flex-1 space-y-1.5">
                  {(['before', 'after'] as const).map((p) => (
                    <div key={p} className="flex items-center gap-3">
                      <div className="relative h-5 flex-1">
                        <motion.div className="absolute inset-y-0 left-0 rounded-[3px]" style={{ background: p === 'before' ? GREY : MINT }} initial={{ width: 0 }} animate={{ width: `${r[p] * 100}%` }} transition={{ ...GROW, delay: 0.1 + i * 0.08 }} />
                      </div>
                      <span className="w-[70px] text-right text-[18px] font-semibold text-white tnum">{r[p].toFixed(2)}%</span>
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <Tests rows={[['71–85%', 'of tract changes are inside the margin of error']]} />
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Step 2. Groups

/** The seven K-means groups, added up by their first word (Steady 1001 + 490 + 478 + 404, Growing 265 + 92). */
const GROUPS = [
  { k: 'Steady', v: 2373, color: GREY },
  { k: 'Shrinking', v: 433, color: ROSE },
  { k: 'Growing', v: 357, color: GOLD },
];

export function GroupsSlide({ portrait, n, total }: SlideProps) {
  return (
    <Frame n={n} total={total} label="Step 2 · Clustering" title="Most tracts are steady" note="K-means, k = 7, shown here in three. Tested k = 2 to 10, and GMM and Ward.">
      <div className={split(portrait)}>
        <div>
          <Head>Tracts</Head>
          <div className="mt-5">
            <Bars w={140} max={2373} rows={GROUPS} />
          </div>
        </div>
        <Tests
          rows={[
            ['0.95', 'stability across runs'],
            ['0.14', 'silhouette: groups overlap'],
          ]}
        />
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Step 3. Land and job access

export function LandSlide({ portrait, n, total }: SlideProps) {
  return (
    <Frame n={n} total={total} label="Step 3 · Raster and street network" title="Growth is at the suburban edge" note="NLCD land cover rasters. Jobs within 30 minutes by car, OSMnx.">
      <div className={split(portrait, 'grid-cols-2')}>
        <div>
          <Head>Developed land</Head>
          <div className="mt-5">
            <Bars
              w={70}
              max={16}
              rows={[
                { k: '2010', v: 14.42, color: GREY, text: '14.4%' },
                { k: '2025', v: 15.34, color: MINT, text: '15.3%' },
              ]}
            />
          </div>
          <p className="mt-5 text-[20px] text-white/65">+1,070 km² since 2010</p>
        </div>
        <div>
          <Head>Jobs in 30 minutes</Head>
          <div className="mt-5">
            <Bars
              w={140}
              max={1.45}
              rows={[
                { k: 'Philadelphia', v: 1.41, color: BLUE, text: '1.4 M' },
                { k: 'Pittsburgh', v: 0.72, color: BLUE, text: '0.7 M' },
                { k: 'Harrisburg', v: 0.36, color: BLUE, text: '0.4 M' },
              ]}
            />
          </div>
        </div>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Step 4. Stress test

export function ChecksSlide({ portrait, n, total }: SlideProps) {
  return (
    <Frame n={n} total={total} label="Step 4 · Stress test" title="Realistic costs cut it in half" note="Tracts that pay off. Realistic: 35% running costs and a 7.18% loan.">
      <div className="flex h-full items-center">
        <div className="w-full">
          <Bars
            w={portrait ? 200 : 260}
            max={356}
            rows={[
              { k: 'Headline test', v: 356, color: MINT },
              { k: 'Realistic financing', v: 173, color: GOLD },
              { k: 'All checks', v: 159, color: ROSE },
            ]}
          />
        </div>
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Step 5. The forecast model

export function ModelSlide({ portrait, n, total }: SlideProps) {
  return (
    <Frame n={n} total={total} label="Step 5 · Machine learning" title="Growth is only a little predictable" note="Error with whole counties held out (MAE). Lower is better.">
      <div className={split(portrait)}>
        <div>
          <Head>Error</Head>
          <div className="mt-5">
            <Bars
              w={220}
              max={0.12}
              rows={[
                { k: 'Constant guess', v: 0.107, color: GREY, text: '0.107' },
                { k: 'Random forest', v: 0.1, color: GREY, text: '0.100' },
                { k: 'Gradient boosting', v: 0.092, color: GOLD, text: '0.092' },
              ]}
            />
          </div>
        </div>
        <Tests
          rows={[
            ['−14%', 'error vs a guess'],
            ['0.20', 'R²'],
          ]}
        />
      </div>
    </Frame>
  );
}

// ------------------------------------------------------------------ Conclusion

export function FindingsSlide({ portrait, n, total }: SlideProps) {
  const f = [
    { v: '0.95% → 0.31%', k: 'Job growth a year, before and after 2019', c: BLUE },
    { v: '1 in 10', k: 'Tracts where an ADU pays off', c: GOLD },
    { v: '93', k: 'Tracts with demand, payoff and room', c: MINT },
    { v: '700 → 4,100', k: 'ADUs by 2031, today vs HB 2186', c: ROSE },
  ];
  return (
    <Frame n={n} total={total} label="Conclusion" title="Rent and cost decide, not the law" note="Estimates, not legal advice. Build cost is the least certain input.">
      <ul className={cx('grid h-full content-center gap-x-12 gap-y-10', portrait ? 'grid-cols-1' : 'grid-cols-2')}>
        {f.map((x) => (
          <li key={x.k} className="border-l-4 pl-6" style={{ borderColor: x.c }}>
            <p className="text-[48px] font-semibold leading-none text-white tnum">{x.v}</p>
            <p className="mt-2 text-[20px] text-white/60">{x.k}</p>
          </li>
        ))}
      </ul>
    </Frame>
  );
}
