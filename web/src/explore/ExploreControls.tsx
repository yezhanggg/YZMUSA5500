// Explore, left panel, like a simple GIS layer list: one Data Layers card first, then Boundaries. Data Layers has with every map layer
// every map layer as a row in three groups. One layer is on the map at a time. Every control lives here: the row that is on opens its
// settings right under it (the ADU, build cost and loan rate for Pays Off, the rules, the time sliders and Play).
// The legend is only a legend: on desktop and laptop it sits in a card at the bottom right, with no buttons.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { SPRING_FOLD, SPRING_TAB, Segmented } from '../components/primitives';
import { cx } from '../lib/cx';
import { BED_LABEL, COST_PSF, HEADLINE, NUMBERS, OPEX, RATE, RATE_NOW, ROOM_SENTENCE, SOFT } from '../lib/numbers';
import type { CostLevel } from '../lib/adu';
import { fmt } from '../lib/format';
import { ROOM_SHARE_NAMES, ROOM_SHARE_STEPS, AREA_NAMES, AREA_STEPS, FORECAST_LABEL, FYEAR_MAX, FYEAR_MIN, GAIN_STEPS, GROUP_COLORS, METRICS, NO_DATA, WINDOW_LABEL, WINDOW_VAR_LABEL, YEAR_MAX, YEAR_MIN, YEAR_NAMES, YEAR_STEPS, YEAR_VAR_LABEL, fshare, rshare, windowLegend, type Forecast, type MapLevel, type MetricId, type Window, type WindowVar, type YearVar } from './metrics';
import type { LayerId } from './layerInsight';
import { PlacesKey } from './PlaceResults';
import { useTool, type Rule } from './store';
import { TOWN_ONLY, activeLayer, drawLevel } from './levels';
import { useLegendSlot } from './layout';
import { createPortal } from 'react-dom';
import AddressSearch from './AddressSearch';
import AduSamples from './AduSamples';
import BoundariesCard from './ui/BoundariesCard';
import FoldCard from './ui/FoldCard';

/** The layer on the map now: a tract metric, or ADUs by 2031 by town or county. */
export { activeLayer };
export const useActiveLayer = () => useTool((s) => activeLayer(s));

/** The map layers, one group per part of the question. `hint` is the row's hover text. Only what answers the
 *  question is here: Trend Groups and Tracts Over Time stay in the notebook (they describe, they do not change the
 *  answer), and Job Growth Shift is a switch inside Jobs. */
export const LAYER_GROUPS: { title: string; layers: { id: LayerId; name: string; hint: string }[] }[] = [
  {
    title: 'Can an ADU work here?',
    layers: [
      { id: 'pays', name: 'Pays Off', hint: 'Where rent covers the monthly cost of a new unit, at the build cost and loan rate you pick' },
      { id: 'legal', name: 'ADU Rules', hint: "Each town's ADU rule today. 43% of people live where it is not checked yet" },
      { id: 'room', name: 'Lots with Room', hint: 'Lots with room for a 600 sq ft unit, under HB 2186 setbacks' },
    ],
  },
  {
    title: 'Growth, before and after 2019',
    layers: [
      { id: 'jobs_after', name: 'Jobs', hint: 'Jobs located here (LEHD LODES): the change from 2019 to 2024, or growth after 2019 against before' },
      { id: 'pop_after', name: 'People', hint: 'Population growth a year, ACS 2015-19 to 2020-24' },
      { id: 'units_after', name: 'Homes', hint: 'Growth in homes a year, ACS 2015-19 to 2020-24' },
      { id: 'rent_after', name: 'Rent', hint: 'Rent growth a year after inflation, ACS 2015-19 to 2020-24' },
      { id: 'yearly', name: 'Towns by Year', hint: 'People and new homes in every town, year by year from 2010 to 2025. Press Play.' },
    ],
  },
  {
    title: 'By 2031',
    layers: [{ id: 'forecast', name: 'ADUs by 2031', hint: 'New ADUs per 1,000 people under each rule, by town or county. Scenario arithmetic' }],
  },
];
/** Names of every layer the map can draw, the rows above and the ones only Ask or older links can reach. */
export const LAYER_NAME = {
  ...Object.fromEntries(LAYER_GROUPS.flatMap((g) => g.layers.map((l) => [l.id, l.name]))),
  jobs_shift: 'Jobs',
  group: 'Trend Groups',
  window: 'Tracts Over Time',
} as Record<LayerId, string>;
/** The row a layer belongs to: Job Growth Shift is the Jobs row with its switch on "vs before". */
export const rowOf = (id: LayerId): LayerId => (id === 'jobs_shift' ? 'jobs_after' : id);

/** `search`: the address box (tablet and phone). On wider screens it sits at the bottom left with Ask (AskDock). */
export default function ExploreControls({ search = true }: { search?: boolean }) {
  return (
    <div className="space-y-4">
      {search && <AddressSearch />}
      <DataLayers />
      <BoundariesCard />
    </div>
  );
}

/** One card, every layer a row. The layer on the map opens its settings under its row. Its legend goes in a card at
 *  the bottom right, on top of the map buttons (desktop and laptop). On tablet and phone, where that corner holds the
 *  sheet, the legend opens under the row too. */
function DataLayers() {
  const active = useActiveLayer();
  const slot = useLegendSlot((s) => s.el);
  const set = useTool((s) => s.set);
  // The level stays as the Boundaries card has it.
  const pick = (id: LayerId) => (id === 'forecast' ? set({ forecastOn: true }) : set({ metric: id, forecastOn: false }));
  return (
    <FoldCard title="Data Layers" storageKey="m5500.dataLayersOpen" bodyClass="pb-2">
      <div role="radiogroup" aria-label="Map layer" className="space-y-2">
        {LAYER_GROUPS.map((g) => (
          <div key={g.title}>
            <div className="px-2 pb-0.5 pt-1 text-caption font-semibold text-slate-500">{g.title}</div>
            <div className="space-y-0.5">
              {g.layers.map((l) => {
                const on = l.id === rowOf(active);
                return (
                  <div key={l.id} className="relative rounded-2xl">
                    {on && <motion.div layoutId="layer-on" className="glass-inset absolute inset-0 rounded-2xl" transition={SPRING_TAB} aria-hidden />}
                    <button
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={l.name}
                      data-layer={l.id}
                      onClick={() => pick(l.id)}
                      title={l.hint}
                      className={cx('tap relative flex w-full items-center gap-2 rounded-2xl px-2.5 py-1.5 text-left transition-colors', !on && 'hover:bg-white/55')}
                    >
                      <span aria-hidden className={cx('grid h-4 w-4 shrink-0 place-items-center rounded-full ring-1 transition-colors duration-300', on ? 'bg-violet-600 ring-violet-600 shadow-[0_0_0_4px_rgb(79_145_139/0.18)]' : 'bg-white/80 ring-stone-300')}>
                        {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 18 }} className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                      <span className={cx('min-w-0 flex-1 truncate text-small font-semibold', on ? 'text-violet-900' : 'text-slate-800')}>{l.name}</span>
                    </button>
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.div key="detail" className="relative overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING_FOLD}>
                          <div className="space-y-2.5 px-2.5 pb-2.5 pt-0.5" data-layer-detail={l.id}>
                            <LevelNote id={active} />
                            <LayerSettings id={active} />
                            {!slot && <LegendHere id={active} />}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {slot && createPortal(<LayerCard id={active} />, slot)}
    </FoldCard>
  );
}

const LEVEL_NOUN: Record<MapLevel, string> = { tract: 'tract', town: 'town', county: 'county', zip: 'ZIP code' };

/** One short line when the layer is not drawn by tract: how its numbers were made. The level itself is picked in the
 *  Boundaries card. */
function LevelNote({ id }: { id: LayerId }) {
  const level = useTool((s) => s.level);
  const shown = drawLevel(id, level);
  let note: string | null = null;
  if (TOWN_ONLY.has(id) && shown === 'town' && level !== 'town') note = `There are no ${LEVEL_NOUN[level]} figures for this layer, so it is shown by town.`;
  else if (shown === 'county' && id === 'legal') note = 'Each county shows the rule most of its people live under.';
  else if (shown === 'county' && id === 'yearly') note = 'Town numbers added up by county.';
  else if (shown !== 'tract' && !TOWN_ONLY.has(id)) {
    note = `Tract numbers added up by ${LEVEL_NOUN[shown]}${shown === 'zip' ? ', shared by land area' : ''}.`;
    if (id === 'pop_after' || id === 'units_after' || id === 'rent_after') note += ' Margins of error are not shown here. Most tract changes are inside them.';
  }
  return note ? <p className="text-caption leading-snug text-slate-500">{note}</p> : null;
}

/** The legend of the layer on the map, bottom right: its name and its colour key. No buttons: the settings are in the
 *  left panel. */
function LayerCard({ id }: { id: LayerId }) {
  return (
    <motion.section
      key={id}
      aria-label={`${LAYER_NAME[id]} legend`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_FOLD}
      className="glass-panel scroll-quiet max-h-[min(52vh,460px)] overflow-y-auto rounded-[22px] px-4 py-3.5 [&_[role=group]]:pl-0"
      data-layer-detail={id}
    >
      <div className="mb-2.5 flex items-center gap-2">
        <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-violet-600 shadow-[0_0_0_3px_rgb(79_145_139/0.2)]" />
        <h3 className="min-w-0 flex-1 truncate text-small font-bold text-slate-900">{LAYER_NAME[id]}</h3>
      </div>
      <LegendHere id={id} />
    </motion.section>
  );
}

// ------------------------------------------------------------------ legends
const Swatch = ({ color, hatch }: { color: string; hatch?: boolean }) => (
  <span className="h-2.5 w-2.5 shrink-0 rounded-[3px] ring-1 ring-black/10" style={{ background: hatch ? `repeating-linear-gradient(135deg, ${color} 0 2px, #fff 2px 4px)` : color }} />
);

/** A colour key: one item per colour, two columns, an optional line under it. */
function Key({ label, items, note, hint, cols = 1 }: { label: string; items: { name: string; color: string; hatch?: boolean }[]; note?: ReactNode; hint?: string; cols?: 1 | 2 }) {
  return (
    <div role="group" aria-label={label} title={hint} className="pl-[22px]">
      <ul className={cx('grid gap-x-3 gap-y-1', cols === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
        {items.map((it) => (
          <li key={it.name} className="flex items-center gap-1.5 text-caption leading-tight text-slate-600">
            <Swatch color={it.color} hatch={it.hatch} />
            <span className="min-w-0">{it.name}</span>
          </li>
        ))}
      </ul>
      {note && <p className="mt-1.5 text-caption leading-snug text-slate-500">{note}</p>}
    </div>
  );
}

/** The active layer's legend, right under its row. */
function LegendHere({ id }: { id: LayerId }) {
  return (
    <div role="group" aria-label={`${LAYER_NAME[id]} map legend`} data-layer-legend={id}>
      <LayerLegend id={id} />
    </div>
  );
}

/** The legend of one layer. */
function LayerLegend({ id }: { id: LayerId }) {
  const forecast = useTool((s) => s.forecast);
  const winVar = useTool((s) => s.winVar);
  const win = useTool((s) => s.win);
  const billGain = useTool((s) => s.billGain);
  const draw = useTool((s) => drawLevel(id, s.level));
  if (id === 'legal') return <PlacesKey />;
  if (id === 'forecast' && billGain)
    return (
      <Key
        label="What HB 2186 adds legend"
        cols={2}
        hint="HB 2186 mid minus today's mid. The bill is not law."
        items={[...GAIN_STEPS.map(([, c], i) => ({ name: AREA_NAMES[i], color: c })), { name: 'No data', color: NO_DATA }]}
        note={<>Extra ADUs by 2031 under HB 2186, per 1,000 people. Estimate. Not law.</>}
      />
    );
  if (id === 'forecast')
    return (
      <Key
        label="ADUs by 2031 legend"
        cols={2}
        hint="Mid case. Scenario arithmetic, not a fitted forecast. Bills are not law."
        items={[...AREA_STEPS.map(([, c], i) => ({ name: AREA_NAMES[i], color: c })), { name: 'No data', color: NO_DATA }]}
        note={<>ADUs per 1,000 people, {FORECAST_LABEL[forecast]}. Estimate.</>}
      />
    );
  const m = METRICS[id];
  const growthNote: Partial<Record<LayerId, string>> = {
    jobs_after: 'Jobs located here (LEHD LODES), total change 2019 to 2024.',
    jobs_shift: 'Jobs located here (LEHD LODES): growth a year after 2019 minus growth a year 2010 to 2019, in points.',
    pop_after: 'ACS 2015-19 to 2020-24, growth a year. The 2020-24 window starts from a new census count, which adds some growth.',
    units_after: 'ACS 2015-19 to 2020-24, growth a year.',
    rent_after: 'ACS 2015-19 to 2020-24, growth a year in 2024 dollars. This is how fast rent rose, not how high it is.',
  };
  if (id === 'group') return <Key label="Trend Groups legend" hint={`${m.label}. Descriptive. Soft lines (silhouette ${NUMBERS.groupsSilhouette}).`} items={[...GROUP_COLORS.map(([name, color]) => ({ name, color })), { name: 'Not enough data', color: NO_DATA }]} />;
  if (id === 'yearly') return <YearLegend />;
  if (id === 'window') {
    const l = windowLegend(winVar, draw);
    return (
      <Key
        label="Over Time legend"
        cols={2}
        hint={`${WINDOW_VAR_LABEL[winVar]}, ACS ${WINDOW_LABEL[win]}${winVar === 'rent' ? ', 2024 dollars' : ''}. Small tracts have wide error margins.`}
        items={[...l.names.map((name, i) => ({ name, color: l.colors[i] })), { name: 'No data', color: NO_DATA }]}
      />
    );
  }
  if (id === 'pays')
    return (
      <Key
        label="Pays Off legend"
        items={[{ name: 'Pays off', color: METRICS.pays.steps[2][1] }, { name: 'Close (pays at the low cost, or within 10%)', color: METRICS.pays.steps[1][1] }, { name: 'Does not pay off', color: METRICS.pays.steps[0][1] }, { name: 'No rent data', color: NO_DATA }]}
        note={<>Estimate. Tract rents have about a 14% margin of error, so tracts near the line could go either way.</>}
      />
    );
  if (id === 'room' && draw !== 'tract')
    return (
      <Key
        label="Lots with Room legend"
        hint={`${ROOM_SENTENCE}`}
        items={[...ROOM_SHARE_STEPS.map(([, c], i) => ({ name: ROOM_SHARE_NAMES[i], color: c })), { name: 'No data', color: NO_DATA }]}
        note={<>Share of the {draw === 'county' ? "county's" : draw === 'zip' ? "ZIP code's" : "town's"} lots with room for a 600 sq ft unit. Statewide: {NUMBERS.roomState} lots with room.</>}
      />
    );
  if (id === 'room')
    return (
      <Key
        label="Lots with Room legend"
        hint={`${m.label}. ${ROOM_SENTENCE}`}
        items={[...m.steps.map(([, c], i) => ({ name: m.names[i], color: c })), { name: 'No data', color: NO_DATA }]}
        note={<>Lots per tract. Solid: measured. Lighter: modelled. Statewide: {NUMBERS.roomState} lots with room.</>}
      />
    );
  return (
    <Key
      label={`${LAYER_NAME[id]} legend`}
      hint={m.label}
      note={growthNote[id]}
      items={[...m.steps.map(([, c], i) => ({ name: m.names[i], color: c })), ...(m.moe && draw === 'tract' ? [{ name: 'Inside the margin of error', color: '#64748b', hatch: true }] : []), { name: 'No data', color: NO_DATA }]}
    />
  );
}

// ------------------------------------------------------------------ settings of the layer that is on
/** One setting: a small label over its control. */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="text-caption font-semibold text-slate-600">{label}</div>
      {children}
    </div>
  );
}

/** The block under the active row with the settings that change this layer only. */
function Settings({ children }: { children: ReactNode }) {
  return (
    <section aria-label="Layer settings" className="space-y-2.5 [&_[role=radio]]:whitespace-nowrap [&_[role=radio]]:px-1.5">
      {children}
    </section>
  );
}

function LayerSettings({ id }: { id: LayerId }) {
  if (id === 'legal')
    return (
      <Settings>
        <RulesPick />
      </Settings>
    );
  if (id === 'forecast')
    return (
      <Settings>
        <ForecastSettings />
      </Settings>
    );
  if (id === 'pays')
    return (
      <Settings>
        <PaysPick />
      </Settings>
    );
  if (id === 'jobs_after' || id === 'jobs_shift')
    return (
      <Settings>
        <JobsPick />
      </Settings>
    );
  if (id === 'window') return <WindowPick />;
  if (id === 'yearly') return <YearPick />;
  return null;
}

/** Jobs: the change from 2019 to 2024, or growth a year after 2019 minus before (the question's "did it change"). */
function JobsPick() {
  const metric = useTool((s) => s.metric);
  const set = useTool((s) => s.set);
  return (
    <Field label="Show">
    <Segmented<MetricId>
      full
      label="Jobs"
      value={metric === 'jobs_shift' ? 'jobs_shift' : 'jobs_after'}
      onChange={(v) => set({ metric: v })}
      className="bg-white/70"
      options={[
        { value: 'jobs_after', label: '2019 to 2024', hint: 'Total change in jobs located here, 2019 to 2024' },
        { value: 'jobs_shift', label: 'After vs before', hint: 'Growth a year after 2019 minus growth a year 2010 to 2019, in points' },
      ]}
    />
    </Field>
  );
}

/** Pays Off: the ADU, the build cost per sq ft and the loan rate. */
const RATES: { value: string; rate: number; label: string; hint: string }[] = [
  { value: 'avg', rate: RATE, label: `${(RATE * 100).toFixed(2)}%`, hint: '30-year fixed, 2026 average (Freddie Mac PMMS). The rate behind the headline numbers' },
  { value: 'now', rate: RATE_NOW, label: `${(RATE_NOW * 100).toFixed(2)}%`, hint: '30-year fixed, latest week in the assumptions file (Freddie Mac PMMS)' },
  { value: 'heq', rate: 0.0875, label: '8.75%', hint: 'Home equity loan, national average, Nov 2026 (Bankrate). Many owners would pay this' },
];
function PaysPick() {
  const costLevel = useTool((s) => s.costLevel);
  const payRate = useTool((s) => s.payRate);
  const adu = useTool((s) => s.adu);
  const set = useTool((s) => s.set);
  const rate = RATES.find((r) => Math.abs(r.rate - payRate) < 1e-6)?.value ?? 'avg';
  return (
    <div className="space-y-2.5">
      <Field label="Pick an ADU">
        <AduSamples bare compact />
      </Field>
      <Field label="Build cost per sq ft">
        <Segmented<CostLevel> full label="Build cost per sq ft" value={costLevel} onChange={(v) => set({ costLevel: v })} options={(['low', 'mid', 'high'] as CostLevel[]).map((l) => ({ value: l, label: `$${COST_PSF[l]}` }))} className="bg-white/70" />
      </Field>
      <Field label="Loan rate">
        <Segmented<string> full label="Loan rate" value={rate} onChange={(v) => set({ payRate: RATES.find((r) => r.value === v)!.rate })} options={RATES.map((r) => ({ value: r.value, label: r.label, hint: r.hint }))} className="bg-white/70" />
      </Field>
      <p className="text-caption leading-snug text-slate-500">
        {BED_LABEL[adu.bed]}, {adu.size.toLocaleString('en-US')} sq ft, plus {Math.round(SOFT * 100)}% soft costs, 30-year loan. Pays off when the tract rent, less {Math.round(OPEX * 100)}% for running costs, covers the payment.
      </p>
    </div>
  );
}

/** Today's rules or the state bill (ADU Rules). */
function RulesPick() {
  const rule = useTool((s) => s.rule);
  const set = useTool((s) => s.set);
  return (
    <div className="space-y-1.5">
      <div className="text-caption font-semibold text-slate-600">Rules</div>
      <Segmented<Rule> full label="Rules" value={rule} onChange={(v) => set({ rule: v })} className="bg-white/70" options={[{ value: 'current', label: 'Today', hint: "Each town's rule today" }, { value: 'hb2186', label: 'HB 2186', hint: 'A statewide rule like HB 2186: one ADU allowed on every home lot. HB 2186 passed the House only. It is not law.' }]} />
      <AnimatePresence initial={false}>
        {rule === 'hb2186' && (
          <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden text-caption leading-snug text-slate-500">
            If a rule like HB 2186 became law. HB 2186 passed the House only. It is not law.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const WINDOWS = Object.keys(WINDOW_LABEL) as Window[];

/** The time slider: one stop per ACS 5-year window, 2010-14 to 2020-24. */
function TimeSlider({ value, onChange }: { value: Window; onChange: (w: Window) => void }) {
  const i = WINDOWS.indexOf(value);
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor="time-slider" className="text-caption font-semibold text-slate-600">
          Time
        </label>
        <span className="text-small font-semibold text-violet-800 tnum">{WINDOW_LABEL[value]}</span>
      </div>
      <input id="time-slider" type="range" className="weight mt-1 w-full" min={0} max={WINDOWS.length - 1} step={1} value={i} aria-valuetext={WINDOW_LABEL[value]} onChange={(e) => onChange(WINDOWS[Number(e.target.value)])} style={{ ['--pct' as string]: `${(i / (WINDOWS.length - 1)) * 100}%` }} />
      <div className="mt-0.5 flex justify-between text-caption text-slate-500 tnum" aria-hidden>
        {WINDOWS.map((w) => (
          <span key={w}>{WINDOW_LABEL[w]}</span>
        ))}
      </div>
    </div>
  );
}

/** Over Time: which measure, and the time slider over the ACS windows. */
function WindowPick() {
  const winVar = useTool((s) => s.winVar);
  const win = useTool((s) => s.win);
  const set = useTool((s) => s.set);
  return (
    <Settings>
      <div className="text-caption font-semibold text-slate-600">Measure</div>
      <Segmented<WindowVar> full label="Measure" value={winVar} onChange={(v) => set({ winVar: v })} className="bg-white/70" options={(Object.keys(WINDOW_VAR_LABEL) as WindowVar[]).map((v) => ({ value: v, label: WINDOW_VAR_LABEL[v] }))} />
      <TimeSlider value={win} onChange={(v) => set({ win: v })} />
    </Settings>
  );
}

function YearLegend() {
  const yearVar = useTool((s) => s.yearVar);
  const year = useTool((s) => s.year);
  return (
    <Key
      label="Towns by Year legend"
      cols={2}
      hint={yearVar === 'pop' ? 'Census population estimates, change since 2010.' : 'Census Building Permits Survey, homes permitted that year per 1,000 people.'}
      items={[...YEAR_STEPS[yearVar].map(([, c], i) => ({ name: YEAR_NAMES[yearVar][i], color: c })), { name: 'No data', color: NO_DATA }]}
      note={yearVar === 'pop' ? <>People, change from 2010 to {year}.</> : <>New homes permitted in {year}, per 1,000 people.</>}
    />
  );
}

const YEARS = Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, i) => YEAR_MIN + i);

/** Towns by Year: the measure, a yearly time slider from 2010 to 2025, and Play. */
function YearPick() {
  const yearVar = useTool((s) => s.yearVar);
  const year = useTool((s) => s.year);
  const set = useTool((s) => s.set);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      const y = useTool.getState().year;
      if (y >= YEAR_MAX) setPlaying(false);
      else set({ year: y + 1 });
    }, 900);
    return () => window.clearInterval(t);
  }, [playing, set]);
  const play = () => {
    if (!playing && year >= YEAR_MAX) set({ year: YEAR_MIN });
    setPlaying(!playing);
  };
  const pct = ((year - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * 100;
  return (
    <Settings>
      <Field label="Measure">
      <Segmented<YearVar> full label="Measure" value={yearVar} onChange={(v) => set({ yearVar: v })} className="bg-white/70" options={(Object.keys(YEAR_VAR_LABEL) as YearVar[]).map((v) => ({ value: v, label: YEAR_VAR_LABEL[v], hint: v === 'pop' ? 'Change in people since 2010' : 'Homes permitted that year per 1,000 people' }))} />
      </Field>
      <div>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="year-slider" className="text-caption font-semibold text-slate-600">
            Year
          </label>
          <span className="text-small font-semibold text-violet-800 tnum" aria-live="polite">{year}</span>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button type="button" onClick={play} aria-label={playing ? 'Pause' : 'Play the years'} data-year-play className="tap grid h-7 w-7 shrink-0 place-items-center rounded-full bg-violet-600 text-white hover:bg-violet-700">
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <input id="year-slider" type="range" className="weight w-full" min={YEAR_MIN} max={YEAR_MAX} step={1} value={year} aria-valuetext={String(year)} onChange={(e) => { setPlaying(false); set({ year: Number(e.target.value) }); }} style={{ ['--pct' as string]: `${pct}%` }} />
        </div>
        <div className="mt-0.5 flex justify-between pl-9 text-caption text-slate-500 tnum" aria-hidden>
          {YEARS.filter((y) => y % 5 === 0 || y === YEAR_MAX).map((y) => (
            <span key={y}>{y}</span>
          ))}
        </div>
      </div>
    </Settings>
  );
}

const FORECASTS: Forecast[] = ['current', 'hb2186', 'sb1346'];
const FORECAST_HINT: Record<Forecast, string> = {
  current: "Each town's rule today",
  hb2186: 'State bill HB 2186 (House). Not law.',
  sb1346: 'A rule like SB 1346 (Senate bill, never voted on). Not law. Would not cover Philadelphia or Pittsburgh.',
};
/** Seconds Play takes from 2026 to 2031, and how often the map is repainted while it runs. */
const PLAY_SECONDS = 6;
const PLAY_STEP_MS = 90;

/** A whole number that glides to its value. */
function Glide({ value }: { value: number }) {
  const v = useMotionValue(value);
  const text = useTransform(v, (x) => Math.round(x).toLocaleString('en-US'));
  useEffect(() => {
    const c = animate(v, value, { duration: 0.5, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [value, v]);
  return <motion.span>{text}</motion.span>;
}

/** ADUs by 2031 as an animation: the map fills in year by year from 2026 to 2031 (Play, and once on opening), a
 *  counter keeps the statewide total, and two choices: the rules, and towns or counties. */
function ForecastSettings() {
  const forecast = useTool((s) => s.forecast);
  const fyear = useTool((s) => s.fyear);
  const set = useTool((s) => s.set);
  const still = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const run = useRef<{ t0: number; from: number; timer: number } | null>(null);

  const stop = () => {
    if (run.current) window.clearInterval(run.current.timer);
    run.current = null;
    setPlaying(false);
  };
  const play = () => {
    stop();
    const from = fyear >= FYEAR_MAX - 0.01 ? FYEAR_MIN : fyear;
    set({ fyear: from, billGain: false });
    const t0 = performance.now();
    const timer = window.setInterval(() => {
      const t = (performance.now() - t0) / 1000;
      const y = Math.min(FYEAR_MAX, from + (t / PLAY_SECONDS) * (FYEAR_MAX - FYEAR_MIN));
      set({ fyear: y });
      if (y >= FYEAR_MAX) stop();
    }, PLAY_STEP_MS);
    run.current = { t0, from, timer };
    setPlaying(true);
  };
  // Opening the layer plays it once. Leaving it stops Play and puts the map back at 2031.
  useEffect(() => {
    if (!still) play();
    return () => {
      if (run.current) window.clearInterval(run.current.timer);
      run.current = null;
      useTool.getState().set({ fyear: FYEAR_MAX });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = HEADLINE.adus_by_2031[forecast];
  const today = HEADLINE.adus_by_2031.current.mid;
  const built = forecast === 'current' ? total.mid * fshare(fyear) : Math.min(today, total.mid) * fshare(fyear) + (total.mid - Math.min(today, total.mid)) * rshare(fyear);
  const shown = Math.floor(fyear + 1e-6);
  const pct = ((fyear - FYEAR_MIN) / (FYEAR_MAX - FYEAR_MIN)) * 100;
  return (
    <>
      <div className="text-caption font-semibold text-slate-600">Rules</div>
      <Segmented<Forecast> full label="Rules" value={forecast} onChange={(v) => set({ forecast: v, billGain: false })} options={FORECASTS.map((f) => ({ value: f, label: FORECAST_LABEL[f], hint: FORECAST_HINT[f] }))} className="bg-white/70" />

      <div className="rounded-2xl bg-white/70 px-3 pb-2.5 pt-2 ring-1 ring-white" data-forecast-counter>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-[26px] font-semibold leading-none text-violet-900 tnum">
            <Glide value={built} />
          </span>
          <span className="text-caption font-semibold text-slate-500 tnum">by {shown}</span>
        </div>
        <p className="mt-0.5 text-caption text-slate-500">ADUs built statewide{forecast !== 'current' ? ', if a rule like this became law' : ''}</p>
        <div className="mt-2.5 flex items-center gap-2">
          <button type="button" onClick={playing ? stop : play} aria-label={playing ? 'Pause' : fyear >= FYEAR_MAX - 0.01 ? 'Replay 2026 to 2031' : 'Play 2026 to 2031'} title={playing ? 'Pause' : fyear >= FYEAR_MAX - 0.01 ? 'Replay' : 'Play'} data-forecast-play className="tap grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-700 text-white shadow-sm hover:bg-violet-800">
            {playing ? <Pause className="h-3.5 w-3.5" /> : fyear >= FYEAR_MAX - 0.01 ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <div className="min-w-0 flex-1">
            <input type="range" aria-label="Year" className="weight w-full" min={FYEAR_MIN} max={FYEAR_MAX} step={0.25} value={fyear} aria-valuetext={String(shown)} onChange={(e) => { stop(); set({ fyear: Number(e.target.value) }); }} style={{ ['--pct' as string]: `${pct}%` }} />
            <div className="mt-0.5 flex justify-between text-[10.5px] text-slate-500 tnum" aria-hidden>
              {[2026, 2027, 2028, 2029, 2030, 2031].map((y) => (
                <span key={y} className={cx(y <= shown && 'font-semibold text-violet-800')}>{String(y).slice(2).padStart(3, "'")}</span>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-1.5 text-caption text-slate-500 tnum" title="Mid case, with the low to high range by 2031. Arithmetic, not a fitted forecast.">
          Range by 2031: {fmt(total.low)} to {fmt(total.high)}
        </p>
      </div>
    </>
  );
}
