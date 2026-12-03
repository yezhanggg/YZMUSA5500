// The map on the home page: Pennsylvania as one pale shape with only its outline. Random tracts slowly light up and
// fade again, a few at a time. Nothing to click. Shapes come from public/home/pa_map.json (web/build_home_map.py).
import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

interface Raw {
  w: number;
  h: number;
  tracts: { d: string }[];
  state: string;
}

/** Tracts lit at once, and how long one glow lasts (ms). */
const LIT = 200;
const GLOW_MIN = 2200;
const GLOW_MAX = 4200;
const BASE = 'rgb(223,229,225)';
const GLOW: [number, number, number] = [33, 158, 138];

export default function GlowMap({ className }: { className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    let raf = 0;
    let live = true;
    let ro: ResizeObserver | null = null;
    fetch(`${import.meta.env.BASE_URL}home/pa_map.json`)
      .then((r) => r.json() as Promise<Raw>)
      .then((raw) => {
        if (!live || !wrap.current || !cv.current) return;
        const tp = raw.tracts.map((t) => new Path2D(t.d));
        const state = new Path2D(raw.state);
        const el = wrap.current;
        const c = cv.current;
        const ctx = c.getContext('2d')!;
        // The still map (one flat fill) is drawn once into its own canvas. Each frame copies it, then adds the glows.
        const base = document.createElement('canvas');
        let fit = { s: 1, ox: 0, oy: 0, w: 0, h: 0, dpr: 1 };

        const size = () => {
          const w = el.clientWidth;
          const h = el.clientHeight;
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const s = Math.min(w / raw.w, h / raw.h) * 0.97;
          // Centred across, at the bottom of its box, so the map sits right on the title under it on any screen.
          fit = { s, ox: (w - raw.w * s) / 2, oy: h - raw.h * s - 12, w, h, dpr };
          for (const k of [c, base]) {
            k.width = Math.round(w * dpr);
            k.height = Math.round(h * dpr);
          }
          c.style.width = `${w}px`;
          c.style.height = `${h}px`;
          const b = base.getContext('2d')!;
          b.setTransform(dpr * s, 0, 0, dpr * s, dpr * fit.ox, dpr * fit.oy);
          b.save();
          b.shadowColor = 'rgba(20,60,60,0.16)';
          b.shadowBlur = 28 * s * dpr;
          b.shadowOffsetY = 10;
          b.fillStyle = BASE;
          b.fill(state);
          b.restore();
        };

        // Each glow: a tract, when it starts and how long it lasts.
        const pick = (now: number) => ({ i: Math.floor(Math.random() * tp.length), t0: now + Math.random() * GLOW_MAX, dur: GLOW_MIN + Math.random() * (GLOW_MAX - GLOW_MIN) });
        let glows = Array.from({ length: LIT }, () => pick(performance.now() - Math.random() * GLOW_MAX));

        const draw = (now: number) => {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, c.width, c.height);
          ctx.drawImage(base, 0, 0);
          ctx.setTransform(fit.dpr * fit.s, 0, 0, fit.dpr * fit.s, fit.dpr * fit.ox, fit.dpr * fit.oy);
          glows = glows.map((g) => (now > g.t0 + g.dur ? pick(now) : g));
          for (const g of glows) {
            const u = (now - g.t0) / g.dur;
            if (u <= 0) continue;
            const a = Math.sin(Math.PI * u) ** 2;
            ctx.fillStyle = `rgba(${GLOW.join(',')},${(0.85 * a).toFixed(3)})`;
            ctx.fill(tp[g.i]);
          }
          // The state outline goes on top, so a glowing tract at the edge does not cover it.
          ctx.lineJoin = 'round';
          ctx.strokeStyle = 'rgba(20,60,60,0.55)';
          ctx.lineWidth = 1.4 / fit.s;
          ctx.stroke(state);
        };
        const loop = (now: number) => {
          draw(now);
          raf = requestAnimationFrame(loop);
        };

        size();
        ro = new ResizeObserver(() => {
          size();
          draw(performance.now());
        });
        ro.observe(el);
        if (still) draw(performance.now());
        else raf = requestAnimationFrame(loop);
      })
      .catch(() => {});
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [still]);

  return (
    <div ref={wrap} className={className} role="img" aria-label="Map of Pennsylvania's census tracts">
      <canvas ref={cv} className="block" />
    </div>
  );
}
