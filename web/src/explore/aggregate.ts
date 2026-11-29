// The tract layers shown by town or by county (the Boundaries card picks the level). Each tract's numbers are rolled
// up into the towns and the county it sits in, under the same property names, so the map, the hover and Details read
// a town or a county the same way as a tract.
//   counts (jobs, people, homes)       summed. A tract split between towns is shared by its people
//   lots and lots with room            summed, shared by the tract's homes
//   growth a year (people, homes, jobs) worked out again from the summed counts (as the tract figures are)
//   rent levels                        average of the tract medians, weighted by people (not a true median)
//   rent growth a year                 worked out again from those averages
//   trend group                        the group most of the people live in
// Jobs are counted where they are (LODES), so sharing them by people is a rough split for tracts that cross a line.
// Towns use tract_towns.json (the share of each tract's people in each town, 2020 Census blocks). Counties use the
// first five digits of the tract GEOID. The ACS margin of error is not rolled up, so no town or county is hatched.
import { annual } from '../lib/format';
import type { CountyProps, FC, TownProps, TractProps } from './geo';

/** tract GEOID -> [town GEOID, share of homes, share of people][] */
export type TractTowns = Record<string, [string, number, number][]>;

const SUMS = ['jobs_2010', 'jobs_2014', 'jobs_2019', 'jobs_2024', 'pop_14', 'pop_19', 'pop_24', 'homes_14', 'homes_19', 'homes_24'] as const;
/** Lot counts: shared by homes, not people. */
const HOME_SUMS = ['room_mid', 'room_lo', 'room_hi', 'lots_est'] as const;
const MEANS = ['rent_b0', 'rent_b1', 'rent_b2', 'rent_b3', 'rent_14', 'rent_19', 'rent_24', 'median_rent'] as const;

interface Acc {
  pop: number;
  sum: Record<string, number>;
  has: Record<string, boolean>;
  mean: Record<string, [number, number]>;
  groups: Map<string, number>;
  measured: number;
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const acc = (): Acc => ({ pop: 0, sum: {}, has: {}, mean: {}, groups: new Map(), measured: 0 });

/** Add one tract (or the part of it in this area). `w`: its share of people. `wHomes`: its share of homes. */
function add(a: Acc, t: TractProps, w: number, wHomes = w) {
  const pop = num(t.pop) ? t.pop * w : 0;
  a.pop += pop;
  const put = (k: string, v: number) => {
    a.sum[k] = (a.sum[k] ?? 0) + v;
    a.has[k] = true;
  };
  for (const k of SUMS) {
    const v = t[k];
    if (num(v)) put(k, v * w);
  }
  for (const k of HOME_SUMS) {
    const v = t[k];
    if (num(v)) put(k, v * wHomes);
  }
  // A tract with no people still counts a little, so a town made only of empty tracts gets a value.
  const wt = Math.max(pop, 1e-3 * w);
  for (const k of MEANS) {
    const v = t[k];
    if (num(v)) {
      const m = (a.mean[k] ??= [0, 0]);
      m[0] += v * wt;
      m[1] += wt;
    }
  }
  if (t.trend_group) a.groups.set(t.trend_group, (a.groups.get(t.trend_group) ?? 0) + wt);
  if (t.room_measured === 1) a.measured += wt;
}

function write(p: Record<string, unknown>, a: Acc) {
  for (const k of [...SUMS, ...HOME_SUMS]) p[k] = a.has[k] ? Math.round(a.sum[k]) : null;
  for (const k of MEANS) p[k] = a.mean[k] && a.mean[k][1] > 0 ? a.mean[k][0] / a.mean[k][1] : null;
  const j19 = p.jobs_2019 as number | null;
  const j24 = p.jobs_2024 as number | null;
  p.jobs_after = j19 && j19 > 0 && j24 != null ? (j24 / j19 - 1) * 100 : null;
  const before = annual(p.jobs_2010, j19, 9);
  const after = annual(j19, j24, 5);
  p.jobs_shift = before != null && after != null ? after - before : null;
  // Growth a year, 2015-19 to 2020-24 (five years apart), from the summed counts and the averaged rents.
  p.pop_after = annual(p.pop_19, p.pop_24, 5);
  p.units_after = annual(p.homes_19, p.homes_24, 5);
  p.rent_after = annual(p.rent_19, p.rent_24, 5);
  p.trend_group = [...a.groups.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
  // Lots with room as a share of the lots, for comparing places of any size.
  p.room_share = num(p.room_mid) && num(p.lots_est) && (p.lots_est as number) > 0 ? ((p.room_mid as number) / (p.lots_est as number)) * 100 : null;
  p.room_measured = a.pop > 0 && a.measured / a.pop > 0.5 ? 1 : 0;
  p.agg_pop = Math.round(a.pop);
}

/** Roll the tract numbers up into the towns and the counties (in place). Counties also get each year's people and new
 *  homes from their towns, for the yearly map. */
export function aggregate(tracts: FC<TractProps>, towns: FC<TownProps>, counties: FC<CountyProps> | null, tractTowns: TractTowns | null) {
  const byTown = new Map<string, Acc>();
  const byCounty = new Map<string, Acc>();
  for (const f of tracts.features) {
    const t = f.properties;
    const c = t.GEOID.slice(0, 5);
    if (!byCounty.has(c)) byCounty.set(c, acc());
    add(byCounty.get(c)!, t, 1);
    for (const [g, homes, people] of tractTowns?.[t.GEOID] ?? []) {
      if (!(people > 0) && !(homes > 0)) continue;
      if (!byTown.has(g)) byTown.set(g, acc());
      add(byTown.get(g)!, t, people || 0, homes || 0);
    }
  }
  for (const f of towns.features) {
    const a = f.properties.GEOID ? byTown.get(f.properties.GEOID) : undefined;
    if (a) write(f.properties, a);
  }
  if (!counties) return;
  const countyOf = new Map(counties.features.map((f) => [String(f.properties.NAME), f.properties as Record<string, unknown>]));
  for (const f of counties.features) {
    const a = byCounty.get(f.properties.GEOID);
    if (a) write(f.properties, a);
  }
  // Each year's people and new homes, summed over the towns of a county (pop_2024 too, so the years line up).
  const years = new Map<Record<string, unknown>, Record<string, number>>();
  for (const f of towns.features) {
    const c = countyOf.get(String(f.properties.county));
    if (!c) continue;
    const y0 = years.get(c) ?? {};
    years.set(c, y0);
    for (let y = 2010; y <= 2025; y++)
      for (const k of [`pop_${y}`, `permits_${y}`]) {
        const v = f.properties[k];
        if (num(v)) y0[k] = (y0[k] ?? 0) + v;
      }
  }
  for (const [c, y0] of years) Object.assign(c, y0);
}

/** tract GEOID -> [ZCTA, share of the tract's land][] (tract_zips.json, from build_data.py) */
export type TractZips = Record<string, [string, number][]>;

/** Roll the tract numbers up into the ZIP code areas (in place). A tract split between ZIP codes is shared by land. */
export function aggregateZips(tracts: FC<TractProps>, zips: FC<Record<string, unknown>>, tractZips: TractZips) {
  const byZip = new Map<string, Acc>();
  for (const f of tracts.features)
    for (const [z, share] of tractZips[f.properties.GEOID] ?? []) {
      if (!(share > 0)) continue;
      if (!byZip.has(z)) byZip.set(z, acc());
      add(byZip.get(z)!, f.properties, share);
    }
  for (const f of zips.features) {
    const a = byZip.get(String(f.properties.ZCTA5));
    if (a) write(f.properties, a);
  }
}
