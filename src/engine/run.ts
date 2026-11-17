/** Run-level progression: party creation, post-room recovery and the ability draft. */

import { getAbility, UNIVERSAL_POOL } from './data/abilities';
import {
  DRAFT_CHOICES,
  MAX_ABILITIES,
  MAX_ABILITY_LEVEL,
  POST_ROOM_HEAL_PCT,
  REVIVE_HP_PCT,
  UNIVERSAL_OFFER_CHANCE,
} from './data/constants';
import { getHeroClass } from './data/heroes';
import { pick, random, shuffle, type RngHolder } from './rng';
import type { CombatState, HeroClassId, HeroRunState } from './types';

export function createParty(classIds: HeroClassId[], rng: RngHolder): HeroRunState[] {
  return classIds.map((classId, i) => {
    const cls = getHeroClass(classId);
    return {
      id: `hero-${i}`,
      classId,
      name: pick(rng, cls.names),
      hp: cls.maxHp,
      maxHp: cls.maxHp,
      abilities: cls.starting.map((id) => ({ id, level: 1, cooldown: 0 })),
      alive: true,
      fellLastRoom: false,
    };
  });
}

export function syncPartyFromCombat(party: HeroRunState[], combat: CombatState): HeroRunState[] {
  return party.map((hero) => {
    const unit = combat.units.find((u) => u.id === hero.id);
    if (!unit) return hero;
    return { ...hero, hp: unit.alive ? unit.hp : 0, alive: unit.alive };
  });
}

/** Survivors heal a little; the fallen are revived weakened and sit out the draft. */
export function recoverParty(party: HeroRunState[]): HeroRunState[] {
  return party.map((hero) => {
    if (hero.alive) {
      const hp = Math.min(hero.maxHp, hero.hp + Math.ceil(hero.maxHp * POST_ROOM_HEAL_PCT));
      return { ...hero, hp, fellLastRoom: false };
    }
    return { ...hero, alive: true, hp: Math.ceil(hero.maxHp * REVIVE_HP_PCT), fellLastRoom: true };
  });
}

export interface DraftOffer {
  heroId: string;
  options: string[];
}

export type DraftChoice =
  | { kind: 'learn'; abilityId: string; replaceIndex?: number }
  | { kind: 'upgrade'; abilityIndex: number }
  | { kind: 'skip' };

export function isKitFull(hero: HeroRunState): boolean {
  return hero.abilities.length >= MAX_ABILITIES;
}

export function canUpgrade(hero: HeroRunState, index: number): boolean {
  const a = hero.abilities[index];
  return !!a && a.level < MAX_ABILITY_LEVEL;
}

export function generateDraftOffers(party: HeroRunState[], rng: RngHolder): DraftOffer[] {
  return party
    .filter((h) => h.alive && !h.fellLastRoom)
    .map((hero) => {
      const owned = new Set(hero.abilities.map((a) => a.id));
      const classPool = shuffle(rng, getHeroClass(hero.classId).pool.filter((id) => !owned.has(id)));
      const universal = shuffle(rng, UNIVERSAL_POOL.filter((id) => !owned.has(id)));
      const options: string[] = [];
      while (options.length < DRAFT_CHOICES && (classPool.length > 0 || universal.length > 0)) {
        const takeUniversal = universal.length > 0 && (classPool.length === 0 || random(rng) < UNIVERSAL_OFFER_CHANCE);
        const next = takeUniversal ? universal.shift() : classPool.shift();
        if (next) options.push(next);
      }
      return { heroId: hero.id, options };
    });
}

export function isChoiceComplete(hero: HeroRunState, choice: DraftChoice | undefined): boolean {
  if (!choice) return false;
  if (choice.kind === 'learn') return !isKitFull(hero) || choice.replaceIndex !== undefined;
  return true;
}

export function applyDraftChoice(hero: HeroRunState, choice: DraftChoice): HeroRunState {
  switch (choice.kind) {
    case 'skip':
      return hero;
    case 'upgrade':
      if (!canUpgrade(hero, choice.abilityIndex)) return hero;
      return {
        ...hero,
        abilities: hero.abilities.map((a, i) => (i === choice.abilityIndex ? { ...a, level: a.level + 1 } : a)),
      };
    case 'learn': {
      getAbility(choice.abilityId);
      const learned = { id: choice.abilityId, level: 1, cooldown: 0 };
      if (!isKitFull(hero)) return { ...hero, abilities: [...hero.abilities, learned] };
      if (choice.replaceIndex === undefined) return hero;
      return { ...hero, abilities: hero.abilities.map((a, i) => (i === choice.replaceIndex ? learned : a)) };
    }
  }
}
