// A card that leans toward the pointer and catches a soft light where the pointer is (after 21st.dev
// jatin-yadav05/expand-map). Springs keep it smooth. Off on touch screens and when motion is reduced.
// No preserve-3d: with it, Chrome hit-tests a tilted card's wrapper instead of the link inside, so clicks were lost.
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { cx } from '../lib/cx';

const fine = () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

export default function Tilt({ children, className, style, max = 7, glare = true, lift = true }: { children: ReactNode; className?: string; style?: CSSProperties; max?: number; glare?: boolean; lift?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [max, -max]), { stiffness: 260, damping: 26 });
  const ry = useSpring(useTransform(mx, [0, 1], [-max, max]), { stiffness: 260, damping: 26 });
  const gx = useTransform(mx, (v) => `${v * 100}%`);
  const gy = useTransform(my, (v) => `${v * 100}%`);
  const light = useMotionTemplate`radial-gradient(420px circle at ${gx} ${gy}, rgb(255 255 255 / 0.55), transparent 45%)`;
  const on = !still && fine();

  return (
    <motion.div
      ref={ref}
      className={cx('relative', className)}
      style={{ ...style, perspective: 900 }}
      onPointerMove={(e) => {
        if (!on || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width);
        my.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        mx.set(0.5);
        my.set(0.5);
      }}
      whileHover={on && lift ? { y: -4 } : undefined}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
    >
      <motion.div className="relative h-full rounded-[inherit]" style={on ? { rotateX: rx, rotateY: ry } : undefined}>
        {children}
        {on && glare && <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 [div:hover>&]:opacity-100" style={{ background: light }} />}
      </motion.div>
    </motion.div>
  );
}
