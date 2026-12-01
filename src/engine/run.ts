/** Run-level progression: party creation, post-room recovery, the ability draft and the branching path. */

import { canLevelUp, canUpgradeLegendary, getAbility, UNIVERSAL_POOL } from './data/abilities';
import {
  AMBUSH_CHANCE,
  DRAFT_CHOICES,
  BOSS_LEGENDARY_CHOICES,
  BOSS_REVIVE_HP_PCT,
  SPEED_BONUS_MAX,
  SPEED_BONUS_STEP,
  LEGENDARY_DRAFT_CHANCE,
  MAX_ABILITIES,
  MERCHANT_MIN_ROOM,
  FINAL_ROOM,
  PATH_CHOICES,
  POST_ROOM_HEAL_PCT,
  RARE_DRAFT_CHANCE,
  REVIVE_HP_PCT,
  SUBCLASS_BIAS_CAP,
  SUBCLASS_WEIGHT_BONUS,
  VAULT_CHANCE,
} from './data/constants';
import { backpackOf, giveItem } from './inventory';
import { hasRoomFor, isPassiveAbility, kitCount, sortKit } from './kit';
import { getHeroClass } from './data/heroes';
import { getItem, STARTING_ITEMS } from './data/items';
import { buildRoomSpec, isBossRoom, THEME_INFO } from './data/rooms';
import { getEnemy } from './data/enemies';
import { pick, random, shuffle, weightedPick, weightedSample, type RngHolder } from './rng';
import { classBaseStats, makeItem, refreshHero } from './stats';
import { giveVaultItem, vaultGold } from './vault';
import type { CombatState, Door, HeroClassId, HeroRunState, RoomKind, RoomTheme, SubclassId, VaultCollected } from './types';

export function createHeroRunState(classId: HeroClassId, id: string, rng: RngHolder): HeroRunState {
  const cls = getHeroClass(classId);
  let hero: HeroRunState = {
    id,
    classId,
    name: pick(rng, cls.names),
    hp: cls.maxHp,
    maxHp: cls.maxHp,
    baseStats: classBaseStats(classId),
    items: [],
    backpack: [],
    abilities: cls.starting.map((a) => ({ id: a, level: 1, cooldown: 0 })),
    alive: true,
    fellLastRoom: false,
  };
  hero = { ...hero, backpack: backpackOf(hero) };
  STARTING_ITEMS[classId].forEach((defId, n) => {
    hero = giveItem(hero, makeItem(defId, `${id}-start${n}`));
  });
  // Starting gear may add max HP: begin at full health.
  const refreshed = refreshHero(hero);
  return { ...refreshed, hp: refreshed.maxHp };
}

export function createParty(classIds: HeroClassId[], rng: RngHolder): HeroRunState[] {
  return classIds.map((classId, i) => createHeroRunState(classId, `hero-${i}`, rng));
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
  if (spec.radius >= 7) tags.push('Huge chamber');
  else if (spec.radius >= 6) tags.push('Vast chamber');
  // Resistant foes shrug off ~90% of one damage kind: warn so the party can plan (or pick another door).
  const all = [...(spec.boss ? [spec.boss] : []), ...spec.enemies];
  for (const kind of ['physical', 'magical'] as const) {
    const n = all.filter((id) => getEnemy(id).immune?.includes(kind)).length;
    if (n > 0) tags.push(`${n} resist ${kind === 'physical' ? 'physical' : 'magic'}`);
  }
  const ids = new Set(spec.enemies);
  if (ids.has('vampire')) tags.push('Vampires');
  if (ids.has('bloater')) tags.push('Volatile');
  if (ids.has('acolyte') || ids.has('necromancer')) tags.push('Casters');
  const enemies = [...(spec.boss ? [spec.boss] : []), ...(spec.phylactery ? ['phylactery'] : []), ...spec.enemies];
  return { tags, enemies };
}

function makeDoor(kind: RoomKind, room: number, rng: RngHolder, scouted: boolean, forceStandard = false): Door {
  const seed = Math.floor(random(rng) * 2 ** 31);
  if (kind === 'campfire') {
    return { kind, seed, tags: ['Rest · Sharpen · Train'] };
  }
  if (kind === 'merchant') {
    return { kind, seed, tags: ['Buy · Sell · Heal'] };
  }
  if (kind === 'encounter') {
    const ambush = !scouted && random(rng) < AMBUSH_CHANCE;
    const vault = !ambush && random(rng) < VAULT_CHANCE;
    const tags = scouted ? [vault ? 'Scouted: Collapsing Vault' : 'Scouted: safe'] : ['Unknown'];
    return { kind, seed, ambush, ...(vault ? { vault: true } : {}), tags, scouted };
  }
  const themePool = room < 3 ? THEME_WEIGHTS.filter((t) => t.item !== 'elite') : THEME_WEIGHTS;
  const theme: RoomTheme = forceStandard || isBossRoom(room) ? 'standard' : weightedPick(rng, themePool);
  const { tags, enemies } = combatTags(room, seed, theme);
  return { kind, seed, theme, tags, ...(scouted ? { enemies, scouted } : {}) };
}

/** Readable roster for a scouted door: "2× Ghoul, Vampire". */
export function enemySummary(ids: string[]): string {
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts].map(([id, n]) => `${n > 1 ? `${n}× ` : ''}${getEnemy(id).name}`).join(', ');
}

const CAMPFIRE_BEFORE_BOSS = new Set([6, 14]);

function partyHealthRatio(party?: HeroRunState[]): number {
  if (!party || party.length === 0) return 1;
  const max = party.reduce((s, h) => s + h.maxHp, 0);
  if (max <= 0) return 1;
  const hp = party.reduce((s, h) => s + (h.alive ? h.hp : 0), 0);
  return Math.max(0, Math.min(1, hp / max));
}

/**
 * The doors on offer for room `room`. The first room and boss rooms are forced fights;
 * rooms 6 and 14 guarantee a campfire; otherwise there's always at least one fight and one encounter,
 * with campfire weighted higher when party HP is low, and merchant available from room 4 onward.
 */
export function generatePath(room: number, rng: RngHolder, scouted = false, party?: HeroRunState[]): Door[] {
  if (room <= 1 || isBossRoom(room) || room >= FINAL_ROOM) return [makeDoor('combat', room, rng, scouted, room <= 1)];
  if (CAMPFIRE_BEFORE_BOSS.has(room)) {
    const thirdPool: { item: RoomKind; weight: number }[] = [
      { item: 'encounter', weight: 1.5 },
      { item: 'combat', weight: 0.8 },
      ...(room >= MERCHANT_MIN_ROOM ? [{ item: 'merchant' as RoomKind, weight: 1.2 }] : []),
    ];
    const kinds: RoomKind[] = ['combat', 'campfire'];
    while (kinds.length < PATH_CHOICES) kinds.push(weightedPick(rng, thirdPool));
    return shuffle(rng, kinds).map((k) => makeDoor(k, room, rng, scouted));
  }
  const hpPct = partyHealthRatio(party);
  const campfireWeight = 0.4 + 3.0 * (1 - hpPct);
  const extraPool: { item: RoomKind; weight: number }[] = [
    { item: 'combat', weight: 1.4 },
    { item: 'encounter', weight: 0.9 },
    { item: 'campfire', weight: campfireWeight },
    ...(room >= MERCHANT_MIN_ROOM ? [{ item: 'merchant' as RoomKind, weight: 1.2 }] : []),
  ];
  const kinds: RoomKind[] = ['combat', 'encounter'];
  while (kinds.length < PATH_CHOICES) kinds.push(weightedPick(rng, extraPool));
  return shuffle(rng, kinds).map((k) => makeDoor(k, room, rng, scouted));
}

/** Total gold dropped by slain non-summoned enemies in a combat (plus coin piles picked up in a vault). */
export function combatGoldEarned(combat: CombatState | null): number {
  if (!combat) return 0;
  if (combat.vault) return vaultGold(combat, (id) => getEnemy(id).gold);
  const scaled = killGold(combat);
  if (combat.phase !== 'VICTORY') return scaled;
  return scaled + (combat.bonusGold ?? 0) + Math.round(scaled * speedBonusPct(combat));
}

/** Gold dropped by slain (non-summoned) foes, after any room gold multiplier. */
function killGold(combat: CombatState): number {
  let total = 0;
  for (const u of combat.units) {
    if (u.team !== 'enemy' || u.alive || u.summonerId) continue;
    total += getEnemy(u.defId).gold;
  }
  return Math.round(total * (combat.goldMult ?? 1));
}

/**
 * Par for a fight: 4 rounds, +1 per 3 foes it opened with, +2 with a boss. Vaults have their own clock (no par).
 */
export function speedPar(combat: CombatState): number {
  const foes = combat.units.filter((u) => u.team === 'enemy' && !u.summonerId && u.defId !== 'phylactery');
  return 4 + Math.floor(foes.length / 3) + (foes.some((u) => u.boss) ? 2 : 0);
}

/** Extra share of kill gold for winning by round `rounds`: one step on par, one more per round faster. */
export function speedBonusPct(combat: CombatState, rounds = combat.turn): number {
  if (combat.vault) return 0;
  const steps = speedPar(combat) - Math.max(1, rounds) + 1;
  return Math.max(0, Math.min(SPEED_BONUS_MAX, steps * SPEED_BONUS_STEP));
}

/** Speed bonus gold a won fight added (0 otherwise). */
export function speedBonusGold(combat: CombatState): number {
  if (combat.vault || combat.phase !== 'VICTORY') return 0;
  return Math.round(killGold(combat) * speedBonusPct(combat));
}

export function syncPartyFromCombat(party: HeroRunState[], combat: CombatState): HeroRunState[] {
  return party.map((hero) => {
    const unit = combat.units.find((u) => u.id === hero.id);
    if (!unit) return hero;
    // Pact curses last one fight.
    return { ...hero, hp: unit.alive ? unit.hp : 0, alive: unit.alive, curse: undefined };
  });
}

export interface VaultSyncResult {
  party: HeroRunState[];
  escapedIds: string[];
  lostIds: string[];
  collected: VaultCollected[];
  cursedIds: string[];
}

/** Sync HP, survival, curses and looted items after a collapsing vault room. */
export function syncPartyFromVault(party: HeroRunState[], combat: CombatState): VaultSyncResult {
  const vault = combat.vault;
  if (!vault) {
    return { party: syncPartyFromCombat(party, combat), escapedIds: [], lostIds: [], collected: [], cursedIds: [] };
  }
  let next = party.map((hero) => {
    const unit = combat.units.find((u) => u.id === hero.id);
    if (!unit) return hero;
    const extraCurse = vault.curses[hero.id] ?? [];
    const curse = [...(hero.curse ?? []), ...extraCurse];
    return {
      ...hero,
      hp: unit.alive ? unit.hp : 0,
      alive: unit.alive,
      ...(curse.length > 0 ? { curse } : {}),
    };
  });
  for (const entry of vault.collected) {
    next = giveVaultItem(next, entry.heroId, entry.item).party;
  }
  const escapedIds = vault.entrantIds.filter((id) => {
    const u = combat.units.find((x) => x.id === id);
    return !!u?.alive && vault.escapedIds.includes(id);
  });
  const lostIds = vault.entrantIds.filter((id) => !escapedIds.includes(id));
  const cursedIds = Object.keys(vault.curses).filter((id) => (vault.curses[id]?.length ?? 0) > 0);
  return {
    party: next,
    escapedIds,
    lostIds,
    collected: vault.collected,
    cursedIds,
  };
}

/** Backpack index of the hero's first revive item (Ember of Return), or -1. */
export function reviveItemIndex(hero: HeroRunState): number {
  return backpackOf(hero).findIndex((it) => !!it && !!getItem(it.defId).revive);
}

/**
 * A fallen hero after a fight: a revive item burns up to bring them back at REVIVE_HP_PCT, sitting out the draft.
 * Without one they stay dead; only a campfire rest or the merchant's healer can raise them now.
 */
function reviveFallen(hero: HeroRunState): HeroRunState {
  const idx = reviveItemIndex(hero);
  if (idx < 0) return { ...hero, alive: false, hp: 0, fellLastRoom: false, skipNextHeal: false };
  const backpack = backpackOf(hero).map((it, i) => (i === idx ? null : it));
  return { ...hero, backpack, alive: true, hp: Math.ceil(hero.maxHp * REVIVE_HP_PCT), fellLastRoom: true, skipNextHeal: false };
}

/** Where a fallen hero's Ember would come from: their own backpack first, then a companion's. */
export function emberSourceFor(party: HeroRunState[], heroId: string): { heroId: string; pack: number } | null {
  const order = [...party.filter((h) => h.id === heroId), ...party.filter((h) => h.id !== heroId)];
  for (const h of order) {
    const idx = reviveItemIndex(h);
    if (idx >= 0) return { heroId: h.id, pack: idx };
  }
  return null;
}

/**
 * Between rooms: burn an Ember of Return (the fallen hero's own, else a companion's) to raise them
 * right away at REVIVE_HP_PCT HP. Null if the hero isn't fallen or nobody carries an Ember.
 */
export function reviveWithEmber(party: HeroRunState[], heroId: string): HeroRunState[] | null {
  const target = party.find((h) => h.id === heroId);
  if (!target || target.alive) return null;
  const src = emberSourceFor(party, heroId);
  if (!src) return null;
  return party.map((h) => {
    let next = h;
    if (h.id === src.heroId) next = { ...next, backpack: backpackOf(next).map((it, i) => (i === src.pack ? null : it)) };
    if (h.id === heroId) next = { ...next, alive: true, hp: Math.max(1, Math.ceil(next.maxHp * REVIVE_HP_PCT)), skipNextHeal: false };
    return next;
  });
}

/** After a boss: survivors are restored to full health; the fallen auto-revive at 50% HP without spending an Ember and still join the draft. */
export function bossRecovery(party: HeroRunState[]): HeroRunState[] {
  return party.map((h) =>
    h.alive
      ? { ...h, hp: h.maxHp, fellLastRoom: false, skipNextHeal: false }
      : { ...h, alive: true, hp: Math.ceil(h.maxHp * BOSS_REVIVE_HP_PCT), fellLastRoom: false, skipNextHeal: false },
  );
}

/** Survivors heal a little; the fallen burn a revive item (if they carry one) and sit out the draft. */
export function recoverParty(party: HeroRunState[], healMult = 1): HeroRunState[] {
  return party.map((hero) => {
    if (hero.alive) {
      // Training without the HP tax costs this rest.
      const heal = hero.skipNextHeal ? 0 : Math.ceil(hero.maxHp * POST_ROOM_HEAL_PCT * healMult);
      return { ...hero, hp: Math.min(hero.maxHp, hero.hp + heal), fellLastRoom: false, skipNextHeal: false };
    }
    return reviveFallen(hero);
  });
}

export interface DraftOffer {
  heroId: string;
  options: string[];
  /**
   * Boss drafts: legendary techniques the hero already knew before this fight's draft and can raise a level, on
   * top of their draft pick. A legendary learned in the same draft isn't listed, so it can't be upgraded yet.
   */
  legendaryUpgrades?: string[];
  /** Raising a known technique a level is only on offer after a boss; regular fights only teach new ones. */
  allowUpgrades?: boolean;
}

export type DraftChoice =
  | { kind: 'learn'; abilityId: string; replaceIndex?: number; promoteIndex?: number }
  | { kind: 'upgrade'; abilityIndex: number }
  | { kind: 'skip' };

/**
 * No room left for `abilityId`'s kind (active or passive). Without an id: the active abilities are full.
 */
export function isKitFull(hero: HeroRunState, abilityId?: string, maxActives = MAX_ABILITIES): boolean {
  if (abilityId) return !hasRoomFor(hero.abilities, abilityId, maxActives);
  return kitCount(hero.abilities, false) >= maxActives;
}

/** A hero's first slot holds their signature ability: drafts can only replace it with an ability that explicitly `replaces` it. */
export const LOCKED_SLOT = 0;

/** Can `abilityId` replace the hero's primary (slot 0) ability? */
export function canReplacePrimaryWith(hero: HeroRunState, abilityId: string): boolean {
  const primary = hero.abilities[LOCKED_SLOT];
  if (!primary) return false;
  return !!getAbility(abilityId).replaces?.includes(primary.id);
}

/** Indices of abilities the hero already owns that can replace slot 0's primary ability. */
export function promotablePrimaryIndices(hero: HeroRunState): number[] {
  const primary = hero.abilities[LOCKED_SLOT];
  if (!primary) return [];
  return hero.abilities.flatMap((a, i) => (i !== LOCKED_SLOT && getAbility(a.id).replaces?.includes(primary.id) ? [i] : []));
}

/** A replacement must be the same kind: an active for an active, a passive for a passive. */
export function canReplaceWith(hero: HeroRunState, index: number, abilityId: string): boolean {
  const a = hero.abilities[index];
  if (!a) return false;
  if (index === LOCKED_SLOT) return canReplacePrimaryWith(hero, abilityId);
  return isPassiveAbility(a.id) === isPassiveAbility(abilityId);
}

/** Draft upgrades: any technique below its max level, except legendaries (those only rise after a boss). */
export function canUpgrade(hero: HeroRunState, index: number): boolean {
  const a = hero.abilities[index];
  return !!a && canLevelUp(a);
}

/** Legendary techniques `hero` knows that a boss victory could raise a level. */
export function legendaryUpgradeOptions(hero: HeroRunState): string[] {
  return hero.abilities.filter(canUpgradeLegendary).map((a) => a.id);
}

/** The boss victory's legendary upgrade: raise `abilityId` one level if it's a legendary the hero knows below max. */
export function applyLegendaryUpgrade(hero: HeroRunState, abilityId: string): HeroRunState {
  if (!hero.abilities.some((a) => a.id === abilityId && canUpgradeLegendary(a))) return hero;
  return { ...hero, abilities: hero.abilities.map((a) => (a.id === abilityId ? { ...a, level: a.level + 1 } : a)) };
}

/** Legendary techniques of `hero`'s class they haven't learned yet. */
function unlearnedLegendaries(hero: HeroRunState): string[] {
  const owned = new Set(hero.abilities.map((a) => a.id));
  return (getHeroClass(hero.classId).legendary ?? []).filter((id) => !owned.has(id));
}

/** Rare techniques `hero` hasn't learned yet: their class's and the universal ones. */
function unlearnedRares(hero: HeroRunState): string[] {
  const owned = new Set(hero.abilities.map((a) => a.id));
  return [...getHeroClass(hero.classId).pool, ...UNIVERSAL_POOL].filter((id) => !owned.has(id) && getAbility(id).rarity === 'rare');
}

function subclassCounts(hero: HeroRunState): Partial<Record<SubclassId, number>> {
  const counts: Partial<Record<SubclassId, number>> = {};
  for (const a of hero.abilities) {
    const def = getAbility(a.id);
    if (def.rarity !== 'starter' && def.subclass) {
      counts[def.subclass] = (counts[def.subclass] ?? 0) + 1;
    }
  }
  return counts;
}

function draftWeight(id: string, counts: Partial<Record<SubclassId, number>>): number {
  const sub = getAbility(id).subclass;
  if (!sub) return 1;
  const stacks = Math.min(counts[sub] ?? 0, SUBCLASS_BIAS_CAP);
  return 1 + stacks * SUBCLASS_WEIGHT_BONUS;
}

/**
 * Regular drafts offer only common techniques. Then rolls for the whole fight: with RARE_DRAFT_CHANCE one hero who
 * still has a rare to learn finds one at the head of their offer, and with LEGENDARY_DRAFT_CHANCE one finds a legendary.
 *
 * `rare`: a boss draft — rare techniques first (class and universal), topped up with class techniques. Heroes whose
 * class still has legendary techniques to learn are offered up to BOSS_LEGENDARY_CHOICES of them at the head of the offer.
 *
 * Offers are weighted toward subclasses of non-starter abilities the hero already knows (capped by SUBCLASS_BIAS_CAP).
 */
export function generateDraftOffers(party: HeroRunState[], rng: RngHolder, opts: { rare?: boolean; rareChance?: number } = {}): DraftOffer[] {
  const offers = party
    .filter((h) => h.alive && !h.fellLastRoom)
    .map((hero) => {
      const owned = new Set(hero.abilities.map((a) => a.id));
      const counts = subclassCounts(hero);
      const weightOf = (id: string) => draftWeight(id, counts);
      const classPool = getHeroClass(hero.classId).pool.filter((id) => !owned.has(id));
      const universal = UNIVERSAL_POOL.filter((id) => !owned.has(id));
      const options: string[] = [];
      if (opts.rare) {
        const rares = [...classPool, ...universal].filter((id) => getAbility(id).rarity === 'rare');
        // The class's own rare always makes the cut when it's still unlearned.
        const classRares = weightedSample(
          rng,
          rares.filter((id) => getAbility(id).owner === hero.classId),
          weightOf,
          DRAFT_CHOICES,
        );
        const otherRares = weightedSample(
          rng,
          rares.filter((id) => getAbility(id).owner !== hero.classId),
          weightOf,
          DRAFT_CHOICES - classRares.length,
        );
        options.push(...classRares, ...otherRares);
        if (options.length < DRAFT_CHOICES) {
          options.push(
            ...weightedSample(
              rng,
              classPool.filter((id) => !options.includes(id)),
              weightOf,
              DRAFT_CHOICES - options.length,
            ),
          );
        }
        // A boss always offers a choice of legendary techniques (as many as the class has left, up to
        // BOSS_LEGENDARY_CHOICES) at the head of the offer; rares fill out the rest.
        const legendary = unlearnedLegendaries(hero);
        const picks = weightedSample(rng, legendary, weightOf, BOSS_LEGENDARY_CHOICES);
        options.unshift(...picks);
        options.length = Math.min(options.length, Math.max(DRAFT_CHOICES, picks.length));
        const legendaryUpgrades = legendaryUpgradeOptions(hero);
        return { heroId: hero.id, options, allowUpgrades: true, ...(legendaryUpgrades.length > 0 ? { legendaryUpgrades } : {}) };
      }
      options.push(...weightedSample(rng, classPool.filter((id) => getAbility(id).rarity !== 'rare'), weightOf, DRAFT_CHOICES));
      return { heroId: hero.id, options };
    });
  if (opts.rare || offers.length === 0) return offers;
  // Separate rolls for the whole fight: a legendary for one lucky hero, and a rare for one (maybe another) hero.
  const heroOf = (o: DraftOffer) => party.find((h) => h.id === o.heroId) as HeroRunState;
  const addLucky = (chance: number, unlearned: (h: HeroRunState) => string[]) => {
    if (random(rng) >= chance) return;
    const lucky = offers.filter((o) => unlearned(heroOf(o)).some((id) => !o.options.includes(id)));
    if (lucky.length === 0) return;
    const offer = pick(rng, lucky);
    const hero = heroOf(offer);
    const counts = subclassCounts(hero);
    const found = weightedPick(
      rng,
      unlearned(hero)
        .filter((id) => !offer.options.includes(id))
        .map((id) => ({ item: id, weight: draftWeight(id, counts) })),
    );
    offer.options = [found, ...offer.options].slice(0, DRAFT_CHOICES);
  };
  addLucky(opts.rareChance ?? RARE_DRAFT_CHANCE, unlearnedRares);
  addLucky(LEGENDARY_DRAFT_CHANCE, unlearnedLegendaries);
  return offers;
}

export function isChoiceComplete(hero: HeroRunState, choice: DraftChoice | undefined, maxActives = MAX_ABILITIES): boolean {
  if (!choice) return false;
  if (choice.kind === 'learn') {
    if (choice.promoteIndex !== undefined) {
      return !isPassiveAbility(choice.abilityId) && promotablePrimaryIndices(hero).includes(choice.promoteIndex);
    }
    if (choice.replaceIndex !== undefined) return canReplaceWith(hero, choice.replaceIndex, choice.abilityId);
    return !isKitFull(hero, choice.abilityId, maxActives);
  }
  return true;
}

export function applyDraftChoice(hero: HeroRunState, choice: DraftChoice, maxActives = MAX_ABILITIES): HeroRunState {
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
      if (choice.promoteIndex !== undefined) {
        if (isPassiveAbility(choice.abilityId) || !promotablePrimaryIndices(hero).includes(choice.promoteIndex)) return hero;
        const promoted = hero.abilities[choice.promoteIndex];
        return {
          ...hero,
          abilities: sortKit(hero.abilities.map((a, i) => (i === LOCKED_SLOT ? promoted : i === choice.promoteIndex ? learned : a))),
        };
      }
      if (choice.replaceIndex !== undefined) {
        if (!canReplaceWith(hero, choice.replaceIndex, choice.abilityId)) return hero;
        return { ...hero, abilities: hero.abilities.map((a, i) => (i === choice.replaceIndex ? learned : a)) };
      }
      if (!isKitFull(hero, choice.abilityId, maxActives)) return { ...hero, abilities: sortKit([...hero.abilities, learned]) };
      return hero;
    }
  }
}

/**
 * Put the class's starting abilities back at the front of the kit, in their listed order
 * (older saves had them shuffled, e.g. Fireball before Entangle). Actives still come before passives.
 * If the primary starting ability was replaced by an ability with `replaces`, keep that replacement at slot 0.
 */
export function orderStartingKit(hero: HeroRunState): HeroRunState {
  const starting = getHeroClass(hero.classId).starting;
  const hasPrimary = hero.abilities.some((a) => a.id === starting[0]);
  const rank = (id: string) => {
    const i = starting.indexOf(id);
    if (i !== -1) return i;
    if (!hasPrimary && getAbility(id).replaces?.includes(starting[0])) return 0;
    return starting.length;
  };
  const ordered = sortKit([...hero.abilities].sort((a, b) => rank(a.id) - rank(b.id)));
  return ordered.every((a, i) => a === hero.abilities[i]) ? hero : { ...hero, abilities: ordered };
}
