// The map on the home page: every census tract in Pennsylvania, colored by the payoff test of the tool (lib/adu.ts
// payoff) for a 600 sq ft unit at the build cost picked beside it. Changing the cost recolors the tracts in a sweep
// from west to east. Pointing at the map names the tract and its town and shows the rent next to the rent needed.
// A click keeps a county in the side card. Shapes come from public/home/pa_map.json (web/build_home_map.py).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { ArrowRight, X } from 'lucide-react';
import { payoff, type CostLevel, type Pays } from '../lib/adu';
import { COST_PSF, OPEX } from '../lib/numbers';
import { cx } from '../lib/cx';
import { href } from './route';

interface Raw {
  w: number;
  h: number;
  tracts: { d: string; c: number; r: number; t: string; n: string }[];
  counties: { name: string; d: string; now: number; hb: number }[];
  state: string;
}
interface MapData extends Raw {
  tp: Path2D[];
  cp: Path2D[];
  sp: Path2D;
  /** Every tract in one path, for one stroke. */
  all: Path2D;
  /** Every county in one path. */
  allC: Path2D;
  byCounty: number[][];
  /** West to east, 0 to 1: when a tract's color starts to change in the sweep. */
  xs: Float32Array;
}

const SIZE = 600;
const LEVELS: CostLevel[] = ['low', 'mid', 'high'];
const usd = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`;
const COLOR: Record<Pays, [number, number, number]> = { yes: [33, 158, 138], maybe: [221, 178, 58], no: [216, 223, 218] };
const BLANK: [number, number, number] = [236, 238, 233];
const LABEL: Record<Pays, string> = { yes: 'Pays off', maybe: 'Comes close', no: 'Does not pay' };
const CHIP: Record<Pays, string> = { yes: 'bg-[#219e8a] text-white', maybe: 'bg-[#ddb23a] text-[#2b230a]', no: 'bg-slate-200 text-slate-700' };

let pending: Promise<MapData> | null = null;
function load(): Promise<MapData> {
  pending ??= fetch(`${import.meta.env.BASE_URL}home/pa_map.json`)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<Raw>;
    })
    .then((raw) => {
      const tp = raw.tracts.map((t) => new Path2D(t.d));
      const cp = raw.counties.map((c) => new Path2D(c.d));
      const all = new Path2D();
      tp.forEach((p) => all.addPath(p));
      const allC = new Path2D();
      cp.forEach((p) => allC.addPath(p));
      const byCounty: number[][] = raw.counties.map(() => []);
      raw.tracts.forEach((t, i) => byCounty[t.c].push(i));
      const xs = Float32Array.from(raw.tracts, (t) => parseFloat(t.d.slice(1)) / raw.w);
      return { ...raw, tp, cp, sp: new Path2D(raw.state), all, allC, byCounty, xs };
    })
    .catch((e) => {
      pending = null;
      throw e;
    });
  return pending;
}

/** A number that glides to its new value. */
function Num({ v }: { v: number }) {
  const mv = useMotionValue(v);
  const text = useTransform(mv, (x) => Math.round(x).toLocaleString('en-US'));
  useEffect(() => {
    const c = animate(mv, v, { duration: 0.6, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [v, mv]);
  return <motion.span className="tnum">{text}</motion.span>;
}

/** `intro`: the page's title and question, at the top of the side column (on phones, above the map). */
export default function HomeMap({ className, intro }: { className?: string; intro?: ReactNode }) {
  const [data, setData] = useState<MapData | null>(null);
  const [failed, setFailed] = useState(false);
  const [level, setLevel] = useState<CostLevel>('mid');
  const [hover, setHover] = useState<{ t: number | null; c: number | null; x: number; y: number } | null>(null);
  const [pin, setPin] = useState<number | null>(null);
  const still = useReducedMotion();

  useEffect(() => {
    let live = true;
    load().then(
      (d) => live && setData(d),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, []);

  const status = useMemo<Pays[]>(() => (data ? data.tracts.map((t) => (t.r ? payoff(t.r, SIZE, level).pays : 'no')) : []), [data, level]);
  const counts = useMemo(() => {
    const n = { yes: 0, maybe: 0, no: 0 };
    status.forEach((s) => n[s]++);
    return n;
  }, [status]);
  const cost = payoff(1, SIZE, level).cost;
  const need = cost / (1 - OPEX);

  // ------------------------------------------------------------------ drawing
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const on = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    on();
    const ro = new ResizeObserver(on);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = useMemo(() => {
    if (!data || !box.w || !box.h) return null;
    const s = Math.min(box.w / data.w, box.h / data.h);
    return { s, ox: (box.w - data.w * s) / 2, oy: (box.h - data.h * s) / 2 };
  }, [data, box]);

  // Current tract colors, kept between renders so a change glides from what is on screen.
  const col = useRef<Float32Array | null>(null);
  const drawRef = useRef<() => void>(() => {});
  const overlay = useRef({ hoverT: null as number | null, hoverC: null as number | null, pin: null as number | null });
  overlay.current = { hoverT: hover?.t ?? null, hoverC: hover?.c ?? null, pin };

  drawRef.current = () => {
    const c = cv.current;
    if (!c || !data || !fit || !col.current) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(box.w * dpr) || c.height !== Math.round(box.h * dpr)) {
      c.width = Math.round(box.w * dpr);
      c.height = Math.round(box.h * dpr);
    }
    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, box.w, box.h);
    ctx.translate(fit.ox, fit.oy);
    ctx.scale(fit.s, fit.s);
    const px = 1 / fit.s;
    // A soft shadow under the state.
    ctx.save();
    ctx.shadowColor = 'rgba(20,60,60,0.18)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = `rgb(${BLANK.join(',')})`;
    ctx.fill(data.sp);
    ctx.restore();
    const cc = col.current;
    for (let i = 0; i < data.tp.length; i++) {
      ctx.fillStyle = `rgb(${cc[i * 3] | 0},${cc[i * 3 + 1] | 0},${cc[i * 3 + 2] | 0})`;
      ctx.fill(data.tp[i]);
    }
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 0.45 * px;
    ctx.stroke(data.all);
    ctx.strokeStyle = 'rgba(255,255,255,1)';
    ctx.lineWidth = 1.3 * px;
    ctx.stroke(data.allC);
    ctx.strokeStyle = 'rgba(20,60,60,0.55)';
    ctx.lineWidth = 1.1 * px;
    ctx.stroke(data.sp);
    const o = overlay.current;
    if (o.pin != null) {
      ctx.strokeStyle = '#143c3c';
      ctx.lineWidth = 2.6 * px;
      ctx.stroke(data.cp[o.pin]);
    }
    if (o.hoverC != null && o.hoverC !== o.pin) {
      ctx.strokeStyle = 'rgba(20,60,60,0.75)';
      ctx.lineWidth = 1.8 * px;
      ctx.stroke(data.cp[o.hoverC]);
    }
    if (o.hoverT != null) {
      ctx.fillStyle = 'rgba(15,43,42,0.22)';
      ctx.fill(data.tp[o.hoverT]);
      ctx.strokeStyle = '#0f2b2a';
      ctx.lineWidth = 1.4 * px;
      ctx.stroke(data.tp[o.hoverT]);
    }
  };

  // Recolor: each tract glides to its new color, the sweep running west to east.
  useEffect(() => {
    if (!data || !status.length) return;
    const n = status.length;
    const to = new Float32Array(n * 3);
    status.forEach((s, i) => to.set(COLOR[s], i * 3));
    if (!col.current) {
      col.current = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col.current.set(BLANK, i * 3);
    }
    const from = Float32Array.from(col.current);
    if (still) {
      col.current = to;
      drawRef.current();
      return;
    }
    const t0 = performance.now();
    const dur = 900;
    let raf = 0;
    const step = (t: number) => {
      const u = Math.min(1, (t - t0) / dur);
      const cc = col.current!;
      for (let i = 0; i < n; i++) {
        const d = Math.min(1, Math.max(0, (u - data.xs[i] * 0.4) / 0.6));
        const e = 1 - (1 - d) ** 3;
        for (let k = 0; k < 3; k++) cc[i * 3 + k] = from[i * 3 + k] + (to[i * 3 + k] - from[i * 3 + k]) * e;
      }
      drawRef.current();
      if (u < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [data, status, still]);

  // Redraw on size, hover and pin changes.
  useEffect(() => {
    drawRef.current();
  }, [fit, hover?.t, hover?.c, pin]);

  // ------------------------------------------------------------------ pointing
  const probe = useMemo(() => document.createElement('canvas').getContext('2d')!, []);
  const hit = (mx: number, my: number) => {
    if (!data || !fit) return { t: null, c: null };
    const u = (mx - fit.ox) / fit.s;
    const v = (my - fit.oy) / fit.s;
    const c = data.cp.findIndex((p) => probe.isPointInPath(p, u, v));
    if (c < 0) return { t: null, c: null };
    const t = data.byCounty[c].find((i) => probe.isPointInPath(data.tp[i], u, v)) ?? null;
    return { t, c };
  };
  const onMove = (e: React.PointerEvent) => {
    const r = wrap.current!.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const h = hit(x, y);
    setHover(h.c == null ? null : { ...h, x, y });
  };
  const onDown = (e: React.PointerEvent) => {
    const r = wrap.current!.getBoundingClientRect();
    const h = hit(e.clientX - r.left, e.clientY - r.top);
    if (e.pointerType !== 'mouse') setHover(h.c == null ? null : { ...h, x: e.clientX - r.left, y: e.clientY - r.top });
    setPin(h.c == null || h.c === pin ? null : h.c);
  };

  // ------------------------------------------------------------------ the side card
  const shown = hover?.c ?? pin;
  const county = data && shown != null ? data.counties[shown] : null;
  const ccount = useMemo(() => {
    if (!data || shown == null) return null;
    const n = { yes: 0, maybe: 0, no: 0, all: 0 };
    data.byCounty[shown].forEach((i) => {
      n[status[i]]++;
      n.all++;
    });
    return n;
  }, [data, shown, status]);
  const tract = data && hover?.t != null ? data.tracts[hover.t] : null;

  const costPick = (
    <div role="radiogroup" aria-label="Build cost per sq ft" className="inline-flex rounded-full bg-white/80 p-1 ring-1 ring-slate-900/10 backdrop-blur">
      {LEVELS.map((l) => (
        <button key={l} type="button" role="radio" aria-checked={level === l} onClick={() => setLevel(l)} className={cx('relative rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors sm:px-4', level === l ? 'text-white' : 'text-slate-600 hover:text-slate-900')}>
          {level === l && <motion.span layoutId="home-cost" className="absolute inset-0 rounded-full bg-violet-800" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
          <span className="relative tnum">${COST_PSF[l]}</span>
        </button>
      ))}
    </div>
  );

  const key = (
    <ul className="space-y-1.5 text-[14px]">
      {(['yes', 'maybe', 'no'] as Pays[]).map((k) => (
        <li key={k} className="flex items-center gap-2.5">
          <span className="h-3 w-3 shrink-0 rounded-[3px] ring-1 ring-slate-900/10" style={{ background: `rgb(${COLOR[k].join(',')})` }} />
          <span className="flex-1 text-slate-700">{LABEL[k]}</span>
          <span className="font-semibold text-slate-900">
            <Num v={counts[k]} />
          </span>
        </li>
      ))}
    </ul>
  );

  const card = county && ccount ? (
    <div>
      <div className="flex items-start justify-between gap-2">
        <p className="font-display text-[22px] font-semibold leading-tight text-slate-900">{county.name} County</p>
        {pin != null && shown === pin && (
          <button type="button" onClick={() => setPin(null)} aria-label="Clear the county" className="tap -mr-1 grid h-7 w-7 place-items-center rounded-full text-slate-500 hover:bg-slate-900/5 hover:text-slate-900">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <p className="mt-1 text-[14px] text-slate-600">
        <b className="font-semibold text-[#17806f]">{ccount.yes}</b> of {ccount.all} tracts pay off. <b className="font-semibold text-[#9a7a17]">{ccount.maybe}</b> come close.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
        <div className="rounded-xl bg-white/70 px-3 py-2 ring-1 ring-slate-900/5">
          <p className="text-slate-500">ADUs by 2031 today</p>
          <p className="text-[18px] font-semibold text-slate-900 tnum">{county.now.toLocaleString('en-US')}</p>
        </div>
        <div className="rounded-xl bg-white/70 px-3 py-2 ring-1 ring-slate-900/5">
          <p className="text-slate-500">Under HB 2186</p>
          <p className="text-[18px] font-semibold text-violet-800 tnum">{county.hb.toLocaleString('en-US')}</p>
        </div>
      </div>
    </div>
  ) : (
    <div>
      <p className="font-display text-[22px] font-semibold leading-tight text-slate-900">Statewide</p>
      <p className="mt-1 text-[14px] leading-snug text-slate-600">
        At ${COST_PSF[level]} per sq ft, a backyard home pays off in <b className="font-semibold text-[#17806f]"><Num v={counts.yes} /></b> of {status.length.toLocaleString('en-US') || '3,445'} tracts. Rent has to reach {usd(need)} a month.
      </p>
      <p className="mt-2 text-[13px] text-slate-500">Point at the map for a tract. Click to keep a county here.</p>
    </div>
  );

  // The tooltip sits beside the pointer and flips at the edges.
  const tip =
    tract && hover && hover.t != null ? (
      <div
        className="pointer-events-none absolute z-10 w-[236px] rounded-2xl bg-white/95 p-3 text-[13px] shadow-[0_16px_40px_-18px_rgb(20_60_60/0.55)] ring-1 ring-slate-900/10 backdrop-blur"
        style={{
          left: hover.x + 16 + 236 > box.w ? hover.x - 16 - 236 : hover.x + 16,
          top: Math.min(Math.max(8, hover.y - 20), box.h - 150),
        }}
      >
        <p className="truncate font-semibold text-slate-900">{tract.t || `Tract ${tract.n}`}</p>
        <p className="text-slate-500">
          Tract {tract.n} · {data!.counties[tract.c].name} County
        </p>
        <div className="mt-2 space-y-0.5 tnum">
          <p className="flex justify-between">
            <span className="text-slate-500">1-bedroom rent</span>
            <span className="font-semibold text-slate-900">{tract.r ? usd(tract.r) : 'No data'}</span>
          </p>
          <p className="flex justify-between">
            <span className="text-slate-500">Rent needed</span>
            <span className="font-semibold text-slate-900">{usd(need)}</span>
          </p>
        </div>
        <span className={cx('mt-2 inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold', CHIP[status[hover.t]])}>{LABEL[status[hover.t]]}</span>
      </div>
    ) : null;

  return (
    <div className={cx('grid grid-rows-[auto_minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[minmax(0,1fr)] lg:gap-10', className)}>
      {/* The map. Nothing sits on top of it but the tooltip. */}
      <div
        ref={wrap}
        className={cx('relative min-h-0 touch-pan-y', data && 'cursor-crosshair')}
        onPointerMove={(e) => e.pointerType === 'mouse' && onMove(e)}
        onPointerLeave={() => setHover(null)}
        onPointerDown={onDown}
        role="img"
        aria-label={`Map of Pennsylvania's census tracts by the payoff test at $${COST_PSF[level]} per sq ft: ${counts.yes} pay off, ${counts.maybe} come close, ${counts.no} do not.`}
      >
        <motion.canvas ref={cv} className="absolute inset-0 h-full w-full" initial={{ opacity: 0 }} animate={{ opacity: data ? 1 : 0 }} transition={{ duration: 0.5 }} />
        {failed && <p className="absolute inset-0 grid place-items-center text-small text-slate-500">The map did not load. Reload the page to try again.</p>}
        {tip}
      </div>

      {/* The side column: the question, then the cost, the key and what you point at. On phones it sits above the map,
          compact. It scrolls inside on short screens. */}
      <aside className="scroll-quiet order-first flex min-h-0 flex-col gap-3 lg:order-none lg:gap-5 lg:overflow-y-auto lg:py-1">
        {intro}
        {intro && <hr className="hidden border-slate-900/10 lg:block" />}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 lg:block">
          <p className="hidden text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500 lg:mb-2 lg:block">Build cost per sq ft</p>
          {costPick}
          <div className="flex gap-3 text-[12px] text-slate-600 lg:hidden">
            {(['yes', 'maybe'] as Pays[]).map((k) => (
              <span key={k} className="flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-[2px]" style={{ background: `rgb(${COLOR[k].join(',')})` }} />
                {LABEL[k]} <b className="font-semibold text-slate-900"><Num v={counts[k]} /></b>
              </span>
            ))}
          </div>
        </div>
        <div className="hidden lg:block">
          <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">Census tracts</p>
          {key}
          <p className="mt-2 text-[12px] leading-snug text-slate-500">A 600 sq ft unit, 30-year loan. Pays off when 1-bedroom rent, less upkeep, covers the payment.</p>
        </div>
        <div className="hidden rounded-2xl bg-white/60 p-4 ring-1 ring-slate-900/5 backdrop-blur lg:block">{card}</div>
        {/* Phones: the county you tapped, in one line under the controls. */}
        {county && ccount && (
          <p className="text-[13px] text-slate-600 lg:hidden">
            <b className="font-semibold text-slate-900">{county.name} County:</b> {ccount.yes} of {ccount.all} tracts pay off. ADUs by 2031 {county.now.toLocaleString('en-US')} today, {county.hb.toLocaleString('en-US')} under HB 2186.
          </p>
        )}
        <a href={href('map')} className="hidden items-center gap-1.5 text-[14px] font-semibold text-violet-800 hover:text-violet-900 lg:inline-flex">
          Explore every town in the tool <ArrowRight className="h-4 w-4" />
        </a>
      </aside>
    </div>
  );
}
