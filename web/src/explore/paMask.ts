// "Pennsylvania only": a switch in the Boundaries card that covers everything outside the state (the other states,
// their roads and labels, the lakes) with a plain fill, so only Pennsylvania shows. The fill is one shape: the world
// with the state cut out of it (public/data/pa_outline.geojson, from build_data.py). The choice is remembered.
import { useEffect } from 'react';
import { create } from 'zustand';
import { DATA } from '../lib/data';
import { mapRef, useTool } from './store';

const KEY = 'm5500.paOnly';
const read = () => {
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};
export const usePaOnly = create<{ on: boolean; setOn: (v: boolean) => void }>((set) => ({
  on: typeof window === 'undefined' ? false : read(),
  setOn: (on) => {
    set({ on });
    try {
      window.localStorage.setItem(KEY, on ? '1' : '0');
    } catch {
      /* storage blocked: the choice lasts for this visit only */
    }
  },
}));

/** The plain colour around the state: the page's own background. */
export const MASK_COLOR = '#eef0f2';

type Ring = [number, number][];
const area = (r: Ring) => r.reduce((a, [x1, y1], i) => {
  const [x2, y2] = r[(i + 1) % r.length];
  return a + (x2 - x1) * (y2 + y1);
}, 0);
/** Clockwise (positive here) rings are holes in GeoJSON (RFC 7946): make the state's rings clockwise. */
const cw = (r: Ring) => (area(r) > 0 ? r : [...r].reverse());

let outline: Promise<Ring[] | null> | null = null;
function loadOutline() {
  outline ??= fetch(`${DATA}pa_outline.geojson`)
    .then((r) => (r.ok ? r.json() : null))
    .then((fc: GeoJSON.FeatureCollection | null) => {
      const g = fc?.features[0]?.geometry;
      if (!g) return null;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      return polys.map((p) => p[0] as Ring);
    })
    .catch(() => {
      outline = null;
      return null;
    });
  return outline;
}

/** Adds the mask on top of the map (under nothing) and shows it while the switch is on. Called once from MapCanvas. */
export function usePaMask() {
  const status = useTool((s) => s.status);
  const on = usePaOnly((s) => s.on);
  useEffect(() => {
    const map = mapRef.current;
    if (status !== 'ready' || !map) return;
    let alive = true;
    void (async () => {
      if (!map.getSource('pa-mask')) {
        const rings = await loadOutline();
        if (!alive || !rings || map.getSource('pa-mask')) return;
        const world: Ring = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
        map.addSource('pa-mask', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [world, ...rings.map(cw)] } } });
        map.addSource('pa-edge', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: rings } } });
        map.addLayer({ id: 'pa-mask', type: 'fill', source: 'pa-mask', layout: { visibility: 'none' }, paint: { 'fill-color': MASK_COLOR, 'fill-opacity': 1 } });
        map.addLayer({ id: 'pa-edge', type: 'line', source: 'pa-edge', layout: { visibility: 'none' }, paint: { 'line-color': '#334155', 'line-width': 1.2, 'line-opacity': 0.7 } });
      }
      if (!alive) return;
      // On top of everything that is already there, so labels across the border are covered too.
      map.moveLayer('pa-mask');
      map.moveLayer('pa-edge');
      for (const id of ['pa-mask', 'pa-edge']) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    })();
    return () => {
      alive = false;
    };
  }, [status, on]);
}
