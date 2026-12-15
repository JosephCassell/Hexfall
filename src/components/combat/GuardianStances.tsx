import {
  BASTION_EXIT_DAMAGE_MULT, BASTION_EXIT_PUSH_BONUS, GUARDIAN_STANCE_SHIFT_AP,
  SENTINEL_EXIT_FREE_MOVES, SENTINEL_EXIT_MP, VANGUARD_EXIT_HEAL,
} from '../../engine/data/constants';
import { getStance, STANCE_ORDER } from '../../engine/data/stances';
import type { StanceId } from '../../engine/types';
import { AbilityIcon } from '../art/AbilityIcon';
import { Tooltip } from '../ui/Tooltip';

const leaving: Record<StanceId, string> = {
  sentinel: `+${SENTINEL_EXIT_FREE_MOVES} free move · +${SENTINEL_EXIT_MP} MP`,
  bastion: `+${Math.round((BASTION_EXIT_DAMAGE_MULT - 1) * 100)}% damage · +${BASTION_EXIT_PUSH_BONUS} push/pull`,
  vanguard: `Heal ${VANGUARD_EXIT_HEAL} HP · Taunt adjacent foes`,
};

interface Props {
  current: StanceId;
  issue: string | null;
  shift: (stance: StanceId) => void;
}

export function GuardianStances({ current, issue, shift }: Props) {
  const active = getStance(current);
  return (
    <div role="group" aria-label="Guardian stances"
      className="flex h-[68px] w-[214px] shrink-0 flex-col justify-between rounded-lg border border-amber-200/25 bg-slate-950/80 px-1 py-0.5">
      <div className="flex items-center justify-between px-1 text-[10px] leading-3">
        <span className="font-semibold uppercase tracking-widest text-amber-100">Stance</span>
        <span className={issue ? 'text-rose-200' : 'text-slate-300'}>
          {issue ?? `Shift · ${GUARDIAN_STANCE_SHIFT_AP} AP · 1/turn`}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1">
        {STANCE_ORDER.map(id => {
          const st = getStance(id);
          const selected = id === current;
          return (
            <Tooltip key={id} width="w-64" content={
              <div className="space-y-1 text-[11px] text-slate-300">
                <div className="font-display text-sm" style={{ color: st.color }}>
                  {selected ? 'Active' : 'Shift to'} {st.name}
                </div>
                {!selected && <p style={{ color: active.color }}>Leave {active.name} · {leaving[current]}</p>}
                <p>{st.description}</p>
                {!selected && <p className="border-t border-white/10 pt-1 text-slate-400">
                  {GUARDIAN_STANCE_SHIFT_AP} AP · Once per turn
                </p>}
                {!selected && issue && <p className="text-rose-300">{issue}</p>}
              </div>
            }>
              <button type="button" aria-pressed={selected} disabled={selected || !!issue}
                onClick={() => shift(id)}
                style={{
                  color: st.color, borderColor: selected ? st.color : st.color + '55',
                  background: `linear-gradient(180deg, ${st.color}${selected ? '46' : '19'}, transparent)`,
                }}
                className={`flex h-9 w-full flex-col items-center justify-center rounded border text-[10px] font-semibold leading-3 transition enabled:hover:brightness-150 enabled:focus-visible:outline-amber-200 ${selected ? '' : 'disabled:opacity-50'}`}>
                <AbilityIcon icon={st.icon} size={16} />
                <span>{selected && <span aria-hidden="true">◆ </span>}{st.name}</span>
              </button>
            </Tooltip>
          );
        })}
      </div>
      <div className="text-center text-[10px] leading-3" style={{ color: active.color }}>
        On exit · {leaving[current]}
      </div>
    </div>
  );
}
