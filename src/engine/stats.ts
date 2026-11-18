/** Hero stats: class base + permanent boons + carried items. Pure helpers, no combat state. */

import { getHeroClass } from './data/heroes';
import { getItem, STAT_ORDER } from './data/items';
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

/** Re-derive max HP after stats or items change; current HP moves with max HP (never below 1 if alive). */
export function refreshHero(hero: HeroRunState): HeroRunState {
  const maxHp = heroStats(hero).maxHp;
  const delta = maxHp - hero.maxHp;
  const hp = hero.alive ? Math.max(1, Math.min(maxHp, hero.hp + Math.max(0, delta))) : 0;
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

/** Total strength of one kind of passive on a unit (amounts add up across items). */
export function passiveTotal(passives: Passive[] | undefined, kind: Passive['kind']): number {
  let n = 0;
  for (const p of passives ?? []) {
    if (p.kind !== kind) continue;
    n += 'amount' in p ? p.amount : 'potency' in p ? p.potency : p.pct;
  }
  return n;
}

/** Tooltip text for a passive. */
export function passiveLabel(p: Passive): string {
  switch (p.kind) {
    case 'manaOnKill':
      return `+${p.amount} Mana when you kill a foe`;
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
  }
}
