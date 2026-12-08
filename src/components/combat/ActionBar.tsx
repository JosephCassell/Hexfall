import { abilityForClass, getAbility } from '../../engine/data/abilities';
import {
  GUARDIAN_STANCE_SHIFT_AP,
  MAGE_MANA_TO_AP_COST,
  MAX_ABILITIES,
  MAX_PASSIVES,
  MEDITATE_AP_COST,
  MEDITATE_MANA_GAIN,
  ROGUE_SLIP_AWAY_COST,
} from '../../engine/data/constants';
import { activeIndices, isPassiveAbility } from '../../engine/kit';
import { getHeroClass, isHeroClassId } from '../../engine/data/heroes';
import { getStance, STANCE_ORDER } from '../../engine/data/stances';
import type { StanceId } from '../../engine/types';
import { activeUnit, getUnit, statusFlags } from '../../engine/state';
import { canUseConsumable, consumableAbilityFor, guardIssue, manaSurgeIssue, meditateIssue, shiftStanceIssue, slipAwayIssue } from '../../engine/combat';
import { getItem } from '../../engine/data/items';
import { reactionAbilityIndex } from '../../engine/formulas';
import { passiveTotal } from '../../engine/stats';
import { canCast } from '../../engine/targeting';
import { useGame } from '../../store/gameStore';
import { AbilityIcon } from '../art/AbilityIcon';
import { AbilityTooltipContent, ApPips, LevelStars, MalicePips, ManaPips, PrepBadge, StanceBadge, ZealPips } from '../ui/AbilityTooltip';
import { InnateBadge } from '../ui/InnateBadge';
import { Portrait } from '../ui/Portrait';
import { Tooltip } from '../ui/Tooltip';
import { tutorialCastIssue } from '../../tutorial/script';

export function ActionBar() {
  const combat = useGame((s) => s.combat);
  const selectedUnitId = useGame((s) => s.selectedUnitId);
  const selectedAbility = useGame((s) => s.selectedAbility);
  const selectedConsumable = useGame((s) => s.selectedConsumable);
  const selectedZeal = useGame((s) => s.selectedZeal);
  const selectedStance = useGame((s) => s.selectedStance);
  const isAnimating = useGame((s) => s.isAnimating);
  const selectAbility = useGame((s) => s.selectAbility);
  const selectConsumable = useGame((s) => s.selectConsumable);
  const setSelectedZeal = useGame((s) => s.setSelectedZeal);
  const setSelectedStance = useGame((s) => s.setSelectedStance);
  const undoMove = useGame((s) => s.undoMove);
  const guard = useGame((s) => s.guard);
  const meditate = useGame((s) => s.meditate);
  const manaSurge = useGame((s) => s.manaSurge);
  const slipAway = useGame((s) => s.slipAway);
  const shiftStance = useGame((s) => s.shiftStance);
  const tutorial = useGame((s) => s.tutorial);
  const maxAbilities = useGame((s) => (s.devMode ? MAX_ABILITIES : (s.runModifiers.maxAbilities ?? MAX_ABILITIES)));
  if (!combat) return null;
  const unit = selectedUnitId ? getUnit(combat, selectedUnitId) : undefined;
  const turnUnit = activeUnit(combat);
  const deploying = combat.phase === 'DEPLOY';
  const locked = isAnimating || deploying || !turnUnit || turnUnit.id !== unit?.id;

  if (!unit || !unit.alive || !isHeroClassId(unit.defId)) {
    const waiting = turnUnit && turnUnit.team === 'enemy' ? `${turnUnit.name} is acting…` : isAnimating ? 'Resolving…' : 'Waiting…';
    return (
      <div className="panel flex h-[92px] items-center justify-center text-sm text-slate-500">{waiting}</div>
    );
  }
  const cls = getHeroClass(unit.defId);
  const flags = statusFlags(unit);
  const actives = activeIndices(unit.abilities);
  const passives = unit.abilities.flatMap((a, i) => (isPassiveAbility(a.id) ? [i] : []));

  /** One kit slot; `hotkey` is its 1–5 key (passives have none). */
  const renderSlot = (i: number, hotkey: number | null) => {
    const inst = unit.abilities[i];
    const def = abilityForClass(getAbility(inst.id), unit.defId);
    const check = canCast(unit, i);
    const active = selectedAbility === i;
    const passive = !!def.passive;
    const variableZealReady = !!def.variableZeal && (unit.zeal ?? 0) > (def.zealCost ?? 0) && check.ok;
    const stanceEffect = def.effects.find((e): e is { type: 'stance'; stance: StanceId } => e.type === 'stance');
    const tutorialIssue = passive ? null : tutorialCastIssue(tutorial, combat, unit, i);
    const disabled = locked || !check.ok || !!tutorialIssue;
    return (
      <Tooltip key={`${inst.id}-${i}`} content={<AbilityTooltipContent abilityId={inst.id} level={inst.level} classId={unit.defId} />}>
        <button
          type="button"
          disabled={disabled}
          onClick={() => selectAbility(i)}
          className={`group relative flex h-[68px] ${passive ? 'w-[84px]' : 'w-[104px]'} flex-col items-center justify-center gap-1 rounded-lg border transition-all ${
            active
              ? 'border-amber-300 bg-amber-400/15 shadow-[0_0_20px_-4px_rgba(251,191,36,0.8)]'
              : variableZealReady
                ? 'border-purple-400/70 bg-purple-500/15 shadow-[0_0_16px_-4px_rgba(192,132,252,0.6)] hover:-translate-y-0.5 hover:border-purple-300'
                : 'border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.01] hover:-translate-y-0.5 hover:border-violet-400/60'
          } ${passive ? 'cursor-default border-amber-300/40 bg-amber-300/[0.04]' : disabled ? 'opacity-45 grayscale' : ''}`}
        >
          {hotkey !== null && <span className="absolute left-1.5 top-1 text-[9px] font-bold text-slate-500">{hotkey}</span>}
          {passive ? (
            <span className="absolute right-1.5 top-1 text-[8px] font-bold uppercase tracking-wider text-amber-300">Passive</span>
          ) : (
            <span className="absolute right-1.5 top-1.5 flex items-center gap-1">
              <ManaPips cost={def.manaCost} />
              <MalicePips cost={def.maliceCost ?? 0} />
              <ZealPips cost={def.zealCost ?? 0} variable={def.variableZeal} />
              <PrepBadge cost={def.prepCost ?? 0} />
              <ApPips cost={def.apCost} />
            </span>
          )}
          {!passive && def.requiresStance && (
            <span className="pointer-events-none absolute bottom-1 left-1 z-10 flex" title={`Only in ${def.requiresStance} stance`}>
              <StanceBadge stance={def.requiresStance} compact />
            </span>
          )}
          {!check.ok && check.reason?.startsWith('Needs ') && !locked && (
            <span className="pointer-events-none absolute left-7 top-1 text-[7px] font-bold uppercase leading-none text-sky-200">
              {check.reason.replace('Needs ', 'Need ').replace(' stance', '')}
            </span>
          )}
          {!passive && (stanceEffect || def.variableStance) && (
            <span className="pointer-events-none absolute bottom-1 right-1 z-10 flex">
              <StanceBadge stance={def.variableStance ? undefined : stanceEffect?.stance} variable={def.variableStance} compact />
            </span>
          )}
          {!check.ok && check.reason === 'Not enough mana' && !locked && (
            <span className="pointer-events-none absolute left-7 top-1 text-[7px] font-bold uppercase leading-none text-sky-300">
              Need mana
            </span>
          )}
          {!check.ok && check.reason === 'Not enough malice' && !locked && (
            <span className="pointer-events-none absolute left-7 top-1 text-[7px] font-bold uppercase leading-none text-rose-300">
              Need malice
            </span>
          )}
          {!check.ok && check.reason === 'Not enough zeal' && !locked && (
            <span className="pointer-events-none absolute left-7 top-1 text-[7px] font-bold uppercase leading-none text-purple-300">
              Need zeal
            </span>
          )}
          {!check.ok && check.reason === 'Not enough prep' && !locked && (
            <span className="pointer-events-none absolute left-7 top-1 text-[7px] font-bold uppercase leading-none text-emerald-300">
              Need prep
            </span>
          )}
          {tutorialIssue && check.ok && !locked && (
            <span className="pointer-events-none absolute left-5 top-1 text-[7px] font-bold uppercase leading-none text-amber-300">
              {tutorialIssue}
            </span>
          )}
          {variableZealReady && (
            <span className="pointer-events-none absolute left-5 top-1 text-[7px] font-bold uppercase leading-none text-purple-300">
              Infuse
            </span>
          )}
          <span className={active ? 'text-amber-200' : passive ? 'text-amber-200' : 'text-violet-200'}>
            <AbilityIcon icon={def.icon} size={24} />
          </span>
          <span className="max-w-full truncate px-1 text-[10px] font-semibold text-slate-200">{def.name}</span>
          <span className="absolute bottom-0.5 text-[8px]">
            <LevelStars level={inst.level} />
          </span>
          {inst.cooldown > 0 && (
            <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/70 font-display text-xl text-slate-200">
              {inst.cooldown}
            </span>
          )}
        </button>
      </Tooltip>
    );
  };

  const activeDef = selectedAbility !== null && unit.abilities[selectedAbility] ? getAbility(unit.abilities[selectedAbility].id) : null;
  const baseZealCost = activeDef?.zealCost ?? 0;
  const maxExtraZeal = Math.max(0, (unit.zeal ?? 0) - baseZealCost);
  const smiteBonus = activeDef?.id === 'c_smite' || activeDef?.id === 'c_zealous_strike' ? passiveTotal(unit.passives, 'smiteZealBonus') : 0;
  const perZealDmg = (activeDef?.effects.reduce((sum, e) => (e.type === 'damage' ? sum + (e.perZealSpent ?? 0) : sum), 0) ?? 0) + smiteBonus;
  const perZealHeal = activeDef?.effects.reduce((sum, e) => (e.type === 'heal' ? sum + (e.perZealSpent ?? 0) : sum), 0) ?? 0;
  const clampedZeal = Math.max(0, Math.min(maxExtraZeal, selectedZeal));
  const currentStance = unit.stance ?? 'sentinel';
  const stanceChoices = STANCE_ORDER.filter((id) => id !== currentStance);
  const activeStanceChoice = selectedStance && selectedStance !== currentStance ? selectedStance : stanceChoices[0];

  return (
    <div className="relative">
      {!locked && activeDef?.variableStance && (
        <div className="panel absolute bottom-full left-1/2 z-20 mb-2 flex -translate-x-1/2 items-center gap-2 border-sky-400/40 px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-200">Shift Stance</span>
          <div className="flex items-center gap-1.5">
            {stanceChoices.map((id) => {
              const st = getStance(id);
              const picked = activeStanceChoice === id;
              return (
                <Tooltip
                  key={id}
                  content={
                    <div className="space-y-1 text-[11px] text-slate-300">
                      <div className="font-display text-sm" style={{ color: st.color }}>
                        {st.name}
                      </div>
                      <p>{st.description}</p>
                    </div>
                  }
                  width="w-60"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedStance(id)}
                    style={
                      picked
                        ? { borderColor: st.color, backgroundColor: `${st.color}30`, color: st.color, boxShadow: `0 0 10px ${st.color}66` }
                        : { borderColor: 'rgba(255,255,255,0.12)', color: st.color }
                    }
                    className={`inline-flex items-center gap-1 rounded border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                      picked ? '' : 'bg-white/[0.04] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <AbilityIcon icon={st.icon} size={12} />
                    {st.name}
                  </button>
                </Tooltip>
              );
            })}
          </div>
        </div>
      )}
      {!locked && activeDef?.variableZeal && maxExtraZeal > 0 && (
        <div className="panel absolute bottom-full left-1/2 z-20 mb-2 flex -translate-x-1/2 items-center gap-2 border-purple-400/40 px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-200">
            Infuse Zeal <span className="text-slate-400">({unit.zeal ?? 0} avail)</span>
          </span>
          <div className="flex items-center gap-1">
            {Array.from({ length: maxExtraZeal + 1 }, (_, z) => {
              const picked = clampedZeal === z;
              const totalZeal = baseZealCost + z;
              const bonusLabel = z > 0 && perZealDmg > 0 ? ` (+${z * perZealDmg})` : z > 0 && perZealHeal > 0 ? ` (+${z * perZealHeal} HP)` : '';
              return (
                <button
                  key={z}
                  type="button"
                  onClick={() => setSelectedZeal(z)}
                  className={`rounded border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                    picked
                      ? 'border-purple-300 bg-purple-500/30 text-purple-100 shadow-[0_0_10px_rgba(192,132,252,0.5)]'
                      : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-purple-300/50 hover:text-purple-200'
                  }`}
                >
                  {totalZeal}✦{bonusLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div data-tutorial="action-bar" className="panel flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="flex items-center gap-3 pr-2">
        <Portrait defId={unit.defId} size={56} />
        <div className="leading-tight">
          <div className="flex items-center gap-2">
            <span className="font-display text-base text-slate-100">{unit.name}</span>
            <InnateBadge classDef={cls} currentStance={unit.stance} />
          </div>
          <div className="text-[10px] uppercase tracking-wider" style={{ color: cls.color }}>
            {cls.name} · {cls.role}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px]">
            <span className="text-amber-300">
              AP <b>{unit.ap}</b>/{unit.maxAp}
            </span>
            <span
              className="text-cyan-300"
              title={
                (unit.prep ?? 0) > 0
                  ? 'Moving spends 1 Prep (0 AP) and breaks Steady'
                  : (unit.freeMoves ?? 0) > 0
                    ? 'Free move (0 AP) from leaving Sentinel'
                    : 'Each move costs 1 AP and goes up to this many hexes'
              }
            >
              Move <b>{unit.mp}</b> hex
              {(unit.freeMoves ?? 0) > 0 && <span className="ml-1 text-sky-300">(0 AP)</span>}
            </span>
            {(unit.maxMalice ?? 0) > 0 ? (
              <span className="text-rose-300" title="Malice: +1 on hit, +2 on backstab. Powers finishers and shadow arts.">
                Malice <b>{unit.malice ?? 0}</b>/{unit.maxMalice}
              </span>
            ) : (unit.maxZeal ?? 0) > 0 ? (
              <span className="text-purple-300" title="Zeal: persists between turns. Gain +1 by hitting enemies with Smite (0 Zeal infused) and Templar attacks. Spent on Mend and sacred arts, or infused into Smite and Mend.">
                Zeal <b>{unit.zeal ?? 0}</b>/{unit.maxZeal}
              </span>
            ) : (unit.maxPrep ?? 0) > 0 ? (
              <>
                <span className="text-emerald-300" title="Prep: 1 per turn. Spent to move (0 AP) or loose heavy & setup shots.">
                  Prep <b>{unit.prep ?? 0}</b>/{unit.maxPrep}
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                    unit.steady
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                  }`}
                  title={
                    unit.steady
                      ? 'Steady: +20% crit chance and full range & AoE size until you move.'
                      : 'Unsteady (moved this turn): -1 max range, -20% crit chance, and -1 AoE size.'
                  }
                >
                  {unit.steady ? 'Steady' : 'Moved'}
                </span>
              </>
            ) : unit.stance ? (
              <>
                {(() => {
                  const st = getStance(unit.stance);
                  return (
                    <Tooltip
                      content={
                        <div className="space-y-1.5 text-[11px] text-slate-300">
                          <div className="font-display text-sm" style={{ color: st.color }}>
                            Stance: {st.name}
                          </div>
                          <p>{st.description}</p>
                          <div className="space-y-1 border-t border-white/10 pt-1.5 text-[10px]">
                            {STANCE_ORDER.map((id) => {
                              const s = getStance(id);
                              return (
                                <div key={id} className={id === unit.stance ? 'font-semibold' : 'text-slate-400'}>
                                  <span style={{ color: s.color }}>{s.name}:</span> {s.summary}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      }
                      width="w-72"
                    >
                      <span
                        className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                        style={{ borderColor: `${st.color}66`, backgroundColor: `${st.color}18`, color: st.color }}
                      >
                        <AbilityIcon icon={st.icon} size={11} />
                        {st.name}
                      </span>
                    </Tooltip>
                  );
                })()}
                {(unit.pushesThisTurn ?? 0) > 0 && (
                  <span className="text-orange-300" title="Enemies pushed or pulled this turn (scales Juggernaut momentum attacks)">
                    Pushes <b>{unit.pushesThisTurn}</b>
                  </span>
                )}
              </>
            ) : (
              <span className="text-sky-300" title="Mana: +1 at the start of each turn. Powerful abilities cost mana.">
                Mana <b>{unit.mana}</b>/{unit.maxMana}
              </span>
            )}
            <span className="text-violet-300">
              Init <b>{unit.initiative}</b>
            </span>
            {flags.preventsAction && <span className="text-yellow-300">Can't act</span>}
            {flags.preventsMove && <span className="text-lime-300">Can't move</span>}
          </div>
        </div>
      </div>

      <div className="h-14 w-px bg-white/10" />

      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        {actives.map((i, n) => renderSlot(i, n + 1))}
        {Array.from({ length: Math.max(0, maxAbilities - actives.length) }, (_, i) => (
          <div
            key={`empty-${i}`}
            className="flex h-[68px] w-[104px] items-center justify-center rounded-lg border border-dashed border-white/10 text-[10px] text-slate-600"
          >
            Empty slot
          </div>
        ))}
        <div className="h-12 w-px bg-white/10" />
        {passives.map((i) => renderSlot(i, null))}
        {Array.from({ length: Math.max(0, MAX_PASSIVES - passives.length) }, (_, i) => (
          <div
            key={`empty-passive-${i}`}
            className="flex h-[68px] w-[84px] items-center justify-center rounded-lg border border-dashed border-amber-300/10 text-[10px] text-slate-600"
          >
            Passive slot
          </div>
        ))}
        {(unit.consumables ?? []).length > 0 && (
          <>
            <div className="h-12 w-px bg-white/10" />
            {(unit.consumables ?? []).map((c) => {
              const itemDef = getItem(c.defId);
              const cDef = consumableAbilityFor(unit, c.defId);
              if (!cDef) return null;
              const check = canUseConsumable(unit, c.uid);
              const active = selectedConsumable === c.uid;
              const disabled = locked || !check.ok;
              return (
                <Tooltip
                  key={c.uid}
                  content={
                    <div className="space-y-1">
                      <AbilityTooltipContent abilityId={cDef.id} level={1} classId={unit.defId} />
                      <p className="border-t border-white/10 pt-1 text-[10px] text-amber-200/80">
                        Single-use backpack item · {unit.defId === 'archer' ? 'Spends 1 Prep (or 1 AP)' : 'Spends 1 AP'}
                      </p>
                    </div>
                  }
                >
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => selectConsumable(c.uid)}
                    className={`group relative flex h-[68px] w-[92px] flex-col items-center justify-center gap-1 rounded-lg border transition-all ${
                      active
                        ? 'border-amber-300 bg-amber-400/20 shadow-[0_0_20px_-4px_rgba(251,191,36,0.8)]'
                        : 'border-amber-400/35 bg-gradient-to-b from-amber-500/[0.1] to-amber-500/[0.02] hover:-translate-y-0.5 hover:border-amber-300'
                    } ${disabled ? 'opacity-45 grayscale' : ''}`}
                  >
                    <span className="absolute left-1.5 top-1 text-[7px] font-bold uppercase tracking-wider text-amber-300/80">Pack</span>
                    <span className="absolute right-1.5 top-1.5 flex items-center gap-1">
                      <PrepBadge cost={cDef.prepCost ?? 0} />
                      <ApPips cost={cDef.apCost} />
                    </span>
                    {!check.ok && check.reason === 'Not enough prep' && !locked && (
                      <span className="pointer-events-none absolute bottom-1 text-[7px] font-bold uppercase leading-none text-emerald-300">
                        Need prep
                      </span>
                    )}
                    <span className="text-amber-200">
                      <AbilityIcon icon={itemDef.icon} size={22} />
                    </span>
                    <span className="max-w-full truncate px-1 text-[10px] font-semibold text-amber-100">{itemDef.name}</span>
                  </button>
                </Tooltip>
              );
            })}
          </>
        )}
      </div>

      {!deploying && (
        <button
          type="button"
          onClick={undoMove}
          disabled={locked || combat.undo.length === 0}
          title="Undo your last move or missed attack (Z). Attacks that hit a unit can't be undone."
          className="flex h-[68px] w-[92px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-500/[0.06] text-[10px] font-semibold text-cyan-100 transition-all enabled:hover:-translate-y-0.5 enabled:hover:border-cyan-300 disabled:opacity-35"
        >
          <span className="text-lg leading-none">↶</span>
          Undo
          <span className="text-[8px] font-normal text-cyan-300/70">Z</span>
        </button>
      )}

      {!deploying && unit.defId === 'guardian' && (() => {
        const currentId = unit.stance ?? 'sentinel';
        const currentStance = getStance(currentId);
        const options = STANCE_ORDER.filter((id) => id !== currentId);
        return (
          <div className="flex shrink-0 items-center gap-1.5">
            {options.map((targetId) => {
              const st = getStance(targetId);
              const issue = locked
                ? 'Not your turn'
                : tutorial
                  ? 'Locked during tutorial'
                  : shiftStanceIssue(combat, unit.id, targetId);
              return (
                <Tooltip
                  key={targetId}
                  content={
                    <div className="space-y-1 text-[11px] text-slate-300">
                      <div className="font-display text-sm" style={{ color: st.color }}>
                        Shift: {st.name}
                      </div>
                      <p>{st.description}</p>
                      <p className="border-t border-white/10 pt-1 text-[10px] text-slate-400">
                        From <span style={{ color: currentStance.color }}>{currentStance.name}</span> · {GUARDIAN_STANCE_SHIFT_AP} AP · Once per turn
                      </p>
                      {issue && <p className="text-rose-300">{issue}</p>}
                    </div>
                  }
                  width="w-64"
                >
                  <button
                    type="button"
                    onClick={() => shiftStance(targetId)}
                    disabled={!!issue}
                    style={{ borderColor: `${st.color}4d`, backgroundColor: `${st.color}12`, color: st.color }}
                    className="flex h-[68px] w-[78px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border text-[10px] font-semibold transition-all enabled:hover:-translate-y-0.5 enabled:hover:brightness-125 disabled:opacity-35"
                  >
                    <AbilityIcon icon={st.icon} size={18} />
                    <span>{st.name}</span>
                    <span className="text-[8px] font-normal text-slate-300/80">{GUARDIAN_STANCE_SHIFT_AP} AP · 1/turn</span>
                  </button>
                </Tooltip>
              );
            })}
          </div>
        );
      })()}

      {!deploying && unit.defId === 'mage' && (() => {
        const issue = locked ? 'Not your turn' : manaSurgeIssue(combat, unit.id);
        return (
          <Tooltip
            content={
              <div className="space-y-1 text-[11px] text-slate-300">
                <div className="font-display text-sm text-fuchsia-200">Arcane Surge</div>
                <p>Spend {MAGE_MANA_TO_AP_COST} Mana to gain +1 AP this turn (once per turn).</p>
                {issue && <p className="text-rose-300">{issue}</p>}
              </div>
            }
            width="w-56"
          >
            <button
              type="button"
              onClick={manaSurge}
              disabled={!!issue}
              className="flex h-[68px] w-[84px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-fuchsia-400/30 bg-fuchsia-500/[0.08] text-[10px] font-semibold text-fuchsia-100 transition-all enabled:hover:-translate-y-0.5 enabled:hover:border-fuchsia-300 disabled:opacity-35"
            >
              <AbilityIcon icon="bolt" size={18} />
              +1 AP
              <span className="text-[8px] font-normal text-fuchsia-300/80">{MAGE_MANA_TO_AP_COST} Mana</span>
            </button>
          </Tooltip>
        );
      })()}

      {!deploying && unit.defId === 'rogue' && unit.abilities.some((a) => a.id === 'r_shadowstep') && (() => {
        const issue = locked ? 'Not your turn' : slipAwayIssue(combat, unit.id);
        return (
          <Tooltip
            content={
              <div className="space-y-1 text-[11px] text-slate-300">
                <div className="font-display text-sm text-rose-200">Slip Away</div>
                <p>Spend {ROGUE_SLIP_AWAY_COST} Malice (0 AP, once per turn) to reset Shadowstep&apos;s cooldown.</p>
                {issue && <p className="text-rose-300">{issue}</p>}
              </div>
            }
            width="w-56"
          >
            <button
              type="button"
              onClick={slipAway}
              disabled={!!issue}
              className="flex h-[68px] w-[84px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/[0.08] text-[10px] font-semibold text-rose-100 transition-all enabled:hover:-translate-y-0.5 enabled:hover:border-rose-300 disabled:opacity-35"
            >
              <AbilityIcon icon="blink" size={18} />
              Slip Away
              <span className="text-[8px] font-normal text-rose-300/80">{ROGUE_SLIP_AWAY_COST} Malice</span>
            </button>
          </Tooltip>
        );
      })()}

      {!deploying && unit.maxMana > 0 && (() => {
        const issue = locked ? 'Not your turn' : meditateIssue(combat, unit.id);
        return (
          <Tooltip
            content={
              <div className="space-y-1 text-[11px] text-slate-300">
                <div className="font-display text-sm text-indigo-200">Meditate (X)</div>
                <p>
                  End this hero&apos;s turn, spending {MEDITATE_AP_COST} AP to gain +{MEDITATE_MANA_GAIN} Mana.
                </p>
                <p className="text-slate-500">Cannot be used on the first turn of combat.</p>
                {issue && <p className="text-rose-300">{issue}</p>}
              </div>
            }
            width="w-60"
          >
            <button
              type="button"
              onClick={meditate}
              disabled={!!issue}
              className="flex h-[68px] w-[84px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-indigo-400/30 bg-indigo-500/[0.06] text-[10px] font-semibold text-indigo-100 transition-all enabled:hover:-translate-y-0.5 enabled:hover:border-indigo-300 disabled:opacity-35"
            >
              <AbilityIcon icon="star" size={18} />
              Meditate
              <span className="text-[8px] font-normal text-indigo-300/70">X · 2 AP</span>
            </button>
          </Tooltip>
        );
      })()}

      {!deploying && (() => {
        const issue = locked ? 'Not your turn' : guardIssue(combat, unit.id);
        const reaction = reactionAbilityIndex(unit);
        const reactionName = reaction >= 0 ? getAbility(unit.abilities[reaction].id).name : null;
        return (
          <Tooltip
            content={
              <div className="space-y-1 text-[11px] text-slate-300">
                <div className="font-display text-sm text-sky-200">Guard (G)</div>
                <p>
                  End this hero&apos;s turn on watch. Each leftover AP becomes one reaction: when an enemy moves within range,
                  {reactionName ? <b className="text-slate-100"> {reactionName}</b> : ' their basic attack'} strikes it, free of cost.
                </p>
                <p className="text-slate-500">Lasts until the hero&apos;s next turn. Each guard reacts once per enemy move.</p>
                {issue && <p className="text-rose-300">{issue}</p>}
              </div>
            }
            width="w-64"
          >
            <button
              type="button"
              onClick={guard}
              disabled={!!issue}
              className="flex h-[68px] w-[92px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/[0.06] text-[10px] font-semibold text-sky-100 transition-all enabled:hover:-translate-y-0.5 enabled:hover:border-sky-300 disabled:opacity-35"
            >
              <AbilityIcon icon="target" size={18} />
              Guard{!issue && unit.ap > 0 ? ` ×${unit.ap}` : ''}
              <span className="text-[8px] font-normal text-sky-300/70">G</span>
            </button>
          </Tooltip>
        );
      })()}

      <div className="hidden max-w-[220px] text-[11px] leading-snug text-slate-500 xl:block">
        {deploying
          ? `Deploying ${unit.name}: click a violet hex to place them, or a hero to swap. Use the arrows to set facing. Start the battle when ready.`
          : selectedAbility !== null || selectedConsumable !== null
            ? 'Hover a highlighted hex to preview area, knockback and damage. Click to use. Right-click to cancel.'
            : unit.canTurn
              ? 'Click an arrow around your hero to choose where they face. Attacking locks facing toward the target.'
              : unit.ap > 0 || (unit.prep ?? 0) > 0 || (unit.freeMoves ?? 0) > 0
                ? (unit.prep ?? 0) > 0
                  ? 'Moving uses 1 Prep (0 AP) and breaks Steady (smaller range, crit & AoE) — or hold your ground to loose heavy shots.'
                  : (unit.freeMoves ?? 0) > 0
                    ? 'Sentinel exit ready: your next move costs 0 AP (cyan hexes).'
                    : 'Moving costs 1 AP (cyan hexes). Leftover AP can be saved for Guard (G): reaction attacks on enemy turns.'
                : 'Out of action points. End the turn.'}
      </div>
      </div>
    </div>
  );
}
