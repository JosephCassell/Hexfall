import { getStatus } from '../../engine/data/statuses';
import { COMBOS, STATUS_COMBOS } from '../../engine/combos';
import { describeStatus } from '../../engine/describe';
import type { StatusInstance } from '../../engine/types';
import { AbilityIcon } from '../art/AbilityIcon';
import { Tooltip } from './Tooltip';

export function StatusBadge({ status }: { status: StatusInstance }) {
  const def = getStatus(status.id);
  return (
    <Tooltip
      width="w-56"
      content={
        <div className="space-y-1 text-xs leading-snug text-slate-300">
          <p>{describeStatus(status.id, status.potency, status.duration)}</p>
          {(STATUS_COMBOS[status.id] ?? []).map((c) => (
            <p key={c} className="text-[11px]">
              <b style={{ color: COMBOS[c].color }}>{COMBOS[c].name}:</b> {COMBOS[c].text}
            </p>
          ))}
        </div>
      }
    >
      <span
        className="inline-flex items-center gap-0.5 rounded border px-1 py-0.5 text-[10px] font-semibold"
        style={{ borderColor: `${def.color}66`, color: def.color, background: `${def.color}14` }}
      >
        <AbilityIcon icon={def.icon} size={11} strokeWidth={2.2} />
        {status.potency > 0 && <span>{status.potency}</span>}
        <span className="text-slate-400">{status.duration}t</span>
      </span>
    </Tooltip>
  );
}
