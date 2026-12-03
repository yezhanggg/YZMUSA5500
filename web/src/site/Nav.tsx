// The site menu on every page but the map and the slides: the four pages in one rounded bar, standing on the left on
// wide screens and at the top right on smaller ones. The Tool page has its own floating pill at the top (site/ToolNav.tsx).
import { motion } from 'motion/react';
import { cx } from '../lib/cx';
import { SPRING_TAB } from '../components/primitives';
import { href, useRoute, type Page } from './route';

export const NAV: { page: Page; label: string }[] = [
  { page: 'home', label: 'Home' },
  { page: 'slides', label: 'Slides' },
  { page: 'map', label: 'Tool' },
  { page: 'notebooks', label: 'Code & GitHub' },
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

/** Room the left bar takes on wide screens. Pages pad their left side by this much. */
export const RAIL = 'lg:pl-[136px]';

/** The menu: the four pages in one rounded bar, nothing else. On wide screens it stands on the left, top to bottom.
 *  On smaller screens it sits at the top right. */
export function SiteHeader() {
  const { page } = useRoute();
  return (
    <header className="sticky top-0 z-40 flex justify-end px-3 pt-3 sm:px-5 lg:fixed lg:left-4 lg:top-4 lg:block lg:p-0">
      <motion.nav
        aria-label="Pages"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_TAB}
        className="glass flex items-center gap-0.5 rounded-full p-1.5 lg:w-[104px] lg:flex-col lg:items-stretch lg:gap-1 lg:rounded-[26px] lg:p-2"
      >
        {NAV.map((n) => {
          const on = n.page === page;
          return (
            <a key={n.page} href={href(n.page)} aria-current={on ? 'page' : undefined} className={cx('relative rounded-full px-3.5 py-2 text-small font-semibold transition-colors sm:px-4 lg:py-2.5 lg:text-center', on ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900')}>
              {on && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgb(15_23_42/0.06),0_6px_16px_-8px_rgb(20_60_60/0.35)] ring-1 ring-black/[0.04]" transition={SPRING_TAB} />}
              <span className="relative">{n.label}</span>
            </a>
          );
        })}
      </motion.nav>
    </header>
  );
}
