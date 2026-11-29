// The slides: a short, visual deck on why (the House Bill) and how (the method), built as a warp ring after the
// 21st.dev Louis Studios warp-carousel. Every slide is a dark mesh card on the ring. The card in front is the live
// slide. Its neighbours wait at the left and right edges, folded back in 3D, showing their covers. Arrow keys, the
// buttons, the dots, a drag or a swipe turn the ring. A click on a side card goes there. The slide number lives in the
// hash (#/slides/3). The slides themselves are in slides/content.tsx.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { cx } from '../lib/cx';
import { href } from './route';
import { Cover, SLIDES, type SlideDef } from './slides/content';
import { meshUrl } from './slides/mesh';

/** Design canvases: slides are laid out at this size and scaled to the card. */
const LAND = { w: 1200, h: 720, pad: [64, 72] as const };
const PORT = { w: 600, h: 1040, pad: [56, 44] as const };
/** The ring's spin. */
const SPIN = { type: 'spring', stiffness: 95, damping: 19, mass: 1 } as const;
/** Furthest a card folds back, in degrees. Under 90, so no card ever shows its back. */
const YAW = 64;
const N = SLIDES.length;

const SPRING = { type: 'spring', stiffness: 220, damping: 24 } as const;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const COS_YAW = Math.cos((YAW * Math.PI) / 180);

/**
 * Where a card sits at ring offset q (0 in front, 1 next on the right, -1 on the left). The fold leads: a card turns
 * most of the way while it is still near the middle, then slides out, as on the warp ring. Its outer edge comes toward
 * the viewer, so the ring curves around you. Returns the CSS transform, with its own perspective about the stage centre.
 */
function pose(q: number, w: number, persp: number) {
  const a = Math.min(Math.abs(q), 2.8);
  if (a < 0.0005) return 'none';
  const s = q < 0 ? -1 : 1;
  const t = Math.min(a, 1);
  const yaw = YAW * (1 - (1 - t) ** 2.2) + (a > 1 ? (a - 1) * 10 : 0);
  // At one step out the inner edge sits just past the front card's edge.
  const x1 = w / 2 + w * 0.05 + (w / 2) * COS_YAW;
  const x = a <= 1 ? x1 * ease(a) : x1 + (a - 1) * w * 0.5;
  const z = -(a <= 1 ? w * 0.42 * a : w * 0.42 + (a - 1) * w * 0.3);
  return `perspective(${persp}px) translate3d(${(s * x).toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${(-s * yaw).toFixed(2)}deg)`;
}

/** Inside these, a drag is the element's own (none today, kept for embeds). */
const noSwipe = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.('[data-no-swipe]');

function Card({ i, def, progress, active, W, H, portrait, onPick }: { i: number; def: SlideDef; progress: MotionValue<number>; active: boolean; W: number; H: number; portrait: boolean; onPick: () => void }) {
  const canvas = portrait ? PORT : LAND;
  const k = W / canvas.w;
  const persp = W * 1.5;
  const q = useTransform(progress, (p) => i - p);
  const transform = useTransform(q, (v) => pose(v, W, persp));
  const opacity = useTransform(q, (v) => Math.max(0, Math.min(1, 2.3 - Math.abs(v))));
  const zIndex = useTransform(q, (v) => 100 - Math.round(Math.abs(v) * 10));
  const visibility = useTransform(q, (v) => (Math.abs(v) < 2.3 ? 'visible' : 'hidden'));
  const shade = useTransform(q, (v) => Math.min(0.42, Math.abs(v) * 0.42));
  const pointerEvents = useTransform(q, (v) => (Math.abs(v) < 1.5 ? 'auto' : 'none'));
  const bg = useMemo(() => meshUrl(def.palette), [def.palette]);
  const radius = Math.max(18, W * 0.034);
  return (
    <motion.div
      className="absolute left-1/2 top-1/2"
      style={{ width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2, transform, opacity, zIndex, visibility, pointerEvents, cursor: active ? undefined : 'pointer' } as unknown as CSSProperties}
      onClick={active ? undefined : onPick}
      aria-hidden={active ? undefined : true}
      data-ring-card={i + 1}
    >
      <div className="relative h-full w-full overflow-hidden" style={{ borderRadius: radius, backgroundImage: `url(${bg})`, backgroundSize: '100% 100%', backgroundColor: def.palette.mid, boxShadow: '0 40px 80px -36px rgb(10 30 30 / 0.65), 0 18px 30px -18px rgb(10 30 30 / 0.35)' }}>
        {/* A soft light on the top edge and a thin rim, so the card reads as glass. */}
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ borderRadius: radius, background: 'radial-gradient(120% 60% at 20% -10%, rgb(255 255 255 / 0.16), transparent 55%)', boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.28), inset 0 0 0 1px rgb(255 255 255 / 0.1)' }} />
        <div className={cx('absolute left-0 top-0 text-white', portrait && 'portrait')} style={{ width: canvas.w, height: canvas.h, transform: `scale(${k})`, transformOrigin: '0 0' }}>
          <AnimatePresence initial={false}>
            <motion.section
              key={active ? 'live' : 'cover'}
              className="absolute inset-0"
              style={{ padding: `${canvas.pad[0]}px ${canvas.pad[1]}px` }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              aria-label={active ? `Slide ${i + 1}: ${def.label}` : undefined}
              data-slide={active ? i + 1 : undefined}
            >
              {active ? <def.Body portrait={portrait} /> : <Cover info={def.cover} n={i + 1} portrait={portrait} />}
            </motion.section>
          </AnimatePresence>
        </div>
        {/* Cards turned away from you fall into shadow. */}
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 bg-[#06141a]" style={{ opacity: shade, borderRadius: radius }} />
      </div>
    </motion.div>
  );
}

/** The glow a card casts on the stage above and below the front slot. Brightest while the card is in front. */
function Glow({ i, color, progress, W, H }: { i: number; color: string; progress: MotionValue<number>; W: number; H: number }) {
  const opacity = useTransform(progress, (p) => Math.max(0, 1 - Math.abs(i - p) / 0.75));
  const h = Math.max(40, H * 0.13);
  const common: CSSProperties = { width: W * 0.78, height: h, marginLeft: -W * 0.39, background: `radial-gradient(50% 50% at 50% 50%, ${color}, transparent 72%)`, filter: 'blur(18px)' };
  return (
    <>
      <motion.div aria-hidden className="pointer-events-none absolute left-1/2" style={{ ...common, top: `calc(50% - ${H / 2 + h * 0.55}px)`, opacity }} />
      <motion.div aria-hidden className="pointer-events-none absolute left-1/2" style={{ ...common, top: `calc(50% + ${H / 2 - h * 0.45}px)`, opacity }} />
    </>
  );
}

export default function Slides({ sub }: { sub: string | null }) {
  const at = Math.min(Math.max((Number(sub) || 1) - 1, 0), N - 1);
  const still = useReducedMotion();
  const progress = useMotionValue(at);

  // The stage's size decides the card's size and the design canvas (landscape, or portrait on tall narrow screens).
  const stageRef = useRef<HTMLElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const on = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    on();
    const ro = new ResizeObserver(on);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const portrait = size.h > size.w * 1.1;
  const canvas = portrait ? PORT : LAND;
  const W = Math.max(0, Math.min(size.w * (portrait ? 0.9 : 0.76), (size.h - (portrait ? 24 : 44)) * (canvas.w / canvas.h)));
  const H = (W * canvas.h) / canvas.w;

  // The slide asked for last. Quick presses build on it, not on the slide still on screen, so none is lost.
  const target = useRef(at);
  useEffect(() => {
    target.current = at;
  }, [at]);
  const go = (i: number) => {
    const j = Math.min(Math.max(i, 0), N - 1);
    if (j === target.current) return;
    target.current = j;
    window.location.replace(href('slides', String(j + 1)));
  };
  const step = (d: number) => go(target.current + d);
  const goRef = useRef({ go, step });
  goRef.current = { go, step };

  // Turn the ring to the slide in the hash. With reduced motion it jumps.
  const dragging = useRef(false);
  useEffect(() => {
    if (dragging.current) return;
    if (still) return void progress.set(at);
    const c = animate(progress, at, SPIN);
    return () => c.stop();
  }, [at, still, progress]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || noSwipe(e.target)) return;
      const { go: g, step: st } = goRef.current;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) st(1);
      else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) st(-1);
      else if (e.key === 'Home') g(0);
      else if (e.key === 'End') g(N - 1);
      else if (e.key === 'Escape') window.location.hash = href('home');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  // Drag or swipe: past a few pixels the ring follows the pointer, and on release it settles on the nearest slide
  // (a quick flick goes one further). Below that threshold nothing happens, so taps on buttons inside a slide work.
  const drag = useRef<{ id: number; x0: number; p0: number; on: boolean; lx: number; lt: number; v: number } | null>(null);
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0 || noSwipe(e.target)) return;
    drag.current = { id: e.pointerId, x0: e.clientX, p0: progress.get(), on: false, lx: e.clientX, lt: performance.now(), v: 0 };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id || !W) return;
    if (!d.on) {
      if (Math.abs(e.clientX - d.x0) < 10) return;
      d.on = true;
      dragging.current = true;
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        /* a pointer the browser no longer tracks: the drag still works without capture */
      }
      progress.stop();
      d.p0 = progress.get();
      d.x0 = e.clientX;
    }
    let p = d.p0 - (e.clientX - d.x0) / (W * 0.9);
    // Rubber band past the first and last slide.
    if (p < 0) p = -0.35 * (1 - Math.exp(p / 0.35));
    if (p > N - 1) p = N - 1 + 0.35 * (1 - Math.exp(-(p - (N - 1)) / 0.35));
    progress.set(p);
    const now = performance.now();
    if (now > d.lt) d.v = (e.clientX - d.lx) / (now - d.lt);
    d.lx = e.clientX;
    d.lt = now;
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || e.pointerId !== d.id || !d.on) return;
    dragging.current = false;
    // Past a fifth of a card, or a quick flick, goes on to the next slide. A pointer held still before release is
    // not a flick.
    const p = progress.get();
    const start = target.current;
    const v = performance.now() - d.lt > 120 ? 0 : d.v;
    let j = Math.round(p);
    if (j === start && Math.abs(p - start) > 0.2) j = start + Math.sign(p - start);
    if (j === start && Math.abs(v) > 0.5) j = start - Math.sign(v);
    j = Math.min(Math.max(j, 0), N - 1);
    if (still) progress.set(j);
    else animate(progress, j, SPIN);
    go(j);
  };

  // The chromatic flare at the stage edges, a little stronger mid-spin.
  const flare = useTransform(progress, (p) => 0.18 + 0.5 * Math.min(1, Math.abs(p - Math.round(p)) * 2));

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex h-dvh flex-col overflow-hidden">
        <div className="absolute inset-x-0 top-0 z-[200] h-1 bg-white/30">
          <motion.div className="h-full rounded-r-full bg-gradient-to-r from-violet-700 to-[#c9b458]" initial={false} animate={{ width: `${((at + 1) / N) * 100}%` }} transition={SPRING} />
        </div>
        <header className="relative z-[200] flex h-16 shrink-0 items-center justify-between px-4 sm:px-8">
          <a href={href('home')} className="glass tap inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-small font-semibold text-slate-700 hover:text-slate-900">
            <X className="h-4 w-4" /> Close
          </a>
          <span className="glass rounded-full px-4 py-2 text-small font-semibold text-slate-600 tnum" aria-live="polite">
            {at + 1} / {N}
          </span>
        </header>

        <main ref={stageRef} className="relative min-h-0 flex-1 select-none" style={{ touchAction: 'pan-y' }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-roledescription="carousel" aria-label="Slides">
          {W > 0 && (
            <>
              {SLIDES.map((s, i) => (
                <Glow key={`g${i}`} i={i} color={s.palette.glow} progress={progress} W={W} H={H} />
              ))}
              {SLIDES.map((s, i) => (
                <Card key={i} i={i} def={s} progress={progress} active={i === at} W={W} H={H} portrait={portrait} onPick={() => go(i)} />
              ))}
              <motion.div aria-hidden className="pointer-events-none absolute inset-y-[12%] left-0 z-[150] w-[5%]" style={{ opacity: flare, background: 'linear-gradient(90deg, rgb(255 120 190 / 0.35), rgb(120 200 255 / 0.22) 45%, transparent)', filter: 'blur(14px)' }} />
              <motion.div aria-hidden className="pointer-events-none absolute inset-y-[12%] right-0 z-[150] w-[5%]" style={{ opacity: flare, background: 'linear-gradient(270deg, rgb(120 200 255 / 0.35), rgb(255 120 190 / 0.22) 45%, transparent)', filter: 'blur(14px)' }} />
            </>
          )}
        </main>

        <footer className="relative z-[200] flex h-20 shrink-0 items-center justify-center px-4 pb-2">
          <div className="glass flex items-center gap-3 rounded-full p-1.5">
            <button type="button" onClick={() => step(-1)} disabled={at === 0} aria-label="Previous slide" className="tap grid h-11 w-11 place-items-center rounded-full bg-white/70 text-slate-700 hover:bg-white disabled:opacity-30">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <nav aria-label="Slides" className="flex items-center gap-1.5 px-1">
              {SLIDES.map((s, i) => (
                <button key={s.label} type="button" onClick={() => go(i)} aria-label={`Slide ${i + 1}: ${s.label}`} aria-current={i === at ? 'step' : undefined} className="relative grid h-6 place-items-center transition-[width] duration-300" style={{ width: i === at ? 28 : 12 }}>
                  <span className={cx('block h-2.5 w-full rounded-full transition-colors', i === at ? 'bg-transparent' : 'bg-stone-400/50 hover:bg-stone-500/70')} />
                  {i === at && <motion.span layoutId="slide-dot" className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-violet-800" transition={SPRING} />}
                </button>
              ))}
            </nav>
            <button type="button" onClick={() => step(1)} disabled={at === N - 1} aria-label="Next slide" className="tap grid h-11 w-11 place-items-center rounded-full bg-violet-800 text-white shadow-[0_8px_18px_-8px_rgb(20_60_60/0.8)] hover:bg-violet-900 disabled:opacity-30">
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
