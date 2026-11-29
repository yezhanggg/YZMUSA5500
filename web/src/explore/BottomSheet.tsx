// Tablet and phone: one bottom sheet with the Details of the picked area. It peeks (the name and the answer line)
// and opens on tap, on a drag of its top part, or when a spot is picked.
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion } from 'motion/react';
import { cx } from '../lib/cx';
import { SPRING_PANEL } from '../components/primitives';
import { PANEL_BODY } from '../components/Panel';
import { ReportStack, headOf } from './RightPanel';
import { AreaLine } from './AreaResults';
import { HeadSub, PlaceLine } from './PlaceResults';
import { placesShown } from './places';
import { useTool } from './store';
import { GUTTER, SHEET_PEEK, sheetOpenHeight } from './layout';

export default function BottomSheet({ maxWidth }: { maxWidth?: number }) {
  const spot = useTool((s) => s.spot);
  const open = useTool((s) => s.sheetOpen);
  const set = useTool((s) => s.set);
  const setOpen = (o: boolean) => set({ sheetOpen: o });
  useEffect(() => {
    if (spot) setOpen(true);
  }, [spot?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const [vh, setVh] = useState(() => window.innerHeight);
  useEffect(() => {
    const on = () => setVh(window.innerHeight);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  // Where to Build answers for the municipality: its name heads the sheet (as in the right panel).
  const legal = useTool((s) => placesShown(s));
  const level = useTool((s) => s.level);
  const townHead = useTool((s) => s.level === 'tract' && s.metric === 'yearly');
  const head = headOf(spot, legal || townHead, level);

  // Drag the handle or the title up to open the sheet, down to shrink it. The sheet follows the finger, then settles
  // open or peeking (by the direction of the drag). A short tap still toggles it.
  const peek = SHEET_PEEK;
  const full = sheetOpenHeight(vh);
  const [dragH, setDragH] = useState<number | null>(null);
  const drag = useRef<{ y: number; h: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { y: e.clientY, h: open ? full : peek, moved: false };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dy = d.y - e.clientY;
    if (!d.moved && Math.abs(dy) < 6) return;
    // Captured only once it is a drag, so a plain tap still clicks the handle.
    if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId);
    d.moved = true;
    setDragH(Math.min(full + 24, Math.max(peek - 24, d.h + dy)));
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    // The click that may follow this drag does not toggle the sheet again.
    dragged.current = true;
    window.setTimeout(() => (dragged.current = false), 0);
    const dy = d.y - e.clientY;
    setDragH(null);
    setOpen(Math.abs(dy) < 24 ? open : dy > 0);
  };
  const toggle = () => {
    if (dragged.current) return void (dragged.current = false);
    setOpen(!open);
  };
  return (
    <motion.section
      aria-label="Details sheet"
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1, height: dragH ?? (open ? full : peek) }}
      transition={dragH != null ? { duration: 0 } : SPRING_PANEL}
      className="absolute bottom-0 z-[25] flex flex-col overflow-hidden glass-panel rounded-t-[32px]"
      style={{ left: maxWidth ? `max(${GUTTER}px, calc(50% - ${maxWidth / 2}px))` : 0, right: maxWidth ? `max(${GUTTER}px, calc(50% - ${maxWidth / 2}px))` : 0 }}
    >
      <div className="shrink-0 cursor-grab touch-none select-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <button type="button" onClick={toggle} className="tap flex w-full shrink-0 justify-center pt-2" aria-label={open ? 'Shrink the sheet' : 'Open the sheet'} aria-expanded={open}>
          <span className="h-1.5 w-10 rounded-full bg-stone-300" />
        </button>
        <div className="shrink-0 px-4">
          {spot ? (
            <div className="mt-1 min-w-0">
              <div className="truncate font-display text-body font-bold text-slate-900">{head?.label}</div>
              <div className="truncate text-caption text-slate-600">{legal ? <HeadSub spot={spot} text={head?.sub} /> : head?.sub}</div>
            </div>
          ) : (
            <div className="mt-1 font-display text-body font-bold text-slate-900">Details</div>
          )}
          {!open && spot && <div className="mt-2">{legal ? <PlaceLine spot={spot} /> : <AreaLine spot={spot} />}</div>}
        </div>
      </div>
      <div className={cx(PANEL_BODY, 'pt-3')}>
        <ReportStack />
      </div>
    </motion.section>
  );
}
