/**
 * Collapsing Vault: the party races across a crumbling chamber past a few guards within 3–5 rounds.
 * Solving a skill-gated trigger raises a chest that a hero must walk onto to loot; gold piles lie scattered about.
 */

import { isFireAbility } from './combos';
import { actOfRoom, BOARD_RADIUS, VAULT_COIN_GOLD, VAULT_COIN_PILES, VAULT_MAX_ROUNDS, VAULT_ROUNDS, VAULT_SMASH_DAMAGE } from './data/constants';
import { SPAWN_TABLE } from './data/rooms';
import { poolForClasses, RARE_POOL, TREASURE_POOL } from './data/items';
import { abilityDamageType } from './formulas';
import {
  axialToPixel,
  hex,
  hexDistance,
  hexEquals,
  hexesInRange,
  hexKey,
  hexNeighbors,
  ORIGIN,
  reachableHexes,
  type Hex,
} from './hex';
import { canReceive, giveItem } from './inventory';
import { pick, random, randInt, shuffle, weightedPick, type RngHolder } from './rng';
import { makeItem, passiveTotal } from './stats';
import type {
  HeroClassId,
  AbilityDef,
  CombatState,
  EdgeKind,
  HeroRunState,
  ItemInstance,
  StatusApplication,
  Tile,
  Unit,
  VaultCoin,
  VaultFeature,
  VaultFeatureKind,
} from './types';

export const VAULT_CURSE: StatusApplication[] = [
  { status: 'weaken', duration: 2 },
  { status: 'vulnerable', duration: 2 },
];

export interface VaultFeatureMeta {
  name: string;
  tag: string;
  ideal: string;
  fallback: string;
  color: string;
}

export const VAULT_FEATURE_INFO: Record<VaultFeatureKind, VaultFeatureMeta> = {
  reliquary: {
    name: 'Withered Reliquary',
    tag: 'Heal',
    ideal: 'Cast any healing ability on it to restore and claim its treasure cleanly.',
    fallback: `Attacking cracks it open for the item, dealing ${VAULT_SMASH_DAMAGE} damage and cursing the attacker.`,
    color: '#4ade80',
  },
  frozenChest: {
    name: 'Rime-Sealed Chest',
    tag: 'Fire',
    ideal: 'Hit it with a fire ability to melt the ice and claim its treasure cleanly.',
    fallback: `Other attacks shatter the frost violently (${VAULT_SMASH_DAMAGE} damage + curse).`,
    color: '#fb923c',
  },
  pushLock: {
    name: 'Kinetic Vault',
    tag: 'Push / Pull',
    ideal: 'Strike it with a push or pull ability to slide the bolt open cleanly.',
    fallback: `Other attacks force the lock (${VAULT_SMASH_DAMAGE} damage + curse).`,
    color: '#fbbf24',
  },
  wardedChest: {
    name: 'Arcane Coffer',
    tag: 'Magic',
    ideal: 'Strike it with magical damage to dispel the ward cleanly.',
    fallback: `Pure physical attacks smash through (${VAULT_SMASH_DAMAGE} damage + curse).`,
    color: '#c084fc',
  },
  lever: {
    name: 'Isolated Lever',
    tag: 'Ranged',
    ideal: 'Surrounded by bottomless pits — hit it from afar with any ranged attack to raise a hidden cache.',
    fallback: 'Cannot be reached on foot.',
    color: '#38bdf8',
  },
};

const CHEST_KINDS: VaultFeatureKind[] = ['reliquary', 'frozenChest', 'pushLock', 'wardedChest'];
const WALKABLE = new Set<Tile['terrain']>(['floor', 'rubble', 'spikes', 'ley_conduit']);

export function vaultRoundsLeft(state: CombatState): number {
  if (!state.vault) return 0;
  return Math.max(0, state.vault.maxRounds - state.turn + 1);
}

/** Hexes that crumble into pits at the end of `round`. Exit hexes never collapse. */
export function collapseHexesForRound(
  tiles: Record<string, Tile>,
  radius: number,
  exitHexes: Hex[],
  round: number,
  maxRounds: number,
): Hex[] {
  const isExit = (h: Hex) => exitHexes.some((e) => hexEquals(e, h));
  const minR = round >= maxRounds ? -radius : round === 1 ? radius : Math.max(-radius + 1, radius - round);
  return Object.values(tiles)
    .filter((t) => t.terrain !== 'pit' && !isExit(t.hex) && t.hex.r >= minR)
    .map((t) => t.hex);
}

function hasHealEffect(def: AbilityDef): boolean {
  return def.effects.some((e) => e.type === 'heal' && e.affects !== 'caster');
}

function hasPushEffect(def: AbilityDef): boolean {
  return def.effects.some((e) => e.type === 'push' && (!e.affects || e.affects === 'enemies' || e.affects === 'all'));
}

function hasHarmfulDamage(def: AbilityDef): boolean {
  return def.effects.some((e) => e.type === 'damage' && (!e.affects || e.affects === 'enemies' || e.affects === 'all'));
}

/** True when casting `def` triggers an interaction with a VaultFeature of `kind`. */
export function abilityInteractsFeature(def: AbilityDef, kind?: VaultFeatureKind): boolean {
  if (kind === 'reliquary') return hasHealEffect(def) || hasHarmfulDamage(def) || hasPushEffect(def);
  if (kind === 'pushLock') return hasPushEffect(def) || hasHarmfulDamage(def);
  return hasHarmfulDamage(def);
}

/** True when `def` (cast by `caster`) solves `kind` cleanly without triggering the curse/recoil fallback. */
export function abilityMatchesFeature(caster: Unit, def: AbilityDef, kind: VaultFeatureKind): boolean {
  switch (kind) {
    case 'reliquary':
      return hasHealEffect(def);
    case 'frozenChest':
      return isFireAbility(def) || (def.scaling === 'intellect' && passiveTotal(caster.passives, 'spellBurn') > 0);
    case 'pushLock':
      return hasPushEffect(def);
    case 'wardedChest':
      return hasHarmfulDamage(def) && abilityDamageType(def, caster) !== 'physical';
    case 'lever':
      return hasHarmfulDamage(def);
  }
}

export interface VaultLayout {
  radius: number;
  tiles: Record<string, Tile>;
  edges: Record<string, EdgeKind>;
  heroSpawns: Hex[];
  exitHexes: Hex[];
  features: VaultFeature[];
  /** Guards and where they start. */
  enemies: { defId: string; pos: Hex }[];
  coins: VaultCoin[];
  /** Rounds before the vault caves in completely. */
  maxRounds: number;
}

/** How many guards a vault holds by Act: 2–3 in Act I, 3–4 in Act II, 3–5 in Act III. */
export function vaultEnemyCount(room: number, rng: RngHolder): number {
  const act = actOfRoom(room);
  if (act === 1) return randInt(rng, 2, 3);
  if (act === 2) return randInt(rng, 3, 4);
  return randInt(rng, 3, 5);
}

/** More guards buy more time: 1–2 foes → 3 rounds, 3–4 → 4, 5+ → 5. */
export function vaultRoundsFor(enemyCount: number): number {
  return Math.min(VAULT_MAX_ROUNDS, VAULT_ROUNDS + (enemyCount >= 3 ? 1 : 0) + (enemyCount >= 5 ? 1 : 0));
}

function rollVaultEnemies(rng: RngHolder, room: number, count: number): string[] {
  const act = actOfRoom(room);
  const actPool = SPAWN_TABLE.filter((e) => actOfRoom(e.minRoom) === act && e.minRoom <= room);
  const pool = (actPool.length > 0 ? actPool : SPAWN_TABLE.filter((e) => actOfRoom(e.minRoom) === act)).map((e) => ({
    item: e.enemyId,
    weight: e.weight,
  }));
  return Array.from({ length: count }, () => weightedPick(rng, pool));
}

/** Free hexes, picked to stay at least `gap` apart where possible. */
function spreadPick(rng: RngHolder, candidates: Hex[], count: number, gap: number): Hex[] {
  const chosen: Hex[] = [];
  const pool = shuffle(rng, candidates);
  for (const h of pool) {
    if (chosen.length >= count) break;
    if (chosen.every((c) => hexDistance(c, h) >= gap)) chosen.push(h);
  }
  for (const h of pool) if (chosen.length < count && !chosen.some((c) => hexEquals(c, h))) chosen.push(h);
  return chosen;
}

/** Place guards between the party and the exit, then gold piles on open floor elsewhere. */
function populateVault(
  rng: RngHolder,
  radius: number,
  tiles: Record<string, Tile>,
  heroSpawns: Hex[],
  exitHexes: Hex[],
  features: VaultFeature[],
  enemyIds: string[],
  baseUid: string,
): { enemies: VaultLayout['enemies']; coins: VaultCoin[] } {
  const taken = new Set([...features.map((f) => hexKey(f.pos)), ...heroSpawns.map(hexKey), ...exitHexes.map(hexKey)]);
  const open = (h: Hex) => tiles[hexKey(h)]?.terrain === 'floor' && !taken.has(hexKey(h));
  const all = Object.values(tiles).map((t) => t.hex);
  const guardSpots = spreadPick(
    rng,
    all.filter((h) => open(h) && h.r > -radius && h.r <= 0 && heroSpawns.every((s) => hexDistance(s, h) >= 3)),
    enemyIds.length,
    2,
  );
  const enemies = guardSpots.map((pos, i) => ({ defId: enemyIds[i], pos }));
  for (const e of enemies) taken.add(hexKey(e.pos));
  // Skip the back row (it caves in after round 1) and the exit row.
  const coinSpots = spreadPick(
    rng,
    all.filter((h) => open(h) && h.r > -radius && h.r <= radius - 2),
    randInt(rng, VAULT_COIN_PILES[0], VAULT_COIN_PILES[1]),
    2,
  );
  const coins = coinSpots.map((pos, i) => ({ id: `${baseUid}-coin${i}`, pos, gold: randInt(rng, VAULT_COIN_GOLD[0], VAULT_COIN_GOLD[1]) }));
  return { enemies, coins };
}

function pickSpread(candidates: Hex[], count: number): Hex[] {
  const sorted = candidates.slice().sort((a, b) => Math.abs(axialToPixel(a, 1).x) - Math.abs(axialToPixel(b, 1).x));
  const chosen: Hex[] = [];
  for (const h of sorted) {
    if (chosen.length >= count) break;
    if (chosen.every((c) => hexDistance(c, h) >= 2)) chosen.push(h);
  }
  for (const h of sorted) if (chosen.length < count && !chosen.includes(h)) chosen.push(h);
  return chosen;
}

/** Roll a vault prize, never one in `taken` (seen this run, or already rolled for this vault); adds it to `taken`. */
function rollVaultItem(rng: RngHolder, uid: string, rareChance: number, classes: readonly HeroClassId[] | undefined, taken: Set<string>): ItemInstance {
  const pool = random(rng) < rareChance ? RARE_POOL : TREASURE_POOL;
  const id = pick(rng, poolForClasses(pool, classes, taken));
  taken.add(id);
  return makeItem(id, uid);
}

function vaultIsSolvable(
  tiles: Record<string, Tile>,
  heroSpawns: Hex[],
  exitHexes: Hex[],
  features: VaultFeature[],
): boolean {
  const blocked = new Set(features.map((f) => hexKey(f.pos)));
  const open = (h: Hex) => WALKABLE.has(tiles[hexKey(h)]?.terrain) && !blocked.has(hexKey(h));
  const reach = reachableHexes(heroSpawns[0], 99, open);
  if (!heroSpawns.every((h) => reach.has(hexKey(h)))) return false;
  if (!exitHexes.every((h) => reach.has(hexKey(h)))) return false;
  for (const f of features) {
    if (f.kind === 'lever') continue;
    if (!hexNeighbors(f.pos).some((n) => reach.has(hexKey(n)))) return false;
  }
  return true;
}

export function generateVaultLayout(
  rng: RngHolder,
  heroCount: number,
  room: number,
  classes?: readonly HeroClassId[],
  seen?: ReadonlySet<string>,
): VaultLayout {
  const enemyIds = rollVaultEnemies(rng, room, vaultEnemyCount(room, rng));
  const maxRounds = vaultRoundsFor(enemyIds.length);
  // A crowded vault gets a bigger chamber.
  const radius = enemyIds.length >= 5 ? BOARD_RADIUS + 1 : BOARD_RADIUS;
  const all = hexesInRange(ORIGIN, radius);
  const exitHexes = all.filter((h) => h.r === -radius);
  const heroSpawns = pickSpread(
    all.filter((h) => h.r === radius - 1),
    heroCount,
  );
  const edges: Record<string, EdgeKind> = {};
  for (const h of hexesInRange(ORIGIN, radius + 1)) {
    if (hexDistance(h, ORIGIN) === radius + 1) edges[hexKey(h)] = 'wall';
  }

  // Candidate island centers where all 6 neighbors stay inside the middle band (-2 <= r <= 1).
  const leverCandidates = [hex(-2, 0), hex(2, -1), hex(-2, 1), hex(2, 0)].filter(
    (c) => hexDistance(c, ORIGIN) < radius && hexNeighbors(c).every((n) => hexDistance(n, ORIGIN) <= radius && n.r > -radius && n.r < radius - 1),
  );
  const leverPos = pick(rng, leverCandidates);
  const leverRing = new Set(hexNeighbors(leverPos).map(hexKey));
  const reserved = new Set([...heroSpawns.map(hexKey), ...exitHexes.map(hexKey), hexKey(leverPos), ...leverRing]);
  const chestKinds = shuffle(rng, CHEST_KINDS).slice(0, 2);

  let tiles: Record<string, Tile> = {};
  let features: VaultFeature[] = [];

  let taken: Set<string>;
  for (let attempt = 0; attempt < 60; attempt++) {
    taken = new Set(seen ?? []);
    tiles = Object.fromEntries(all.map((h) => [hexKey(h), { hex: h, terrain: 'floor' as const }]));
    for (const n of hexNeighbors(leverPos)) tiles[hexKey(n)].terrain = 'pit';

    const middle = all.filter((h) => !reserved.has(hexKey(h)) && h.r >= -2 && h.r <= 1);
    const chestSpots: Hex[] = [];
    for (const h of shuffle(rng, middle)) {
      if (chestSpots.length >= chestKinds.length) break;
      if (hexDistance(h, leverPos) >= 3 && chestSpots.every((s) => hexDistance(s, h) >= 3)) {
        chestSpots.push(h);
      }
    }
    if (chestSpots.length < chestKinds.length) continue;

    const featureKeys = new Set([hexKey(leverPos), ...chestSpots.map(hexKey)]);
    const terrainPool = shuffle(
      rng,
      all.filter((h) => !reserved.has(hexKey(h)) && !featureKeys.has(hexKey(h)) && h.r >= -2 && h.r <= 2),
    );
    let cursor = 0;
    const take = (n: number, terrain: Tile['terrain']) => {
      for (let i = 0; i < n && cursor < terrainPool.length; i++, cursor++) {
        tiles[hexKey(terrainPool[cursor])].terrain = terrain;
      }
    };
    take(2, 'pillar');
    take(randInt(rng, 2, 3), 'rubble');
    take(1, 'spikes');

    const baseUid = `vault-${room}-${Math.floor(random(rng) * 2 ** 31).toString(36)}`;
    features = [
      {
        id: 'vf-lever',
        kind: 'lever',
        pos: leverPos,
        state: 'active',
        item: rollVaultItem(rng, `${baseUid}-lever`, 0.45, classes, taken),
      },
      ...chestKinds.map((kind, i) => ({
        id: `vf-${i}`,
        kind,
        pos: chestSpots[i],
        state: 'active' as const,
        item: rollVaultItem(rng, `${baseUid}-${i}`, 0.2, classes, taken),
      })),
    ];

    if (vaultIsSolvable(tiles, heroSpawns, exitHexes, features)) {
      const extra = populateVault(rng, radius, tiles, heroSpawns, exitHexes, features, enemyIds, baseUid);
      return { radius, tiles, edges, heroSpawns, exitHexes, features, maxRounds, ...extra };
    }
  }

  // Fallback: clean open floor with the lever island and 2 chests.
  taken = new Set(seen ?? []);
  tiles = Object.fromEntries(all.map((h) => [hexKey(h), { hex: h, terrain: 'floor' as const }]));
  for (const n of hexNeighbors(leverPos)) tiles[hexKey(n)].terrain = 'pit';
  const fallbackSpots = all.filter((h) => !reserved.has(hexKey(h)) && h.r === 0).slice(0, 2);
  const baseUid = `vault-${room}-fb`;
  features = [
    { id: 'vf-lever', kind: 'lever', pos: leverPos, state: 'active', item: rollVaultItem(rng, `${baseUid}-lever`, 0.45, classes, taken) },
    ...chestKinds.map((kind, i) => ({
      id: `vf-${i}`,
      kind,
      pos: fallbackSpots[i] ?? hex(i === 0 ? -1 : 1, 1),
      state: 'active' as const,
      item: rollVaultItem(rng, `${baseUid}-${i}`, 0.2, classes, taken),
    })),
  ];
  const extra = populateVault(rng, radius, tiles, heroSpawns, exitHexes, features, enemyIds, baseUid);
  return { radius, tiles, edges, heroSpawns, exitHexes, features, maxRounds, ...extra };
}

/**
 * Where a solved trigger's chest appears: on the trigger's own hex, or for the pit-ringed lever,
 * the nearest open floor a hero can actually walk to.
 */
export function chestSpotFor(state: CombatState, feat: VaultFeature): Hex | null {
  const v = state.vault;
  if (!v) return null;
  const busy = (h: Hex) =>
    v.chests.some((c) => hexEquals(c.pos, h)) ||
    v.coins.some((c) => hexEquals(c.pos, h)) ||
    v.exitHexes.some((x) => hexEquals(x, h)) ||
    v.features.some((f) => f.state === 'active' && hexEquals(f.pos, h)) ||
    state.units.some((u) => u.alive && !v.escapedIds.includes(u.id) && hexEquals(u.pos, h));
  const ok = (h: Hex) => WALKABLE.has(state.tiles[hexKey(h)]?.terrain) && !busy(h);
  if (feat.kind !== 'lever' && ok(feat.pos)) return feat.pos;
  const doomed = new Set(v.collapseNext.map(hexKey));
  // Never on the lever's own pit-ringed island: it must be somewhere a hero can walk to.
  const spots = hexesInRange(feat.pos, state.radius * 2)
    .filter((h) => state.tiles[hexKey(h)] && ok(h) && !(feat.kind === 'lever' && hexEquals(h, feat.pos)))
    .sort((a, b) => hexDistance(a, feat.pos) - hexDistance(b, feat.pos) || Number(doomed.has(hexKey(a))) - Number(doomed.has(hexKey(b))));
  return spots.find((h) => !doomed.has(hexKey(h))) ?? spots[0] ?? null;
}

/** Give a looted vault item to `preferredHeroId` (slot or backpack), falling back to any living hero with room. */
export function giveVaultItem(
  party: HeroRunState[],
  preferredHeroId: string,
  item: ItemInstance,
): { party: HeroRunState[]; receiverId: string | null } {
  const order = [
    ...party.filter((h) => h.id === preferredHeroId && h.alive),
    ...party.filter((h) => h.id !== preferredHeroId && h.alive),
    ...party.filter((h) => !h.alive),
  ];
  for (const target of order) {
    if (canReceive(target, item.defId)) {
      const updated = giveItem(target, item);
      if (updated !== target) {
        return {
          party: party.map((h) => (h.id === target.id ? updated : h)),
          receiverId: target.id,
        };
      }
    }
  }
  return { party, receiverId: null };
}

/** Gold banked from coin piles plus gold dropped by slain guards. */
export function vaultGold(state: CombatState, enemyGold: (defId: string) => number): number {
  if (!state.vault) return 0;
  let total = state.vault.gold;
  for (const u of state.units) if (u.team === 'enemy' && !u.alive && !u.summonerId) total += enemyGold(u.defId);
  return total;
}
