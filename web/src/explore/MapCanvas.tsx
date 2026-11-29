// The map: tracts, towns and counties coloured by the layer that is on, the boundary outlines, the picked area's
// outline, 3D buildings and the aerial photo. A click picks the tract and town there (actions.ts).
import { useEffect, useRef } from 'react';
import { Map as MLMap, setWorkerUrl, type ExpressionSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { tractPayoff, type CostLevel } from '../lib/adu';
import type { Adu } from '../lib/numbers';
import { PA_BBOX, type TractProps } from './geo';
import { TOWN_ONLY, drawLevel } from './levels';
import { METRICS, PAYS_CODE, areaColorExpr, areaGainExpr, colorExpr, fshare, yearColorExpr, type MetricId } from './metrics';
import { loadAreas, loadZips } from './areas';
import { mapRef, useTool } from './store';
import { mapPadding, pickSpot } from './actions';
import { aerialSource, watchAerial } from './aerial';
import { usePlacesLayer } from './placesLayer';
import { PlacesLegend } from './PlaceResults';
import { useBoundaryLayers } from './boundaryLayers';
import { usePaMask } from './paMask';
import { watchHover } from './hover';

setWorkerUrl(workerUrl);

const MOE_NONE: ExpressionSpecification = ['==', ['get', 'GEOID'], '__none__'];

/** A small repeating pattern drawn on a canvas, for fill-pattern. */
function pattern(draw: (c: CanvasRenderingContext2D) => void, size: number) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  draw(c);
  return { width: size, height: size, data: new Uint8Array(c.getImageData(0, 0, size, size).data.buffer) };
}

/**
 * Tract fill opacity: fades out between z12.5 and z14. On the Room map, measured tracts (the two cities) are drawn
 * solid and modelled tracts lighter.
 */
function tractOpacity(metric: MetricId): ExpressionSpecification {
  const at = (solid: number) => (metric === 'room' ? ['case', ['==', ['get', 'room_measured'], 1], solid, Math.round(solid * 0.5 * 100) / 100] : solid);
  return ['interpolate', ['linear'], ['zoom'], 7, at(0.62), 12.5, at(0.4), 14, 0] as unknown as ExpressionSpecification;
}

/** Pays off for each rolled-up area of these sources (towns, counties, zips), as feature-state. */
function setPays(map: MLMap, sources: ('towns' | 'counties' | 'zips')[], adu: Adu, costLevel: CostLevel, rate: number) {
  const st = useTool.getState();
  const fcs = { towns: st.towns, counties: st.counties, zips: st.zips };
  for (const src of sources) {
    if (!map.getSource(src)) continue;
    for (const f of fcs[src]?.features ?? []) {
      const p = f.properties as TractProps;
      if (!p.GEOID) continue;
      const pay = tractPayoff(p, adu, costLevel, rate);
      map.setFeatureState({ source: src, id: p.GEOID }, { pays: pay ? PAYS_CODE[pay.pays] : null });
    }
  }
}

/** Tracts, towns and counties, once loaded: above the basemap, under its labels. */
function addAreaLayers(map: MLMap) {
  const { tracts, towns, counties, metric, forecast, year, yearVar, fyear } = useTool.getState();
  if (!tracts || !towns || map.getSource('tracts')) return;
  const before = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
  map.addSource('tracts', { type: 'geojson', data: tracts as unknown as GeoJSON.FeatureCollection, promoteId: 'GEOID' });
  map.addSource('towns', { type: 'geojson', data: towns as unknown as GeoJSON.FeatureCollection, promoteId: 'GEOID' });
  map.addSource('pick', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  // Area fills fade out between z12.5 and z14.
  const fade = ['interpolate', ['linear'], ['zoom'], 7, 0.62, 12.5, 0.4, 14, 0] as unknown as ExpressionSpecification;
  map.addLayer({ id: 'tract-fill', type: 'fill', source: 'tracts', paint: { 'fill-color': colorExpr(metric), 'fill-opacity': tractOpacity(metric) } }, before);
  map.addLayer({ id: 'tract-line', type: 'line', source: 'tracts', minzoom: 9, paint: { 'line-color': '#ffffff', 'line-width': 0.5, 'line-opacity': 0.7 } }, before);
  // Margin of error: tracts whose change is inside it are hatched (People / Homes / Rent).
  map.addImage(
    'bh-moe',
    pattern((c) => {
      c.strokeStyle = 'rgba(71,85,105,0.75)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(0, 8);
      c.lineTo(8, 0);
      c.stroke();
    }, 8),
  );
  map.addLayer({ id: 'tract-moe', type: 'fill', source: 'tracts', maxzoom: 14, layout: { visibility: 'none' }, filter: MOE_NONE, paint: { 'fill-pattern': 'bh-moe', 'fill-opacity': 0.8 } }, before);
  // The tract layers by town and by county: the same colours, read from the rolled-up areas (aggregate.ts).
  map.addLayer({ id: 'town-metric-fill', type: 'fill', source: 'towns', layout: { visibility: 'none' }, paint: { 'fill-color': colorExpr(metric, undefined, 'town'), 'fill-opacity': tractOpacity(metric) } }, before);
  // Towns and counties: ADUs by 2031 per 1,000 people, under the forecast scenario.
  // By Year: towns coloured by the year on the time slider.
  map.addLayer({ id: 'town-year-fill', type: 'fill', source: 'towns', layout: { visibility: 'none' }, paint: { 'fill-color': yearColorExpr(yearVar, year), 'fill-opacity': fade } }, before);
  map.addLayer({ id: 'town-fill', type: 'fill', source: 'towns', layout: { visibility: 'none' }, paint: { 'fill-color': areaColorExpr(forecast, 'pop_2025', fshare(fyear)), 'fill-opacity': fade } }, before);
  if (counties) {
    map.addSource('counties', { type: 'geojson', data: counties as unknown as GeoJSON.FeatureCollection, promoteId: 'GEOID' });
    map.addLayer({ id: 'county-fill', type: 'fill', source: 'counties', layout: { visibility: 'none' }, paint: { 'fill-color': areaColorExpr(forecast, 'pop_2024', fshare(fyear)), 'fill-opacity': fade } }, before);
    map.addLayer({ id: 'county-metric-fill', type: 'fill', source: 'counties', layout: { visibility: 'none' }, paint: { 'fill-color': colorExpr(metric, undefined, 'county'), 'fill-opacity': tractOpacity(metric) } }, before);
    map.addLayer({ id: 'county-year-fill', type: 'fill', source: 'counties', layout: { visibility: 'none' }, paint: { 'fill-color': yearColorExpr(yearVar, year), 'fill-opacity': fade } }, before);
    map.addLayer({ id: 'county-line', type: 'line', source: 'counties', layout: { visibility: 'none' }, paint: { 'line-color': '#334155', 'line-width': 1, 'line-opacity': 0.6 } }, before);
  }
  map.addLayer({ id: 'town-line', type: 'line', source: 'towns', minzoom: 8, paint: { 'line-color': '#475569', 'line-width': 0.6, 'line-opacity': 0.45 } }, before);
  // The picked area's outline: above the labels and the 3D buildings.
  map.addLayer({ id: 'pick-glow', type: 'line', source: 'pick', paint: { 'line-color': '#4f918b', 'line-width': 8, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0.35, 15, 0.12], 'line-blur': 4 } });
  map.addLayer({ id: 'pick-line', type: 'line', source: 'pick', paint: { 'line-color': '#1f5e5a', 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 2.5, 15, 1.2] } });
}

export default function MapCanvas() {
  const el = useRef<HTMLDivElement>(null);
  const metric = useTool((s) => s.metric);
  const level = useTool((s) => s.level);
  const forecast = useTool((s) => s.forecast);
  const costLevel = useTool((s) => s.costLevel);
  const payRate = useTool((s) => s.payRate);
  const winVar = useTool((s) => s.winVar);
  const winW = useTool((s) => s.win);
  const forecastOn = useTool((s) => s.forecastOn);
  const zips = useTool((s) => s.zips);
  const billGain = useTool((s) => s.billGain);
  const year = useTool((s) => s.year);
  const yearVar = useTool((s) => s.yearVar);
  const status = useTool((s) => s.status);
  const areas = useTool((s) => s.areas);
  const view3d = useTool((s) => s.view3d);
  const adu = useTool((s) => s.adu);
  const aerial = useTool((s) => s.aerial);
  // Where to Build: municipalities coloured by status (placesLayer.ts).
  usePlacesLayer();
  // County, municipality, tract and ZIP code outlines (boundaryLayers.ts).
  useBoundaryLayers();
  // Pennsylvania only: everything outside the state covered (paMask.ts).
  usePaMask();

  useEffect(() => {
    const container = el.current;
    if (!container) return;
    const map = new MLMap({
      container,
      style: 'https://tiles.openfreemap.org/styles/positron',
      bounds: PA_BBOX,
      fitBoundsOptions: { padding: mapPadding(false) },
      // No attribution button on the map: one small "© OpenStreetMap" line in the corner (below).
      attributionControl: false,
      // Right-drag or ctrl-drag rotates and tilts. Two-finger drag tilts on touch screens.
      maxPitch: 60,
      dragRotate: true,
      pitchWithRotate: true,
      touchPitch: true,
    });
    mapRef.current = map;

    const { set } = useTool.getState();
    let alive = true;

    map.on('load', () => {
      try {
        if (!alive) return;
        map.addSource('aerial', aerialSource());
        const firstLabel = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
        // Aerial photo under the data layers and the labels, off until the Aerial button turns it on.
        map.addLayer({ id: 'aerial', type: 'raster', source: 'aerial', layout: { visibility: useTool.getState().aerial ? 'visible' : 'none' } }, firstLabel);
        watchAerial(map);
        // 3D buildings from the OpenFreeMap vector tiles. Shown in the 3D view.
        map.addLayer({
          id: 'buildings-3d',
          type: 'fill-extrusion',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 14,
          layout: { visibility: useTool.getState().view3d ? 'visible' : 'none' },
          paint: {
            'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 8], 0, '#e7e5e4', 40, '#d6d3d1', 120, '#7fb2ad'],
            'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, ['coalesce', ['get', 'render_height'], 8]],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': 0.85,
          },
        });
        addAreaLayers(map);
        set({ status: 'ready' });
      } catch {
        if (alive) set({ status: 'error' });
      }
    });

    // The zoom on the map element, for checks in a browser.
    map.on('moveend', () => (container.dataset.zoom = map.getZoom().toFixed(2)));

    map.on('pitchend', () => {
      const on = map.getPitch() > 8;
      if (on !== useTool.getState().view3d) set({ view3d: on });
    });

    // A click picks the tract and town there. The map stays where it is (search and the county table fly there).
    map.on('click', (e) => void pickSpot([e.lngLat.lng, e.lngLat.lat], undefined, { fly: false }));
    // The name and value under the mouse (hover.ts).
    const stopHover = watchHover(map);

    return () => {
      stopHover();
      alive = false;
      map.remove();
      mapRef.current = null;
      useTool.getState().set({ status: 'loading', spot: null });
    };
  }, []);

  // The tracts, towns and counties load with the map.
  useEffect(() => void loadAreas(), []);
  useEffect(() => {
    const map = mapRef.current;
    if (status === 'ready' && areas === 'ready' && map) addAreaLayers(map);
  }, [areas, status]);

  // By ZIP code: load the ZIP areas the first time (areas.ts), then add their fill under the other area fills.
  useEffect(() => {
    if (level === 'zip') void loadZips();
  }, [level]);
  useEffect(() => {
    const map = mapRef.current;
    if (status !== 'ready' || !zips || !map || map.getSource('zips')) return;
    map.addSource('zips', { type: 'geojson', data: zips as unknown as GeoJSON.FeatureCollection, promoteId: 'GEOID' });
    const st = useTool.getState();
    map.addLayer({ id: 'zip-metric-fill', type: 'fill', source: 'zips', layout: { visibility: 'none' }, paint: { 'fill-color': colorExpr(st.metric, { v: st.winVar, w: st.win }, 'zip'), 'fill-opacity': tractOpacity(st.metric) } }, map.getLayer('tract-fill') ? 'tract-fill' : undefined);
    setPays(map, ['zips'], st.adu, st.costLevel, st.payRate);
  }, [status, zips]);

  // The layer, the level it is drawn at (levels.ts) and the margin-of-error hatch (tracts only: it is not rolled up).
  useEffect(() => {
    const map = mapRef.current;
    if (status !== 'ready' || areas !== 'ready' || !map?.getLayer('tract-fill')) return;
    const layer = forecastOn ? 'forecast' : metric;
    const draw = drawLevel(layer, level);
    const tractLayer = !TOWN_ONLY.has(layer);
    const win = { v: winVar, w: winW };
    map.setPaintProperty('tract-fill', 'fill-color', colorExpr(metric, win));
    map.setPaintProperty('tract-fill', 'fill-opacity', tractOpacity(metric));
    for (const lv of ['town', 'county', 'zip'] as const) {
      const id = `${lv}-metric-fill`;
      if (!map.getLayer(id)) continue;
      map.setPaintProperty(id, 'fill-color', colorExpr(metric, win, lv));
      map.setPaintProperty(id, 'fill-opacity', tractOpacity(metric));
    }
    const show = (id: string, on: boolean) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    show('tract-fill', tractLayer && draw === 'tract');
    show('town-metric-fill', tractLayer && draw === 'town');
    show('county-metric-fill', tractLayer && draw === 'county');
    show('zip-metric-fill', tractLayer && draw === 'zip');
    show('town-year-fill', layer === 'yearly' && draw === 'town');
    show('county-year-fill', layer === 'yearly' && draw === 'county');
    show('town-fill', layer === 'forecast' && draw === 'town');
    show('county-fill', layer === 'forecast' && draw === 'county');
    show('county-line', draw === 'county');
    const moe = tractLayer ? METRICS[metric].moe : undefined;
    show('tract-moe', draw === 'tract' && !!moe);
    map.setFilter('tract-moe', moe ? (['==', ['get', moe], 1] as unknown as ExpressionSpecification) : MOE_NONE);
    // Room hatches most of the state (modelled outside the training range), so its hatch is fainter.
    map.setPaintProperty('tract-moe', 'fill-opacity', metric === 'room' ? 0.4 : 0.8);
  }, [metric, forecastOn, winVar, winW, level, status, areas, zips]);

  // ADUs by 2031 by town and county: the scenario, and the year while it plays (cheap, so it runs on every step).
  const fyear = useTool((s) => s.fyear);
  useEffect(() => {
    const map = mapRef.current;
    if (status !== 'ready' || areas !== 'ready' || !map?.getLayer('town-fill')) return;
    const k = fshare(fyear);
    map.setPaintProperty('town-fill', 'fill-color', billGain ? areaGainExpr('pop_2025') : areaColorExpr(forecast, 'pop_2025', k));
    if (map.getLayer('county-fill')) map.setPaintProperty('county-fill', 'fill-color', billGain ? areaGainExpr('pop_2024') : areaColorExpr(forecast, 'pop_2024', k));
  }, [forecast, billGain, fyear, status, areas]);

  // By Year: the fill follows the time slider (cheap, so no debounce: Play steps once a second).
  useEffect(() => {
    const map = mapRef.current;
    if (status !== 'ready' || areas !== 'ready' || !map?.getLayer('town-year-fill')) return;
    map.setPaintProperty('town-year-fill', 'fill-color', yearColorExpr(yearVar, year));
    if (map.getLayer('county-year-fill')) map.setPaintProperty('county-year-fill', 'fill-color', yearColorExpr(yearVar, year));
  }, [year, yearVar, status, areas]);

  // Pays off for every tract follows the ADU and payoff settings (debounced for the sliders).
  useEffect(() => {
    const map = mapRef.current;
    const tracts = useTool.getState().tracts;
    if (status !== 'ready' || areas !== 'ready' || !map || !tracts) return;
    const t = window.setTimeout(() => {
      for (const f of tracts.features) {
        const p = f.properties;
        const pay = tractPayoff(p, adu, costLevel, payRate);
        map.setFeatureState({ source: 'tracts', id: p.GEOID }, { pays: pay ? PAYS_CODE[pay.pays] : null });
      }
      // By town, county and ZIP code: the same test on the area's rents (weighted by people, aggregate.ts).
      setPays(map, ['towns', 'counties', 'zips'], adu, costLevel, payRate);
    }, 150);
    return () => window.clearTimeout(t);
  }, [adu, status, areas, costLevel, payRate, zips]);

  useEffect(() => {
    const map = mapRef.current;
    if (status === 'ready' && map?.getLayer('aerial')) map.setLayoutProperty('aerial', 'visibility', aerial ? 'visible' : 'none');
  }, [aerial, status]);

  useEffect(() => {
    const map = mapRef.current;
    if (status === 'ready' && map?.getLayer('buildings-3d')) map.setLayoutProperty('buildings-3d', 'visibility', view3d ? 'visible' : 'none');
  }, [view3d, status]);

  // MapLibre's own CSS makes its container `position: relative`, so the container fills a positioned wrapper.
  return (
    <div className="bh-map absolute inset-0">
      <div ref={el} className="h-full w-full" aria-label="Map of Pennsylvania. Click an area for its details." />
      {/* The OpenStreetMap credit the ODbL asks for: one small line in the bottom right corner of the open map. */}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" data-osm-credit className="absolute z-[5] rounded-tl bg-white/70 px-1 text-[10px] leading-3 text-slate-500 hover:text-slate-800" style={{ right: 'var(--credit-right, 0px)', bottom: 'var(--credit-bottom, 0px)' }}>
        © OpenStreetMap
      </a>
      <PlacesLegend />
    </div>
  );
}
