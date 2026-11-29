// The menu on every page but the slides (Home, the Tool, Code), with a link to the Quarto write-up (Report), as the lot tool has it (MUSA 6950): one floating glass pill, centred at the top.
// On the Tool page it shows its labels at first and folds to icons once the map is in use. Hover or keyboard focus
// opens it again. Home keeps its labels. The other pages keep the left bar (site/Nav.tsx).
import { useEffect, useRef, useState } from 'react';
import { BookOpen, Code2, Home as HomeIcon, Map as MapIcon, Presentation } from 'lucide-react';
import { cx } from '../lib/cx';
import { href, type Page } from './route';

/** Where the pill sits: centred, this far from the top. Its height, and its width with labels, for keeping panels clear. */
export const NAV_TOP = 12;
export const NAV_H = 52;
export const NAV_W = 520;

/** Where a panel must start so the pill does not cover it: under the pill when the panel reaches its columns. */
export function clearOfNav(left: number, right: number, viewport: number, top: number): number {
  const a = viewport / 2 - NAV_W / 2 - 8;
  const b = viewport / 2 + NAV_W / 2 + 8;
  return right > a && left < b ? NAV_TOP + NAV_H + 8 : top;
}

const LINKS: { page: Page; label: string; Icon: typeof HomeIcon }[] = [
  { page: 'home', label: 'Home', Icon: HomeIcon },
  { page: 'slides', label: 'Slides', Icon: Presentation },
  { page: 'map', label: 'Tool', Icon: MapIcon },
  { page: 'notebooks', label: 'Code', Icon: Code2 },
];

/** True from the first use of the page outside `ref` (a click, a key, a wheel or a touch scroll). */
function useInUse(ref: React.RefObject<HTMLElement | null>): boolean {
  const [inUse, setInUse] = useState(false);
  useEffect(() => {
    if (inUse) return;
    const use = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setInUse(true);
    };
    const kinds = ['pointerdown', 'wheel', 'keydown', 'touchmove'] as const;
    const opts = { capture: true, passive: true } as const;
    for (const t of kinds) window.addEventListener(t, use, opts);
    return () => {
      for (const t of kinds) window.removeEventListener(t, use, opts);
    };
  }, [inUse, ref]);
  return inUse;
}

/** `active`: the page shown. `mini`: icons from the start (phones). `fold`: fold to icons once the page is in use. */
export default function ToolNav({ active = 'map', mini = false, fold = true }: { active?: Page; mini?: boolean; fold?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inUse = useInUse(ref);
  const small = mini || (fold && inUse);
  return (
    <div ref={ref} className="pointer-events-none fixed inset-x-0 z-50 flex justify-center" style={{ top: NAV_TOP }}>
      <nav aria-label="Pages" className={cx('m5500-pill pointer-events-auto flex gap-1 rounded-full p-[5px]', small && 'mini')}>
        {LINKS.map(({ page, label, Icon }) =>
          page === active ? (
            <span key={page} className="m5500-pb on" aria-current="page" title={label}>
              <Icon className="h-[15px] w-[15px] shrink-0" aria-hidden />
              <span className="lbl">{label}</span>
            </span>
          ) : (
            <a key={page} className="m5500-pb" href={href(page)} title={label}>
              <Icon className="h-[15px] w-[15px] shrink-0" aria-hidden />
              <span className="lbl">{label}</span>
            </a>
          ),
        )}
        {/* The write-up: the multi-page Quarto site (writeup/, rendered into public/writeup). */}
        <a className="m5500-pb" href={`${import.meta.env.BASE_URL}writeup/index.html`} title="Report: the write-up, page by page">
          <BookOpen className="h-[15px] w-[15px] shrink-0" aria-hidden />
          <span className="lbl">Report</span>
        </a>
      </nav>
    </div>
  );
}
