import { random, randInt, weightedPick, type RngHolder } from '../rng';
import type { RoomTheme } from '../types';
import { getEnemy } from './enemies';
import { BOSS_ROOM_INTERVAL, FINAL_ROOM } from './constants';

export interface SpawnEntry {
  enemyId: string;
  minRoom: number;
  weight: number;
}

/** Regular enemy archetypes and the room at which each starts appearing. */
export const SPAWN_TABLE: SpawnEntry[] = [
  { enemyId: 'ghoul', minRoom: 1, weight: 3 },
  { enemyId: 'skeleton_archer', minRoom: 1, weight: 2 },
  { enemyId: 'zombie', minRoom: 1, weight: 2 },
  { enemyId: 'shade', minRoom: 2, weight: 2 },
  { enemyId: 'bloater', minRoom: 2, weight: 1.2 },
  { enemyId: 'brute', minRoom: 3, weight: 2 },
  { enemyId: 'shieldbearer', minRoom: 3, weight: 1.5 },
  { enemyId: 'hex_caster', minRoom: 4, weight: 2 },
  { enemyId: 'vampire', minRoom: 4, weight: 1.5 },
  { enemyId: 'acolyte', minRoom: 6, weight: 1 },
  { enemyId: 'necromancer', minRoom: 6, weight: 1.2 },
];

/** Undead that swarm (the "horde" theme leans on them). */
const HORDE = new Set(['zombie', 'ghoul', 'thrall', 'skeleton_archer', 'necromancer']);
/** Tough front-liners and their keepers (the "elite" theme). */
const ELITE = new Set(['shieldbearer', 'vampire', 'brute', 'acolyte', 'shade']);

/** Door hints for each combat theme. */
export const THEME_INFO: Record<RoomTheme, { title: string; tag: string; text: string }> = {
  standard: { title: 'Battle', tag: 'Skirmish', text: 'Enemies lie in wait. Win, and each survivor learns a new technique.' },
  horde: { title: 'Undead Horde', tag: 'Undead Horde', text: 'Many weak dead, shuffling as one. Area attacks shine; zombies blunder into hazards.' },
  hazard: { title: 'Hazard Chamber', tag: 'High Hazard / Pits', text: 'Pits, spikes, lava and oil barrels. Pushes and fire are deadly here — for both sides.' },
  elite: { title: 'Elite Guard', tag: 'Elite Guard — Bonus Treasure', text: 'Fewer foes, but hardened ones. Clear it for an extra piece of treasure.' },
  ritual: { title: 'Phylactery Vault', tag: 'Objective: Phylactery', text: 'A soul-jar raises thralls until broken. Shatter it quickly for bonus treasure.' },
};

export const BOSSES: Record<number, string> = {
  5: 'colossus',
  10: 'lich',
};

export interface RoomScaling {
  hp: number;
  dmg: number;
}

export interface RoomSpec {
  room: number;
  theme: RoomTheme;
  enemies: string[];
  boss: string | null;
  scaling: RoomScaling;
  pillars: number;
  lavaClusters: number;
  /** Bottomless pits: rare, single hexes. Anything pushed in dies instantly. */
  pits: number;
  /** Small patches of rubble (slow going). */
  rubble: number;
  spikes: number;
  barrels: number;
  /** Ritual rooms: a phylactery to destroy. */
  phylactery: boolean;
  /** Clearing the room earns bonus treasure. */
  bonusTreasure: boolean;
  /** Board radius: bigger rooms for bigger fights. */
  radius: number;
  /** What rings the board: stone walls, open chasm, or some of each. */
  edges: EdgeStyle;
}

export type EdgeStyle = 'walls' | 'chasm' | 'mixed';

/** Smallest board (rooms grow from here). */
export const MIN_RADIUS = 4;
export const MAX_RADIUS = 6;

/**
 * Board radius from how much is in the room: each regular enemy counts by its toughness (max HP / 12),
 * a boss counts as 5. Quiet rooms stay small even late in the run; crowded or elite rooms open up.
 */
export function roomRadius(enemies: string[], boss: string | null): number {
  let score = boss ? 5 : 0;
  for (const id of enemies) score += getEnemy(id).maxHp / 12;
  return score >= 8.5 ? 6 : score >= 5.5 ? 5 : MIN_RADIUS;
}

/** Hex count of a board of radius r, relative to the smallest board (scales terrain counts). */
function areaFactor(r: number): number {
  return (3 * r * r + 3 * r + 1) / (3 * MIN_RADIUS * MIN_RADIUS + 3 * MIN_RADIUS + 1);
}

export function roomScaling(room: number): RoomScaling {
  return {
    hp: 1 + 0.15 * (room - 1),
    dmg: 1 + 0.1 * (room - 1),
  };
}

export function regularEnemyCount(room: number): number {
  return Math.min(7, 3 + Math.floor((room - 1) / 2));
}

export function isBossRoom(room: number): boolean {
  return room % BOSS_ROOM_INTERVAL === 0 || room === FINAL_ROOM;
}

export function buildRoomSpec(room: number, rng: RngHolder, theme: RoomTheme = 'standard'): RoomSpec {
  const boss = isBossRoom(room) ? (BOSSES[room] ?? 'colossus') : null;
  if (boss) theme = 'standard';
  const available = SPAWN_TABLE.filter((e) => e.minRoom <= room);
  let count = boss ? Math.max(2, Math.floor(regularEnemyCount(room) / 2)) : regularEnemyCount(room);
  if (theme === 'horde') count = Math.min(8, count + 2);
  if (theme === 'elite') count = Math.max(2, count - 1);
  if (theme === 'ritual') count = Math.max(2, count - 1);

  const weightFor = (id: string, w: number) => {
    if (theme === 'horde') return HORDE.has(id) ? w * 3 : w * 0.3;
    if (theme === 'elite') return ELITE.has(id) ? w * 3 : w * 0.2;
    return w;
  };
  const enemies: string[] = [];
  // Newly unlocked archetypes always debut in the room they unlock.
  for (const entry of available) {
    if (entry.minRoom === room && entry.minRoom > 1 && enemies.length < count) enemies.push(entry.enemyId);
  }
  // Elite rooms always field at least one of the hardened types that has unlocked.
  const elites = available.filter((e) => ELITE.has(e.enemyId));
  if (theme === 'elite' && elites.length > 0 && !enemies.some((id) => ELITE.has(id))) {
    enemies.push(weightedPick(rng, elites.map((e) => ({ item: e.enemyId, weight: e.weight }))));
  }
  while (enemies.length < count) {
    enemies.push(weightedPick(rng, available.map((e) => ({ item: e.enemyId, weight: weightFor(e.enemyId, e.weight) }))));
  }

  const hazard = theme === 'hazard';
  const radius = roomRadius(enemies, boss);
  const area = areaFactor(radius);
  const scaled = (n: number) => Math.round(n * area);
  // The first room is walled in; later rooms may open onto a chasm (hazard rooms usually do).
  const edgeRoll = random(rng);
  const edges: EdgeStyle =
    room === 1 ? 'walls' : hazard ? (edgeRoll < 0.5 ? 'chasm' : 'mixed') : edgeRoll < 0.45 ? 'walls' : edgeRoll < 0.7 ? 'chasm' : 'mixed';
  return {
    room,
    theme,
    enemies,
    boss,
    scaling: roomScaling(room),
    pillars: scaled(randInt(rng, hazard ? 2 : 4, hazard ? 4 : 7)),
    lavaClusters: scaled(room === 1 ? 1 : randInt(rng, 1, hazard ? 3 : 2)),
    pits: scaled(hazard ? randInt(rng, 2, 4) : room === 1 ? 0 : randInt(rng, 0, 4) === 0 ? 2 : randInt(rng, 0, 1)),
    rubble: scaled(randInt(rng, 1, 3)),
    spikes: scaled(hazard ? randInt(rng, 2, 4) : room === 1 ? 0 : randInt(rng, 0, 2)),
    barrels: scaled(hazard ? randInt(rng, 2, 4) : random(rng) < 0.5 ? 0 : randInt(rng, 1, 2)),
    phylactery: theme === 'ritual',
    bonusTreasure: theme === 'elite',
    radius,
    edges,
  };
}
