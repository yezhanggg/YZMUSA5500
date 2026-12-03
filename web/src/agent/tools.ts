// Ask's tools, run in the browser on the same files and the same code as the map (lib/adu.ts payoff, explore/places.ts
// rules). Each one returns a small plain object: what the model reads. Nothing is estimated here that the map does not
// show. The data comes in through AskData (browser.ts fills it from the loaded map).
import { breakEven, payoff, tractPayoff, tractRoom, type CostLevel } from '../lib/adu';
import { BED_LABEL, BED_SIZE, COST_PSF, HEADLINE, OPEX, RATE, SOFT, YEARS, type Adu, type Bed } from '../lib/numbers';
import { HB2186 } from '../lib/rules';
import { inGeom, type CountyProps, type FC, type Feature, type LngLat, type TownProps, type TractProps } from '../explore/geo';
import { placeAnswer, type Places } from '../explore/places';
import { searchMethods } from './methods';

export interface AskData {
  tracts: FC<TractProps>;
  towns: FC<TownProps>;
  counties: FC<CountyProps>;
  places: Places | null;
  /** tract GEOID -> [town GEOID, share of homes, share of people][] (tract_towns.json) */
  tractTowns: Record<string, [string, number, number][]> | null;
  /** The settings on screen. */
  adu: Adu;
  costLevel: CostLevel;
  rate: number;
  rule: 'current' | 'hb2186';
  /** The area picked on the map. */
  picked: { tract: string | null; town: string | null } | null;
}

type Out = Record<string, unknown>;
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const r0 = (v: unknown) => (num(v) ? Math.round(v) : null);
const r1 = (v: unknown) => (num(v) ? Math.round(v * 10) / 10 : null);
const r2 = (v: unknown) => (num(v) ? Math.round(v * 100) / 100 : null);
const pctChange = (a: unknown, b: unknown) => (num(a) && num(b) && a > 0 ? Math.round(((b - a) / a) * 1000) / 10 : null);

// ------------------------------------------------------------------ finding a place by name

const ALIAS: Record<string, string> = { philly: 'philadelphia', pgh: 'pittsburgh', 'the burgh': 'pittsburgh' };
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’'`.]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\b(pa|penna|pennsylvania)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

type Found =
  | { kind: 'tract'; f: Feature<TractProps> }
  | { kind: 'town'; f: Feature<TownProps> }
  | { kind: 'county'; f: Feature<CountyProps> }
  | { kind: 'ambiguous'; options: string[] }
  | { kind: 'none'; text: string };

const townLabel = (t: TownProps) => `${t.NAMELSAD ?? t.NAME}, ${t.county} County`;

/** A town, county or tract from what the user typed. A shared name comes back as the list of choices. */
export function findPlace(d: AskData, text: string, kind?: string): Found {
  const raw = text.trim();
  const geoid = raw.replace(/\D/g, '');
  if (/^\d{11}$/.test(geoid) && (!kind || kind === 'tract')) {
    const f = d.tracts.features.find((t) => t.properties.GEOID === geoid);
    return f ? { kind: 'tract', f } : { kind: 'none', text: `No tract ${geoid} in Pennsylvania's 2020 tracts.` };
  }
  if (/^\d{10}$/.test(geoid)) {
    const f = d.towns.features.find((t) => t.properties.GEOID === geoid);
    if (f) return { kind: 'town', f };
  }
  // "Penn township, York" or "Penn township in York County": the part after the comma or "in" is the county.
  const [namePart, countyPart] = raw.split(/,|\bin\b/i).map((s) => s.trim());
  let q = norm(namePart ?? raw);
  q = ALIAS[q] ?? q;
  const wantCounty = countyPart ? norm(countyPart).replace(/\bcounty\b/, '').trim() : null;
  const saysCounty = /\bcounty\b/.test(q) || kind === 'county';
  const bare = q.replace(/\bcounty\b/, '').trim();

  const counties = d.counties.features.filter((c) => norm(String(c.properties.NAME ?? '')) === bare);
  if (saysCounty) return counties[0] ? { kind: 'county', f: counties[0] } : { kind: 'none', text: `No Pennsylvania county called "${namePart}".` };

  const inCounty = (t: Feature<TownProps>) => !wantCounty || norm(String(t.properties.county ?? '')) === wantCounty;
  let towns = d.towns.features.filter((t) => inCounty(t) && (norm(String(t.properties.NAMELSAD ?? '')) === q || norm(String(t.properties.NAME ?? '')) === q));
  // "Lower Merion" for "Lower Merion township": a name with the kind of town left off.
  if (!towns.length) towns = d.towns.features.filter((t) => inCounty(t) && norm(String(t.properties.NAMELSAD ?? '')).startsWith(q + ' '));
  if (kind === 'tract') return { kind: 'none', text: 'Give the tract as its 11 digit GEOID, or pick it on the map.' };
  if (towns.length === 1) return { kind: 'town', f: towns[0] };
  if (towns.length > 1) {
    // One city among them is what people mean by the bare name ("Lancaster", "York").
    const cities = towns.filter((t) => / city$/.test(String(t.properties.NAMELSAD ?? '')));
    if (cities.length === 1 && !wantCounty) return { kind: 'town', f: cities[0] };
    return { kind: 'ambiguous', options: towns.slice(0, 12).map((t) => townLabel(t.properties)) };
  }
  if (counties[0]) return { kind: 'county', f: counties[0] };
  return { kind: 'none', text: `"${namePart}" is not a Pennsylvania town or county in the map data. Check the spelling, or pick it on the map.` };
}

const ambiguous = (options: string[]) => ({ shared_name: true, say: 'That name is shared. Ask which one the user means.', options });

// ------------------------------------------------------------------ area facts

function payOut(t: TractProps, d: AskData, a: Adu = d.adu, level: CostLevel = d.costLevel, rate = d.rate) {
  const p = tractPayoff(t, a, level, rate);
  if (!p) return { pays: 'no rent on file', note: 'The census has no rent for this tract (too few rented homes).' };
  return {
    pays: p.pays === 'maybe' ? 'close' : p.pays,
    unit: `${BED_LABEL[a.bed]}, ${a.size} sq ft`,
    rent_month: r0(p.rent),
    rent_after_costs: r0(p.net),
    loan_payment_month: r0(p.cost),
    gap_month: r0(p.gap),
    cost_level: `${level} ($${COST_PSF[level]} per sq ft)`,
    rate: r2(rate * 100) + '%',
  };
}

function tractFacts(f: Feature<TractProps>, d: AskData): Out {
  const t = f.properties;
  const room = tractRoom(t);
  const towns = (d.tractTowns?.[t.GEOID] ?? []).slice(0, 4).map(([g, homes]) => {
    const w = d.towns.features.find((x) => x.properties.GEOID === g)?.properties;
    return { town: w ? townLabel(w) : g, share_of_homes: Math.round(homes * 100) + '%' };
  });
  const moe = (k: string) => (t[`${k}_moe`] === 1 ? 'too close to call (inside the margin of error)' : 'outside the margin of error');
  return {
    area: 'tract',
    geoid: t.GEOID,
    name: `${t.NAMELSAD}, ${t.county} County`,
    people_2024: r0(t.pop),
    towns_in_tract: towns,
    rent_by_bedrooms_month: { studio: r0(t.rent_b0), br1: r0(t.rent_b1), br2: r0(t.rent_b2), br3: r0(t.rent_b3), source: 'ACS 2020-24, 2024 dollars' },
    payoff_on_screen: payOut(t, d),
    jobs: { y2010: r0(t.jobs_2010), y2014: r0(t.jobs_2014), y2019: r0(t.jobs_2019), y2024: r0(t.jobs_2024), change_2019_2024_pct: pctChange(t.jobs_2019, t.jobs_2024), source: 'LEHD LODES, jobs located in the tract' },
    growth_per_year_after_2019_pct: {
      people: r2(t.pop_after),
      people_flag: moe('pop_after'),
      homes: r2(t.units_after),
      homes_flag: moe('units_after'),
      rent: r2(t.rent_after),
      rent_flag: moe('rent_after'),
      windows: 'ACS 2015-19 to 2020-24',
    },
    trend_group: t.trend_group ?? 'not enough data',
    lots_with_room_600sqft: room
      ? { mid: room.mid, low: room.low, high: room.high, of_lots: room.lots, how: room.measured ? 'measured from every lot record' : 'modelled from housing mix and density', outside_training_range: room.outside }
      : 'not on file',
  };
}

function ruleOut(geoid: string | undefined, d: AskData): Out {
  const r = geoid ? d.places?.byGeoid.get(geoid) : undefined;
  if (!r) return { today: 'Not checked yet', note: 'Its zoning code has not been read here yet. Most Pennsylvania towns need a hearing or variance today.' };
  const now = placeAnswer(r, 'current');
  const bill = placeAnswer(r, 'hb2186');
  return {
    today: now.title,
    today_detail: now.sub,
    under_hb2186: bill.title,
    under_hb2186_detail: bill.sub,
    unit_types: r.unit_types ?? 'not on file',
    how_sure: { verified: 'checked against the code', drafted: 'a first reading of the code, not yet checked', reported: 'from a list by others', text_search: 'only a word search of the code', baseline: 'statewide baseline, not the town code' }[r.tier],
    source: r.source?.name ? { name: r.source.name, date: r.source.date, url: r.source.url } : 'not on file',
    code_link: r.code_url,
    contact: r.contact?.office || r.contact?.phone ? r.contact : 'not on file',
  };
}

function townFacts(f: Feature<TownProps>, d: AskData): Out {
  const t = f.properties;
  const adus = (rule: string) => ({ mid: r1(t[`adus_mid_${rule}`]), low: r1(t[`adus_low_${rule}`]), high: r1(t[`adus_high_${rule}`]) });
  return {
    area: 'town',
    geoid: t.GEOID,
    name: townLabel(t),
    people: { y2010: r0(t.pop_2010), y2019: r0(t.pop_2019), y2025: r0(t.pop_2025), change_2010_2025_pct: pctChange(t.pop_2010, t.pop_2025), source: 'Census population estimates' },
    homes_permitted_per_year: { y2010_2019: r1(t.permits_yr_before), y2020_2025: r1(t.permits_yr_after), source: 'Census Building Permits Survey' },
    adu_rule: ruleOut(t.GEOID, d),
    adus_by_2031: { today: adus('current'), hb2186: adus('hb2186'), sb1346: adus('sb1346'), note: 'New ADUs built 2027 to 2031. Where: the building permit model. How many: a stated ADU permit rate, payoff, room and town rule' },
  };
}

function countyFacts(f: Feature<CountyProps>): Out {
  const c = f.properties;
  const adus = (rule: string) => ({ mid: r0(c[`adus_mid_${rule}`]), low: r0(c[`adus_low_${rule}`]), high: r0(c[`adus_high_${rule}`]) });
  return {
    area: 'county',
    name: `${c.NAME} County`,
    people_2024: r0(c.pop_2024),
    tracts: r0(c.tracts),
    tracts_that_pay_off_base_case: { yes: r0(c.tracts_pays_yes), close: r0(c.tracts_pays_maybe), no: r0(c.tracts_pays_no), base_case: '1 BR, 600 sq ft, $250 per sq ft, 6.53%' },
    median_tract_rent_1br: r0(c.median_tract_rent_1br),
    largest_trend_group: c.largest_trend_group ?? null,
    lots_with_room_600sqft: { mid: r0(c.lots_room_mid), low: r0(c.lots_room_low), high: r0(c.lots_room_high), of_lots: r0(c.lots_est), tracts_measured: r0(c.tracts_room_measured) },
    adus_by_2031: { today: adus('current'), hb2186: adus('hb2186'), sb1346: adus('sb1346'), note: 'New ADUs built 2027 to 2031. Where: the building permit model. How many: a stated ADU permit rate, payoff, room and town rule' },
  };
}

const pickedTract = (d: AskData) => (d.picked?.tract ? d.tracts.features.find((t) => t.properties.GEOID === d.picked!.tract) : undefined);
const pickedTown = (d: AskData) => (d.picked?.town ? d.towns.features.find((t) => t.properties.GEOID === d.picked!.town) : undefined);
const NOTHING_PICKED = { error: 'Nothing is picked on the map. Ask the user to click the map or name a place.' };

export function getArea(d: AskData, input: { place?: unknown; kind?: unknown }): Out {
  const kind = typeof input.kind === 'string' ? input.kind : undefined;
  if (typeof input.place !== 'string' || !input.place.trim()) {
    const tract = pickedTract(d);
    if (!tract) return NOTHING_PICKED;
    const town = pickedTown(d);
    if (kind === 'town') return town ? townFacts(town, d) : { error: 'No town at the picked spot.' };
    return { ...tractFacts(tract, d), town_here: town ? townFacts(town, d) : null };
  }
  const p = findPlace(d, input.place, kind);
  switch (p.kind) {
    case 'tract':
      return tractFacts(p.f, d);
    case 'town':
      return townFacts(p.f, d);
    case 'county':
      return countyFacts(p.f);
    case 'ambiguous':
      return ambiguous(p.options);
    default:
      return { error: p.text };
  }
}

export function getTownRule(d: AskData, input: { place?: unknown }): Out {
  let town: Feature<TownProps> | undefined;
  if (typeof input.place === 'string' && input.place.trim()) {
    const p = findPlace(d, input.place, 'town');
    if (p.kind === 'ambiguous') return ambiguous(p.options);
    if (p.kind === 'county') return { error: `${p.f.properties.NAME} is a county. Each town in it sets its own rule. Ask which town, or rank its towns.` };
    if (p.kind !== 'town') return { error: p.kind === 'none' ? p.text : 'Not a town.' };
    town = p.f;
  } else town = pickedTown(d);
  if (!town) return NOTHING_PICKED;
  return { town: townLabel(town.properties), ...ruleOut(town.properties.GEOID, d), hb2186: { would_do: HB2186.rule, status: HB2186.status, not_law: true }, sb1346_note: HB2186.sb1346 };
}

// ------------------------------------------------------------------ payoff

const LEVELS: CostLevel[] = ['low', 'mid', 'high'];

export function testPayoff(d: AskData, input: Record<string, unknown>): Out {
  const bed = ([0, 1, 2, 3] as number[]).includes(Number(input.bedrooms)) && input.bedrooms !== undefined ? (Number(input.bedrooms) as Bed) : d.adu.bed;
  const size = num(input.size_sqft) && input.size_sqft >= 250 && input.size_sqft <= 1500 ? Math.round(input.size_sqft) : input.bedrooms !== undefined ? BED_SIZE[bed] : d.adu.size;
  const a: Adu = { bed, size, stories: d.adu.stories };
  const level = LEVELS.includes(input.cost_level as CostLevel) ? (input.cost_level as CostLevel) : d.costLevel;
  const rate = num(input.rate) && input.rate > 0 && input.rate < 0.2 ? input.rate : d.rate;
  const settings = { unit: `${BED_LABEL[bed]}, ${size} sq ft`, cost_level: `${level} ($${COST_PSF[level]} per sq ft plus ${Math.round(SOFT * 100)}% soft costs)`, rate: `${r2(rate * 100)}%`, loan_years: YEARS, running_costs: `${Math.round(OPEX * 100)}% of rent` };

  const statewide = () => {
    const n = { yes: 0, close: 0, no: 0, no_rent: 0 };
    for (const f of d.tracts.features) {
      const p = tractPayoff(f.properties, a, level, rate);
      if (!p) n.no_rent++;
      else n[p.pays === 'maybe' ? 'close' : p.pays]++;
    }
    const total = n.yes + n.close + n.no;
    return { tracts_yes: n.yes, tracts_close: n.close, tracts_no: n.no, tracts_without_rent: n.no_rent, share_yes_pct: total ? Math.round((n.yes / total) * 1000) / 10 : null };
  };
  if (input.statewide === true) return { settings, statewide: statewide() };

  let rent: number | null = num(input.rent) ? input.rent : null;
  let where: string | null = null;
  if (rent === null) {
    let tract: Feature<TractProps> | undefined;
    if (typeof input.place === 'string' && input.place.trim()) {
      const p = findPlace(d, input.place, 'tract');
      if (p.kind !== 'tract') return { error: 'test_payoff needs a tract GEOID or a rent. For a town or county use get_area or rank_areas.', settings };
      tract = p.f;
    } else tract = pickedTract(d);
    if (!tract) return { settings, statewide: statewide(), note: 'No tract picked, so this is the statewide count.' };
    const rents = tract.properties;
    const v = rents[`rent_b${bed}` as 'rent_b0'];
    if (!num(v)) return { tract: tract.properties.GEOID, error: 'The census has no rent for this tract and unit size (too few rented homes).', settings };
    rent = v;
    where = `${tract.properties.NAMELSAD}, ${tract.properties.county} County`;
  }
  const p = payoff(rent, size, level, rate);
  const be = breakEven(p, size, rate);
  return {
    where: where ?? 'the rent given',
    settings,
    pays: p.pays === 'maybe' ? 'close' : p.pays,
    rent_month: r0(rent),
    rent_after_costs: r0(p.net),
    loan_payment_month: r0(p.cost),
    gap_month: r0(p.gap),
    break_even: { rent_month: r0(be.rent), cost_per_sqft: r0(be.psf), loan_rate: be.rate === null ? 'no rate from 0% to 15% works' : `${r2(be.rate * 100)}%` },
    close_means: 'covers the low-cost payment, or comes within 10% of the payment',
    note: 'Estimate for the tract, not a lot appraisal.',
  };
}

// ------------------------------------------------------------------ rankings

type Row = { name: string; value: number | null; extra?: Out };

export function rankAreas(d: AskData, input: Record<string, unknown>): Out {
  const kind = String(input.kind);
  const by = String(input.by);
  const desc = input.order !== 'asc';
  const limit = Math.min(15, Math.max(1, num(input.limit) ? Math.round(input.limit) : 8));
  const county = typeof input.county === 'string' && input.county.trim() ? norm(input.county).replace(/\bcounty\b/, '').trim() : null;
  const inCounty = (c: unknown) => !county || norm(String(c ?? '')) === county;
  let rows: Row[] = [];
  let unit = '';

  if (kind === 'town') {
    const v: Record<string, (t: TownProps) => number | null> = {
      adus_hb2186: (t) => r1(t.adus_mid_hb2186),
      adus_today: (t) => r1(t.adus_mid_current),
      adus_sb1346: (t) => r1(t.adus_mid_sb1346),
      adus_gain: (t) => (num(t.adus_mid_hb2186) && num(t.adus_mid_current) ? r1(t.adus_mid_hb2186 - t.adus_mid_current) : null),
      adus_per_1000: (t) => (num(t.adus_mid_hb2186) && num(t.pop_2025) && t.pop_2025 > 0 ? r2((t.adus_mid_hb2186 / t.pop_2025) * 1000) : null),
      pop_change: (t) => pctChange(t.pop_2010, t.pop_2025),
      permits_after: (t) => r1(t.permits_yr_after),
    };
    if (!v[by]) return { error: `${by} is not a town measure. Town measures: ${Object.keys(v).join(', ')}.` };
    unit = { adus_per_1000: 'ADUs by 2031 per 1,000 people (HB 2186, mid)', pop_change: '% change in people 2010 to 2025', permits_after: 'homes permitted per year, 2020 to 2025' }[by] ?? 'ADUs by 2031, mid estimate';
    rows = d.towns.features.filter((f) => inCounty(f.properties.county)).map((f) => ({ name: townLabel(f.properties), value: v[by](f.properties), extra: { people_2025: r0(f.properties.pop_2025) } }));
    // Tiny towns swing on a handful of people: rank change by share only for towns of 1,000 or more.
    if (by === 'pop_change' || by === 'adus_per_1000') rows = rows.filter((r) => num(r.extra?.people_2025) && (r.extra!.people_2025 as number) >= 1000);
  } else if (kind === 'county') {
    const v: Record<string, (c: CountyProps) => number | null> = {
      adus_hb2186: (c) => r0(c.adus_mid_hb2186),
      adus_today: (c) => r0(c.adus_mid_current),
      adus_sb1346: (c) => r0(c.adus_mid_sb1346),
      adus_gain: (c) => (num(c.adus_mid_hb2186) && num(c.adus_mid_current) ? r0(c.adus_mid_hb2186 - c.adus_mid_current) : null),
      adus_per_1000: (c) => (num(c.adus_mid_hb2186) && num(c.pop_2024) && c.pop_2024 > 0 ? r2((c.adus_mid_hb2186 / c.pop_2024) * 1000) : null),
      pays_share: (c) => (num(c.share_tracts_yes) ? r1(c.share_tracts_yes * 100) : null),
      rent_1br: (c) => r0(c.median_tract_rent_1br),
      room: (c) => r0(c.lots_room_mid),
    };
    if (!v[by]) return { error: `${by} is not a county measure. County measures: ${Object.keys(v).join(', ')}.` };
    unit = { pays_share: '% of tracts where the base case pays off', rent_1br: 'median tract 1-bedroom rent', room: 'lots with room for a 600 sq ft unit (mid)', adus_per_1000: 'ADUs by 2031 per 1,000 people (HB 2186, mid)' }[by] ?? 'ADUs by 2031, mid estimate';
    rows = d.counties.features.map((f) => ({ name: `${f.properties.NAME} County`, value: v[by](f.properties) }));
  } else if (kind === 'tract') {
    const v: Record<string, (t: TractProps) => number | null> = {
      rent_1br: (t) => r0(t.rent_b1),
      room: (t) => r0(t.room_mid),
      pop_growth: (t) => (t.pop_after_moe === 1 ? null : r2(t.pop_after)),
      homes_growth: (t) => (t.units_after_moe === 1 ? null : r2(t.units_after)),
      rent_growth: (t) => (t.rent_after_moe === 1 ? null : r2(t.rent_after)),
      jobs_change: (t) => (num(t.jobs_2019) && t.jobs_2019 >= 100 ? pctChange(t.jobs_2019, t.jobs_2024) : null),
      pays_gap: (t) => r0(tractPayoff(t, d.adu, d.costLevel, d.rate)?.gap),
    };
    if (!v[by]) return { error: `${by} is not a tract measure. Tract measures: ${Object.keys(v).join(', ')}.` };
    unit =
      {
        rent_1br: '1-bedroom rent per month',
        room: 'lots with room for a 600 sq ft unit (mid)',
        pop_growth: '% per year after 2019, only tracts outside the margin of error',
        homes_growth: '% per year after 2019, only tracts outside the margin of error',
        rent_growth: '% per year after 2019, only tracts outside the margin of error',
        jobs_change: '% change 2019 to 2024, tracts with 100 or more jobs in 2019',
        pays_gap: `$ a month rent after costs minus the loan payment (${BED_LABEL[d.adu.bed]}, ${d.adu.size} sq ft, ${d.costLevel} cost, ${r2(d.rate * 100)}%)`,
      }[by] ?? '';
    rows = d.tracts.features.filter((f) => inCounty(f.properties.county)).map((f) => ({ name: `${f.properties.NAMELSAD}, ${f.properties.county} County`, value: v[by](f.properties), extra: { geoid: f.properties.GEOID } }));
  } else return { error: 'kind must be tract, town or county' };

  if (county && !rows.length && kind !== 'county') return { error: `No ${kind}s found in "${input.county}" County.` };
  const ranked = rows.filter((r) => num(r.value)).sort((a, b) => (desc ? (b.value as number) - (a.value as number) : (a.value as number) - (b.value as number)));
  return {
    measure: by,
    unit,
    among: `${ranked.length} ${kind === 'county' ? 'counties' : `${kind}s`}${county ? ` in ${input.county}` : ' statewide'}`,
    order: desc ? 'highest first' : 'lowest first',
    rows: ranked.slice(0, limit).map((r, i) => ({ rank: i + 1, name: r.name, value: r.value, ...(r.extra ?? {}) })),
  };
}

// ------------------------------------------------------------------ statewide

export function stateSummary(): Out {
  const a = HEADLINE.adus_by_2031;
  return {
    tracts: HEADLINE.tracts,
    payoff_base_case: { tracts_yes: HEADLINE.pays_tracts, share_pct: Math.round(HEADLINE.pays_share * 1000) / 10, base_case: `1 BR, 600 sq ft, $${COST_PSF.mid} per sq ft, ${r2(RATE * 100)}% loan`, note: 'Use test_payoff with statewide true for other settings' },
    adus_by_2031: { today: a.current, hb2186: a.hb2186, sb1346: a.sb1346, note: 'A statewide ADU permit rate (26 per 100,000 a year, from Pew and California) spread by the building permit model (where new homes are predicted), then payoff weights, room, rule factors and a slow start for what a bill adds. Low, mid and high' },
    trend_groups: { k: HEADLINE.groups_k, silhouette: HEADLINE.groups_silhouette, counts: HEADLINE.groups_counts, note: 'A silhouette near 0.1 means the groups overlap a lot' },
    building_permit_model: { ...(HEADLINE.permit_model ?? {}), note: 'Predicts homes permitted per 1,000 homes a year. Trained on 2015-19 permits, scored on 2020-24 by town. Most of the skill is past permits' },
    old_growth_model: { model: HEADLINE.forecast_model, r2_counties_held_out: HEADLINE.forecast_r2_county_cv, note: 'Predicted ACS change in homes. Kept for comparison' },
    lots_with_room_600sqft: { lots: HEADLINE.room.lots_est, low: HEADLINE.room.low, mid: HEADLINE.room.mid, high: HEADLINE.room.high, measured_tracts: HEADLINE.room.measured_tracts, modelled_tracts: HEADLINE.room.modelled_tracts },
    bills: { hb2186: { would_do: HB2186.rule, status: HB2186.status }, sb1346: HB2186.sb1346, not_law: true },
  };
}

// ------------------------------------------------------------------ the runner

export interface MapActions {
  setMap(input: Record<string, unknown>): Promise<string>;
}

export async function runTool(name: string, input: Record<string, unknown>, data: () => Promise<AskData>, map: MapActions): Promise<{ ok: boolean; result: unknown }> {
  try {
    switch (name) {
      case 'get_area':
        return { ok: true, result: getArea(await data(), input) };
      case 'get_town_rule':
        return { ok: true, result: getTownRule(await data(), input) };
      case 'test_payoff':
        return { ok: true, result: testPayoff(await data(), input) };
      case 'rank_areas':
        return { ok: true, result: rankAreas(await data(), input) };
      case 'state_summary':
        return { ok: true, result: stateSummary() };
      case 'get_methods':
        return { ok: true, result: await searchMethods(String(input.query ?? '')) };
      case 'set_map':
        return { ok: true, result: await map.setMap(input) };
      default:
        return { ok: false, result: `No tool called ${name}` };
    }
  } catch (e) {
    return { ok: false, result: `The tool failed: ${(e as Error).message}` };
  }
}

/** A point inside a shape, for picking it on the map: the middle of its box when that is inside, else the first grid
 *  point that is. */
export function insidePoint(f: Feature<unknown>, box: [number, number, number, number]): LngLat {
  const [w, s, e, n] = box;
  const mid: LngLat = [(w + e) / 2, (s + n) / 2];
  if (inGeom(mid, f.geometry)) return mid;
  for (let i = 1; i < 12; i++)
    for (let j = 1; j < 12; j++) {
      const p: LngLat = [w + ((e - w) * i) / 12, s + ((n - s) * j) / 12];
      if (inGeom(p, f.geometry)) return p;
    }
  const ring = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
  return ring[0];
}
