import { BACKSTAB_MULT } from './data/constants';
import { getStatus } from './data/statuses';
import { directionBetween } from './hex';
import { hasStatus, statusFlags } from './state';
import { effectAppliesTo, scaledAmount } from './targeting';
import type { AbilityDef, CombatState, DamageSource, Effect, Unit } from './types';

/** The attacker stands directly behind the target (opposite the way it faces). */
export function isBackstab(source: Unit | null, target: Unit): boolean {
  if (!source || source.id === target.id) return false;
  return directionBetween(target.pos, source.pos) === (target.facing + 3) % 6;
}

/** Final damage after attacker modifiers (attacks only), backstabs and defender vulnerability. */
export function computeDamage(source: Unit | null, target: Unit, base: number, kind: DamageSource): number {
  let amount = base;
  if (source && kind === 'attack') {
    const f = statusFlags(source);
    amount = (amount + f.damageDealtFlat) * f.damageDealtMult * source.damageMult;
    if (isBackstab(source, target)) amount *= BACKSTAB_MULT;
  }
  amount *= statusFlags(target).damageTakenMult;
  return Math.max(0, Math.round(amount));
}

/** Damage-effect base value against a specific target, including conditional bonuses. */
export function damageBase(
  _state: CombatState,
  effect: Extract<Effect, { type: 'damage' }>,
  level: number,
  caster: Unit,
  target: Unit,
): number {
  let base = scaledAmount(effect.amount, effect.perLevel, level);
  if (effect.bonusVsStatus && hasStatus(target, effect.bonusVsStatus.status)) base += effect.bonusVsStatus.amount;
  if (effect.backstabBonus && isBackstab(caster, target)) base += effect.backstabBonus;
  return base;
}

/** Area attacks that deal damage don't discriminate: allies standing in the blast get hit too. */
export function hasFriendlyFire(def: AbilityDef): boolean {
  const area = def.aoe.kind === 'radius' || def.aoe.kind === 'line' || def.aoe.kind === 'arc';
  return area && def.effects.some((e) => e.type === 'damage' && !e.affects);
}

function isHarmful(effect: Effect): boolean {
  return effect.type === 'damage' || effect.type === 'push' || (effect.type === 'status' && getStatus(effect.status).harmful);
}

/** Units that receive an effect, given the units standing in the affected area. */
export function recipients(effect: Effect, caster: Unit, unitsInArea: Unit[], def?: AbilityDef): Unit[] {
  const affects = 'affects' in effect ? effect.affects : undefined;
  if (affects === 'caster') return caster.alive ? [caster] : [];
  // Friendly fire: harmful parts of a damaging AoE hit everyone in the area except the caster.
  if (def && !affects && isHarmful(effect) && hasFriendlyFire(def)) {
    return unitsInArea.filter((u) => u.alive && u.id !== caster.id);
  }
  return unitsInArea.filter((u) => u.alive && effectAppliesTo(effect, caster, u));
}
