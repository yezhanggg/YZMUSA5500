// Home: one screen, no scroll. A map of Pennsylvania's census tracts where random tracts slowly light up and fade
// (site/GlowMap.tsx), and the question under it. The menu pill at the top leads to the slides, the tool and the code.
import { motion } from 'motion/react';
import GlowMap from './GlowMap';

const spring = { type: 'spring', stiffness: 220, damping: 26 } as const;

export default function Home() {
  return (
    <div className="flex h-full flex-col items-center justify-center px-4 pb-16 sm:px-8">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }} className="aspect-[1000/600] w-full max-w-[min(820px,100%,calc((100dvh-260px)*1.67))] flex-none">
        <GlowMap className="h-full w-full" />
      </motion.div>
      <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.2 }} className="mt-4 text-center font-display text-[26px] font-semibold leading-tight tracking-tight text-slate-900 sm:mt-5 sm:text-[32px] lg:text-[36px]">
        Backyard homes for Pennsylvania?
      </motion.h1>
    </div>
  );
}
