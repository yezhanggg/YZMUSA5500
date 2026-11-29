// The way back from the map: the house mark and "Home", top left. In the left panel's header, or floating on the map
// when the panel is hidden or a drawer (tablet, phone).
import type { CSSProperties } from 'react';
import { cx } from '../lib/cx';
import { Mark } from '../site/Nav';
import { href } from '../site/route';

export default function HomeButton({ floating, className, style }: { floating?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <a
      href={href('home')}
      data-home-button
      style={style}
      className={cx(
        'tap inline-flex h-11 shrink-0 items-center gap-2 rounded-full pl-1.5 pr-4 text-small font-semibold text-slate-800 transition hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-violet-500',
        floating ? 'glass absolute z-40' : 'bg-white/70 ring-1 ring-white hover:bg-white hover:shadow-sm',
        className,
      )}
    >
      <Mark className="h-8 w-8" />
      Home
    </a>
  );
}
