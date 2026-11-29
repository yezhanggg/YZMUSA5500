// Home: the title and two doors. One opens the slides (why and how), the other opens the tool (the map). A line
// under them links the write-up (a Quarto site in writeup/) and the notebooks. The doors tilt toward the pointer.
import { motion } from 'motion/react';
import { ArrowRight, Map as MapIcon, Presentation } from 'lucide-react';
import Tilt from '../components/Tilt';
import RouteMap from './RouteMap';
import { href } from './route';
import { WRITEUP_URL } from './Nav';

const TEAL = '#143c3c';
const GOLD = '#c9b458';
const rise = { hidden: { opacity: 0, y: 24, filter: 'blur(8px)' }, show: { opacity: 1, y: 0, filter: 'blur(0px)' } };
const spring = { type: 'spring', stiffness: 220, damping: 24 } as const;

/** The Slides door art: a house, and a backyard home that keeps popping up beside it. */
function DoorHouse() {
  return (
    <svg viewBox="0 0 200 90" className="h-24 w-auto" aria-hidden>
      <rect x="8" y="80" width="184" height="3" rx="1.5" fill="#d6d3d1" />
      <path d="M22 44 L60 16 L98 44 Z" fill={TEAL} />
      <rect x="30" y="42" width="60" height="38" rx="3" fill={TEAL} />
      <rect x="40" y="52" width="12" height="11" rx="2" fill="#f4f2ec" />
      <rect x="68" y="52" width="12" height="11" rx="2" fill="#f4f2ec" />
      <motion.g style={{ originX: '150px', originY: '80px' }} animate={{ scale: [0, 1.08, 1, 1, 0] }} transition={{ duration: 3.6, times: [0, 0.18, 0.26, 0.85, 1], repeat: Infinity, repeatDelay: 0.4, ease: 'easeOut' }}>
        <path d="M126 58 L150 42 L174 58 Z" fill={GOLD} />
        <rect x="131" y="56" width="38" height="24" rx="3" fill={GOLD} />
        <rect x="145" y="64" width="10" height="16" rx="2" fill="#f4f2ec" />
      </motion.g>
    </svg>
  );
}

/** The Tool door art: a little map whose streets draw in and a pin that drops. */
function DoorMap() {
  const roads = ['M0 30 H200', 'M0 62 H200', 'M48 0 V90', 'M128 0 V90', 'M0 85 L200 8'];
  return (
    <svg viewBox="0 0 200 90" className="h-24 w-auto" aria-hidden>
      {roads.map((d, i) => (
        <motion.path key={d} d={d} stroke="rgb(255 255 255 / 0.35)" strokeWidth={i < 2 ? 3 : 2} fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, delay: 0.3 + i * 0.12 }} />
      ))}
      {[
        [62, 38, 24, 16],
        [140, 12, 30, 12],
        [8, 66, 30, 14],
        [142, 68, 40, 14],
      ].map(([x, y, w, h], i) => (
        <motion.rect key={i} x={x} y={y} width={w} height={h} rx="3" fill="rgb(174 208 204 / 0.5)" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.8 + i * 0.1 }} />
      ))}
      <motion.g animate={{ y: [-30, 0, -6, 0] }} transition={{ duration: 1.1, delay: 1.2, times: [0, 0.55, 0.75, 1], repeat: Infinity, repeatDelay: 2.6 }}>
        <path d="M100 18 C92 18 87 24 87 30 C87 40 100 52 100 52 C100 52 113 40 113 30 C113 24 108 18 100 18 Z" fill={GOLD} />
        <circle cx="100" cy="30" r="4.5" fill={TEAL} />
      </motion.g>
      <motion.ellipse cx="100" cy="54" rx="9" ry="3" fill="rgb(0 0 0 / 0.25)" animate={{ scale: [0.4, 1, 0.8, 1] }} transition={{ duration: 1.1, delay: 1.2, repeat: Infinity, repeatDelay: 2.6 }} />
    </svg>
  );
}

const DOORS = [
  { to: href('slides'), icon: Presentation, title: 'Slides', text: 'Why this project and how it works. The House Bill and the method.', cta: 'View the slides', dark: false, art: <DoorHouse /> },
  { to: href('map'), icon: MapIcon, title: 'Tool', text: "The interactive map. Switch between today's rules and the bill, and see where an ADU pays off.", cta: 'Open the tool', dark: true, art: <DoorMap /> },
];

export default function Home() {
  const words = 'Backyard homes for Pennsylvania?'.split(' ');
  return (
    <motion.div className="mx-auto flex max-w-5xl flex-col justify-center px-4 py-12 sm:px-6 sm:py-16" initial="hidden" animate="show" transition={{ staggerChildren: 0.08 }}>
      <motion.p variants={rise} transition={spring} className="inline-flex w-fit items-center gap-2 rounded-full bg-white/55 px-3 py-1 text-small text-stone-600 ring-1 ring-white/70 backdrop-blur">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-700" />
        </span>
        MUSA 5500 · Fall 2026 · Ye Zhang
      </motion.p>
      <h1 className="mt-5 max-w-3xl font-display text-[42px] font-semibold leading-[1.04] tracking-tight text-slate-900 sm:text-[64px]">
        {words.map((w, i) => (
          <motion.span key={i} variants={rise} transition={spring} className="mr-[0.25em] inline-block">
            {w}
          </motion.span>
        ))}
      </h1>
      <motion.p variants={rise} transition={spring} className="mt-5 max-w-2xl text-[17px] leading-relaxed text-slate-700 sm:text-[19px]">
        House Bill 2186 would allow a small backyard home (an ADU) on every home lot in the state. This project asks where they would actually get built.
      </motion.p>

      <div className="mt-10 grid gap-5 sm:mt-12 sm:grid-cols-2 sm:gap-7">
        {DOORS.map((d) => (
          <motion.div key={d.title} variants={rise} transition={spring}>
            <Tilt className="h-full rounded-[32px]">
              <a href={d.to} data-home-door={d.title.toLowerCase()} className={'group flex h-full flex-col overflow-hidden rounded-[32px] p-7 sm:p-8 ' + (d.dark ? 'glass-dark' : 'glass')}>
                <div className="flex items-start justify-between gap-4">
                  <span className={'grid h-12 w-12 place-items-center rounded-2xl ' + (d.dark ? 'bg-white/10 text-violet-200 ring-1 ring-white/15' : 'bg-white/70 text-violet-700 ring-1 ring-white')}>
                    <d.icon className="h-6 w-6" aria-hidden />
                  </span>
                  {d.art}
                </div>
                <span className="mt-6 font-display text-[34px] font-semibold leading-none sm:text-[40px]">{d.title}</span>
                <span className={'mt-3 text-[16px] leading-snug sm:text-[17px] ' + (d.dark ? 'text-violet-100' : 'text-slate-600')}>{d.text}</span>
                <span className={'mt-8 inline-flex w-fit items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold transition-all group-hover:gap-3 ' + (d.dark ? 'bg-white text-violet-800' : 'bg-violet-800 text-white shadow-[0_8px_20px_-8px_rgb(20_60_60/0.7)]')}>
                  {d.cta} <ArrowRight className="h-4 w-4" />
                </span>
              </a>
            </Tilt>
          </motion.div>
        ))}
      </div>

      <motion.section initial={{ opacity: 0, y: 48 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ type: 'spring', stiffness: 120, damping: 22 }} className="mt-20 sm:mt-24" aria-labelledby="trip-title">
        <div className="mb-6 max-w-2xl sm:mb-8">
          <p className="inline-flex w-fit rounded-full bg-white/55 px-3 py-1 text-[12px] font-semibold uppercase tracking-[0.18em] text-violet-700 ring-1 ring-white/70 backdrop-blur">A trip across Pennsylvania</p>
          <h2 id="trip-title" className="mt-4 font-display text-[34px] font-semibold leading-[1.08] tracking-tight text-slate-900 sm:text-[46px]">
            Follow the bill across the state.
          </h2>
          <p className="mt-3 text-[16px] leading-relaxed text-slate-600 sm:text-[17px]">Eight towns, west to east. Each dot takes the color of its census tract: teal where a backyard home pays off, gold where it comes close. Watch what HB 2186 would add at each stop.</p>
        </div>
        <div className="glass rounded-[34px] p-4 sm:p-7">
          <RouteMap />
        </div>
      </motion.section>

      <motion.p variants={rise} transition={spring} className="mt-12 text-[15px] text-slate-600">
        How it was made:{' '}
        <a href={WRITEUP_URL} className="font-semibold text-violet-800 underline decoration-violet-300 underline-offset-4 hover:decoration-violet-700">
          read the write-up
        </a>{' '}
        on data collection, analysis, visualization and results, or see the{' '}
        <a href={href('notebooks')} className="font-semibold text-violet-800 underline decoration-violet-300 underline-offset-4 hover:decoration-violet-700">
          notebooks and code
        </a>
        .
      </motion.p>
    </motion.div>
  );
}
