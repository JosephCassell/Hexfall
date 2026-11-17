import { randInt, weightedPick, type RngHolder } from '../rng';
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
  { enemyId: 'shade', minRoom: 2, weight: 2 },
  { enemyId: 'brute', minRoom: 3, weight: 2 },
  { enemyId: 'hex_caster', minRoom: 4, weight: 2 },
  { enemyId: 'necromancer', minRoom: 6, weight: 1.2 },
];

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
  enemies: string[];
  boss: string | null;
  scaling: RoomScaling;
  pillars: number;
  lavaClusters: number;
  /** Bottomless pits: rare, single hexes. Anything pushed in dies instantly. */
  pits: number;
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

export function buildRoomSpec(room: number, rng: RngHolder): RoomSpec {
  const available = SPAWN_TABLE.filter((e) => e.minRoom <= room);
  const boss = isBossRoom(room) ? (BOSSES[room] ?? 'colossus') : null;
  const count = boss ? Math.max(2, Math.floor(regularEnemyCount(room) / 2)) : regularEnemyCount(room);

  const enemies: string[] = [];
  // Newly unlocked archetypes always debut in the room they unlock.
  for (const entry of available) {
    if (entry.minRoom === room && entry.minRoom > 1 && enemies.length < count) enemies.push(entry.enemyId);
  }
  while (enemies.length < count) {
    enemies.push(weightedPick(rng, available.map((e) => ({ item: e.enemyId, weight: e.weight }))));
  }

  return {
    room,
    enemies,
    boss,
    scaling: roomScaling(room),
    pillars: randInt(rng, 4, 7),
    lavaClusters: room === 1 ? 1 : randInt(rng, 1, 3),
    pits: room === 1 ? 0 : randInt(rng, 0, 4) === 0 ? 2 : randInt(rng, 0, 1),
  };
}
