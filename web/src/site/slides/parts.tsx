// Small pieces the slides share. Every slide is laid out on a fixed canvas (1200 x 720, or 600 x 1040 on phones) that
// the ring scales to fit the card. One flat dark background, one font (DM Sans), flat colors.
import { useEffect, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { cx } from '../../lib/cx';

/** The slide background. */
export const BG = '#0f2b2a';
/** Flat chart colors on the dark background. */
export const MINT = '#5fd3b3';
export const GOLD = '#e3c25b';
export const BLUE = '#8fb8f0';
export const ROSE = '#f2a58e';
export const SPRING = { type: 'spring', stiffness: 220, damping: 26 } as const;
/** A soft entrance: a short fade and a small rise. */
export const ENTER = { duration: 0.35, ease: [0.22, 1, 0.36, 1] } as const;

/**
 * The slide template: a small label, the title and an optional subtitle at the top left, the content below, and a
 * footer with a thin rule, a short note on the left, what this step hands to the next (`next`), and the slide number.
 * `how`: one line under the title naming the tool or technique behind the result.
 */
export function Frame({ n, total, label, title, sub, how, note, next, children }: { n: number; total: number; label?: string; title: ReactNode; sub?: ReactNode; how?: string; note?: ReactNode; next?: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={ENTER}>
        {label && <p className="text-[15px] font-semibold uppercase tracking-[0.14em] text-[#8fd1c0] [.portrait_&]:text-[17px]">{label}</p>}
        <h2 className="mt-2 text-[54px] font-semibold leading-[1.08] tracking-[-0.02em] text-white [.portrait_&]:text-[48px]">{title}</h2>
        {sub && <p className="mt-3 text-[22px] leading-snug text-white/70 [.portrait_&]:text-[23px]">{sub}</p>}
        {how && (
          <p className="mt-2.5 text-[17px] leading-snug text-white/65 [.portrait_&]:text-[18px]">
            <span className="font-semibold text-[#8fd1c0]">How: </span>
            {how}
          </p>
        )}
      </motion.header>
      <motion.div className="relative mt-8 min-h-0 flex-1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...ENTER, delay: 0.08 }}>
        {children}
      </motion.div>
      <footer className="mt-6 flex items-end justify-between gap-6 border-t border-white/15 pt-4 text-[15px] leading-snug text-white/50 [.portrait_&]:text-[17px]">
        <span>{note}</span>
        {next && <span className="ml-auto shrink-0 font-semibold text-[#8fd1c0]">→ {next}</span>}
        <span className="shrink-0 tnum">
          {n} / {total}
        </span>
      </footer>
    </div>
  );
}

/** A plain number that counts up to its value, quickly. */
export function Count({ to, decimals = 0, prefix = '', suffix = '', duration = 0.6 }: { to: number; decimals?: number; prefix?: string; suffix?: string; duration?: number }) {
  const v = useMotionValue(to);
  const text = useTransform(v, (x) => `${prefix}${x.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`);
  useEffect(() => {
    const c = animate(v, to, { duration, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [to, v, duration]);
  return <motion.span className="tnum">{text}</motion.span>;
}

/** Pick one: flat segmented buttons. */
export function Pills<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex overflow-hidden rounded-lg border border-white/25">
      {options.map((o, i) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={cx('px-6 py-2.5 text-[21px] font-semibold transition-colors [.portrait_&]:text-[22px]', i > 0 && 'border-l border-white/25', value === o.value ? 'bg-white text-[#0f2b2a]' : 'text-white/75 hover:bg-white/10 hover:text-white')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A color key: a small square and its label. */
export function Key({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <i className="h-3.5 w-3.5 shrink-0 rounded-[3px]" style={{ background: color }} />
      {children}
    </span>
  );
}
