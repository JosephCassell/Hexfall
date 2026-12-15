import { manaSurgeIssue, meditateIssue } from '../../engine/combat';
import { MAGE_MANA_TO_AP_COST, MEDITATE_AP_COST, MEDITATE_MANA_GAIN } from '../../engine/data/constants';
import { hasNoSpellFocus } from '../../engine/formulas';
import type { AbilityDef, CombatState, Unit } from '../../engine/types';
import { AbilityIcon } from '../art/AbilityIcon';
import { Tooltip } from '../ui/Tooltip';

/** Up-front costs only. Mana earned from hits is resolved during combat. */
export function spellCost(unit: Unit, def: AbilityDef) {
  const allAp = !!def.spendsAllAp && !hasNoSpellFocus(unit);
  return {
    allAp,
    ap: allAp ? unit.ap : def.apCost,
    mana: def.spendsAllMana ? unit.mana : def.manaCost,
  };
}

export function ManaMeter({ unit, spell }: { unit: Unit; spell?: AbilityDef | null }) {
  const cost = spell && spellCost(unit, spell);
  const remaining = unit.mana - (cost?.mana ?? 0);
  return (
    <Tooltip inline content={
      <div className="space-y-1.5 text-[11px] leading-snug text-slate-300">
        <p className="font-display text-sm text-cyan-200">Mana · {unit.mana}/{unit.maxMana}</p>
        <p>Recover 1 Mana at the start of each turn. The staff crystal and floating spell grow as Mana fills.</p>
        {spell && cost && <p className="text-amber-200">{spell.name} costs {cost.mana} Mana and {cost.ap} AP{cost.allAp ? ' (all remaining AP)' : ''}. Gold crystals show Mana spent before any refunds.</p>}
      </div>
    }>
      <span className="inline-flex items-center gap-1.5 rounded border border-sky-300/25 bg-sky-950/50 px-1.5 py-1 text-[10px] font-semibold text-sky-100">
        Mana {unit.mana}/{unit.maxMana}
        <span aria-hidden className="flex gap-0.5">
          {Array.from({ length: unit.maxMana }, (_, i) => (
            <svg key={i} width="8" height="12" viewBox="0 0 8 12"
              className={i >= unit.mana ? 'text-slate-500' : i >= remaining ? 'text-amber-300' : 'text-cyan-300'}>
              <path d="M4 1L7.25 6L4 11L.75 6Z" fill={i < unit.mana ? 'currentColor' : 'none'} stroke="currentColor" />
              {i < unit.mana && <path d="M4 1L4 7L1 6Z" fill="white" opacity=".65" />}
            </svg>
          ))}
        </span>
        {cost && cost.mana > 0 && <span className="text-amber-200">→ {remaining}</span>}
        {cost && cost.ap > 0 && <span className="border-l border-sky-200/20 pl-1.5 text-amber-200">−{cost.ap} AP</span>}
      </span>
    </Tooltip>
  );
}

interface Props {
  combat: CombatState;
  unit: Unit;
  locked: boolean;
  surge: () => void;
  meditate: () => void;
}

export function ManaActions({ combat, unit, locked, surge, meditate }: Props) {
  const surgeBlock = locked ? 'Not your turn' : manaSurgeIssue(combat, unit.id);
  const meditationBlock = locked ? 'Not your turn' : meditateIssue(combat, unit.id);
  const button = 'flex h-[68px] w-[94px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border text-[10px] font-semibold transition-colors disabled:opacity-50';
  return (
    <div className="flex gap-1.5">
      {unit.defId === 'mage' && (
        <Tooltip width="w-56" content={
          <div className="space-y-1 text-[11px] text-slate-300">
            <div className="font-display text-sm text-fuchsia-200">Arcane Surge</div>
            <p>Spend {MAGE_MANA_TO_AP_COST} Mana for 1 extra AP this turn. Once per turn.</p>
            {surgeBlock ? <p className="text-rose-300">{surgeBlock}</p> :
              <p className="text-cyan-200">{unit.mana - MAGE_MANA_TO_AP_COST} Mana and {unit.ap + 1} AP after Surge</p>}
          </div>
        }>
          <button type="button" onClick={surge} disabled={!!surgeBlock}
            className={`${button} border-fuchsia-400/40 bg-fuchsia-500/10 text-fuchsia-100 enabled:hover:bg-fuchsia-500/25`}>
            <AbilityIcon icon="bolt" size={16} />
            Arcane Surge
            <span className="text-[9px] text-fuchsia-200">{unit.manaToApUsed ? 'Used this turn' : `${MAGE_MANA_TO_AP_COST} Mana → +1 AP`}</span>
          </button>
        </Tooltip>
      )}
      <Tooltip width="w-60" content={
        <div className="space-y-1 text-[11px] text-slate-300">
          <div className="font-display text-sm text-sky-200">Meditate (X)</div>
          <p>Spend {MEDITATE_AP_COST} AP to regain {MEDITATE_MANA_GAIN} Mana and end your turn. Available from turn 2.</p>
          {meditationBlock && <p className="text-rose-300">{meditationBlock}</p>}
        </div>
      }>
        <button type="button" onClick={meditate} disabled={!!meditationBlock} aria-keyshortcuts="X"
          className={`${button} relative border-sky-400/30 bg-sky-500/10 text-sky-100 enabled:hover:bg-sky-500/25`}>
          <span className="absolute left-1.5 top-1 text-[9px] text-sky-200/70">X</span>
          <AbilityIcon icon="star" size={14} />
          Meditate
          <span className="text-[9px] leading-tight text-sky-200">{MEDITATE_AP_COST} AP → +{MEDITATE_MANA_GAIN} Mana<br />Ends turn</span>
        </button>
      </Tooltip>
    </div>
  );
}
