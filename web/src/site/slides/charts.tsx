// Two result charts for the slides, from src/lib/results.json (web/build_results.py):
//   PaySwarm: every tract as a dot, placed by how much rent clears the monthly cost of a 600 sq ft unit. The dots glide
//     when the build cost changes. The same payoff test as the tool (lib/adu.ts payoff).
//   CountyRace: the counties with the most ADUs by 2031, as bars that grow and re-sort when the rules change.
import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import RESULTS from '../../lib/results.json' with { type: 'json' };
import { payoff, type CostLevel } from '../../lib/adu';
import { GOLD, MINT } from './parts';

const RENTS = (RESULTS.rents as (number | null)[]).filter((r): r is number => r != null);
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const COLOR = { yes: hex(MINT), maybe: hex(GOLD), no: [255, 255, 255] } as const;
const ALPHA = { yes: 1, maybe: 0.95, no: 0.2 } as const;
/** Monthly gap shown on the axis, each side of zero. */
const SPAN = 1000;
const TICKS = [-1000, -500, 0, 500, 1000];

interface Layout {
  x: Float32Array;
  y: Float32Array;
  kind: ('yes' | 'maybe' | 'no')[];
}

/** Where a monthly gap sits across the plot. Matches the dot columns below. */
const gx = (g: number, w: number, step: number) => ((g + SPAN) / (2 * SPAN)) * (w - step) + step / 2;

/** Dot positions for one cost level: x by the gap, stacked up and down from the middle line in narrow columns. */
function layout(level: CostLevel, w: number, h: number, step: number): Layout {
  const n = RENTS.length;
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const kind: Layout['kind'] = new Array(n);
  const cols = new Map<number, number>();
  // The same order every time, so a dot keeps its place in its column and only glides when its gap changes.
  for (let i = 0; i < n; i++) {
    const p = payoff(RENTS[i], 600, level);
    kind[i] = p.pays;
    const g = Math.max(-SPAN, Math.min(SPAN, p.gap));
    const col = Math.round(((g + SPAN) / (2 * SPAN)) * (w / step - 1));
    const k = cols.get(col) ?? 0;
    cols.set(col, k + 1);
    x[i] = col * step + step / 2;
    const off = Math.ceil(k / 2) * (k % 2 ? -1 : 1);
    y[i] = Math.max(step, Math.min(h - step, h / 2 + off * step * 0.9));
  }
  return { x, y, kind };
}

const money = (v: number) => (v === 0 ? '$0' : `${v < 0 ? '−' : '+'}$${Math.abs(v).toLocaleString('en-US')}`);

export function PaySwarm({ level, width, height }: { level: CostLevel; width: number; height: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const step = width < 700 ? 3.4 : 4.2;
  const targets = useMemo(() => ({ low: layout('low', width, height, step), mid: layout('mid', width, height, step), high: layout('high', width, height, step) }), [width, height, step]);
  const now = useRef<{ x: Float32Array; y: Float32Array } | null>(null);
  const zx = gx(0, width, step);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1) * 1.5;
    cv.width = width * dpr;
    cv.height = height * dpr;
    const ctx = cv.getContext('2d')!;
    const to = targets[level];
    const n = RENTS.length;
    // First draw: the dots are already in place. Later: they glide from where they are.
    const from = now.current ?? { x: Float32Array.from(to.x), y: Float32Array.from(to.y) };
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = performance.now();
    const dur = still || !now.current ? 0 : 1000;
    let raf = 0;
    const cur = { x: new Float32Array(n), y: new Float32Array(n) };
    const r = step * 0.42;
    const draw = (t: number) => {
      const u = dur ? Math.min(1, (t - t0) / dur) : 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      // Light grid lines at the ticks, and the zero line: right of it, rent covers the cost.
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (const v of TICKS) {
        if (v === 0) continue;
        const x = Math.round(gx(v, width, step)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let i = 0; i < n; i++) {
        const d = u;
        const e = 1 - (1 - d) ** 3;
        cur.x[i] = from.x[i] + (to.x[i] - from.x[i]) * e;
        cur.y[i] = from.y[i] + (to.y[i] - from.y[i]) * e;
        const k = to.kind[i];
        const c = COLOR[k];
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${ALPHA[k]})`;
        ctx.beginPath();
        ctx.arc(cur.x[i], cur.y[i], r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.round(zx) + 0.5, 0);
      ctx.lineTo(Math.round(zx) + 0.5, height);
      ctx.stroke();
      now.current = { x: Float32Array.from(cur.x), y: Float32Array.from(cur.y) };
      if (u < 1) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [level, targets, width, height, step, zx]);

  const small = width < 700;
  return (
    <figure className="relative m-0" style={{ width }}>
      <div className="relative" style={{ height }}>
        <canvas ref={ref} style={{ width, height }} className="block" role="img" aria-label="Every census tract as a dot, by how much rent clears the monthly cost of a 600 sq ft unit" />
        <span className="absolute top-0 text-[15px] font-semibold text-white/85 [.portrait_&]:text-[17px]" style={{ left: zx + 10 }}>
          Pays off →
        </span>
        <span className="absolute top-0 text-right text-[15px] font-semibold text-white/55 [.portrait_&]:text-[17px]" style={{ right: width - zx + 10 }}>
          ← Does not
        </span>
      </div>
      {/* The x axis: a baseline, ticks and labels, then the axis title. */}
      <svg width={width} height={34} className="block overflow-visible" aria-hidden>
        <line x1={0} x2={width} y1={0.5} y2={0.5} stroke="rgb(255 255 255 / 0.35)" />
        {(small ? [-SPAN, 0, SPAN] : TICKS).map((v) => {
          const x = gx(v, width, step);
          const anchor = v === -SPAN ? 'start' : v === SPAN ? 'end' : 'middle';
          return (
            <g key={v}>
              <line x1={x} x2={x} y1={0} y2={6} stroke="rgb(255 255 255 / 0.5)" />
              <text x={v === -SPAN ? 0 : v === SPAN ? width : x} y={26} textAnchor={anchor} fontSize={small ? 17 : 15} fill="rgb(255 255 255 / 0.65)" fontFamily="inherit" className="tnum">
                {money(v)}
                {Math.abs(v) === SPAN && !small && (v < 0 ? ' or less' : ' or more')}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 text-center text-[15px] text-white/60 [.portrait_&]:text-[17px]">Monthly rent left after costs, minus the loan payment</figcaption>
    </figure>
  );
}

// ------------------------------------------------------------------ counties

type Rule = 'current' | 'hb2186' | 'sb1346';
interface County {
  name: string;
  pop: number;
  [k: string]: number | string;
}
const COUNTIES = RESULTS.counties as County[];

/** The top counties under one rule, as bars on one scale (the largest under HB 2186). */
export function CountyRace({ rule, top = 8 }: { rule: Rule; top?: number }) {
  const rows = useMemo(() => [...COUNTIES].sort((a, b) => (b[`mid_${rule}`] as number) - (a[`mid_${rule}`] as number)).slice(0, top), [rule, top]);
  const max = Math.max(...COUNTIES.map((c) => c.mid_hb2186 as number));
  const color = rule === 'current' ? 'rgb(255 255 255 / 0.55)' : MINT;
  return (
    <ol className="relative space-y-2">
      {rows.map((c) => {
        const v = c[`mid_${rule}`] as number;
        return (
          <motion.li key={c.name} layout transition={{ type: 'spring', stiffness: 170, damping: 26 }} className="grid grid-cols-[150px_1fr] items-center gap-4 [.portrait_&]:grid-cols-[140px_1fr]">
            <span className="truncate text-right text-[19px] font-medium text-white/85 [.portrait_&]:text-[20px]">{c.name}</span>
            <span className="flex h-7 items-center gap-3 border-l border-white/35">
              <motion.span className="block h-full" style={{ background: color }} initial={false} animate={{ width: `${Math.max(0.5, (v / max) * 82)}%` }} transition={{ type: 'spring', stiffness: 110, damping: 22 }} />
              <span className="text-[18px] font-semibold text-white tnum [.portrait_&]:text-[19px]">{Math.round(v).toLocaleString('en-US')}</span>
            </span>
          </motion.li>
        );
      })}
    </ol>
  );
}
