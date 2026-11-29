// Which layer is on, and at which level the map draws it. The level follows the Boundaries card: the one boundary that
// is switched on (county, municipality, census tract or ZIP code). Some layers only exist for towns: Where to Build
// (each town sets its own rule), Towns by Year and ADUs by 2031. Asked for by tract or ZIP code, they are drawn by town.
import type { LayerId } from './layerInsight';
import type { MapLevel, MetricId } from './metrics';

export const activeLayer = (s: { forecastOn: boolean; metric: MetricId }): LayerId => (s.forecastOn ? 'forecast' : s.metric);

/** Layers with no tract figures: by tract or ZIP code they are drawn by town. */
export const TOWN_ONLY = new Set<LayerId>(['legal', 'yearly', 'forecast']);

/** The level the map draws a layer at. */
export function drawLevel(layer: LayerId, level: MapLevel): MapLevel {
  if ((level === 'tract' || level === 'zip') && TOWN_ONLY.has(layer)) return 'town';
  return level;
}

/** The same, straight from the store's state. */
export const drawOf = (s: { forecastOn: boolean; metric: MetricId; level: MapLevel }) => drawLevel(activeLayer(s), s.level);
