import { getStance, STANCE_ORDER } from '../../engine/data/stances';
import type { HeroClassDef, StanceId } from '../../engine/types';
import { RichTermText } from './GameTerms';
import { Tooltip } from './Tooltip';

/** Amber pill for a hero's innate class passive, with its tooltip (and color-coded stances for Guardian). */
export function InnateBadge({ classDef, currentStance }: { classDef: HeroClassDef; currentStance?: StanceId }) {
  return (
    <Tooltip
      content={
        <div className="space-y-1.5 text-[11px] text-slate-300">
          <div className="font-display text-sm text-amber-200">{classDef.innate.name}</div>
          <p>
            <RichTermText text={classDef.innate.description} />
          </p>
          {classDef.id === 'guardian' && (
            <div className="space-y-1 border-t border-white/10 pt-1.5 text-[10px]">
              {STANCE_ORDER.map((id) => {
                const s = getStance(id);
                return (
                  <div key={id} className={id === currentStance ? 'font-semibold' : 'text-slate-400'}>
                    <span style={{ color: s.color }}>{s.name}:</span> <RichTermText text={s.summary} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      }
      width={classDef.id === 'guardian' ? 'w-72' : 'w-60'}
    >
      <span className="rounded border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-200">
        {classDef.innate.name}
      </span>
    </Tooltip>
  );
}
