// Home: one screen, no scroll. The interactive map of Pennsylvania's tracts fills the left (site/HomeMap.tsx). The
// column on the right holds the question, then the map's controls and what you point at. The menu pill at the top
// leads to the slides, the tool and the code.
import { motion } from 'motion/react';
import HomeMap from './HomeMap';

const rise = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } };
const spring = { type: 'spring', stiffness: 220, damping: 26 } as const;

export default function Home() {
  return (
    <motion.div className="flex h-full flex-col px-4 pb-4 pt-1 sm:px-8 sm:pb-6 lg:px-10 lg:pb-8 lg:pt-4" initial="hidden" animate="show" transition={{ staggerChildren: 0.08 }}>
      <motion.div variants={rise} transition={spring} className="flex min-h-0 flex-1 flex-col">
        <HomeMap
          className="min-h-0 flex-1"
          intro={
            <div>
              <h1 className="font-display text-[28px] font-semibold leading-[1.08] tracking-tight text-slate-900 sm:text-[34px] lg:text-[36px]">Backyard homes for Pennsylvania?</h1>
              <p className="mt-2 text-[14px] leading-snug text-slate-600 sm:text-[15px] lg:mt-3">
                House Bill 2186 would allow a small backyard home (an ADU) on every home lot. It passed the House but is not law. Where would they actually make sense?
              </p>
            </div>
          }
        />
      </motion.div>
    </motion.div>
  );
}
