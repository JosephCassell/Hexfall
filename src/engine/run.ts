/** Run-level progression: party creation, post-room recovery, the ability draft and the branching path. */

import { getAbility, UNIVERSAL_POOL } from './data/abilities';
import {
  DRAFT_CHOICES,
  MAX_ABILITIES,
  FINAL_ROOM,
  MAX_ABILITY_LEVEL,
  PATH_CHOICES,
  POST_ROOM_HEAL_PCT,
  REVIVE_HP_PCT,
  UNIVERSAL_OFFER_CHANCE,
} from './data/constants';
import { getHeroClass } from './data/heroes';
import { STARTING_ITEMS } from './data/items';
import { buildRoomSpec, isBossRoom, THEME_INFO } from './data/rooms';
import { getEnemy } from './data/enemies';
import { AMBUSH_CHANCE } from './data/constants';
import { pick, random, shuffle, weightedPick, type RngHolder } from './rng';
import { classBaseStats, makeItem, refreshHero } from './stats';
import type { CombatState, Door, HeroClassId, HeroRunState, RoomKind, RoomTheme } from './types';

export function createParty(classIds: HeroClassId[], rng: RngHolder): HeroRunState[] {
  return classIds.map((classId, i) => {
    const cls = getHeroClass(classId);
    const id = `hero-${i}`;
    const hero: HeroRunState = {
      id,
      classId,
      name: pick(rng, cls.names),
      hp: cls.maxHp,
      maxHp: cls.maxHp,
      baseStats: classBaseStats(classId),
      items: STARTING_ITEMS[classId].map((defId, n) => makeItem(defId, `${id}-start${n}`)),
      abilities: cls.starting.map((a) => ({ id: a, level: 1, cooldown: 0 })),
      alive: true,
      fellLastRoom: false,
    };
    // Starting gear may add max HP: begin at full health.
    const refreshed = refreshHero(hero);
    return { ...refreshed, hp: refreshed.maxHp };
  });
}

const THEME_WEIGHTS: { item: RoomTheme; weight: number }[] = [
  { item: 'standard', weight: 3 },
  { item: 'horde', weight: 2 },
  { item: 'hazard', weight: 2 },
  { item: 'elite', weight: 1.5 },
  { item: 'ritual', weight: 1.2 },
];

/** Hints for a combat door, read straight from the room it will build. */
function combatTags(room: number, seed: number, theme: RoomTheme): { tags: string[]; enemies: string[] } {
  const spec = buildRoomSpec(room, { rng: seed }, theme);
  const tags: string[] = [];
  if (spec.boss) tags.push('Boss');
  else tags.push(THEME_INFO[spec.theme].tag);
  if (theme !== 'hazard' && spec.pits + spec.spikes + spec.lavaClusters >= 5) tags.push('Hazardous');
  if (spec.barrels >= 2 && theme !== 'hazard') tags.push('Oil barrels');
  if (spec.edges === 'chasm') tags.push('Chasm edges');
  else if (spec.edges === 'mixed') tags.push('Partly open edges');
  if (spec.radius >= 6) tags.push('Vast chamber');
  const ids = new Set(spec.enemies);
  if (ids.has('vampire')) tags.push('Vampires');
  if (ids.has('bloater')) tags.push('Volatile');
  if (ids.has('acolyte') || ids.has('necromancer')) tags.push('Casters');
  const enemies = [...(spec.boss ? [spec.boss] : []), ...(spec.phylactery ? ['phylactery'] : []), ...spec.enemies];
  return { tags, enemies };
}

function makeDoor(kind: RoomKind, room: number, rng: RngHolder, scouted: boolean, forceStandard = false): Door {
  const seed = Math.floor(random(rng) * 2 ** 31);
  if (kind === 'encounter') {
    const ambush = !scouted && random(rng) < AMBUSH_CHANCE;
    return { kind, seed, ambush, tags: scouted ? ['Scouted: safe'] : ['Unknown'], scouted };
  }
  const theme: RoomTheme = forceStandard || isBossRoom(room) ? 'standard' : weightedPick(rng, THEME_WEIGHTS);
  const { tags, enemies } = combatTags(room, seed, theme);
  return { kind, seed, theme, tags, ...(scouted ? { enemies, scouted } : {}) };
}

/** Readable roster for a scouted door: "2× Ghoul, Vampire". */
export function enemySummary(ids: string[]): string {
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts].map(([id, n]) => `${n > 1 ? `${n}× ` : ''}${getEnemy(id).name}`).join(', ');
}

/**
 * The doors on offer for room `room`. The first room and boss rooms are forced fights;
 * otherwise there's always at least one fight and one encounter to choose between.
 * Each door is rolled now (theme, seed, ambush), so its hints are honest. `scouted` reveals the rosters.
 */
export function generatePath(room: number, rng: RngHolder, scouted = false): Door[] {
  if (room <= 1 || isBossRoom(room) || room >= FINAL_ROOM) return [makeDoor('combat', room, rng, scouted, room <= 1)];
  const kinds: RoomKind[] = ['combat', 'encounter'];
  while (kinds.length < PATH_CHOICES) kinds.push(random(rng) < 0.5 ? 'combat' : 'encounter');
  return shuffle(rng, kinds).map((k) => makeDoor(k, room, rng, scouted));
}

export function syncPartyFromCombat(party: HeroRunState[], combat: CombatState): HeroRunState[] {
  return party.map((hero) => {
    const unit = combat.units.find((u) => u.id === hero.id);
    if (!unit) return hero;
    // Pact curses last one fight.
    return { ...hero, hp: unit.alive ? unit.hp : 0, alive: unit.alive, curse: undefined };
  });
}

/** After a boss: everyone, fallen or not, is restored to full health and takes part in the draft. */
export function bossRecovery(party: HeroRunState[]): HeroRunState[] {
  return party.map((h) => ({ ...h, alive: true, hp: h.maxHp, fellLastRoom: false, skipNextHeal: false }));
}

/** Survivors heal a little; the fallen are revived weakened and sit out the draft. */
export function recoverParty(party: HeroRunState[]): HeroRunState[] {
  return party.map((hero) => {
    if (hero.alive) {
      // Training without the HP tax costs this rest.
      const heal = hero.skipNextHeal ? 0 : Math.ceil(hero.maxHp * POST_ROOM_HEAL_PCT);
      return { ...hero, hp: Math.min(hero.maxHp, hero.hp + heal), fellLastRoom: false, skipNextHeal: false };
    }
    return { ...hero, alive: true, hp: Math.ceil(hero.maxHp * REVIVE_HP_PCT), fellLastRoom: true, skipNextHeal: false };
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

/** `rare`: a boss draft — rare techniques first (class and universal), topped up with class techniques. */
export function generateDraftOffers(party: HeroRunState[], rng: RngHolder, opts: { rare?: boolean } = {}): DraftOffer[] {
  return party
    .filter((h) => h.alive && !h.fellLastRoom)
    .map((hero) => {
      const owned = new Set(hero.abilities.map((a) => a.id));
      const classPool = shuffle(rng, getHeroClass(hero.classId).pool.filter((id) => !owned.has(id)));
      const universal = shuffle(rng, UNIVERSAL_POOL.filter((id) => !owned.has(id)));
      const options: string[] = [];
      if (opts.rare) {
        const rares = shuffle(rng, [...classPool, ...universal].filter((id) => getAbility(id).rarity === 'rare'));
        // The class's own rare always makes the cut when it's still unlearned.
        rares.sort((a, b) => (getAbility(b).owner === hero.classId ? 1 : 0) - (getAbility(a).owner === hero.classId ? 1 : 0));
        options.push(...rares.slice(0, DRAFT_CHOICES));
        for (const id of classPool) if (options.length < DRAFT_CHOICES && !options.includes(id)) options.push(id);
        return { heroId: hero.id, options };
      }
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
