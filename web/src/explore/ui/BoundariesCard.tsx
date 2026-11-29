// "Boundaries": county, municipality (Township or City), census tract and ZIP code outlines on the map
// (boundaries.ts, boundaryLayers.ts). One switch each. The finest of county, municipality and tract that is on also
// sets the level the data layer is drawn at. "Pennsylvania Only" covers the map outside the state (paMask.ts).
import { BOUNDARY_HINT, BOUNDARY_IDS, BOUNDARY_LABEL, useBoundaries, type BoundaryId } from '../boundaries';
import FoldCard, { Switch } from './FoldCard';
import { usePaOnly } from '../paMask';

/** A short sample of each line, as drawn on the map. */
const SAMPLE: Record<BoundaryId, string> = {
  county: 'border-t-2 border-slate-700/80',
  town: 'border-t-[1.5px] border-[#5b4f8a]/80',
  tract: 'border-t border-indigo-600/70',
  zip: 'border-t-[1.5px] border-dashed border-teal-700/80',
};

export default function BoundariesCard() {
  const on = useBoundaries((s) => s.on);
  const setOn = useBoundaries((s) => s.setOn);
  const paOnly = usePaOnly((s) => s.on);
  const setPaOnly = usePaOnly((s) => s.setOn);
  return (
    <FoldCard title="Boundaries" storageKey="m5500.boundariesOpen">
      <div className="space-y-2">
        <div data-boundary="pa-only" className="flex items-center justify-between gap-3 border-b border-stone-900/[0.06] pb-2">
          <span className="flex min-w-0 items-center gap-2" title="Hide the map outside Pennsylvania: the other states, their roads and labels.">
            <span aria-hidden className="h-3 w-4 shrink-0 rounded-[3px] bg-[#cfe3e0] ring-1 ring-slate-700/60" />
            <span id="boundary-pa-label" className="text-small font-semibold text-slate-900">Pennsylvania Only</span>
          </span>
          <Switch on={paOnly} onChange={setPaOnly} labelledBy="boundary-pa-label" />
        </div>
        {BOUNDARY_IDS.map((id) => (
          <div key={id} data-boundary={id} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2" title={BOUNDARY_HINT[id]}>
              <span aria-hidden className={`w-4 shrink-0 ${SAMPLE[id]}`} />
              <span id={`boundary-${id}-label`} className="text-small font-semibold text-slate-900">{BOUNDARY_LABEL[id]}</span>
            </span>
            <Switch on={on[id]} onChange={(v) => setOn(id, v)} labelledBy={`boundary-${id}-label`} />
          </div>
        ))}
      </div>
    </FoldCard>
  );
}
