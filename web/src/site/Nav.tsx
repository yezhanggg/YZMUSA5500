// The site menu: one slim bar across the top of every page but the map and the slides. The mark and name on the left,
// four links on the right (a Menu button on narrow screens). The map page has only a Home button (explore/HomeButton).
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { cx } from '../lib/cx';
import { SPRING_TAB } from '../components/primitives';
import { href, useRoute, type Page } from './route';

export const NAV: { page: Page; label: string }[] = [
  { page: 'home', label: 'Home' },
  { page: 'slides', label: 'Slides' },
  { page: 'map', label: 'Tool' },
  { page: 'notebooks', label: 'Code' },
];

/** The house mark: a home and the small backyard home beside it. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="10" fill="#143c3c" />
      <path d="M7 16l6-5 6 5v8H7z" fill="white" />
      <rect x="20" y="18" width="6" height="6" rx="1" fill="#c9b458" />
    </svg>
  );
}

/** Closes on Escape and on a press outside `ref`. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const out = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && close();
    window.addEventListener('keydown', esc);
    window.addEventListener('pointerdown', out);
    return () => {
      window.removeEventListener('keydown', esc);
      window.removeEventListener('pointerdown', out);
    };
  }, [open, close]);
  return ref;
}

/** The bar across the top. */
export function SiteHeader() {
  const { page } = useRoute();
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  useEffect(() => setOpen(false), [page]);
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <motion.div initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={SPRING_TAB} className="glass mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 rounded-full pl-2.5 pr-1.5">
        <a href={href('home')} className="flex items-center gap-2.5 rounded-full pr-2 focus-visible:outline-2 focus-visible:outline-violet-500">
          <Mark className="h-8 w-8 shrink-0" />
          <span className="font-display text-[17px] font-semibold tracking-tight text-slate-900">ADUs in Pennsylvania</span>
        </a>
        <nav aria-label="Pages" className="hidden items-center gap-1 sm:flex">
          {NAV.map((n) => {
            const on = n.page === page;
            return (
              <a key={n.page} href={href(n.page)} aria-current={on ? 'page' : undefined} className={cx('relative rounded-full px-4 py-2 text-small font-semibold transition-colors', on ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900')}>
                {on && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgb(15_23_42/0.06),0_6px_16px_-8px_rgb(20_60_60/0.35)] ring-1 ring-black/[0.04]" transition={SPRING_TAB} />}
                <span className="relative">{n.label}</span>
              </a>
            );
          })}
        </nav>
        <div ref={ref} className="relative sm:hidden">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label="Pages" className="tap grid h-11 w-11 place-items-center rounded-full bg-white/70 text-slate-700 ring-1 ring-white/80">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <AnimatePresence>
            {open && (
              <motion.div role="menu" aria-label="Pages" initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }} transition={SPRING_TAB} style={{ transformOrigin: 'top right' }} className="glass absolute right-0 top-full z-50 mt-2 w-48 rounded-2xl p-1.5">
                {NAV.map((n) => (
                  <a key={n.page} role="menuitem" href={href(n.page)} onClick={() => setOpen(false)} aria-current={n.page === page ? 'page' : undefined} className={cx('tap block rounded-xl px-3 py-2.5 text-small font-semibold', n.page === page ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-700 hover:bg-white/60')}>
                    {n.label}
                  </a>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </header>
  );
}
