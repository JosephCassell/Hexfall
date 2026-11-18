import { BACKSTAB_MULT, PROJECTILE_HIT_CHANCE, SHATTER_MULT } from './data/constants';
import { getAbility } from './data/abilities';
import { getStatus } from './data/statuses';
import { directionBetween, type Hex } from './hex';
import { hasStatus, statusFlags } from './state';
import { armorReduction, statDamageBonus } from './stats';
import { effectAppliesTo, scaledAmount } from './targeting';
import type { AbilityDef, CombatState, DamageSource, Effect, Unit } from './types';

/** The attacker stands directly behind the target (opposite the way it faces). */
export function isBackstab(source: Unit | null, target: Unit): boolean {
  if (!source || source.id === target.id) return false;
  return directionBetween(target.pos, source.pos) === (target.facing + 3) % 6;
}

/** Final damage after attacker modifiers (attacks only), backstabs, defender vulnerability and armor (attacks only). */
export function computeDamage(source: Unit | null, target: Unit, base: number, kind: DamageSource): number {
  let amount = base;
  if (source && kind === 'attack') {
    const f = statusFlags(source);
    amount = (amount + f.damageDealtFlat) * f.damageDealtMult * source.damageMult;
    if (isBackstab(source, target)) amount *= BACKSTAB_MULT;
  }
  amount *= statusFlags(target).damageTakenMult;
  // Shatter: blows land harder on a frozen body.
  if (kind === 'attack' && hasStatus(target, 'freeze')) amount *= SHATTER_MULT;
  amount = Math.round(amount);
  // Armor blocks a flat amount per attack, but a hit always does at least 1.
  if (kind === 'attack' && amount > 0) amount = Math.max(1, amount - armorReduction(target.stats));
  return Math.max(0, amount);
}

/** Damage-effect base value against a specific target, including conditional bonuses. */
export function damageBase(
  _state: CombatState,
  effect: Extract<Effect, { type: 'damage' }>,
  level: number,
  caster: Unit,
  target: Unit,
  def?: AbilityDef,
): number {
  let base = scaledAmount(effect.amount, effect.perLevel, level);
  if (effect.bonusVsStatus && hasStatus(target, effect.bonusVsStatus.status)) base += effect.bonusVsStatus.amount;
  if (effect.backstabBonus && isBackstab(caster, target)) base += effect.backstabBonus;
  // Strength / dexterity / intellect add +1 damage per point to abilities that scale with them.
  return base + statDamageBonus(caster.stats, def?.scaling);
}

/** Area attacks that deal damage don't discriminate: allies standing in the blast get hit too. */
export function hasFriendlyFire(def: AbilityDef): boolean {
  const area = def.aoe.kind === 'radius' || def.aoe.kind === 'line' || def.aoe.kind === 'arc';
  return area && def.effects.some((e) => e.type === 'damage' && !e.affects);
}

/** Abilities that deal damage are attacks: they can miss (projectiles), be dodged or be blocked. */
export function isAttack(def: AbilityDef): boolean {
  return def.effects.some((e) => e.type === 'damage');
}

/** Block chance (0–1) against an attack coming from `from`, by which side of the target's facing it is. */
export function blockChance(target: Unit, from: Hex): number {
  const dir = directionBetween(target.pos, from);
  if (dir < 0 || !target.block) return 0;
  const rel = (dir - target.facing + 6) % 6;
  // Directions run counter-clockwise seen from above: +1 is the unit's left, −1 its right.
  const pct = rel === 0 ? target.block.front : rel === 1 ? target.block.frontLeft : rel === 5 ? target.block.frontRight : 0;
  return Math.min(0.9, pct / 100);
}

export interface HitChance {
  /** Overall chance (0–1) the attack connects. */
  chance: number;
  /** Chance to not miss outright (projectiles 80%, everything else 100%). */
  accuracy: number;
  dodge: number;
  block: number;
}

/** Chance that `def`, used from `from`, connects with `target`. */
export function hitChance(def: AbilityDef, from: Hex, target: Unit): HitChance {
  const accuracy = def.projectile ? PROJECTILE_HIT_CHANCE : 1;
  const dodge = Math.min(0.75, Math.max(0, target.stats?.dodge ?? 0) / 100);
  const block = blockChance(target, from);
  return { chance: accuracy * (1 - dodge) * (1 - block), accuracy, dodge, block };
}

/**
 * The ability a guarding unit reacts with: its first single-target damaging attack on enemies
 * that doesn't move the user. -1 if it has none.
 */
export function reactionAbilityIndex(u: Unit): number {
  return u.abilities.findIndex((a) => {
    const def = getAbility(a.id);
    return (
      def.target === 'enemy' &&
      def.aoe.kind === 'single' &&
      isAttack(def) &&
      !def.effects.some((e) => e.type === 'dash' || e.type === 'teleport' || e.type === 'swap' || e.type === 'summon' || e.type === 'trap')
    );
  });
}

export function isHarmful(effect: Effect): boolean {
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
