/**
 * HUD above a unit: HP bar (with incoming-damage preview), shield, AP/MP pips for heroes,
 * status icons and attribute badges. Plain DOM in a ScreenLabel, so it stays crisp at every zoom/angle.
 */

import { getStance } from '../../engine/data/stances';
import { getStatus } from '../../engine/data/statuses';
import type { Unit } from '../../engine/types';
import type { UnitView } from '../../store/gameStore';
import { AbilityIcon } from '../../components/art/AbilityIcon';

export function UnitInfo({ unit, view, hero, previewDamage }: { unit: Unit; view: UnitView; hero: boolean; previewDamage: number }) {
  const hpPct = Math.max(0, Math.min(1, view.hp / unit.maxHp));
  const afterPct = Math.max(0, (view.hp - previewDamage) / unit.maxHp);
  const hpColor = hpPct > 0.6 ? '#22c55e' : hpPct > 0.3 ? '#f59e0b' : '#ef4444';
  const stance = unit.stance ? getStance(unit.stance) : null;
  return (
      <div className="flex select-none flex-col items-center gap-0.5">
        {stance && (
          <span
            className="rounded-sm border bg-[#0b0d14]/90 px-1 text-[7px] font-black uppercase leading-[10px] tracking-wider"
            style={{ borderColor: stance.color, color: stance.color }}
          >
            {stance.short}
          </span>
        )}
        {unit.statuses.length > 0 && (
          <div className="flex gap-0.5">
            {unit.statuses.map((st) => {
              const def = getStatus(st.id);
              return (
                <span
                  key={st.id}
                  className="flex h-3.5 w-3.5 items-center justify-center rounded-full border bg-[#0b0d14]"
                  style={{ borderColor: def.color, color: def.color }}
                >
                  <AbilityIcon icon={def.icon} size={9} strokeWidth={2.4} />
                </span>
              );
            })}
          </div>
        )}
        <div className="flex items-center gap-1">
          {view.shield > 0 && (
            <span className="rounded-sm border border-sky-300 bg-sky-950 px-0.5 text-[8px] font-black leading-[11px] text-sky-100">{view.shield}</span>
          )}
          <div className="relative h-[9px] w-12 overflow-hidden rounded-[3px] border border-black bg-[#05060b] shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
            <div className="absolute inset-y-0 left-0 transition-[width] duration-200" style={{ width: `${hpPct * 100}%`, background: hpColor }} />
            {previewDamage > 0 && (
              <div
                className="anim-danger absolute inset-y-0 bg-red-200"
                style={{ left: `${afterPct * 100}%`, width: `${Math.max(0, hpPct - afterPct) * 100}%` }}
              />
            )}
            {view.shield > 0 && (
              <div className="absolute inset-y-0 left-0 bg-sky-400/55" style={{ width: `${Math.min(1, view.shield / unit.maxHp) * 100}%` }} />
            )}
            <span className="absolute inset-0 text-center text-[7.5px] font-black leading-[8px] text-white [text-shadow:0_0_2px_#000,0_0_2px_#000]">
              {view.hp}
            </span>
          </div>
          {hero && <span className="rounded-full border border-cyan-400 bg-cyan-950 px-1 text-[8px] font-black leading-[11px] text-cyan-100">{unit.mp}</span>}
        </div>
        {hero && (
          <div className="flex gap-0.5">
            {Array.from({ length: Math.max(unit.maxAp, unit.ap) }, (_, i) => (
              <span key={i} className="h-1.5 w-1.5 rotate-45 border border-black" style={{ background: i < unit.ap ? '#fcd34d' : '#1e2235' }} />
            ))}
          </div>
        )}
        {(unit.attributes.length > 0 || unit.boss || unit.elite) && (
          <div className="flex gap-0.5 text-[7.5px] font-bold uppercase tracking-wide text-amber-200">
            {unit.boss && <span className="rounded-sm bg-black/70 px-0.5">Boss</span>}
            {unit.elite && <span className="rounded-sm bg-black/70 px-0.5 text-amber-300">Elite</span>}
            {unit.attributes.map((a) => (
              <span key={a} className="rounded-sm bg-black/70 px-0.5">
                {a}
              </span>
            ))}
          </div>
        )}
      </div>
  );
}
