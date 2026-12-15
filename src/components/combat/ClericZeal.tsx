import type { AbilityDef, Unit } from '../../engine/types';
import { passiveTotal } from '../../engine/stats';
import { Tooltip } from '../ui/Tooltip';

/** The store tracks extra infusion. The player chooses the total cost, including Mend's first point. */
export function zealPreview(unit: Unit, def: AbilityDef, extra: number) {
  const available = unit.zeal ?? 0;
  const base = def.zealCost ?? 0;
  const maximum = def.variableZeal ? Math.max(0, available - base) : 0;
  const infusion = Math.max(0, Math.min(maximum, Math.floor(extra)));
  const cost = def.spendsAllZeal ? available : base + infusion;
  const left = Math.max(0, available - cost);
  const smiteBonus = def.id === 'c_smite' || def.id === 'c_zealous_strike' ? passiveTotal(unit.passives, 'smiteZealBonus') : 0;
  let damage = 0;
  let heal = 0;
  let onHit = 0;
  for (const e of def.effects) {
    if (e.type === 'heal') heal += (e.perZealSpent ?? 0) * infusion;
    if (e.type === 'damage') {
      damage += ((e.perZealSpent ?? 0) + smiteBonus) * infusion;
      if (e.zealOnHit && !e.zealOnHit.ifStatus && (!e.zealOnHit.ifNoZealSpent || !cost)) onHit += e.zealOnHit.amount;
    }
  }
  return { base, maximum, infusion, cost, left, damage, heal, gain: Math.max(0, Math.min(onHit, (unit.maxZeal ?? 0) - left)) };
}

export function ZealMeter({ unit, cost = 0 }: { unit: Unit; cost?: number }) {
  const amount = unit.zeal ?? 0;
  const max = unit.maxZeal ?? 0;
  return (
    <Tooltip inline content={
      <div className="space-y-1.5 text-[11px] leading-snug text-slate-300">
        <p className="font-display text-sm text-purple-200">Zeal · {amount}/{max}</p>
        <p>Zeal carries over between turns. Hit with uninfused Smite or Zealous Strike to gain 1 Zeal.</p>
        <p>Spend Zeal on sacred abilities or infuse extra points to strengthen a spell. The halo brightens as Zeal builds.</p>
        {cost > 0 && <p className="text-amber-200">Gold stars show the {cost} Zeal this cast will spend.</p>}
      </div>
    }>
      <span className="inline-flex items-center gap-1.5 rounded border border-purple-300/25 bg-purple-950/40 px-1.5 py-1 text-[10px] font-semibold text-purple-100">
        Zeal {amount}/{max}
        <span aria-hidden className="inline-flex items-center gap-px">
          {Array.from({ length: max }, (_, i) => (
            <svg key={i} width="10" height="12" viewBox="0 0 12 14"
              className={i >= amount ? 'text-slate-500' : i >= amount - cost ? 'text-amber-300' : 'text-purple-300'}>
              <path d="M6 1L7.6 5.3L11 7L7.6 8.7L6 13L4.4 8.7L1 7L4.4 5.3Z" stroke="currentColor" fill={i < amount ? 'currentColor' : 'none'} />
            </svg>
          ))}
        </span>
      </span>
    </Tooltip>
  );
}

interface Props {
  unit: Unit;
  def: AbilityDef;
  extra: number;
  onChange: (extra: number) => void;
}

export function ZealInfusion({ unit, def, extra, onChange }: Props) {
  const p = zealPreview(unit, def, extra);
  if (!p.maximum) return null;
  return (
    <div className="panel absolute bottom-full left-1/2 z-20 mb-2 w-max max-w-full -translate-x-1/2 rounded-xl border-purple-300/35 bg-slate-950/95 px-3 py-2 shadow-xl">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-5 text-[11px]">
        <span className="font-display text-xs text-amber-100">{def.name} · Infuse Zeal</span>
        <span className="text-slate-300">
          <b className="text-amber-200">{p.cost} spent</b> · {p.left} left
          {p.gain > 0 && <span className="text-purple-200"> · +{p.gain} on hit</span>}
        </span>
      </div>
      <div role="group" aria-label="Total Zeal cost" className="flex flex-wrap gap-1">
        {Array.from({ length: p.maximum + 1 }, (_, i) => {
          const choice = zealPreview(unit, def, i);
          const picked = p.infusion === i;
          return (
            <button key={i} type="button" aria-pressed={picked} onClick={() => onChange(i)}
              className={`flex min-w-12 flex-1 flex-col items-center rounded-md border px-1.5 py-1 text-xs font-bold transition-colors focus-visible:outline-amber-200 ${
                picked ? 'border-amber-300 bg-amber-400/15 text-amber-100' : 'border-purple-300/20 bg-purple-400/5 text-purple-200 hover:bg-purple-400/20'
              }`}>
              <span>{choice.cost} ✦</span>
              <span className="whitespace-nowrap text-[9px] font-medium">
                {choice.damage ? `+${choice.damage} dmg` : choice.heal ? `+${choice.heal} HP` : 'Base'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
