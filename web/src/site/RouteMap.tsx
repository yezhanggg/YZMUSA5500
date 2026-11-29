// A trip across Pennsylvania, after the 21st.dev geo-traceroute (lumesec): the state as a dot map, a path drawn town
// by town while a packet travels it, a ring that fills while it waits at each town (longer where the bill adds more),
// and a table whose numbers count up as the trip reaches each row. The dots are the tract payoff test (teal pays off,
// gold close), so the map itself carries the result. Data: lib/route.json, written by build_route.py from the same
// files the map tool reads. Click a stop or a row for its numbers.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import ROUTE from '../lib/route.json' with { type: 'json' };
import { cx } from '../lib/cx';
import { href } from './route';

interface Stop {
  id: string;
  name: string;
  county: string;
  x: number;
  y: number;
  lat: number;
  lon: number;
  pop2010: number;
  pop2025: number;
  today: number;
  bill: number;
  billLow: number;
  billHigh: number;
  rule: string;
  tracts: number;
  paysYes: number;
  paysMaybe: number;
  room: number;
}

const STOPS = ROUTE.stops as Stop[];
const N = STOPS.length;
const COLS = ROUTE.cols;
const ROWS = ROUTE.rows;
const ROUTE_TOTAL = STOPS.reduce((a, s) => a + s.bill, 0);
const ROUTE_TODAY = STOPS.reduce((a, s) => a + s.today, 0);

// ------------------------------------------------------------------ small math

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const hash = (i: number) => {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};
function km(a: Stop, b: Stop) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// ------------------------------------------------------------------ the schedule (seconds)

interface Span {
  start: number;
  end: number;
}
/** A short pause before the first town, and the ping after the last. */
const START = 0.45;
const TAIL = 1.8;
const REVEAL = 1.1;
const TIMING = (() => {
  let t = START;
  const dwell: Span[] = [];
  const travel: Span[] = [];
  STOPS.forEach((s, i) => {
    if (i > 0) {
      const d = 0.5 + km(STOPS[i - 1], s) * 0.0022;
      travel.push({ start: t, end: t + d });
      t += d;
    }
    // the wait grows with what the bill would add by 2031 there, so the big towns are slow to watch
    const w = 0.38 + s.bill * 0.0055;
    dwell.push({ start: t, end: t + w });
    t += w;
  });
  return { dwell, travel, total: t };
})();
const END = TIMING.total + TAIL;

/** The row in play: the town the packet is heading to or waiting at. -1 before the start, N when done. */
const rowAt = (clock: number) => {
  if (clock >= TIMING.total) return N;
  if (clock < START) return -1;
  for (let i = 0; i < N; i++) if (clock < TIMING.dwell[i].end) return i;
  return N;
};
const arrivedAt = (clock: number) => {
  let a = -1;
  TIMING.dwell.forEach((d, i) => {
    if (clock >= d.start) a = i;
  });
  return a;
};
const shareAt = (i: number, clock: number) => {
  const d = TIMING.dwell[i];
  return clamp((clock - d.start) / (d.end - d.start), 0, 1);
};
const totalAt = (clock: number) => STOPS.reduce((a, s, i) => a + s.bill * shareAt(i, clock), 0);

// ------------------------------------------------------------------ words

const adu = (v: number) => (v <= 0 ? '0' : v < 1 ? '<1' : Math.round(v).toLocaleString('en-US'));
const pct = (v: number) => `${Math.round(v * 100)}%`;
const RULE: Record<string, { label: string; tone: string; text: string }> = {
  by_right: { label: 'By right', tone: 'bg-emerald-100/80 text-emerald-800 ring-emerald-200', text: 'The code allows a backyard unit today, with a permit and no hearing. The bill changes little here.' },
  conversion_only: { label: 'Conversions only', tone: 'bg-amber-100/80 text-amber-800 ring-amber-200', text: 'Today a unit can only go inside the house or an existing building. The bill would allow a new one in the yard.' },
  none: { label: 'Not in the code', tone: 'bg-rose-100/80 text-rose-800 ring-rose-200', text: 'The code has no ADU use today, so a variance at best. The bill would open every home lot.' },
};
/** Where each town's label sits, so none of them cover each other or the path. */
const SIDE: Record<string, 'right' | 'left' | 'top' | 'bottom'> = { Erie: 'right', Pittsburgh: 'right', 'State College': 'top', Harrisburg: 'bottom', Lancaster: 'bottom', Reading: 'left', Allentown: 'top', Philadelphia: 'bottom' };
/** On a narrow map the Philadelphia label slides in from the edge, so Lancaster's number moves to its left. */
const SIDE_COMPACT: Record<string, 'right' | 'left' | 'top' | 'bottom'> = { Lancaster: 'left' };

// ------------------------------------------------------------------ the dot lattice (fixed, from route.json)

const LATTICE = (() => {
  const idx: number[] = [];
  for (let i = 0; i < ROUTE.cells.length; i++) if (ROUTE.cells[i] !== '0') idx.push(i);
  const n = idx.length;
  const c = new Uint16Array(n);
  const r = new Uint16Array(n);
  const k = new Uint8Array(n);
  const j = new Float32Array(n);
  idx.forEach((i, m) => {
    c[m] = i % COLS;
    r[m] = Math.floor(i / COLS);
    k[m] = Number(ROUTE.cells[i]);
    j[m] = hash(i);
  });
  return { n, c, r, k, j };
})();
/** Dot colours: 1 does not pay, 2 close, 3 pays off. */
const DOT = ['', 'rgb(120 113 108)', 'rgb(201 180 88)', 'rgb(31 94 90)'];
const DOT_ALPHA = [0, 0.26, 0.85, 0.9];

// ------------------------------------------------------------------ geometry for one size

interface Curve {
  x: Float32Array;
  y: Float32Array;
  s: Float32Array;
  length: number;
  dots: { x: number; y: number; s: number }[];
  endAngle: number;
}
interface Ring {
  x: number[];
  y: number[];
  turn: number[];
  inner: boolean[];
}
const BEND = 0.16;
const TRIM = 9;

function pointAt(c: Curve, s: number, out: { x: number; y: number; a: number }) {
  const t = clamp(s, 0, c.length);
  let lo = 0;
  let hi = c.s.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (c.s[mid] < t) lo = mid;
    else hi = mid;
  }
  const span = c.s[hi] - c.s[lo] || 1;
  const f = (t - c.s[lo]) / span;
  out.x = c.x[lo] + (c.x[hi] - c.x[lo]) * f;
  out.y = c.y[lo] + (c.y[hi] - c.y[lo]) * f;
  out.a = Math.atan2(c.y[hi] - c.y[lo], c.x[hi] - c.x[lo]);
  return out;
}

function buildCurves(W: number, H: number, spacing: number): Curve[] {
  return STOPS.slice(1).map((b, k) => {
    const a = STOPS[k];
    const ax = a.x * W;
    const ay = a.y * H;
    const bx = b.x * W;
    const by = b.y * H;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    // the left normal of travel: eastward legs arc north, the first leg (south) arcs into the state
    const cx = (ax + bx) / 2 + (dy / len) * BEND * len;
    const cy = (ay + by) / 2 + (-dx / len) * BEND * len;
    const SEG = 64;
    const xs = new Float32Array(SEG + 1);
    const ys = new Float32Array(SEG + 1);
    const ss = new Float32Array(SEG + 1);
    let acc = 0;
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG;
      const u = 1 - t;
      xs[i] = u * u * ax + 2 * u * t * cx + t * t * bx;
      ys[i] = u * u * ay + 2 * u * t * cy + t * t * by;
      if (i) acc += Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
      ss[i] = acc;
    }
    const curve: Curve = { x: xs, y: ys, s: ss, length: acc, dots: [], endAngle: Math.atan2(by - cy, bx - cx) };
    const p = { x: 0, y: 0, a: 0 };
    for (let s = 0; s <= acc; s += spacing) {
      pointAt(curve, s, p);
      curve.dots.push({ x: p.x, y: p.y, s });
    }
    return curve;
  });
}

function buildRings(W: number, H: number, curves: Curve[]): Ring[] {
  return STOPS.map((s, i) => {
    const start = i > 0 ? curves[i - 1].endAngle : -Math.PI / 2;
    const ring: Ring = { x: [], y: [], turn: [], inner: [] };
    for (const [radius, count] of [
      [11, 22],
      [15.5, 30],
    ] as const) {
      for (let m = 0; m < count; m++) {
        const ang = (m / count) * TAU;
        ring.x.push(s.x * W + Math.cos(ang) * radius);
        ring.y.push(s.y * H + Math.sin(ang) * radius);
        // screen y points down, so a growing angle turns clockwise
        ring.turn.push(((((ang - start) % TAU) + TAU) % TAU) / TAU);
        ring.inner.push(radius < 13);
      }
    }
    return ring;
  });
}

// ------------------------------------------------------------------ the engine (lives in a ref, never in React state)

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
}
interface Engine {
  clock: number;
  playing: boolean;
  finished: boolean;
  started: boolean;
  reveal: number;
  baseDirty: boolean;
  W: number;
  H: number;
  dpr: number;
  curves: Curve[];
  rings: Ring[];
  selected: number;
  selFill: number[];
  sparks: Spark[];
  cursor: number;
  arrived: number;
}

const TEAL = [20, 60, 60];
const GOLD = [201, 180, 88];
const TONES = Array.from({ length: 13 }, (_, i) => {
  const t = i / 12;
  return `rgb(${TEAL.map((v, k) => Math.round(v + (GOLD[k] - v) * t)).join(' ')})`;
});
const tone = (t: number) => TONES[Math.round(clamp(t, 0, 1) * 12)];

function sq(ctx: CanvasRenderingContext2D, dpr: number, x: number, y: number, size: number) {
  const h = size / 2;
  ctx.fillRect(Math.round((x - h) * dpr) / dpr, Math.round((y - h) * dpr) / dpr, size, size);
}

/** The state as dots. While `progress` < 1 it grows out from the first town behind an uneven, slightly bright front. */
function drawBase(ctx: CanvasRenderingContext2D, e: Engine, progress: number) {
  const { W, H, dpr } = e;
  ctx.clearRect(0, 0, W, H);
  const px = W / COLS;
  const py = H / ROWS;
  const size = Math.max(1, Math.min(px, py) * 0.46);
  const ox = STOPS[0].x * W;
  const oy = STOPS[0].y * H;
  const reach = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy));
  const growing = progress < 1;
  const front = easeOut(progress) * 1.14;
  const L = LATTICE;
  for (let cls = 1; cls <= 3; cls++) {
    ctx.fillStyle = DOT[cls];
    ctx.globalAlpha = DOT_ALPHA[cls];
    for (let m = 0; m < L.n; m++) {
      if (L.k[m] !== cls) continue;
      const x = (L.c[m] + 0.5) * px;
      const y = (L.r[m] + 0.5) * py;
      if (growing) {
        const thr = (Math.hypot(x - ox, y - oy) / reach) * 0.82 + L.j[m] * 0.18;
        const shown = clamp((front - thr) / 0.07, 0, 1);
        if (shown <= 0) continue;
        const crest = shown * (1 - shown) * 4;
        ctx.globalAlpha = Math.min(1, DOT_ALPHA[cls] * shown + 0.45 * crest);
      }
      sq(ctx, dpr, x, y, size);
    }
  }
  ctx.globalAlpha = 1;
}

const P = { x: 0, y: 0, a: 0 };

function drawTrace(ctx: CanvasRenderingContext2D, e: Engine, reduced: boolean) {
  const { W, H, dpr, clock, curves, rings, selected } = e;
  ctx.clearRect(0, 0, W, H);
  const pitch = Math.min(W / COLS, H / ROWS);
  const dotSize = Math.max(1.6, pitch * 0.5);
  const anySel = selected >= 0;

  // the path so far: a dotted arc per leg, drawn up to the packet with a warm wake behind it
  curves.forEach((c, k) => {
    const span = TIMING.travel[k];
    if (clock <= span.start) return;
    const p = clock >= span.end ? 1 : easeInOut((clock - span.start) / (span.end - span.start));
    const head = p * c.length;
    const hot = anySel && selected === k + 1;
    const emph = !anySel || hot ? 1 : 0.28;
    const size = dotSize * (hot ? 1.35 : 1);
    for (const d of c.dots) {
      if (d.s > head) break;
      if (d.s < TRIM || d.s > c.length - TRIM) continue;
      const heat = p < 1 ? Math.exp(-(head - d.s) / 26) : 0;
      ctx.fillStyle = tone(Math.max(heat, hot ? 0.7 : 0));
      ctx.globalAlpha = Math.min(1, 0.85 * emph + heat * 0.35);
      sq(ctx, dpr, d.x, d.y, size);
    }
  });

  // rings: the wait fills clockwise from the landing heading; a picked town's ring fills the same way and holds
  rings.forEach((ring, i) => {
    const span = TIMING.dwell[i];
    let share = 0;
    let fade = 0;
    if (clock >= span.start && !reduced) {
      share = shareAt(i, clock);
      fade = clock <= span.end ? 1 : 1 - smooth(0, 0.7, clock - span.end);
    }
    const sel = e.selFill[i] ?? 0;
    if (fade <= 0 && sel <= 0) return;
    for (let m = 0; m < ring.x.length; m++) {
      const thr = ring.turn[m];
      const lit = fade > 0 ? clamp((share - thr) / 0.04, 0, 1) * fade : 0;
      const lead = fade > 0 && share < 1 && share > thr ? Math.exp(-(share - thr) / 0.05) * fade : 0;
      const selLit = clamp((sel - thr) / 0.04, 0, 1);
      const track = fade > 0 && share < 1 ? 0.14 : 0;
      const a = Math.max(track, lit * (ring.inner[m] ? 0.95 : 0.6), selLit * 0.85);
      if (a < 0.02) continue;
      ctx.fillStyle = selLit > lit ? tone(0.85) : tone(lead);
      ctx.globalAlpha = Math.min(1, a + lead * 0.3);
      sq(ctx, dpr, ring.x[m], ring.y[m], dotSize * 0.9);
    }
  });

  if (!reduced && clock < TIMING.total) drawPacket(ctx, e, dotSize);
  if (!reduced && e.finished) drawPing(ctx, e, dotSize);

  // sparks at the last town
  for (const s of e.sparks) {
    ctx.fillStyle = s.color;
    ctx.globalAlpha = clamp(s.life / s.max, 0, 1);
    sq(ctx, dpr, s.x, s.y, s.size);
  }
  ctx.globalAlpha = 1;
}

/** The packet: a bright head and a short tail, on its leg while it travels and circling the town while it waits. */
function drawPacket(ctx: CanvasRenderingContext2D, e: Engine, dotSize: number) {
  const { clock, curves, dpr, W, H } = e;
  const put = (x: number, y: number, j: number) => {
    if (j === 0) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
      g.addColorStop(0, 'rgb(201 180 88 / 0.55)');
      g.addColorStop(1, 'rgb(201 180 88 / 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fillRect(x - 9, y - 9, 18, 18);
    }
    ctx.fillStyle = j === 0 ? '#e9d68a' : tone(0.9 - j * 0.2);
    ctx.globalAlpha = [1, 0.75, 0.5, 0.25][j];
    sq(ctx, dpr, x, y, j === 0 ? dotSize * 1.9 : dotSize * 1.1);
  };
  for (let k = 0; k < curves.length; k++) {
    const span = TIMING.travel[k];
    if (clock < span.start || clock >= span.end) continue;
    const head = easeInOut((clock - span.start) / (span.end - span.start)) * curves[k].length;
    for (let j = 0; j < 4; j++) {
      const along = head - j * 3.2;
      if (along < 0) break;
      pointAt(curves[k], along, P);
      put(P.x, P.y, j);
    }
    return;
  }
  for (let i = 0; i < N; i++) {
    const span = TIMING.dwell[i];
    if (clock < span.start || clock >= span.end) continue;
    const share = shareAt(i, clock);
    const start = i > 0 ? curves[i - 1].endAngle : -Math.PI / 2;
    const radius = 7 * smooth(0, 0.16, share) * (1 - smooth(0.86, 1, share));
    const ang = start + share * TAU;
    for (let j = 0; j < 4; j++) {
      const a = ang - Math.min(0.9, 3.2 / Math.max(1.5, radius)) * j;
      put(STOPS[i].x * W + Math.cos(a) * radius, STOPS[i].y * H + Math.sin(a) * radius, j);
    }
    return;
  }
}

/** Two rings of dots run out from the last town, the second fainter. */
function drawPing(ctx: CanvasRenderingContext2D, e: Engine, dotSize: number) {
  const since = e.clock - TIMING.total;
  if (since <= 0 || since >= 1.3) return;
  const last = STOPS[N - 1];
  const cx = last.x * e.W;
  const cy = last.y * e.H;
  for (let ring = 0; ring < 2; ring++) {
    const p = (since - ring * 0.22) / 1.05;
    if (p <= 0 || p >= 1) continue;
    const r = 6 + easeOut(p) * 64;
    const count = Math.max(12, Math.round((TAU * r) / 6));
    ctx.fillStyle = tone(ring ? 0.4 : 0.9);
    ctx.globalAlpha = (1 - p) ** 1.2 * (ring ? 0.6 : 1);
    for (let m = 0; m < count; m++) {
      const a = (m / count) * TAU + hash(m) * 0.05;
      sq(ctx, e.dpr, cx + Math.cos(a) * r, cy + Math.sin(a) * r, dotSize);
    }
  }
  ctx.globalAlpha = 1;
}

function addSparks(e: Engine) {
  const last = STOPS[N - 1];
  const colors = [tone(1), tone(0.6), tone(0), '#ffffff'];
  for (let m = 0; m < 28; m++) {
    const a = Math.random() * TAU;
    const v = 45 + Math.random() * 150;
    const life = 0.35 + Math.random() * 0.55;
    e.sparks.push({ x: last.x * e.W, y: last.y * e.H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, size: 1.5 + Math.random() * 1.6, color: colors[m % colors.length] });
  }
}

function newEngine(): Engine {
  return { clock: 0, playing: false, finished: false, started: false, reveal: 0, baseDirty: true, W: 0, H: 0, dpr: 1, curves: [], rings: [], selected: -1, selFill: STOPS.map(() => 0), sparks: [], cursor: -1, arrived: -1 };
}

const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ the component

export default function RouteMap() {
  const boxRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const traceRef = useRef<HTMLCanvasElement>(null);
  const totalRef = useRef<HTMLSpanElement | null>(null);
  const liveRef = useRef<HTMLSpanElement | null>(null);
  const eng = useRef<Engine>(newEngine());
  const kickRef = useRef<() => void>(() => {});
  const [trace, setTrace] = useState({ cursor: -1, arrived: -1 });
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const [announce, setAnnounce] = useState('');

  useEffect(() => {
    const box = boxRef.current;
    const baseCv = baseRef.current;
    const traceCv = traceRef.current;
    if (!box || !baseCv || !traceCv) return;
    const base = baseCv.getContext('2d');
    const tr = traceCv.getContext('2d');
    if (!base || !tr) return;
    const e = eng.current;
    let raf = 0;
    let last = 0;
    let alive = true;

    if (prefersReduced()) {
      e.started = true;
      e.reveal = REVEAL;
      e.clock = END;
      e.finished = true;
    }

    const finish = () => {
      e.finished = true;
      e.playing = false;
      setPlaying(false);
      if (!prefersReduced()) {
        addSparks(e);
        totalRef.current?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
      setAnnounce(`Trip done: ${N} towns from Erie to Philadelphia, about ${Math.round(ROUTE_TOTAL)} ADUs by 2031 under HB 2186.`);
    };

    const frame = (ts: number) => {
      raf = 0;
      if (!alive) return;
      const dt = last ? Math.min(0.05, (ts - last) / 1000) : 1 / 60;
      last = ts;
      let busy = false;
      if (!e.started) return;
      const reduced = prefersReduced();

      if (e.reveal < REVEAL) {
        e.reveal = reduced ? REVEAL : Math.min(REVEAL, e.reveal + dt);
        drawBase(base, e, e.reveal / REVEAL);
        busy = e.reveal < REVEAL;
        e.baseDirty = false;
      } else if (e.baseDirty) {
        drawBase(base, e, 1);
        e.baseDirty = false;
      }

      if (e.playing && e.clock < TIMING.total) {
        e.clock = reduced ? END : Math.min(TIMING.total, e.clock + dt);
        busy = true;
        if (e.clock >= TIMING.total) finish();
      } else if (e.finished && e.clock < END) {
        e.clock = Math.min(END, e.clock + dt);
        busy = true;
      }

      // tell React which row is in play and where the packet is, only when either changes
      const cursor = rowAt(e.clock);
      const arrived = arrivedAt(e.clock);
      if (cursor !== e.cursor || arrived !== e.arrived) {
        e.cursor = cursor;
        e.arrived = arrived;
        setTrace({ cursor, arrived });
      }
      // live numbers, written straight to their cells
      if (totalRef.current) totalRef.current.textContent = Math.round(totalAt(e.clock)).toLocaleString('en-US');
      if (liveRef.current && cursor >= 0 && cursor < N) liveRef.current.textContent = e.clock < TIMING.dwell[cursor].start ? '–' : adu(STOPS[cursor].bill * shareAt(cursor, e.clock));

      // the picked town's ring fills and fades
      e.selFill = e.selFill.map((v, i) => {
        const target = i === e.selected ? 1 : 0;
        if (v === target) return v;
        busy = true;
        return reduced ? target : target > v ? Math.min(1, v + dt / 0.45) : Math.max(0, v - dt / 0.3);
      });

      // sparks
      if (e.sparks.length) {
        for (const s of e.sparks) {
          const drag = Math.exp(-3.2 * dt);
          s.vx *= drag;
          s.vy = s.vy * drag + 30 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= dt;
        }
        e.sparks = e.sparks.filter((s) => s.life > 0);
        busy = true;
      }

      drawTrace(tr, e, reduced);
      if (busy) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && alive) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    kickRef.current = kick;

    const resize = () => {
      const w = box.getBoundingClientRect().width;
      if (w < 10) return;
      const h = (w * ROWS) / COLS;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const cv of [baseCv, traceCv]) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      base.setTransform(dpr, 0, 0, dpr, 0, 0);
      tr.setTransform(dpr, 0, 0, dpr, 0, 0);
      e.W = w;
      e.H = h;
      e.dpr = dpr;
      const pitch = Math.min(w / COLS, h / ROWS);
      e.curves = buildCurves(w, h, Math.max(3.2, pitch * 0.72));
      e.rings = buildRings(w, h, e.curves);
      e.baseDirty = true;
      setWidth(Math.round(w));
      kick();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    // the trip starts the first time the map is well on screen
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((en) => en.isIntersecting) || e.started) return;
        e.started = true;
        if (!prefersReduced()) {
          e.playing = true;
          setPlaying(true);
        }
        kick();
      },
      { threshold: 0.35 },
    );
    io.observe(box);
    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  const replay = useCallback(() => {
    const e = eng.current;
    e.started = true;
    e.clock = 0;
    e.finished = false;
    e.sparks = [];
    e.playing = true;
    e.cursor = -2;
    setPlaying(true);
    setAnnounce('');
    kickRef.current();
  }, []);
  const toggle = useCallback(() => {
    const e = eng.current;
    if (e.playing) {
      e.playing = false;
      setPlaying(false);
    } else if (e.clock >= TIMING.total || !e.started) replay();
    else {
      e.playing = true;
      setPlaying(true);
      kickRef.current();
    }
  }, [replay]);
  const pick = useCallback((i: number | null) => {
    setSel((cur) => {
      const next = cur === i ? null : i;
      eng.current.selected = next ?? -1;
      return next;
    });
    kickRef.current();
  }, []);

  const { cursor, arrived } = trace;
  const complete = cursor >= N;
  const compact = width > 0 && width < 560;
  const W = width || 900;
  const H = (W * ROWS) / COLS;
  const status = cursor < 0 ? (playing ? 'Leaving Erie' : 'Ready in Erie') : complete ? `${N} towns, Erie to Philadelphia` : arrived === cursor ? `In ${STOPS[cursor].name}` : `Heading to ${STOPS[cursor].name}`;
  const picked = sel !== null ? STOPS[sel] : null;

  return (
    <div className="@container grid gap-4" onKeyDown={(ev) => ev.key === 'Escape' && sel !== null && pick(sel)}>
      {/* The bar: where the trip is, the running total, and the controls */}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-stone-500">Trip · {N} towns</p>
          <p className="mt-0.5 font-display text-[22px] font-semibold leading-tight text-slate-900 sm:text-[26px]">Erie → Philadelphia</p>
          <div className="mt-1.5 h-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={status} className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-0.5 text-[12.5px] font-semibold text-slate-700 ring-1 ring-white" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
                <span className={cx('h-1.5 w-1.5 rounded-full', complete ? 'bg-violet-700' : playing ? 'animate-pulse bg-[#c9b458]' : 'bg-stone-400')} />
                {status}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>
        <div className="flex items-end gap-5">
          <div className="text-right">
            <p className="text-[12px] text-stone-500">ADUs by 2031 with HB 2186</p>
            <p className="flex items-baseline justify-end gap-1.5">
              <span
                ref={(n) => {
                  totalRef.current = n;
                  if (n && !n.textContent) n.textContent = '0';
                }} className="inline-block origin-right font-display text-[34px] font-semibold leading-none text-violet-800 tnum sm:text-[40px]" />
              <span className="text-[12px] text-stone-500">on this trip</span>
            </p>
            <p className="mt-1 text-[12px] text-stone-500 tnum">Today&apos;s rules: {Math.round(ROUTE_TODAY)}</p>
          </div>
          <div className="flex gap-1.5">
            <button type="button" onClick={replay} aria-label="Replay the trip" title="Replay" className="glass tap grid h-10 w-10 place-items-center rounded-full text-slate-700 hover:text-slate-900">
              <RotateCcw className="h-4 w-4" />
            </button>
            <button type="button" onClick={toggle} aria-label={playing ? 'Pause the trip' : 'Play the trip'} className="tap inline-flex h-10 items-center gap-1.5 rounded-full bg-violet-800 px-4 text-[14px] font-semibold text-white shadow-[0_8px_18px_-8px_rgb(20_60_60/0.8)] hover:bg-violet-900">
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span className="w-[42px] text-left">{playing ? 'Pause' : 'Play'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* The map */}
      <div className="glass-inset relative overflow-hidden rounded-[26px] bg-white/45 p-2 sm:p-3">
        <div ref={boxRef} className="relative" style={{ aspectRatio: `${COLS} / ${ROWS}` }} onClick={(ev) => sel !== null && !(ev.target as HTMLElement).closest('button') && pick(sel)}>
          <canvas ref={baseRef} aria-hidden className="pointer-events-none absolute inset-0 block h-full w-full" />
          <div role="img" aria-label={`Map of Pennsylvania as dots, teal where a backyard home pays off and gold where it comes close. A trip runs through ${STOPS.map((s) => s.name).join(', ')}.`} className="absolute inset-0" />
          <canvas ref={traceRef} aria-hidden className="pointer-events-none absolute inset-0 z-[2] block h-full w-full" />
          {STOPS.map((s, i) => {
            const reached = complete || i <= arrived;
            const here = !complete && i === arrived && i === cursor;
            const isSel = sel === i;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => pick(i)}
                aria-label={`Stop ${i + 1}, ${s.name}`}
                aria-pressed={isSel}
                className="group absolute z-[3] -ml-3 -mt-3 grid h-6 w-6 place-items-center rounded-full"
                style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}
              >
                {here && <span className="absolute h-5 w-5 animate-ping rounded-full bg-[#c9b458]/50" />}
                <span className={cx('relative block rounded-full border-2 transition-all duration-300 group-hover:scale-125', isSel ? 'h-3.5 w-3.5 border-white bg-[#c9b458] shadow-[0_0_0_3px_rgb(201_180_88/0.45)]' : here ? 'h-3 w-3 border-white bg-[#c9b458]' : reached ? 'h-2.5 w-2.5 border-white bg-violet-800 shadow-[0_0_0_1.5px_rgb(20_60_60/0.5)]' : 'h-2.5 w-2.5 border-stone-400 bg-white/90')} />
              </button>
            );
          })}
          <div aria-hidden className={cx('pointer-events-none absolute inset-0 z-[3] transition-opacity duration-300', width ? 'opacity-100' : 'opacity-0')}>
            {STOPS.map((s, i) => {
              const reached = complete || i <= arrived;
              const strong = sel === i || (!complete && i === cursor);
              const named = !compact || strong || i === 0 || i === N - 1;
              const gain = s.bill - s.today;
              let chip = gain >= 1 && reached && (!compact || strong);
              const x = s.x * W;
              const y = s.y * H;
              const g = 14;
              // keep every label inside the map: flip sides at the edges, slide top and bottom labels in
              const text = (String(i + 1).length + (named ? s.name.length + 1 : 0)) * (compact ? 6.4 : 7.1);
              let est = text + (chip ? 38 : 0);
              let side = (compact && SIDE_COMPACT[s.name]) || SIDE[s.name] || 'right';
              if (side === 'right' && x + g + est > W - 4) side = 'left';
              else if (side === 'left' && x - g - est < 4) side = 'right';
              // a side label that would run over another town's dot drops its +n chip (the table still has it)
              if (chip && (side === 'left' || side === 'right')) {
                const [a, b] = side === 'left' ? [x - g - est, x - g] : [x + g, x + g + est];
                if (STOPS.some((o, k) => k !== i && Math.abs(o.y * H - y) < 14 && o.x * W > a - 12 && o.x * W < b + 12)) {
                  chip = false;
                  est = text;
                }
              }
              const cxl = clamp(x, est / 2 + 4, W - est / 2 - 4);
              const pos: CSSProperties = side === 'right' ? { left: x + g, top: y, transform: 'translateY(-50%)' } : side === 'left' ? { left: x - g, top: y, transform: 'translate(-100%, -50%)' } : side === 'top' ? { left: cxl, top: y - g, transform: 'translate(-50%, -100%)' } : { left: cxl, top: y + g, transform: 'translate(-50%, 0)' };
              return (
                <span key={s.id} className={cx('absolute flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold leading-none transition-[color,opacity] duration-300 [text-shadow:0_0_3px_#fff,0_0_6px_#fff,0_0_9px_#fff] sm:text-[12px]', strong ? 'text-slate-900' : reached ? 'text-slate-700' : 'text-stone-400', sel !== null && sel !== i && 'opacity-50')} style={pos}>
                  <span className={cx('tnum', strong ? 'text-[#a48a2a]' : 'text-violet-700')}>{i + 1}</span>
                  {named && s.name}
                  {chip && (
                    <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-full bg-[#c9b458] px-1.5 py-[3px] text-[10px] font-bold text-[#2a230b] [text-shadow:none]">
                      +{Math.round(gain)}
                    </motion.span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 text-[12px] text-stone-500">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {[
              ['rgb(31 94 90)', 'Pays off'],
              ['rgb(201 180 88)', 'Close'],
              ['rgb(120 113 108 / 0.45)', 'Does not pay'],
            ].map(([c, t]) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[2px]" style={{ background: c }} />
                {t}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span className="rounded-full bg-[#c9b458] px-1 text-[9px] font-bold leading-[13px] text-[#2a230b]">+n</span>
              What HB 2186 adds
            </span>
          </div>
          <span>Click a town for its numbers.</span>
        </div>
      </div>

      {/* The picked town */}
      <AnimatePresence initial={false}>
        {picked && sel !== null && (
          <motion.div key="detail" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 32 }} className="-mx-6 -mb-8 -mt-3 overflow-hidden px-6 pb-8 pt-3">
            <motion.div key={picked.id} initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.3 }} className="glass rounded-[26px] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-[24px] font-semibold leading-tight text-slate-900">{picked.name}</p>
                  <p className="text-[13px] text-stone-500">{picked.county}</p>
                </div>
                <span className={cx('rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1', RULE[picked.rule]?.tone)}>{RULE[picked.rule]?.label ?? picked.rule}</span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 @lg:grid-cols-4">
                {[
                  ['People, 2025', picked.pop2025.toLocaleString('en-US'), `${picked.pop2025 >= picked.pop2010 ? 'Up' : 'Down'} ${Math.abs(Math.round((picked.pop2025 / picked.pop2010 - 1) * 100))}% since 2010`],
                  ['Tracts where it pays', pct(picked.paysYes), `${pct(picked.paysMaybe)} more come close`],
                  ['Lots with room', pct(picked.room), 'For a 600 sq ft unit'],
                  ['ADUs by 2031', `${adu(picked.today)} → ${adu(picked.bill)}`, `Today → HB 2186. Range ${adu(picked.billLow)} to ${adu(picked.billHigh)}`],
                ].map(([k, v, n]) => (
                  <div key={k} className="rounded-2xl bg-white/60 px-3.5 py-3 ring-1 ring-white">
                    <dt className="text-[12px] text-stone-500">{k}</dt>
                    <dd className="mt-0.5 font-display text-[22px] font-semibold leading-tight text-slate-900 tnum">{v}</dd>
                    <dd className="mt-0.5 text-[12px] leading-snug text-slate-500">{n}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="max-w-xl text-[14px] text-slate-600">{RULE[picked.rule]?.text}</p>
                <a href={href('map')} className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-4 py-2 text-[14px] font-semibold text-violet-800 ring-1 ring-white transition hover:gap-2.5 hover:bg-white">
                  Explore it on the map <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The stops */}
      <div className="glass-inset overflow-hidden rounded-[26px]">
        <table className="w-full table-fixed border-collapse text-left text-[13px]">
          <caption className="sr-only">The towns on the trip, with what HB 2186 would add by 2031</caption>
          <thead>
            <tr className="border-b border-white/80 text-[11px] font-semibold uppercase tracking-[0.1em] text-stone-500">
              <th scope="col" className="h-10 w-10 pl-4">#</th>
              <th scope="col" className="h-10 px-2">Town</th>
              <th scope="col" className="h-10 w-[150px] px-2 @max-[620px]:hidden">Rule today</th>
              <th scope="col" className="h-10 w-[110px] px-2 @max-[480px]:hidden">Pays off</th>
              <th scope="col" className="h-10 w-[72px] px-2 text-right">Today</th>
              <th scope="col" className="h-10 w-[116px] pr-4 text-right @max-[480px]:w-[92px]">HB 2186</th>
            </tr>
          </thead>
          <tbody>
            {STOPS.map((s, i) => {
              const state = complete || i < cursor ? 'done' : i === cursor ? 'active' : 'pending';
              const isSel = sel === i;
              const gain = s.bill - s.today;
              return (
                <tr key={s.id} onClick={() => pick(i)} data-state={state} className={cx('group cursor-pointer border-b border-white/70 transition-colors duration-200 last:border-b-0', isSel ? 'bg-[#c9b458]/15' : state === 'active' ? 'bg-white/75' : 'hover:bg-white/50')}>
                  <td className="relative p-0">
                    <span aria-hidden className={cx('absolute inset-y-1.5 left-0 w-1 rounded-r-full transition-opacity duration-200', isSel ? 'bg-[#c9b458] opacity-100' : 'bg-violet-700', state === 'active' && !isSel ? 'opacity-100' : !isSel && 'opacity-0')} />
                    <button type="button" aria-pressed={isSel} aria-label={`Stop ${i + 1}, ${s.name}`} className="block h-12 w-full pl-4 text-left font-semibold text-stone-500 tnum outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-600">
                      {i + 1}
                    </button>
                  </td>
                  <td className={cx('truncate px-2 transition-opacity duration-300', state === 'pending' && 'opacity-55')}>
                    <span className="font-semibold text-slate-900">{s.name}</span>
                    <span className="ml-1.5 text-[12px] text-stone-500 @max-[480px]:hidden">{s.county.replace(' County', '')}</span>
                  </td>
                  <td className="px-2 @max-[620px]:hidden">
                    <span className={cx('inline-flex rounded-full px-2 py-0.5 text-[11.5px] font-semibold ring-1', RULE[s.rule]?.tone)}>{RULE[s.rule]?.label ?? s.rule}</span>
                  </td>
                  <td className="px-2 @max-[480px]:hidden">
                    <span className="flex items-center gap-2">
                      <span className="relative flex h-1.5 w-12 overflow-hidden rounded-full bg-stone-300/40" aria-hidden>
                        <span className="h-full bg-violet-700" style={{ width: `${s.paysYes * 100}%` }} />
                        <span className="h-full bg-[#c9b458]" style={{ width: `${s.paysMaybe * 100}%` }} />
                      </span>
                      <span className="tnum text-slate-700">{pct(s.paysYes)}</span>
                    </span>
                  </td>
                  <td className="px-2 text-right text-slate-600 tnum">{state === 'pending' ? '–' : adu(s.today)}</td>
                  <td className="pr-4 text-right tnum">
                    {state === 'pending' ? (
                      <span key="pending" className="text-stone-400">–</span>
                    ) : state === 'active' ? (
                      <span
                        key="live"
                        ref={(n) => {
                          liveRef.current = n;
                          if (n && !n.textContent) n.textContent = '–';
                        }}
                        className="font-semibold text-slate-900"
                      />
                    ) : (
                      <span key="done" className="inline-flex items-center justify-end gap-1.5">
                        {gain >= 1 && <span className="rounded-full bg-[#c9b458]/90 px-1.5 text-[10.5px] font-bold leading-[17px] text-[#2a230b] @max-[480px]:hidden">+{Math.round(gain)}</span>}
                        <span className="font-semibold text-slate-900">{adu(s.bill)}</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="px-1 text-[12px] text-stone-500">
        Mid estimates for each town, 2027 to 2031. The wait at each stop grows with what the bill adds there. Pays off: tracts where rent covers a 600 sq ft unit at $250 per sq ft. Bills are not law.
      </p>
      <span aria-live="polite" className="sr-only">
        {announce}
      </span>
    </div>
  );
}
