// Home: one screen, no scroll. The question across the top, the interactive map of Pennsylvania's tracts in the middle
// (site/HomeMap.tsx) with its controls beside it, and the two buttons (the slides and the tool) along the bottom.
import { motion } from 'motion/react';
import { ArrowRight, Map as MapIcon, Presentation } from 'lucide-react';
import { href } from './route';
import HomeMap from './HomeMap';

const rise = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } };
const spring = { type: 'spring', stiffness: 220, damping: 26 } as const;

const DOORS = [
  { to: href('slides'), icon: Presentation, title: 'Slides', text: 'The bill and the method', dark: false },
  { to: href('map'), icon: MapIcon, title: 'Tool', text: 'The interactive map', dark: true },
];

export default function Home() {
  return (
    <motion.div className="flex h-full flex-col px-4 pb-4 pt-2 sm:px-8 sm:pb-6 lg:pl-6 lg:pr-8 lg:pt-7" initial="hidden" animate="show" transition={{ staggerChildren: 0.06 }}>
      <div className="grid shrink-0 gap-1.5 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end lg:gap-10">
        <motion.h1 variants={rise} transition={spring} className="font-display text-[28px] font-semibold leading-tight tracking-tight text-slate-900 sm:text-[34px] lg:text-[38px]">
          Backyard homes for Pennsylvania?
        </motion.h1>
        <motion.p variants={rise} transition={spring} className="max-w-xl text-[14px] leading-snug text-slate-600 sm:text-[15px] lg:justify-self-end lg:pb-1 lg:text-right">
          House Bill 2186 would allow a small backyard home (an ADU) on every home lot in the state. Where would they actually get built?
        </motion.p>
      </div>

      <motion.div variants={rise} transition={spring} className="mt-3 flex min-h-0 flex-1 flex-col lg:mt-5">
        <HomeMap className="min-h-0 flex-1" />
      </motion.div>

      <div className="mt-3 grid shrink-0 grid-cols-2 gap-2 sm:mt-4 sm:gap-4">
        {DOORS.map((d) => (
          <motion.a
            key={d.title}
            href={d.to}
            data-home-door={d.title.toLowerCase()}
            variants={rise}
            transition={spring}
            whileTap={{ scale: 0.99 }}
            className={
              'group flex items-center gap-3 p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 sm:gap-5 sm:px-7 sm:py-5 ' +
              (d.dark ? 'bg-violet-800 text-white hover:bg-violet-900' : 'border border-slate-900/15 bg-white/90 text-slate-900 backdrop-blur-md hover:bg-white')
            }
          >
            <d.icon className={'hidden h-7 w-7 shrink-0 sm:block ' + (d.dark ? 'text-[#e8dca6]' : 'text-violet-800')} aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[22px] font-semibold leading-none sm:text-[28px]">{d.title}</span>
              <span className={'mt-1.5 block text-[13px] sm:text-[15px] ' + (d.dark ? 'text-violet-100' : 'text-slate-500')}>{d.text}</span>
            </span>
            <ArrowRight className="h-6 w-6 shrink-0 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden />
          </motion.a>
        ))}
      </div>
    </motion.div>
  );
}
