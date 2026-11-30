// Explore: the small label under the mouse. The area's name and the value of the layer that is on, so you can read
// the map without clicking. It reads the loaded areas in the store (the same numbers as Details). One element follows
// the pointer: its text changes only when the area or the value changes, and it fades in and out (no popping).
import type { Map as MLMap } from 'maplibre-gl';
import { tractPayoff, tractRoom } from '../lib/adu';
import { findFeature, type CountyProps, type FC, type LngLat, type TownProps, type TractProps, type ZipProps } from './geo';
import { FORECAST_LABEL, FYEAR_MAX, WINDOW_LABEL, WINDOW_VAR_LABEL, midBy, yearValue } from './metrics';
import { STATUS_NAME, countyStatus, shownStatus, usePlaces } from './places';
import { activeLayer, drawLevel } from './levels';
import type { MapLevel } from './metrics';
import { useTool } from './store';

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const signed = (v: number, d = 1) => `${v > 0 ? '+' : v < 0 ? '-' : ''}${Math.abs(v).toFixed(d)}`;
const usd = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`;
const count = (v: number) => Math.round(v).toLocaleString('en-US');
/** Small counts keep one decimal (0.4 ADUs, not 0). */
const few = (v: number) => (Math.abs(v) < 10 ? v.toFixed(1) : count(v));
const perK = (adus: unknown, pop: unknown) => (isNum(adus) && isNum(pop) && pop > 0 ? adus / (pop / 1000) : null);

function gainText(p: Record<string, unknown>, pop: unknown): string {
  const a = p.adus_mid_current;
  const b = p.adus_mid_hb2186;
  if (!isNum(a) || !isNum(b)) return 'No data';
  const k = perK(b - a, pop);
  return `+${few(b - a)} ADUs (${few(a)} today to ${few(b)})${k != null ? `, ${k.toFixed(k < 1 ? 2 : 1)} per 1,000` : ''}`;
}

export interface HoverText {
  title: string;
  sub?: string;
  value: string;
}

/** The value of a tract layer for one area (a tract, or a town or county rolled up from its tracts). */
function metricValue(p: Record<string, unknown>, draw: MapLevel): string | null {
  const s = useTool.getState();
  const pct = (v: unknown, unit = '% a year') => (isNum(v) ? `${signed(v)}${unit}` : 'No data');
  const moe = (flag: unknown) => (flag === 1 ? ' (inside margin of error)' : '');
  switch (s.metric) {
    case 'jobs_after':
      return `Jobs ${pct(p.jobs_after, '%')} since 2019`;
    case 'jobs_shift':
      return `Job growth ${pct(p.jobs_shift, ' pts a year')} after 2019`;
    case 'pop_after':
      return `People ${pct(p.pop_after)}${moe(p.pop_after_moe)}`;
    case 'units_after':
      return `Homes ${pct(p.units_after)}${moe(p.units_after_moe)}`;
    case 'rent_after':
      return `Rent ${pct(p.rent_after)}${moe(p.rent_after_moe)}`;
    case 'group':
      return (p.trend_group as string | null) ?? 'Not enough data';
    case 'window': {
      const v = p[`${s.winVar}_${s.win}`];
      return `${WINDOW_VAR_LABEL[s.winVar]}, ${WINDOW_LABEL[s.win]}: ${isNum(v) ? (s.winVar === 'rent' ? usd(v) : count(v)) : 'No data'}`;
    }
    case 'room': {
      if (draw !== 'tract') return isNum(p.room_mid) ? `${count(p.room_mid)} lots with room${isNum(p.room_share) ? ` (${Math.round(p.room_share)}% of lots)` : ''}` : 'No data';
      const r = tractRoom(p as TractProps);
      return r ? `${count(r.mid)} lots with room (${count(r.low)} to ${count(r.high)})${r.measured ? ', measured' : ', modelled'}` : 'No data';
    }
    case 'pays': {
      const pay = tractPayoff(p as TractProps, s.adu, s.costLevel, s.payRate);
      if (!pay) return 'No data';
      const word = pay.pays === 'yes' ? 'Pays off' : pay.pays === 'maybe' ? 'Close' : 'Does not pay off';
      return `${word}: ${pay.gap >= 0 ? '+' : '-'}${usd(Math.abs(pay.gap))} a month${draw !== 'tract' ? ' (average rent)' : ''}`;
    }
    default:
      return null;
  }
}

/** The label for the spot under the mouse, or null off the state. */
export function hoverText(pt: LngLat): HoverText | null {
  const s = useTool.getState();
  const { tracts, towns, counties, forecast } = s;
  if (!tracts || !towns) return null;
  const layer = activeLayer(s);
  const draw = drawLevel(layer, s.level);
  if (draw === 'county') {
    const c = counties ? findFeature(counties as FC<CountyProps>, pt) : undefined;
    if (!c) return null;
    const p = c.properties;
    const title = `${p.NAME} County`;
    if (layer === 'forecast') {
      const y = Math.floor(s.fyear + 1e-6);
      const raw = p[`adus_mid_${forecast}`];
      const mid = isNum(raw) ? midBy(p, forecast, s.fyear) : raw;
      const k = perK(mid, p.pop_2024);
      if (s.billGain) return { title, sub: 'What HB 2186 adds by 2031 (not law)', value: gainText(p, p.pop_2024) };
      return { title, sub: `ADUs by ${y}, ${FORECAST_LABEL[forecast]}`, value: isNum(mid) ? `${count(mid)} ADUs (${k?.toFixed(k < 1 ? 2 : 1)} per 1,000 people)` : 'No data' };
    }
    if (layer === 'legal') {
      const st = countyStatus(usePlaces.getState().places, s.rule).get(String(p.NAME));
      return { title, sub: 'Most people live under', value: st ? STATUS_NAME[st] + (s.rule === 'hb2186' ? ' (state bill, not law)' : '') : 'Not checked yet' };
    }
    if (layer === 'yearly') {
      const v = yearValue(p, s.yearVar, s.year);
      if (v == null) return { title, value: 'No data' };
      return { title, value: s.yearVar === 'pop' ? `People ${signed(v)}% from 2010 to ${s.year}` : `${v.toFixed(1)} new homes per 1,000 people in ${s.year}` };
    }
    return { title, sub: 'All its tracts', value: metricValue(p, draw) ?? 'No data' };
  }
  if (draw === 'zip') {
    const z = s.zips ? findFeature(s.zips as FC<ZipProps>, pt) : undefined;
    if (!z) return null;
    return { title: `ZIP code ${z.properties.ZCTA5}`, sub: 'All its tracts', value: metricValue(z.properties, draw) ?? 'No data' };
  }
  const town = findFeature(towns as FC<TownProps>, pt);
  if (draw === 'town') {
    if (!town) return null;
    const p = town.properties;
    const title = (p.NAMELSAD as string) ?? 'Town';
    const sub = p.county ? `${p.county} County` : undefined;
    if (layer === 'forecast') {
      if (s.billGain) return { title, sub: 'What HB 2186 adds by 2031 (not law)', value: gainText(p, p.pop_2025) };
      const raw = p[`adus_mid_${forecast}`];
      const lo = p[`adus_low_${forecast}`];
      const hi = p[`adus_high_${forecast}`];
      if (s.fyear < FYEAR_MAX - 0.01) {
        const mid = isNum(raw) ? midBy(p, forecast, s.fyear) : null;
        const k = perK(mid, p.pop_2025);
        return { title, sub, value: mid != null ? `${few(mid)} ADUs by ${Math.floor(s.fyear + 1e-6)}, ${k?.toFixed(k < 1 ? 2 : 1)} per 1,000` : 'No data' };
      }
      const k = perK(raw, p.pop_2025);
      return { title, sub, value: isNum(raw) ? `${few(raw)} ADUs by 2031 (${isNum(lo) ? few(lo) : '?'} to ${isNum(hi) ? few(hi) : '?'}), ${k?.toFixed(k < 1 ? 2 : 1)} per 1,000` : 'No data' };
    }
    if (layer === 'yearly') {
      const v = yearValue(p, s.yearVar, s.year);
      if (v == null) return { title, sub, value: 'No data' };
      return { title, sub, value: s.yearVar === 'pop' ? `People ${signed(v)}% from 2010 to ${s.year}` : `${v.toFixed(1)} new homes per 1,000 people in ${s.year}` };
    }
    if (layer === 'legal') {
      const row = p.GEOID ? usePlaces.getState().places?.byGeoid.get(p.GEOID as string) : undefined;
      return { title, sub, value: STATUS_NAME[shownStatus(row, s.rule)] + (s.rule === 'hb2186' ? ' (state bill, not law)' : '') };
    }
    return { title, sub, value: metricValue(p, draw) ?? 'No data' };
  }
  const tract = findFeature(tracts as FC<TractProps>, pt);
  if (!tract) return null;
  const t = tract.properties;
  const title = (t.NAMELSAD as string) ?? 'Tract';
  const sub = [town?.properties.NAMELSAD, t.county ? `${t.county} County` : null].filter(Boolean).join(', ') || undefined;
  const value = metricValue(t, 'tract');
  return value ? { title, sub, value } : null;
}

/** The panels that float over the map: the controls, Details and the bottom sheet. */
const PANELS = 'aside[aria-label="Map controls"], aside[aria-label="Details"], section[aria-label="Details sheet"]';

/** The open part of the map around a point (in map pixels): from the panel on its left, to the panel on its right,
 *  down to the sheet below it. */
function openArea(box: HTMLElement, px: number, py: number) {
  const b = box.getBoundingClientRect();
  let left = 0;
  let right = box.clientWidth;
  let bottom = box.clientHeight;
  for (const el of document.querySelectorAll<HTMLElement>(PANELS)) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const l = r.left - b.left;
    const rr = r.right - b.left;
    const t = r.top - b.top;
    const bb = r.bottom - b.top;
    if (t > py && l < px && rr > px) bottom = Math.min(bottom, t);
    else if (py < t || py > bb) continue;
    else if (rr <= px) left = Math.max(left, rr);
    else if (l >= px) right = Math.min(right, l);
  }
  return { left, right, bottom };
}

/** Show the label under the mouse on a mouse (not touch) screen. Returns a cleanup function. */
export function watchHover(map: MLMap): () => void {
  const fine = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;
  if (!fine) return () => undefined;
  const box = map.getContainer();
  const tip = document.createElement('div');
  tip.className = 'bh-tip';
  tip.setAttribute('aria-hidden', 'true');
  const title = document.createElement('div');
  title.className = 'bh-tip-title';
  const sub = document.createElement('div');
  sub.className = 'bh-tip-sub';
  const value = document.createElement('div');
  value.className = 'bh-tip-value';
  tip.append(title, sub, value);
  box.append(tip);

  let frame = 0;
  let last: { x: number; y: number; lng: number; lat: number } | null = null;
  let shownKey = '';
  let dragging = false;
  const hide = () => {
    tip.classList.remove('on');
    shownKey = '';
    map.getCanvas().style.cursor = '';
  };
  const draw = () => {
    frame = 0;
    if (!last || dragging) return hide();
    const h = useTool.getState().areas === 'ready' ? hoverText([last.lng, last.lat]) : null;
    if (!h) return hide();
    const key = `${h.title}|${h.sub ?? ''}|${h.value}`;
    if (key !== shownKey) {
      title.textContent = h.title;
      sub.textContent = h.sub ?? '';
      sub.style.display = h.sub ? '' : 'none';
      value.textContent = h.value;
      shownKey = key;
    }
    // Right of and below the pointer, flipped to the other side near the edge of the open map: the map's edge, or a
    // panel floating over it (so the label never covers Details or the controls).
    const { left: L, right: R, bottom: B } = openArea(box, last.x, last.y);
    const w = tip.offsetWidth;
    const th = tip.offsetHeight;
    const x = last.x + 16 + w > R - 8 ? last.x - 16 - w : last.x + 16;
    const y = last.y + 18 + th > B - 8 ? last.y - 14 - th : last.y + 18;
    // Coming in from hidden, it appears in place (no slide from where it was last).
    tip.style.transition = tip.classList.contains('on') ? '' : 'opacity 0.16s ease';
    tip.style.setProperty('--x', `${Math.round(Math.max(L + 8, x))}px`);
    tip.style.setProperty('--y', `${Math.round(Math.max(8, y))}px`);
    tip.classList.add('on');
    map.getCanvas().style.cursor = 'pointer';
  };
  const queue = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  const move = (e: { point: { x: number; y: number }; lngLat: { lng: number; lat: number } }) => {
    last = { x: e.point.x, y: e.point.y, lng: e.lngLat.lng, lat: e.lngLat.lat };
    queue();
  };
  const out = () => {
    last = null;
    hide();
  };
  const start = () => {
    dragging = true;
    hide();
  };
  const end = () => {
    dragging = false;
  };
  map.on('mousemove', move);
  map.on('mouseout', out);
  map.on('dragstart', start);
  map.on('zoomstart', start);
  map.on('moveend', end);
  // The label follows the layer settings too (the year on Play, the scenario).
  const unsub = useTool.subscribe(() => {
    if (last) queue();
  });
  return () => {
    unsub();
    cancelAnimationFrame(frame);
    map.off('mousemove', move);
    map.off('mouseout', out);
    map.off('dragstart', start);
    map.off('zoomstart', start);
    map.off('moveend', end);
    tip.remove();
  };
}
