/** Hero stats: class base + permanent boons + carried items. Pure helpers, no combat state. */

import { getAbility } from './data/abilities';
import { getHeroClass } from './data/heroes';
import { getItem, STAT_ORDER } from './data/items';
import { getStance } from './data/stances';
import type { BlockArc, DamageStat, HeroClassId, HeroRunState, ItemInstance, Passive, StatMods, Stats, UnitStats } from './types';

export const ZERO_STATS: Stats = { strength: 0, dexterity: 0, intellect: 0, mobility: 0, armor: 0, dodge: 0, maxHp: 0 };
export const ZERO_UNIT_STATS: UnitStats = { strength: 0, dexterity: 0, intellect: 0, armor: 0, dodge: 0 };
export const NO_BLOCK: BlockArc = { front: 0, frontLeft: 0, frontRight: 0 };

/** A class's stats before any items: base HP, movement and dodge, no offensive stats. */
export function classBaseStats(classId: HeroClassId): Stats {
  const cls = getHeroClass(classId);
  return { ...ZERO_STATS, mobility: cls.mp, maxHp: cls.maxHp, dodge: cls.dodge ?? 0 };
}

/** Best block chance on each side of the front arc among carried items. */
export function heroBlock(hero: Pick<HeroRunState, 'items'>): BlockArc {
  const out = { ...NO_BLOCK };
  for (const item of hero.items) {
    const b = getItem(item.defId).block;
    if (!b) continue;
    for (const k of ['front', 'frontLeft', 'frontRight'] as const) out[k] = Math.max(out[k], b[k] ?? 0);
  }
  return out;
}

export function addMods(base: Stats, mods: StatMods): Stats {
  const out = { ...base };
  for (const k of STAT_ORDER) out[k] += mods[k] ?? 0;
  return out;
}

export function makeItem(defId: string, uid: string): ItemInstance {
  return { uid, defId, stats: { ...getItem(defId).stats }, corrupted: 0 };
}

/** Final stats: base + every item, clamped (max HP and mobility at least 1, others at least 0). */
export function heroStats(hero: Pick<HeroRunState, 'baseStats' | 'items'>): Stats {
  let s = { ...hero.baseStats };
  for (const item of hero.items) s = addMods(s, item.stats);
  for (const k of STAT_ORDER) s[k] = Math.max(k === 'maxHp' || k === 'mobility' ? 1 : 0, s[k]);
  return s;
}

/**
 * Re-derive max HP after stats or items change. Current HP moves with max HP both ways (never below 1 if alive),
 * so taking an HP item off and putting it back on can't be used to heal.
 */
export function refreshHero(hero: HeroRunState): HeroRunState {
  const maxHp = heroStats(hero).maxHp;
  const delta = maxHp - hero.maxHp;
  const hp = hero.alive ? Math.max(1, Math.min(maxHp, hero.hp + delta)) : 0;
  return { ...hero, maxHp, hp };
}

export function unitStatsOf(stats: Stats): UnitStats {
  return { strength: stats.strength, dexterity: stats.dexterity, intellect: stats.intellect, armor: stats.armor, dodge: stats.dodge };
}

/** Flat damage added per hit by the stat an ability scales with (+1 per point). */
export function statDamageBonus(stats: UnitStats | undefined, scaling: DamageStat | undefined): number {
  if (!stats || !scaling) return 0;
  return Math.max(0, stats[scaling]);
}

/** Flat damage removed from each attack by armor (−1 per point). */
export function armorReduction(stats: UnitStats | undefined): number {
  return stats ? Math.max(0, stats.armor) : 0;
}

export function formatMod(n: number): string {
  return n >= 0 ? `+${n}` : `−${Math.abs(n)}`;
}

/** Every passive the hero's items grant. */
export function heroPassives(hero: Pick<HeroRunState, 'items'>): Passive[] {
  return hero.items.flatMap((it) => getItem(it.defId).passives ?? []);
}

/** Total strength of one kind of passive on a unit (amounts add up across items; flag-like passives count 1 each). */
export function passiveTotal(passives: Passive[] | undefined, kind: Passive['kind']): number {
  let n = 0;
  for (const p of passives ?? []) {
    if (p.kind !== kind) continue;
    n += 'amount' in p ? p.amount : 'potency' in p ? p.potency : 'pct' in p ? p.pct : 1;
  }
  return n;
}

function energyLabel(classId?: HeroClassId): string {
  switch (classId) {
    case 'rogue':
      return 'Malice';
    case 'archer':
      return 'Prep';
    case 'cleric':
      return 'Zeal';
    default:
      return 'Mana';
  }
}

function reserveLabel(classId?: HeroClassId): string {
  switch (classId) {
    case 'rogue':
      return 'Malice';
    case 'cleric':
      return 'Zeal';
    default:
      return 'Mana';
  }
}

/** Tooltip text for a passive, phrased for `classId` when worn/inspected by a hero. */
export function passiveLabel(p: Passive, classId?: HeroClassId): string {
  const energy = energyLabel(classId);
  const reserve = reserveLabel(classId);
  switch (p.kind) {
    case 'manaOnKill':
      return `+${p.amount} ${energy} when you kill a foe`;
    case 'meleePush':
      return `Melee hits push ${p.amount} extra hex${p.amount === 1 ? '' : 'es'}`;
    case 'startShield':
      return `Start each fight with ${p.amount} Shield`;
    case 'spellBurn':
      return `Spell damage applies Burn ${p.potency}`;
    case 'lifesteal':
      return `Heal for ${Math.round(p.pct * 100)}% of attack damage dealt`;
    case 'thorns':
      return `Melee attackers take ${p.amount} damage`;
    case 'backstabPierce':
      return 'Backstabs ignore Armor';
    case 'backstabBleed':
      return `Backstabs apply Bleed ${p.potency} (${p.duration} turns)`;
    case 'backstabMana':
      return `+${p.amount} ${energy} on your first backstab each turn`;
    case 'mpWhenMissed':
      return `Each attack that misses you: +${p.amount} MP on your next turn`;
    case 'mpOnKill':
      return `+${p.amount} MP when you kill a foe`;
    case 'resetOnKill':
      return `Kills reset ${getAbility(p.abilityId).name}\u2019s cooldown`;
    case 'startMana':
      return `Start each fight with +${p.amount} ${reserve}`;
    case 'maxMana':
      return `+${p.amount} max ${reserve}`;
    case 'magicLifesteal':
      return `Heal for ${Math.round(p.pct * 100)}% of magical damage dealt`;
    case 'weaponBoth':
      return 'Weapon attacks deal physical + magical damage';
    case 'manaOnFreeCast':
      return `Casting a 0 AP ability restores ${p.amount} ${energy} (once per turn)`;
    case 'manaAtHalfHp':
      return `+${p.amount} ${energy} the first time you drop below 50% HP each fight`;
    case 'areaDamageBonus':
      return `+${p.amount} damage to area attacks`;
    case 'manaOnMultiHit':
      return `+${p.amount} ${energy} when an area attack hits ${p.minHits}+ foes`;
    case 'manaOnCc':
      return `+${p.amount} ${energy} when you Freeze, Stun or Root a foe`;
    case 'debuffDurationBonus':
      return `Weakened, Vulnerable and Rooted you apply last +${p.amount} turn${p.amount === 1 ? '' : 's'}`;
    case 'critChance':
      return `+${p.amount}% critical hit chance`;
    case 'critDamage':
      return `+${Math.round(p.amount * 100)}% critical hit damage`;
    case 'critMana':
      return `+${p.amount} ${energy} on your first critical hit each turn`;
    case 'critBleed':
      return `Critical hits apply Bleed ${p.potency} (${p.duration} turns)`;
    case 'critPierce':
      return 'Critical hits ignore Armor';
    case 'bastionStart':
      return 'Start each fight in Bastion stance';
    case 'stanceShiftShield':
      return `+${p.amount} Shield whenever you shift stances`;
    case 'mpOnStanceShift':
      return `+${p.amount} MP whenever you shift stances`;
    case 'bastionArmorBonus':
      return `+${p.amount} extra Armor while in Bastion`;
    case 'pushDistanceBonus':
      return `Pushes and pulls move foes ${p.amount} extra hex${p.amount === 1 ? '' : 'es'}`;
    case 'bumpDamageBonus':
      return `+${p.amount} collision damage from pushes and pulls`;
    case 'damagePerPush':
      return `Attacks deal +${p.amount} damage per foe pushed or pulled this turn`;
    case 'vulnerableOnPush':
      return `Foes you push or pull become Vulnerable (${p.duration} turn${p.duration === 1 ? '' : 's'})`;
    case 'extraGuardReaction':
      return `+${p.amount} extra Guard reaction when guarding`;
    case 'reactionPush':
      return `${getAbility(p.abilityId).name} keeps its push on Guard reactions while in ${getStance(p.stance).name} stance`;
    case 'guardDamageBonus':
      return `Guard reaction attacks deal +${p.amount} damage`;
    case 'shieldOnTaunt':
      return `+${p.amount} Shield whenever you Taunt a foe`;
    case 'healBonus':
      return `Healing abilities restore +${p.amount} HP`;
    case 'retainShieldPct':
      return `Keep ${Math.round(p.pct * 100)}% of your Shield at the start of each turn`;
    case 'maxZeal':
      return `+${p.amount} max Zeal`;
    case 'startZeal':
      return `Start each fight with +${p.amount} Zeal`;
    case 'zealOnKill':
      return `+${p.amount} Zeal when you kill a foe`;
    case 'zealOnCc':
      return `+${p.amount} Zeal when you Freeze, Stun or Root a foe`;
    case 'smiteZealBonus':
      return `Smite deals +${p.amount} damage per Zeal spent`;
    case 'zealOnBlock':
      return `+${p.amount} Zeal when you block an attack`;
    case 'zealOnMultiHit':
      return `+${p.amount} Zeal when an area attack hits ${p.minHits}+ foes`;
    case 'shieldOnZealSpend':
      return `+${p.amount} Shield per Zeal spent`;
    case 'zealOnFreeCast':
      return `Casting a 0 AP ability grants ${p.amount} Zeal (once per turn)`;
    case 'healShieldBonus':
      return `+${p.amount} HP restored and Shield granted by healing & shielding abilities`;
    case 'maxMalice':
      return `+${p.amount} max Malice`;
    case 'startMalice':
      return `Start each fight with +${p.amount} Malice`;
    case 'maliceOnKill':
      return `+${p.amount} Malice when you kill a foe`;
    case 'backstabMalice':
      return `+${p.amount} Malice on your first backstab each turn`;
    case 'maliceOnFreeCast':
      return `Casting a 0 AP ability grants ${p.amount} Malice (once per turn)`;
    case 'maliceWhenMissed':
      return `+${p.amount} Malice whenever an enemy attack misses you or you dodge it`;
    case 'maliceOnMultiHit':
      return `+${p.amount} Malice when an area attack hits ${p.minHits}+ foes`;
    case 'shieldOnMaliceSpend':
      return `+${p.amount} Shield per Malice spent`;
    case 'maliceSpendDamageBonus':
      return `Malice-spending attacks deal +${p.amount} damage per Malice spent`;
    case 'steadyMove':
      return 'Your first move each turn does not break Steady';
  }
}
