// Boundary outlines on the map: counties, municipalities (townships, boroughs, cities), census tracts and ZIP codes
// (2020 Census ZCTAs). One at a time: switching one on switches the others off. The one that is on also sets the level
// the data layer is drawn at (levelOf). The choice is remembered per viewer in localStorage. Tracts by default.
import { create } from 'zustand';
import { useTool } from './store';
import type { MapLevel } from './metrics';

export type BoundaryId = 'county' | 'town' | 'tract' | 'zip';
export type Boundaries = Record<BoundaryId, boolean>;

export const BOUNDARY_IDS: BoundaryId[] = ['county', 'town', 'tract', 'zip'];
/** One boundary at a time. The map starts by census tract, on Pays Off (the main result). */
export const DEFAULT_BOUNDARIES: Boundaries = { county: false, town: false, tract: true, zip: false };
export const BOUNDARY_KEY = 'm5500.boundaries';

export const BOUNDARY_LABEL: Record<BoundaryId, string> = { county: 'County', town: 'Township or City', tract: 'Census Tract', zip: 'ZIP Code' };
export const BOUNDARY_HINT: Record<BoundaryId, string> = {
  county: 'The 67 county lines.',
  town: 'Pennsylvania municipalities: cities, boroughs and townships. Each one sets its own zoning. Their names show when you zoom in.',
  tract: '2020 census tracts. Their names show when you zoom in.',
  zip: 'ZIP Code Tabulation Areas from the 2020 Census. The Census Bureau draws them to match ZIP codes, but they are not the exact postal areas.',
};

/** Read a saved choice. Anything missing or broken falls back to the default. */
export function parseBoundaries(raw: string | null): Boundaries {
  if (!raw) return { ...DEFAULT_BOUNDARIES };
  try {
    const v = JSON.parse(raw) as Partial<Record<BoundaryId, unknown>>;
    const out = { ...DEFAULT_BOUNDARIES };
    if (v && typeof v === 'object') for (const id of BOUNDARY_IDS) if (typeof v[id] === 'boolean') out[id] = v[id] as boolean;
    // A choice saved when several could be on: keep the finest one.
    const keep = (['tract', 'zip', 'town', 'county'] as BoundaryId[]).find((id) => out[id]);
    for (const id of BOUNDARY_IDS) out[id] = id === keep;
    return out;
  } catch {
    return { ...DEFAULT_BOUNDARIES };
  }
}

function saved(): Boundaries {
  try {
    return parseBoundaries(window.localStorage.getItem(BOUNDARY_KEY));
  } catch {
    return { ...DEFAULT_BOUNDARIES };
  }
}

interface BoundaryState {
  on: Boundaries;
  toggle: (id: BoundaryId) => void;
  setOn: (id: BoundaryId, v: boolean) => void;
}

export const useBoundaries = create<BoundaryState>((set, get) => ({
  on: typeof window === 'undefined' ? { ...DEFAULT_BOUNDARIES } : saved(),
  toggle: (id) => get().setOn(id, !get().on[id]),
  setOn: (id, v) => {
    // One at a time: switching one on switches the others off.
    const on = v ? (Object.fromEntries(BOUNDARY_IDS.map((b) => [b, b === id])) as Boundaries) : { ...get().on, [id]: false };
    set({ on });
    try {
      window.localStorage.setItem(BOUNDARY_KEY, JSON.stringify(on));
    } catch {
      /* storage blocked: the choice lasts for this visit only */
    }
  },
}));

// ------------------------------------------------------------------ the map level follows the boundaries
/** The level the data layer is drawn at: the boundary that is on. With none on, by tract (the finest data). */
export function levelOf(on: Boundaries): MapLevel {
  return (['tract', 'zip', 'town', 'county'] as const).find((id) => on[id]) ?? 'tract';
}

// Keep the store's level in step with the switches: now, and on every change.
useTool.getState().set({ level: levelOf(useBoundaries.getState().on) });
useBoundaries.subscribe((s) => {
  const level = levelOf(s.on);
  if (useTool.getState().level !== level) useTool.getState().set({ level });
});

/** Show the data by this level (the county table, Ask): its boundary goes on, the others off. */
export function setLevel(level: MapLevel) {
  useBoundaries.getState().setOn(level, true);
}
