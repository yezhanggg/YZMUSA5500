// Home: the question, two buttons (the slides and the tool), then the trip across the state (RouteMap).
import { motion } from 'motion/react';
import { ArrowRight, Map as MapIcon, Presentation } from 'lucide-react';
import RouteMap from './RouteMap';
import { href } from './route';

const rise = { hidden: { opacity: 0, y: 20, filter: 'blur(6px)' }, show: { opacity: 1, y: 0, filter: 'blur(0px)' } };
const spring = { type: 'spring', stiffness: 220, damping: 26 } as const;

const DOORS = [
  { to: href('slides'), icon: Presentation, title: 'Slides', text: 'The bill and the method', dark: false },
  { to: href('map'), icon: MapIcon, title: 'Tool', text: 'The interactive map', dark: true },
];

export default function Home() {
  const words = 'Backyard homes for Pennsylvania?'.split(' ');
  return (
    <motion.div className="mx-auto flex max-w-5xl flex-col px-4 pb-16 pt-14 sm:px-6 sm:pt-20" initial="hidden" animate="show" transition={{ staggerChildren: 0.07 }}>
      <h1 className="max-w-3xl font-display text-[44px] font-semibold leading-[1.03] tracking-tight text-slate-900 sm:text-[68px]">
        {words.map((w, i) => (
          <motion.span key={i} variants={rise} transition={spring} className="mr-[0.24em] inline-block">
            {w}
          </motion.span>
        ))}
      </h1>
      <motion.p variants={rise} transition={spring} className="mt-5 max-w-2xl text-[18px] leading-relaxed text-slate-600 sm:text-[20px]">
        House Bill 2186 would allow a small backyard home (an ADU) on every home lot in the state. Where would they actually get built?
      </motion.p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5">
        {DOORS.map((d) => (
          <motion.a
            key={d.title}
            href={d.to}
            data-home-door={d.title.toLowerCase()}
            variants={rise}
            transition={spring}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.985 }}
            className={
              'group flex items-center gap-5 rounded-[28px] p-5 pr-6 transition-shadow sm:p-6 ' +
              (d.dark ? 'bg-violet-800 text-white shadow-[0_18px_40px_-20px_rgb(20_60_60/0.9)] hover:shadow-[0_24px_50px_-20px_rgb(20_60_60/0.95)]' : 'glass text-slate-900 hover:shadow-[0_24px_50px_-24px_rgb(20_60_60/0.5)]')
            }
          >
            <span className={'grid h-14 w-14 shrink-0 place-items-center rounded-2xl ' + (d.dark ? 'bg-white/12 text-[#e8dca6] ring-1 ring-white/15' : 'bg-violet-800 text-white')}>
              <d.icon className="h-6 w-6" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[28px] font-semibold leading-none sm:text-[32px]">{d.title}</span>
              <span className={'mt-1.5 block text-[15px] sm:text-[16px] ' + (d.dark ? 'text-violet-100' : 'text-slate-500')}>{d.text}</span>
            </span>
            <span className={'grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform duration-300 group-hover:translate-x-1 ' + (d.dark ? 'bg-white text-violet-800' : 'bg-white text-violet-800 ring-1 ring-black/5')}>
              <ArrowRight className="h-5 w-5" aria-hidden />
            </span>
          </motion.a>
        ))}
      </div>

      <motion.section initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ type: 'spring', stiffness: 120, damping: 22 }} className="mt-20 sm:mt-24" aria-labelledby="trip-title">
        <div className="mb-6 max-w-2xl sm:mb-8">
          <h2 id="trip-title" className="font-display text-[32px] font-semibold leading-[1.08] tracking-tight text-slate-900 sm:text-[42px]">
            Follow the bill across the state.
          </h2>
          <p className="mt-3 text-[16px] leading-relaxed text-slate-600 sm:text-[17px]">Eight towns, west to east. Each dot is colored by its census tract: teal where a backyard home pays off, gold where it comes close.</p>
        </div>
        <div className="glass rounded-[34px] p-4 sm:p-7">
          <RouteMap />
        </div>
      </motion.section>
    </motion.div>
  );
}
