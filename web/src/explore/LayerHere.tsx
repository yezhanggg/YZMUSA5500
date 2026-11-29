// Explore, Details for a picked area: "This layer here". The value of the layer on the map for this tract, town or
// county, big with its legend colour, how it compares with Pennsylvania, and one plain takeaway. The numbers are
// gathered here from the loaded data (ranks over every tract, town or county in the browser). The words come from
// layerInsight.ts.
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { isNum } from '../lib/format';
import { payShare, tractPayoff, tractRoom } from '../lib/adu';
import { METRICS, YEAR_MAX, YEAR_MIN, yearValue } from './metrics';
import { readLayer, type Facts, type GrowthId, type LayerId } from './layerInsight';
import { LAYER_NAME, useActiveLayer } from './ExploreControls';
import { usePlaceRow } from './PlaceResults';
import { STATUS_NAME, countyStatus, peopleShares, placeAnswer, shownStatus, usePlaces } from './places';
import { drawLevel } from './levels';
import { useTool, type Spot } from './store';
import { redrawPick } from './actions';
import { NotLaw } from './ui/Answer';
import { findFeature, type CountyProps, type FC, type TownProps, type TractProps } from './geo';

const nums = (xs: unknown[]) => xs.filter(isNum);
const perK = (adus: unknown, pop: unknown) => (isNum(adus) && isNum(pop) && pop > 0 ? adus / (pop / 1000) : null);

/** Every tract's value of a tract layer, for the ranks. */
function tractValues(tracts: FC<TractProps> | null, layer: LayerId, prop: string): number[] {
  if (!tracts) return [];
  if (layer === 'room') return nums(tracts.features.map((f) => f.properties.room_mid));
  return nums(tracts.features.map((f) => f.properties[prop]));
}

/** The facts for one layer in the picked area. */
function useFacts(spot: Spot, layer: LayerId): { facts: Facts; where: string } {
  const tracts = useTool((s) => s.tracts);
  const towns = useTool((s) => s.towns);
  const counties = useTool((s) => s.counties);
  const level = useTool((s) => s.level);
  const forecast = useTool((s) => s.forecast);
  const winVar = useTool((s) => s.winVar);
  const win = useTool((s) => s.win);
  const year = useTool((s) => s.year);
  const yearVar = useTool((s) => s.yearVar);
  const rule = useTool((s) => s.rule);
  const adu = useTool((s) => s.adu);
  const costLevel = useTool((s) => s.costLevel);
  const payRate = useTool((s) => s.payRate);
  const places = usePlaces((s) => s.places);
  const placeRow = usePlaceRow(spot);
  const t = spot.tract;
  const county = useMemo(() => (counties as FC<CountyProps> | null)?.features.find((f) => f.properties.GEOID === t.GEOID.slice(0, 5))?.properties ?? null, [counties, t.GEOID]);
  const prop = layer === 'window' ? `${winVar}_${win}` : layer;
  // The level the layer is drawn at: a tract, or a town or county rolled up from its tracts (aggregate.ts).
  const draw = drawLevel(layer, level);
  const zips = useTool((s) => s.zips);
  const areaFeatures = (draw === 'county' ? counties : draw === 'zip' ? zips : towns) as FC<Record<string, unknown>> | null;
  // The statewide values only change with the layer and the data, not with the picked area.
  const all = useMemo(() => {
    if (layer === 'forecast')
      return draw === 'county'
        ? nums(((counties as FC<CountyProps> | null)?.features ?? []).map((f) => perK(f.properties[`adus_mid_${forecast}`], f.properties.pop_2024)))
        : nums(((towns as FC<TownProps> | null)?.features ?? []).map((f) => perK(f.properties[`adus_mid_${forecast}`], f.properties.pop_2025)));
    if (layer === 'yearly') return nums((areaFeatures?.features ?? []).map((f) => yearValue(f.properties, yearVar, year)));
    if (layer === 'legal' || layer === 'pays' || layer === 'group') return [];
    if (draw !== 'tract') return nums((areaFeatures?.features ?? []).map((f) => f.properties[layer === 'room' ? 'room_share' : prop]));
    return tractValues(tracts, layer, prop);
  }, [layer, prop, draw, forecast, tracts, areaFeatures, year, yearVar]);
  const groupCounts = useMemo(() => {
    const m = new Map<string, number>();
    const list = (draw === 'tract' ? tracts : areaFeatures)?.features ?? [];
    for (const f of list) {
      const g = (f.properties as Record<string, unknown>).trend_group as string | null | undefined;
      if (g) m.set(g, (m.get(g) ?? 0) + 1);
    }
    return { m, total: list.length };
  }, [tracts, areaFeatures, draw]);
  const yesShare = useMemo(() => (layer === 'pays' && tracts ? payShare(tracts.features.map((f) => f.properties), adu, costLevel, payRate).yes : null), [layer, tracts, adu, costLevel, payRate]);

  const townName = (spot.town.NAMELSAD as string | undefined) ?? null;
  const countyName = t.county ? `${t.county} County` : county?.NAME ? `${county.NAME} County` : 'this county';
  // The area the layer is about, and its numbers: the tract, or the town or county rolled up from its tracts.
  const kind = draw;
  const zip = draw === 'zip' && zips ? (findFeature(zips, spot.pt)?.properties ?? null) : null;
  const area: Record<string, unknown> = draw === 'tract' ? t : draw === 'town' ? spot.town : draw === 'zip' ? (zip ?? {}) : ((county as Record<string, unknown> | null) ?? {});
  const here = draw === 'tract' ? 'this tract' : draw === 'town' ? (townName ?? 'this town') : draw === 'zip' ? (zip ? `ZIP code ${zip.ZCTA5}` : 'this ZIP code') : countyName;
  switch (layer) {
    case 'legal': {
      if (draw === 'county') {
        const status = countyStatus(places, rule).get(String(county?.NAME ?? t.county)) ?? 'unknown';
        return { where: countyName, facts: { layer, status, title: STATUS_NAME[status], peopleShare: peopleShares(places, rule)?.[status] ?? null, bill: rule === 'hb2186', county: true } };
      }
      const status = shownStatus(placeRow, rule);
      return { where: townName ?? 'this town', facts: { layer, status, title: placeAnswer(placeRow, rule).title, peopleShare: peopleShares(places, rule)?.[status] ?? null, bill: rule === 'hb2186' } };
    }
    case 'forecast': {
      const byCounty = draw === 'county';
      const adus = byCounty ? county?.[`adus_mid_${forecast}`] : spot.town[`adus_mid_${forecast}`];
      const pop = byCounty ? county?.pop_2024 : spot.town.pop_2025;
      return { where: byCounty ? countyName : (townName ?? 'this town'), facts: { layer, kind: byCounty ? 'county' : 'town', perK: perK(adus, pop), adus: isNum(adus) ? adus : null, scenario: forecast, all } };
    }
    case 'group': {
      const g = (area.trend_group as string | null | undefined) ?? null;
      return { where: here, facts: { layer, group: g, count: g ? (groupCounts.m.get(g) ?? 0) : 0, total: groupCounts.total, kind } };
    }
    case 'pays': {
      const p = tractPayoff(area as TractProps, adu, costLevel, payRate);
      return { where: here, facts: { layer, pays: p?.pays ?? null, gap: p?.gap ?? null, yesShare, kind } };
    }
    case 'room': {
      if (draw !== 'tract') return { where: here, facts: { layer, mid: isNum(area.room_mid) ? area.room_mid : null, lots: isNum(area.lots_est) ? area.lots_est : null, measured: area.room_measured === 1, outside: false, all, kind } };
      const r = tractRoom(t);
      return { where: 'this tract', facts: { layer, mid: r?.mid ?? null, lots: r?.lots ?? null, measured: !!r?.measured, outside: !!r?.outside, all } };
    }
    case 'yearly':
      return { where: draw === 'county' ? countyName : (townName ?? 'this town'), facts: { layer, v: yearVar, year, value: yearValue(draw === 'county' ? area : spot.town, yearVar, year), all } };
    case 'window':
      return { where: here, facts: { layer, v: winVar, w: win, value: isNum(area[prop]) ? (area[prop] as number) : null, all, kind } };
    default: {
      const moe = METRICS[layer].moe;
      return { where: here, facts: { layer: layer as GrowthId, value: isNum(area[layer]) ? (area[layer] as number) : null, moe: !!moe && area[moe] === 1, all, kind } };
    }
  }
}

/** The takeaway in one short sentence: what it means for a unit (the part after ", so"), else as written. */
function short(t: string): string {
  const i = t.indexOf(', so ');
  if (i < 0) return t;
  const rest = t.slice(i + 5);
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

const Chip = ({ color, hatch }: { color: string; hatch?: boolean }) => (
  <span aria-hidden className="h-4 w-4 shrink-0 rounded-[4px] ring-1 ring-black/10" style={{ background: hatch ? `repeating-linear-gradient(135deg, ${color} 0 2px, #fff 2px 4px)` : color }} />
);

/** "This layer here": value, insight, takeaway. Follows the layer on the map. */
export default function LayerHere({ spot }: { spot: Spot }) {
  const layer = useActiveLayer();
  const level = useTool((s) => s.level);
  const { facts, where } = useFacts(spot, layer);
  // The outline on the map follows the layer: the tract, the town or the county.
  useEffect(() => redrawPick(), [layer, level, spot]);
  const r = readLayer(facts);
  return (
    <section aria-label="This layer here" data-layer-here={layer} className="overflow-hidden rounded-3xl bg-white/75 ring-1 ring-white/80">
      <div className="px-4 pb-3 pt-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption">
          <span className="min-w-0 truncate font-semibold text-slate-500">
            {LAYER_NAME[layer]}, {where}
          </span>
          {r.estimate && <span className="rounded-full bg-violet-50 px-1.5 py-px text-[11px] font-semibold text-violet-700 ring-1 ring-violet-200">Estimate</span>}
          {r.notLaw && <NotLaw />}
        </div>
        <div className="mt-1.5 flex items-center gap-2.5" aria-live="polite">
          <Chip color={r.color} hatch={r.hatch} />
          <span className="font-display text-display font-bold leading-tight text-slate-900 tnum" data-layer-value>
            {r.value}
          </span>
        </div>
        <p className="mt-0.5 text-small text-slate-600">{r.unit}</p>
        {layer === 'yearly' && <YearSpark spot={spot} />}
        {r.insight[0] && (
          <p className="mt-2 text-small text-slate-700" data-insight>
            {r.insight[0]}
          </p>
        )}
        <p className="mt-2 flex items-start gap-2 text-small text-slate-800" data-takeaway>
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-hidden />
          <span>{short(r.takeaway)}</span>
        </p>
      </div>
    </section>
  );
}

/** Towns by Year: the town's line from 2010 to 2025, with the slider's year marked. Click a year to jump there. */
function YearSpark({ spot }: { spot: Spot }) {
  const yearVar = useTool((s) => s.yearVar);
  const year = useTool((s) => s.year);
  const set = useTool((s) => s.set);
  // The drawing is as wide as the panel, so the line runs from the 2010 label to the 2025 label.
  const [box, setBox] = useState<HTMLElement | null>(null);
  const [W, setW] = useState(260);
  useLayoutEffect(() => {
    if (!box) return;
    const ro = new ResizeObserver(() => box.clientWidth && setW(box.clientWidth));
    ro.observe(box);
    return () => ro.disconnect();
  }, [box]);
  const years = Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, i) => YEAR_MIN + i);
  const vals = years.map((y) => yearValue(spot.town, yearVar, y));
  const ok = vals.filter((v): v is number => v != null);
  if (ok.length < 2) return null;
  const H = 64, P = 6;
  const lo = Math.min(0, ...ok), hi = Math.max(0, ...ok);
  const x = (i: number) => P + (i / (years.length - 1)) * (W - 2 * P);
  const y = (v: number) => H - P - ((v - lo) / (hi - lo || 1)) * (H - 2 * P);
  const pts = vals.map((v, i) => (v == null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`)).filter(Boolean).join(' ');
  const i = years.indexOf(year);
  const cur = vals[i];
  return (
    <figure ref={setBox} className="mt-2" aria-label={`${yearVar === 'pop' ? 'Change in people' : 'New homes per 1,000 people'}, ${YEAR_MIN} to ${YEAR_MAX}`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-16 w-full" role="img">
        <line x1={P} x2={W - P} y1={y(0)} y2={y(0)} stroke="#cbd5e1" strokeDasharray="2 2" />
        {yearVar === 'permits'
          ? vals.map((v, k) => v != null && <rect key={k} x={x(k) - 5} width={10} y={y(v)} height={Math.max(0.5, y(0) - y(v))} fill={k === i ? '#6d28d9' : '#a7c7c3'} onClick={() => set({ year: years[k] })} className="cursor-pointer"><title>{`${years[k]}: ${v.toFixed(1)}`}</title></rect>)
          : <polyline points={pts} fill="none" stroke="#2f746f" strokeWidth={2} />}
        {yearVar === 'pop' && years.map((yy, k) => vals[k] != null && <circle key={yy} cx={x(k)} cy={y(vals[k] as number)} r={k === i ? 4 : 6} fill={k === i ? '#6d28d9' : 'transparent'} onClick={() => set({ year: yy })} className="cursor-pointer"><title>{`${yy}: ${(vals[k] as number).toFixed(1)}%`}</title></circle>)}
      </svg>
      <figcaption className="flex justify-between text-caption text-slate-500 tnum">
        <span>{YEAR_MIN}</span>
        <span className="font-semibold text-violet-800">{year}{cur != null ? `: ${yearVar === 'pop' ? `${cur > 0 ? '+' : ''}${cur.toFixed(1)}%` : cur.toFixed(1)}` : ''}</span>
        <span>{YEAR_MAX}</span>
      </figcaption>
    </figure>
  );
}
