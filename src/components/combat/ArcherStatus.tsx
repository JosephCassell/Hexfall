import { MOVE_AP_COST, STEADY_CRIT_BONUS } from '../../engine/data/constants';
import { passiveTotal } from '../../engine/stats';
import type { Unit } from '../../engine/types';
import { Tooltip } from '../ui/Tooltip';

export function archerMoveHint(unit: Unit) {
  const cost = (unit.freeMoves ?? 0) > 0 ? '0 AP' : (unit.prep ?? 0) > 0 ? '1 Prep (0 AP)' : `${MOVE_AP_COST} AP`;
  const protectedMove = !unit.steadyMoveUsed && passiveTotal(unit.passives, 'steadyMove') > 0;
  const effect = !unit.steady ? 'You remain unsteady.' : protectedMove ? 'You keep Steady.' : 'You lose Steady.';
  return `Your next move costs ${cost}. ${effect}`;
}

export function ArcherStatus({ unit }: { unit: Unit }) {
  const prep = unit.prep ?? 0;
  return (
    <Tooltip inline content={
      <div className="space-y-2 text-[11px] leading-snug text-slate-300">
        <p><b className="text-emerald-200">Prep</b> resets to {unit.maxPrep} each turn. Use it for movement, setup abilities, heavy shots or items. The chest clasp glows while you have Prep.</p>
        <p><b className="text-emerald-200">Steady</b> lights the hood gem and grants +{STEADY_CRIT_BONUS}% crit chance. Losing it reduces ranged reach and area size until your next turn.</p>
        <p className="border-t border-white/10 pt-1.5 text-slate-100">{archerMoveHint(unit)}</p>
      </div>
    }>
      <span className="inline-flex items-center overflow-hidden rounded border border-emerald-300/25 bg-emerald-950/60 text-[10px] font-semibold">
        <span className={`inline-flex items-center gap-1 px-1.5 py-1 ${prep ? 'text-emerald-200' : 'text-slate-400'}`}>
          <svg aria-hidden width="10" height="12" viewBox="0 0 10 12">
            <path d="M5 1L9 6L5 11L1 6Z" stroke="currentColor" fill={prep ? 'currentColor' : 'none'} />
          </svg>
          Prep {prep}/{unit.maxPrep}
        </span>
        <span className={`inline-flex items-center gap-1 border-l border-white/10 px-1.5 py-1 ${unit.steady ? 'bg-emerald-400/15 text-emerald-100' : 'bg-amber-400/15 text-amber-200'}`}>
          <svg aria-hidden width="13" height="13" viewBox="0 0 16 16" stroke="currentColor" fill="none" strokeWidth="1.5">
            <circle cx="8" cy="8" r="5" />
            <path d={unit.steady ? 'M8 0V5M8 11V16M0 8H5M11 8H16' : 'M2 14L14 2'} />
          </svg>
          {unit.steady ? `Steady +${STEADY_CRIT_BONUS}% crit` : 'Unsteady'}
        </span>
      </span>
    </Tooltip>
  );
}
