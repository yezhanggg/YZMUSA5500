// Ask in the page: the data the tools read (the loaded map files), the map moves set_map makes, and the context sent
// with each question (what is on screen).
import { loadAreas } from '../explore/areas';
import { mapRef, useTool } from '../explore/store';
import { pickSpot, mapPadding, reduced } from '../explore/actions';
import { PA_BBOX, bboxOf } from '../explore/geo';
import { loadPlaces, usePlaces } from '../explore/places';
import { DATA } from '../lib/data';
import { BED_LABEL, BED_SIZE, COST_PSF, SIZE_MAX, SIZE_MIN, type Bed } from '../lib/numbers';
import type { CostLevel } from '../lib/adu';
import type { Forecast, MetricId } from '../explore/metrics';
import { setLevel } from '../explore/boundaries';
import { activeLayer, drawLevel, drawOf } from '../explore/levels';
import type { AgentContext } from './schema';
import { findPlace, insidePoint, runTool, type AskData } from './tools';

let tractTowns: Promise<AskData['tractTowns']> | null = null;
const loadTractTowns = () =>
  (tractTowns ??= fetch(`${DATA}tract_towns.json`)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => {
      tractTowns = null;
      return null;
    }));

async function data(): Promise<AskData> {
  const [ok, , tt] = await Promise.all([loadAreas(), loadPlaces(), loadTractTowns()]);
  const s = useTool.getState();
  if (!ok || !s.tracts || !s.towns || !s.counties) throw new Error('the map data did not load');
  return {
    tracts: s.tracts,
    towns: s.towns,
    counties: s.counties,
    places: usePlaces.getState().places,
    tractTowns: tt,
    adu: s.adu,
    costLevel: s.costLevel,
    rate: s.payRate,
    rule: s.rule,
    picked: s.spot ? { tract: s.spot.tract.GEOID ?? null, town: (s.spot.town.GEOID as string | undefined) ?? null } : null,
  };
}

const LAYERS: (MetricId | 'forecast')[] = ['pays', 'legal', 'room', 'jobs_after', 'jobs_shift', 'pop_after', 'units_after', 'rent_after', 'yearly', 'forecast'];
const LAYER_WORDS: Record<string, string> = {
  legal: 'ADU Rules',
  room: 'Lots with Room',
  pays: 'Pays Off',
  jobs_after: 'Jobs',
  jobs_shift: 'Job Growth Shift',
  pop_after: 'People',
  units_after: 'Homes',
  rent_after: 'Rent',
  group: 'Trend Groups',
  yearly: 'Towns by Year',
  window: 'Tracts Over Time',
  forecast: 'ADUs by 2031',
};

async function setMap(input: Record<string, unknown>): Promise<string> {
  const st = useTool.getState();
  const map = mapRef.current;
  switch (input.action) {
    case 'fly_to_place': {
      const place = typeof input.place === 'string' ? input.place : '';
      if (!map) return 'The map is not ready yet.';
      if (/^\s*(pa|penna|pennsylvania|the state|whole state)\s*$/i.test(place)) {
        map.fitBounds(PA_BBOX, { padding: mapPadding(false), duration: reduced() ? 0 : 1400 });
        return 'The map shows the whole state.';
      }
      const p = findPlace(await data(), place);
      if (p.kind === 'ambiguous') return `That name is shared: ${p.options.join('; ')}. Ask which one.`;
      if (p.kind === 'none') return p.text;
      if (p.kind === 'county') {
        map.fitBounds(bboxOf(p.f.geometry), { padding: mapPadding(false), duration: reduced() ? 0 : 1400 });
        return `The map shows ${p.f.properties.NAME} County. Click a spot in it for its numbers.`;
      }
      const name = p.kind === 'town' ? String(p.f.properties.NAMELSAD ?? p.f.properties.NAME) : `${p.f.properties.NAMELSAD}, ${p.f.properties.county} County`;
      await pickSpot(insidePoint(p.f, bboxOf(p.f.geometry)), name);
      return `The map is at ${name}, and it is picked. Details shows its numbers.`;
    }
    case 'show_layer': {
      const layer = String(input.layer);
      if (!LAYERS.includes(layer as MetricId)) return `No layer called ${layer}.`;
      if (layer === 'forecast') {
        const level = input.level === 'county' ? 'county' : 'town';
        const forecast = (['current', 'hb2186', 'sb1346'] as Forecast[]).includes(input.forecast as Forecast) ? (input.forecast as Forecast) : st.forecast;
        st.set({ forecastOn: true, forecast, billGain: false });
        setLevel(level);
        return `The map shows ADUs by 2031 by ${level}, under ${forecast === 'current' ? "today's rules" : forecast.toUpperCase().replace('HB', 'HB ').replace('SB', 'SB ')}.`;
      }
      st.set({ metric: layer as MetricId, forecastOn: false });
      if (input.level === 'town' || input.level === 'county' || input.level === 'tract' || input.level === 'zip') setLevel(input.level);
      return `The map shows ${LAYER_WORDS[layer]} by ${drawLevel(layer as MetricId, useTool.getState().level)}.`;
    }
    case 'set_rule': {
      const rule = input.rule === 'hb2186' ? 'hb2186' : 'current';
      st.set({ rule });
      return rule === 'hb2186' ? 'The map shows the rules under HB 2186, a bill that is not law.' : "The map shows today's rules.";
    }
    case 'set_adu': {
      const bed = ([0, 1, 2, 3] as number[]).includes(Number(input.bedrooms)) && input.bedrooms !== undefined ? (Number(input.bedrooms) as Bed) : st.adu.bed;
      const raw = typeof input.size_sqft === 'number' ? input.size_sqft : input.bedrooms !== undefined ? BED_SIZE[bed] : st.adu.size;
      const size = Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(raw / 50) * 50));
      st.setAdu({ bed, size });
      return `The ADU on the map is now ${BED_LABEL[bed]}, ${size} sq ft.`;
    }
    case 'set_cost': {
      const level = (['low', 'mid', 'high'] as CostLevel[]).includes(input.cost_level as CostLevel) ? (input.cost_level as CostLevel) : st.costLevel;
      const rate = typeof input.rate === 'number' && input.rate > 0 && input.rate < 0.2 ? input.rate : st.payRate;
      st.set({ costLevel: level, payRate: rate });
      return `Build cost is now ${level} ($${COST_PSF[level]} per sq ft) and the loan rate ${(rate * 100).toFixed(2)}%.`;
    }
    default:
      return 'No such map action.';
  }
}

export const runAskTool = (name: string, input: Record<string, unknown>) => runTool(name, input, data, { setMap });

/** What is on screen, sent with every question. */
export function askContext(): AgentContext {
  const s = useTool.getState();
  const map = mapRef.current;
  const spot = s.spot;
  return {
    picked: spot
      ? { tract: spot.tract.GEOID ?? null, tract_name: spot.tract.NAMELSAD ?? null, county: spot.tract.county ?? null, town: (spot.town.NAMELSAD as string | undefined) ?? null, town_geoid: (spot.town.GEOID as string | undefined) ?? null, label: spot.label }
      : null,
    layer: `${LAYER_WORDS[activeLayer(s)] ?? activeLayer(s)} by ${drawOf(s)}`,
    level: drawOf(s),
    forecast: s.forecast,
    rule: s.rule,
    adu: { bedrooms: s.adu.bed, size_sqft: s.adu.size, stories: s.adu.stories },
    cost_level: s.costLevel,
    rate: s.payRate,
    map: map ? { center: [map.getCenter().lng, map.getCenter().lat], zoom: Math.round(map.getZoom() * 10) / 10 } : null,
  };
}
