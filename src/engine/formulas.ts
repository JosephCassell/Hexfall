import {
  BACKSTAB_MULT,
  BASTION_ARMOR,
  BASTION_DAMAGE_MULT,
  BASTION_EXIT_DAMAGE_MULT,
  CRIT_MULT,
  PROJECTILE_HIT_CHANCE,
  SHATTER_MULT,
  STEADY_CRIT_BONUS,
  VANGUARD_DAMAGE_MULT,
  VANGUARD_TAKEN_MULT,
  IMMUNITY_RESIST,
  RESIST_MULT,
  WEAK_MULT,
  FRAIL_MELEE_MULT,
  FRAIL_BLEED_MULT,
  EXPOSED_CORE_MULT,
  ROGUE_MALICE_EXECUTE_PCT,
} from './data/constants';
import { getAbility } from './data/abilities';
import { getStatus } from './data/statuses';
import { directionBetween, hexDistance, type Hex } from './hex';
import { areFoes, hasAttr, hasStatus, livingUnits, statusFlags } from './state';
import { armorReduction, passiveTotal, statDamageBonus } from './stats';
import { effectAppliesTo, scaledAmount } from './targeting';
import type { AbilityDef, AbilityPassive, CombatState, DamageElement, DamageResistance, DamageSource, DamageType, Effect, StatusId, Unit } from './types';

/**
 * Kind of damage an ability deals (physical unless its data says otherwise). With `caster`, item passives count
 * too: Umbral Kris turns a hero's physical weapon attacks into both.
 */
export function abilityDamageType(def: AbilityDef, caster?: Unit | null): DamageType {
  const type = def.damageType ?? 'physical';
  const weapon = def.scaling === 'strength' || def.scaling === 'dexterity';
  if (type === 'physical' && weapon && caster && passiveTotal(caster.passives, 'weaponBoth') > 0) return 'both';
  return type;
}

/**
 * Kind of damage from everything that isn't an ability: burns, lava and blasts are magical fire (a barrel
 * blast is shrapnel too, so both); bleeds, spikes, slams, traps and thorns are physical.
 */
export function sourceDamageType(kind: DamageSource, status?: StatusId): DamageType {
  if (kind === 'dot') return (status && getStatus(status).damageType) || 'physical';
  if (kind === 'explosion') return 'both';
  return 'physical';
}

/** True when `target` resists this kind of damage (takes only a sliver of it; both = resists both kinds). */
export function isImmuneTo(target: Unit, type: DamageType): boolean {
  const immune = target.immune ?? [];
  if (immune.length === 0) return false;
  if (type === 'physical' && target.immuneSuppressedBy) return false;
  if (type === 'both') {
    return (immune.includes('physical') && !target.immuneSuppressedBy) && immune.includes('magical');
  }
  return immune.includes(type);
}

/** True when any entry in `list` matches the hit's damage kind or elemental tags. For resistances (`requireAll`), `both` requires resisting both physical and magical. */
function matchesResistance(list: DamageResistance[] | undefined, type: DamageType, elements?: DamageElement[], requireAll = false): boolean {
  if (!list || list.length === 0) return false;
  if (type === 'both') {
    const matchesKind = requireAll
      ? list.includes('physical') && list.includes('magical')
      : list.includes('physical') || list.includes('magical');
    if (matchesKind) return true;
  } else if (list.includes(type)) {
    return true;
  }
  return !!elements?.some((el) => list.includes(el));
}

/** True when `u` is a spellcaster / magic user (holds Mana or Zeal, or carries magical abilities). */
export function isMagicUser(u: Unit): boolean {
  if ((u.maxMana ?? 0) > 0 || (u.maxZeal ?? 0) > 0) return true;
  return u.abilities.some((a) => getAbility(a.id).damageType === 'magical');
}

/** Passive techniques a unit carries, with the level each was learned at. */
function passivesOf(u: Unit): { passive: AbilityPassive; level: number }[] {
  const out: { passive: AbilityPassive; level: number }[] = [];
  for (const a of u.abilities) {
    const passive = getAbility(a.id).passive;
    if (passive) out.push({ passive, level: a.level });
  }
  return out;
}

/** A passive technique's value at `level`: `base`, plus `perLevel` for each level past the first. */
export function levelScaled(base: number, perLevel: number | undefined, level: number): number {
  return base + (perLevel ?? 0) * Math.max(0, level - 1);
}

/** What `u` gains each time a foe's attack misses it or is dodged (Shadow Siphon). */
export function onMissedGains(u: Unit): { mana: number; malice: number; shield: number } {
  const out = { mana: 0, malice: 0, shield: 0 };
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind === 'manaWhenMissed') {
      out.mana += passive.amount;
      out.shield += levelScaled(0, passive.shieldPerLevel, level);
    } else if (passive.kind === 'maliceWhenMissed') {
      out.malice += passive.amount;
      out.shield += levelScaled(0, passive.shieldPerLevel, level);
    }
  }
  return out;
}

/** Extra max mana and starting mana from passive techniques (Ley Conduit). */
export function manaReserve(u: Pick<Unit, 'abilities'>): { maxMana: number; startMana: number } {
  const out = { maxMana: 0, startMana: 0 };
  for (const a of u.abilities) {
    const p = getAbility(a.id).passive;
    if (p?.kind !== 'manaReserve') continue;
    out.maxMana += p.maxMana;
    out.startMana += levelScaled(p.startMana, p.startManaPerLevel, a.level);
  }
  return out;
}

/** Extra max Malice and starting Malice from passive techniques (Void Conduit). */
export function maliceReserve(u: Pick<Unit, 'abilities'>): { maxMalice: number; startMalice: number } {
  const out = { maxMalice: 0, startMalice: 0 };
  for (const a of u.abilities) {
    const p = getAbility(a.id).passive;
    if (p?.kind !== 'maliceReserve') continue;
    out.maxMalice += p.maxMalice;
    out.startMalice += levelScaled(p.startMalice, p.startMalicePerLevel, a.level);
  }
  return out;
}

/** Extra max Zeal and starting Zeal from Cleric passive techniques (Eternal Grace, Relentless Zeal). */
export function zealReserve(u: Pick<Unit, 'abilities'>): { maxZeal: number; startZeal: number } {
  const out = { maxZeal: 0, startZeal: 0 };
  for (const a of u.abilities) {
    const p = getAbility(a.id).passive;
    if (p?.kind === 'zealSpendHeal') {
      out.startZeal += levelScaled(p.startZeal, p.startZealPerLevel, a.level);
    } else if (p?.kind === 'zealMight') {
      out.maxZeal += p.maxZeal;
      out.startZeal += levelScaled(p.startZeal, p.startZealPerLevel, a.level);
    }
  }
  return out;
}

/** Extra healing & shielding from Benediction and Cleric items. */
export function healShieldBonus(u: Unit): number {
  let total = passiveTotal(u.passives, 'healShieldBonus');
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind === 'healShieldBonus') total += levelScaled(passive.amount, passive.perLevel, level);
  }
  return total;
}

/** Shield gained whenever `u` gains Zeal (Templar's Mail). */
export function zealGainShield(u: Unit): number {
  let total = 0;
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind === 'zealArmor') total += levelScaled(passive.shieldOnZeal, passive.shieldPerLevel, level);
  }
  return total;
}

/** Eternal Grace: AoE heal per Zeal spent when casting Zeal abilities. */
export function zealSpendHealStats(u: Unit): { amount: number; radius: number } | null {
  let amount = 0;
  let radius = 0;
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind === 'zealSpendHeal') {
      amount += levelScaled(passive.amount, passive.perLevel, level);
      radius = Math.max(radius, passive.radius);
    }
  }
  return amount > 0 ? { amount, radius } : null;
}

/** Mist Form's bonuses, if `u` carries it and holds enough Malice for it to be active right now. */
export function activeMistForm(u: Unit): { dodge: number; areaReduction: number } | null {
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind !== 'mistForm' || (u.malice ?? 0) < passive.minMalice) continue;
    return {
      dodge: levelScaled(passive.dodge, passive.dodgePerLevel, level),
      areaReduction: Math.min(0.9, levelScaled(passive.areaReduction, passive.areaReductionPerLevel, level)),
    };
  }
  return null;
}

/** Hungering Dark's numbers, if `u` carries it. */
export function hungeringDark(u: Unit): { shieldPerHit: number; cap: number } | null {
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind !== 'hungeringDark') continue;
    return { shieldPerHit: levelScaled(passive.shieldPerHit, passive.shieldPerHitPerLevel, level), cap: levelScaled(passive.cap, passive.capPerLevel, level) };
  }
  return null;
}

/** True when `u` carries Unbound Focus (spells ignore `spendsAllAp` and only spend `apCost`). */
export function hasNoSpellFocus(u: Unit): boolean {
  return passivesOf(u).some(({ passive }) => passive.kind === 'noSpellFocus');
}

/** Vulnerable duration applied when `u` lands Freeze, Stun or Root (Shatterpoint). */
export function vulnerableOnCcDuration(u: Unit): number {
  let max = 0;
  for (const { passive } of passivesOf(u)) {
    if (passive.kind === 'vulnerableOnCc') max = Math.max(max, passive.duration);
  }
  return max;
}

/** Damage multiplier for backstabs struck by `u`, including passive techniques. */
export function backstabMult(u: Unit, target?: Unit): number {
  let mult = BACKSTAB_MULT;
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind === 'backstabDamage') mult += passive.bonus + (passive.perLevel ?? 0) * Math.max(0, level - 1);
    else if (passive.kind === 'backstabVsStatus' && target && hasStatus(target, passive.status)) {
      mult += passive.bonus + (passive.perLevel ?? 0) * Math.max(0, level - 1);
    }
  }
  return mult;
}

/** Elusive stacks `u` earns for each backstab it lands. */
export function elusiveOnBackstab(u: Unit): number {
  return passivesOf(u).reduce((n, { passive }) => n + (passive.kind === 'elusiveOnBackstab' ? passive.stacks : 0), 0);
}

/** True when `u` also backstabs from behind-left and behind-right, not just straight behind. */
export function hasRearArc(u: Unit): boolean {
  return passivesOf(u).some(({ passive }) => passive.kind === 'rearArc');
}

/** The attacker stands behind the target: directly behind, or anywhere in the rear arc with that passive. */
export function isBackstab(source: Unit | null, target: Unit): boolean {
  if (!source || source.id === target.id || hasAttr(target, 'object')) return false;
  const dir = directionBetween(target.pos, source.pos);
  if (dir < 0) return false;
  // 0 = the way the target faces, 3 = directly behind; 2 and 4 are behind-left and behind-right.
  const rel = (dir - target.facing + 6) % 6;
  return rel === 3 || (hasRearArc(source) && (rel === 2 || rel === 4));
}

/** True when `u` is currently Rooted, Stunned or Frozen. */
export function isCrowdControlled(u: Unit): boolean {
  return u.statuses.some((st) => st.duration > 0 && (st.id === 'root' || st.id === 'stun' || st.id === 'freeze'));
}

/** Critical hit chance (0–1) for `caster` hitting `target` with `def` / `effect`. */
export function critChance(
  caster: Unit,
  target: Unit,
  def: AbilityDef,
  effect: Extract<Effect, { type: 'damage' }>,
): number {
  let pct = (caster.critChance ?? 0) + passiveTotal(caster.passives, 'critChance');
  if (caster.defId === 'archer' && caster.steady) pct += STEADY_CRIT_BONUS;
  const dist = hexDistance(caster.pos, target.pos);
  for (const { passive, level } of passivesOf(caster)) {
    if (passive.kind === 'critMastery') {
      pct += levelScaled(passive.chance, passive.chancePerLevel, level);
    } else if (passive.kind === 'longshot' && dist > passive.minDist) {
      pct += (dist - passive.minDist) * levelScaled(passive.critPerHex, passive.critPerHexPerLevel, level);
    } else if (passive.kind === 'critOnCc' && isCrowdControlled(target)) {
      pct += levelScaled(passive.critBonus, passive.critBonusPerLevel, level);
    }
  }
  for (const st of caster.statuses) {
    if (st.duration > 0 && st.potency > 0 && getStatus(st.id).critBonus) pct += st.potency;
  }
  if (effect.critBonus) pct += effect.critBonus;
  if (effect.critBonusVsStatus && hasStatus(target, effect.critBonusVsStatus.status)) pct += effect.critBonusVsStatus.amount;
  void def;
  return Math.max(0, Math.min(1, pct / 100));
}

/** Damage multiplier for critical hits landed by `u`, including passive techniques and items. */
export function critMult(u: Unit): number {
  let mult = CRIT_MULT + passiveTotal(u.passives, 'critDamage');
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind === 'critMastery') mult += levelScaled(passive.mult, passive.multPerLevel, level);
  }
  return mult;
}

/** Extra armor from Bastion stance, Guardian passives (Fortified, Undying Sentinel), and Templar's Mail. */
export function effectiveArmor(target: Unit): number {
  let armor = armorReduction(target.stats);
  if (target.stance === 'bastion') armor += BASTION_ARMOR + passiveTotal(target.passives, 'bastionArmorBonus');
  for (const { passive, level } of passivesOf(target)) {
    if (passive.kind === 'fortified') armor += levelScaled(passive.armor, passive.armorPerLevel, level);
    else if (passive.kind === 'bastionRegen' && target.stance === 'bastion') {
      armor += levelScaled(passive.bonusArmor, passive.bonusArmorPerLevel, level);
    } else if (passive.kind === 'zealArmor') {
      armor += levelScaled(passive.armor, passive.armorPerLevel, level);
    }
  }
  return armor;
}

/** Extra thorns damage while standing in Bastion (Fortified). */
export function fortifiedThorns(u: Unit): number {
  if (u.stance !== 'bastion') return 0;
  let total = 0;
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind === 'fortified') total += levelScaled(passive.thornsInBastion, passive.thornsPerLevel, level);
  }
  return total;
}

/** Extra collision damage from Crushing Impact and item passives. */
export function bumpDamageBonus(u: Unit): number {
  let total = passiveTotal(u.passives, 'bumpDamageBonus');
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind === 'bumpDamage') total += levelScaled(passive.amount, passive.perLevel, level);
  }
  return total;
}

/** Direct damage dealt whenever `u` pushes or pulls a foe (Titanic Force). */
export function damageOnPushBonus(u: Unit): number {
  let total = 0;
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind === 'damageOnPush') total += levelScaled(passive.amount, passive.perLevel, level);
  }
  return total;
}

/** Living Bastion bonuses: Shield on Taunt and Heal on Guard / Guard reaction. */
export function wardenAuraStats(u: Unit): { shieldOnTaunt: number; healOnGuard: number } {
  const out = { shieldOnTaunt: 0, healOnGuard: 0 };
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind !== 'wardenAura') continue;
    out.shieldOnTaunt += levelScaled(passive.shieldOnTaunt, passive.shieldPerLevel, level);
    out.healOnGuard += levelScaled(passive.healOnGuard, passive.healPerLevel, level);
  }
  return out;
}

/** Undying Sentinel end-of-turn Bastion heal. */
export function bastionEndHeal(u: Unit): number {
  if (u.stance !== 'bastion') return 0;
  let total = 0;
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind === 'bastionRegen') total += levelScaled(passive.healEndTurn, passive.healPerLevel, level);
  }
  return total;
}

/** Flow of Iron bonuses: Shield on any stance shift, Heal on leaving Bastion. */
export function stanceFlowStats(u: Unit): { shieldOnShift: number; healOnExitBastion: number } {
  const out = { shieldOnShift: 0, healOnExitBastion: 0 };
  for (const { passive, level } of passivesOf(u)) {
    if (passive.kind !== 'stanceFlow') continue;
    out.shieldOnShift += levelScaled(passive.shieldOnShift, passive.shieldPerLevel, level);
    out.healOnExitBastion += levelScaled(passive.healOnExitBastion, passive.healPerLevel, level);
  }
  return out;
}

/**
 * Final damage after attacker modifiers (attacks only), backstabs, critical hits, defender vulnerability and armor (attacks only).
 * `area`: an area attack (Mist Form softens those).
 */
export function computeDamage(
  source: Unit | null,
  target: Unit,
  base: number,
  kind: DamageSource,
  type: DamageType = 'physical',
  area = false,
  crit = false,
  elements?: DamageElement[],
  melee = false,
): number {
  let amount = base;
  if (source && kind === 'attack') {
    const f = statusFlags(source);
    const dealtMult =
      (source.boss || source.elite) && f.damageDealtMult < 1 ? 1 - (1 - f.damageDealtMult) * 0.5 : f.damageDealtMult;
    const stanceMult =
      source.stance === 'vanguard' ? VANGUARD_DAMAGE_MULT : source.stance === 'bastion' ? BASTION_DAMAGE_MULT : 1;
    const exitMult = source.bastionExitBoost ? BASTION_EXIT_DAMAGE_MULT : 1;
    const executeMult =
      (source.malice ?? 0) > 0 && target.maxHp > 0
        ? 1 + source.malice! * ROGUE_MALICE_EXECUTE_PCT * Math.max(0, 1 - target.hp / target.maxHp)
        : 1;
    amount = (amount + f.damageDealtFlat) * dealtMult * source.damageMult * stanceMult * exitMult * executeMult;
    const backstab = !area && isBackstab(source, target);
    if (backstab) amount *= backstabMult(source, target);
    if (crit) amount *= critMult(source);
    if (hasAttr(target, 'exposed_core') && (crit || backstab)) amount *= EXPOSED_CORE_MULT;
    if (melee && hasAttr(target, 'frail')) amount *= FRAIL_MELEE_MULT;
  }
  if (kind === 'dot' && type === 'physical' && hasAttr(target, 'frail')) amount *= FRAIL_BLEED_MULT;
  const targetStanceMult = target.stance === 'vanguard' ? VANGUARD_TAKEN_MULT : 1;
  amount *= statusFlags(target).damageTakenMult * targetStanceMult;
  // Shatter: blows land harder on a frozen body.
  if (kind === 'attack' && hasStatus(target, 'freeze')) amount *= SHATTER_MULT;
  const mist = area ? activeMistForm(target) : null;
  if (mist) amount *= 1 - mist.areaReduction;
  if (area && hasStatus(target, 'veil')) amount *= 0.75;
  if (matchesResistance(target.weak, type, elements)) amount *= WEAK_MULT;
  if (matchesResistance(target.resist, type, elements, true)) amount *= RESIST_MULT;
  amount = Math.round(amount);
  // Armor blocks a flat amount per attack, but a hit always does at least 1.
  // Misericorde / Bodkin Bow: backstabs or crits slip between the plates.
  const pierce =
    kind === 'attack' &&
    ((passiveTotal(source?.passives, 'backstabPierce') > 0 && !area && isBackstab(source, target)) ||
      (passiveTotal(source?.passives, 'critPierce') > 0 && crit));
  if (kind === 'attack' && amount > 0 && !pierce) amount = Math.max(1, amount - effectiveArmor(target));
  // Resistant (formerly immune) units shrug off most of this kind of damage, but a hit still stings for at least 1.
  if (amount > 0 && isImmuneTo(target, type)) amount = Math.max(1, Math.round(amount * (1 - IMMUNITY_RESIST)));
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
  if (effect.bonusInStance && caster.stance === effect.bonusInStance.stance) base += effect.bonusInStance.amount;
  if (effect.perPushThisTurn) base += effect.perPushThisTurn * (caster.pushesThisTurn ?? 0);
  if (effect.shieldRatio) base += Math.round(caster.shield * effect.shieldRatio);
  if (effect.backstabBonus && !(def && isAreaAttack(def)) && isBackstab(caster, target)) base += effect.backstabBonus;
  if (effect.bonusVsShield && target.shield > 0) base += effect.bonusVsShield;
  if (effect.bonusVsMage && isMagicUser(target)) base += effect.bonusVsMage;
  const dist = hexDistance(caster.pos, target.pos);
  for (const { passive, level: pLvl } of passivesOf(caster)) {
    if (passive.kind === 'longshot' && dist > passive.minDist) {
      base += (dist - passive.minDist) * levelScaled(passive.dmgPerHex, passive.dmgPerHexPerLevel, pLvl);
    } else if (passive.kind === 'damagePerPush') {
      base += (caster.pushesThisTurn ?? 0) * levelScaled(passive.amount, passive.perLevel, pLvl);
    } else if (passive.kind === 'zealMight') {
      base += (caster.zeal ?? 0) * levelScaled(passive.dmgPerZeal, passive.dmgPerLevel, pLvl);
    }
  }
  // Strength / dexterity / intellect add +1 damage per point to abilities that scale with them.
  const areaBonus = def && isAreaAttack(def) ? passiveTotal(caster.passives, 'areaDamageBonus') : 0;
  const itemPushDmg = (caster.pushesThisTurn ?? 0) * passiveTotal(caster.passives, 'damagePerPush');
  const guardBonus = caster.reacting ? passiveTotal(caster.passives, 'guardDamageBonus') : 0;
  return base + statDamageBonus(caster.stats, def?.scaling) + areaBonus + itemPushDmg + guardBonus;
}

/** Blasts, rings, lines and cleaves: everything with an area footprint (chains are projectiles, not areas). */
export function isAreaAttack(def: AbilityDef): boolean {
  return def.aoe.kind === 'radius' || def.aoe.kind === 'line' || def.aoe.kind === 'arc';
}

/** Area attacks that deal damage don't discriminate: allies standing in the blast get hit too. */
export function hasFriendlyFire(def: AbilityDef): boolean {
  return isAreaAttack(def) && def.effects.some((e) => e.type === 'damage' && !e.affects);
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

/** Elusive stacks `target` holds: each one auto-dodges an attack. */
export function elusiveStacks(target: Unit): number {
  return target.statuses.reduce((n, st) => (st.id === 'elusive' && st.duration > 0 ? n + st.potency : n), 0);
}

/** Total % dodge: stat, Veil, Dusk Shroud and Mist Form. */
export function dodgeOf(target: Unit): number {
  let dodge = target.stats?.dodge ?? 0;
  for (const st of target.statuses) {
    const bonus = getStatus(st.id).dodgeBonus;
    if (bonus && st.duration > 0 && st.potency > 0) dodge += bonus;
  }
  for (const { passive, level } of passivesOf(target)) {
    if (passive.kind === 'dodgePerMalice') {
      dodge += (target.malice ?? 0) * levelScaled(passive.dodge, passive.dodgePerLevel, level);
    }
  }
  dodge += activeMistForm(target)?.dodge ?? 0;
  return dodge;
}

/**
 * Chance that `def`, used from `from`, connects with `target`. Area attacks can't be missed, dodged or
 * blocked; an Elusive target dodges every other attack.
 */
export function hitChance(def: AbilityDef, from: Hex, target: Unit, caster?: Unit, state?: CombatState): HitChance {
  if (isAreaAttack(def)) return { chance: 1, accuracy: 1, dodge: 0, block: 0 };
  let accuracy = def.projectile ? PROJECTILE_HIT_CHANCE : 1;
  if (state && caster && hasAttr(caster, 'steady_aim')) {
    const crowded = livingUnits(state).some((u) => areFoes(caster.team, u.team) && hexDistance(from, u.pos) === 1);
    if (crowded) accuracy = Math.max(0.1, accuracy - 0.3);
  }
  const dodge = elusiveStacks(target) > 0 ? 1 : Math.min(0.75, Math.max(0, dodgeOf(target)) / 100);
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
      (def.aoe.kind === 'single' || (def.aoe.kind === 'radius' && def.aoe.radius === 0)) &&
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
