// Tracts, towns and counties (public/data/*.geojson, about 10 MB) load once, when the map opens.
import { loadData, withBoxes, type FC, type ZipProps } from './geo';
import { aggregateZips, type TractZips } from './aggregate';
import { DATA } from '../lib/data';
import { useTool } from './store';

let pending: Promise<boolean> | null = null;

/** Load the area files once. Resolves true when they are in the store. */
export function loadAreas(): Promise<boolean> {
  if (useTool.getState().areas === 'ready') return Promise.resolve(true);
  if (!pending) {
    useTool.getState().set({ areas: 'loading' });
    pending = loadData()
      .then(({ tracts, towns, counties }) => {
        useTool.getState().set({ tracts, towns, counties, areas: 'ready' });
        return true;
      })
      .catch(() => {
        pending = null;
        useTool.getState().set({ areas: 'error' });
        return false;
      });
  }
  return pending;
}

let zipsPending: Promise<boolean> | null = null;

/** ZIP code areas, loaded the first time the map is shown by ZIP code: the ZCTA shapes, the tract to ZIP crosswalk
 *  (tract_zips.json), and the tract numbers rolled up into them (aggregate.ts). Resolves true when they are in the store. */
export function loadZips(): Promise<boolean> {
  if (useTool.getState().zips) return Promise.resolve(true);
  zipsPending ??= Promise.all([loadAreas(), fetch(`${DATA}zcta.geojson`).then((r) => r.json()), fetch(`${DATA}tract_zips.json`).then((r) => r.json())])
    .then(([ok, zcta, cross]) => {
      const tracts = useTool.getState().tracts;
      if (!ok || !tracts) throw new Error('no tracts');
      const zips = withBoxes(zcta as FC<ZipProps>);
      for (const f of zips.features) f.properties.GEOID = f.properties.ZCTA5;
      aggregateZips(tracts, zips as unknown as FC<Record<string, unknown>>, cross as TractZips);
      useTool.getState().set({ zips });
      return true;
    })
    .catch(() => {
      zipsPending = null;
      return false;
    });
  return zipsPending;
}
