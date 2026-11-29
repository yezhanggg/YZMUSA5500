// Card backgrounds for the slide ring: the warp carousel's smooth mesh gradient (paintMesh), painted once per card on
// a small canvas and used as a CSS background image. A palette is three colours and a bright spot: the grid of 6 by 7
// colours is mixed from them by distance to that spot, so text on the far side stays dark enough to read.
import { paintMesh } from '../../components/ui/warp-carousel';

export interface Palette {
  /** Darkest colour, far from the bright spot. */
  dark: string;
  /** The body of the card. */
  mid: string;
  /** The bright spot. */
  light: string;
  /** Where the bright spot sits, 0 to 1 across and down. */
  spot: [number, number];
  /** A second, softer spot (optional). */
  spot2?: [number, number];
  /** The glow the card casts above and below itself on the stage. */
  glow: string;
}

const hex = (c: string): [number, number, number] => {
  const v = c.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number];
};
const toHex = (c: number[]) => `#${c.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a: number[], b: number[], t: number) => a.map((x, i) => x + (b[i] - x) * t);

/** The 42 colours (6 across, 7 down, row by row) for a palette. */
export function meshColors(p: Palette): string[] {
  const d = hex(p.dark);
  const m = hex(p.mid);
  const l = hex(p.light);
  const out: string[] = [];
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 6; i++) {
      const x = i / 5;
      const y = j / 6;
      const r1 = Math.hypot(x - p.spot[0], (y - p.spot[1]) * 0.8);
      const r2 = p.spot2 ? Math.hypot(x - p.spot2[0], (y - p.spot2[1]) * 0.8) : 9;
      // Near the spot: light. Then mid. Far away: dark.
      const near = Math.max(0, 1 - r1 / 0.55) ** 1.6;
      const near2 = Math.max(0, 1 - r2 / 0.5) ** 1.8 * 0.55;
      const far = Math.min(1, r1 / 1.15);
      const base = mix(m, d, far ** 1.2);
      out.push(toHex(mix(base, l, Math.min(1, near + near2))));
    }
  return out;
}

const cache = new Map<string, string>();

/** A data URL of the palette's mesh, painted once (small, the browser scales it smoothly). */
export function meshUrl(p: Palette, w = 240, h = 150): string {
  const key = `${p.dark}${p.mid}${p.light}${p.spot}${p.spot2 ?? ''}${w}x${h}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (typeof document === 'undefined') return '';
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (!ctx) return '';
  paintMesh(ctx, w, h, meshColors(p));
  const url = cv.toDataURL('image/png');
  cache.set(key, url);
  return url;
}
