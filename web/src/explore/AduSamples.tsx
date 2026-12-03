// "Pick an ADU": four sample units with small line drawings, plus "Custom" when the controls match none.
import { SAMPLES, footprint, sampleOf } from '../lib/adu';
import { cx } from '../lib/cx';
import { BED_LABEL } from '../lib/numbers';
import { useTool } from './store';

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/** Line drawings, one per sample: a ground line, the unit, a door and windows. */
function Drawing({ id, small }: { id: string; small?: boolean }) {
  return (
    <svg viewBox="0 0 64 40" className={small ? 'h-6 w-10' : 'h-10 w-16'} aria-hidden>
      <path d="M2 36h60" {...S} strokeOpacity={0.35} />
      {id === 'studio' && (
        <>
          <path d="M22 36V22l10-8 10 8v14z" {...S} />
          <rect x="29" y="27" width="6" height="9" rx="1" {...S} />
          <path d="M45 34c2-4 6-4 8 0" {...S} strokeOpacity={0.45} />
        </>
      )}
      {id === 'br1' && (
        <>
          <path d="M14 36V21l14-9 14 9v15z" {...S} />
          <rect x="18" y="25" width="6" height="5" rx="1" {...S} />
          <rect x="30" y="27" width="6" height="9" rx="1" {...S} />
          <path d="M46 34c2-5 8-5 10 0" {...S} strokeOpacity={0.45} />
        </>
      )}
      {id === 'br2' && (
        <>
          <path d="M8 36V22l12-8h22l12 8v14z" {...S} />
          <rect x="13" y="25" width="7" height="5" rx="1" {...S} />
          <rect x="24" y="25" width="7" height="5" rx="1" {...S} />
          <rect x="40" y="27" width="6" height="9" rx="1" {...S} />
        </>
      )}
      {id === 'garage' && (
        <>
          <path d="M18 36V16l14-9 14 9v20z" {...S} />
          <rect x="22" y="25" width="20" height="11" rx="1" {...S} />
          <path d="M22 29h20M22 32.5h20" {...S} strokeOpacity={0.45} />
          <rect x="25" y="15" width="6" height="5" rx="1" {...S} />
          <rect x="33" y="15" width="6" height="5" rx="1" {...S} />
        </>
      )}
      {id === 'custom' && (
        <>
          <path d="M16 36V22l16-10 16 10v14z" {...S} strokeDasharray="3 2.5" />
          <path d="M28 26h8M32 22v8" {...S} />
        </>
      )}
    </svg>
  );
}

function Card({ id, name, line, on, onClick, small }: { id: string; name: string; line: string; on: boolean; onClick?: () => void; small?: boolean }) {
  // The picked card is marked in place (no sliding highlight: it flew in from odd places when the fold opened).
  return (
    <button type="button" onClick={onClick} aria-pressed={on} disabled={!onClick} className={cx('tap flex min-w-0 flex-col items-start rounded-2xl text-left', small ? 'p-2' : 'p-2.5', ' transition-[background-color,box-shadow,color] duration-200', on ? 'bg-violet-50 text-violet-900 shadow-[inset_0_0_0_2px_rgb(79_145_139)]' : 'bg-white/90 text-slate-700 shadow-[inset_0_0_0_1px_rgb(231_229_228)] hover:shadow-[inset_0_0_0_1px_rgb(127_178_173)]', !onClick && 'cursor-default')}>
      <Drawing id={id} small={small} />
      <span className="mt-1 text-small font-semibold leading-tight">{name}</span>
      <span className="text-[11px] leading-tight text-slate-500">{line}</span>
    </button>
  );
}

/** `bare`: without its own heading, inside a block that already says "Pick an ADU". `compact`: small cards with the
 *  size only, for the left panel. */
export default function AduSamples({ bare, compact }: { bare?: boolean; compact?: boolean }) {
  const adu = useTool((s) => s.adu);
  const setAdu = useTool((s) => s.setAdu);
  const current = sampleOf(adu);
  return (
    <section aria-label="Pick an ADU">
      {!bare && <h3 className="mb-2 text-caption font-semibold uppercase tracking-[0.12em] text-slate-500">Pick an ADU</h3>}
      <div className="grid grid-cols-2 gap-2">
        {SAMPLES.map((s) => (
          <Card key={s.id} small={compact} id={s.id} name={s.name} line={compact ? `${s.adu.size} sq ft${s.adu.stories === 2 ? ', 2 stories' : ''}` : `${s.adu.size} sq ft · ${s.adu.stories} ${s.adu.stories === 2 ? 'stories' : 'story'}${s.adu.stories === 2 ? ` (${footprint(s.adu)} footprint)` : ''}`} on={current?.id === s.id} onClick={() => setAdu(s.adu)} />
        ))}
        {!current && <Card small={compact} id="custom" name="Custom" line={`${BED_LABEL[adu.bed]} · ${adu.size} sq ft · ${adu.stories} ${adu.stories === 2 ? 'stories' : 'story'}`} on />}
      </div>
    </section>
  );
}
