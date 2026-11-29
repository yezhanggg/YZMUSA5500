// Small pieces the slides share, styled for the dark mesh cards. Sizes are in design pixels: every slide is laid out on
// a fixed canvas (1200 x 720, or 720 x 1100 on phones) that the ring scales to fit the card.
import { useEffect, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { MousePointerClick } from 'lucide-react';
import { cx } from '../../lib/cx';

export const TEAL = '#143c3c';
export const GOLD = '#c9b458';
export const GOLD_LIGHT = '#e8dca6';
export const MINT = '#6be3c2';
export const SPRING = { type: 'spring', stiffness: 220, damping: 24 } as const;

/** The small label at the top of a slide. */
export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('inline-flex w-fit items-center rounded-full bg-white/10 px-4 py-1.5 text-[17px] font-semibold uppercase tracking-[0.2em] text-white/80 ring-1 ring-white/20 backdrop-blur-sm [.portrait_&]:text-[20px]', className)}>{children}</p>;
}

/** The slide's heading: big, serif, white. */
export function Big({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cx('font-display font-semibold leading-[1.02] tracking-tight text-white', className ?? 'mt-6 text-[84px]')}>{children}</h2>;
}

/** One plain line under a heading. */
export function Line({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('text-[28px] leading-snug text-white/75', className)}>{children}</p>;
}

/** "Tap a step for the detail." */
export function Hint({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx('inline-flex items-center gap-2 text-[18px] font-medium text-white/55 [.portrait_&]:text-[22px]', className)}>
      <MousePointerClick className="h-5 w-5" aria-hidden /> {children}
    </p>
  );
}

/** A big numeral with a soft gradient fill, like the warp cards. */
export function Numeral({ children, from = '#ffffff', to = '#c9e2d6', className }: { children: ReactNode; from?: string; to?: string; className?: string }) {
  return (
    <span className={cx('inline-block bg-clip-text font-sans font-normal leading-none tracking-[-0.05em] text-transparent tnum', className)} style={{ backgroundImage: `linear-gradient(100deg, ${from} 20%, ${to} 90%)` }}>
      {children}
    </span>
  );
}

/** A number that counts up to its value. */
export function Count({ to, decimals = 0, prefix = '', suffix = '', duration = 1 }: { to: number; decimals?: number; prefix?: string; suffix?: string; duration?: number }) {
  const v = useMotionValue(0);
  const text = useTransform(v, (x) => `${prefix}${x.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`);
  useEffect(() => {
    const c = animate(v, to, { duration, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [to, v, duration]);
  return <motion.span>{text}</motion.span>;
}

/** Dark glass: the boxes on a card. */
export const GLASS = 'rounded-[30px] bg-white/[0.07] ring-1 ring-white/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_24px_60px_-30px_rgb(0_0_0/0.6)] backdrop-blur-md';

/** Pills: pick one. */
export function Pills<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full bg-black/20 p-1.5 ring-1 ring-white/15">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={cx('relative rounded-full px-7 py-3 text-[24px] font-semibold transition-colors', value === o.value ? 'text-[#1f1a08]' : 'text-white/70 hover:text-white')}>
          {value === o.value && <motion.span layoutId={`pill-${label}`} className="absolute inset-0 rounded-full bg-[#f1e3a4] shadow-[0_10px_24px_-10px_rgb(0_0_0/0.6)]" transition={SPRING} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Reveal on arrival: rises from a soft blur. */
export function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 26, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ ...SPRING, delay }}>
      {children}
    </motion.div>
  );
}
