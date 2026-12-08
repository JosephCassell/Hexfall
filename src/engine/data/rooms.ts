import { pick, random, randInt, weightedPick, type RngHolder } from '../rng';
import type { RoomTheme } from '../types';
import { getEnemy } from './enemies';
import { ACT_FLOORS, actOfRoom, FINAL_ROOM, MAX_ENEMIES_ON_BOARD, type ActNumber } from './constants';

export interface SpawnEntry {
  enemyId: string;
  minRoom: number;
  weight: number;
}

/** Act-tagged regular enemy catalog (used by Collapsing Vaults, Dev tools, and fallback lookups). */
export const SPAWN_TABLE: SpawnEntry[] = [
  // Act I (Floors 1–10)
  { enemyId: 'ghoul', minRoom: 1, weight: 3 },
  { enemyId: 'skeleton_archer', minRoom: 1, weight: 2.5 },
  { enemyId: 'zombie', minRoom: 1, weight: 2.5 },
  { enemyId: 'blight_hound', minRoom: 1, weight: 2 },
  { enemyId: 'bloater', minRoom: 2, weight: 1.5 },
  { enemyId: 'bone_pikeman', minRoom: 2, weight: 2 },
  { enemyId: 'ash_initiate', minRoom: 2, weight: 1.8 },
  { enemyId: 'shieldbearer', minRoom: 3, weight: 1.8 },
  { enemyId: 'brute', minRoom: 3, weight: 1.8 },
  { enemyId: 'hex_caster', minRoom: 3, weight: 1.8 },
  { enemyId: 'tomb_warden', minRoom: 4, weight: 1.6 },
  { enemyId: 'wisp', minRoom: 5, weight: 1.5 },
  // Act II (Floors 11–20)
  { enemyId: 'vampire', minRoom: 11, weight: 2 },
  { enemyId: 'drowned_templar', minRoom: 11, weight: 2.2 },
  { enemyId: 'siege_arbalest', minRoom: 11, weight: 2 },
  { enemyId: 'shade', minRoom: 11, weight: 1.8 },
  { enemyId: 'null_wight', minRoom: 11, weight: 1.8 },
  { enemyId: 'sanguine_priest', minRoom: 12, weight: 1.5 },
  { enemyId: 'acolyte', minRoom: 12, weight: 1.4 },
  { enemyId: 'necromancer', minRoom: 12, weight: 1.5 },
  { enemyId: 'lantern_wraith', minRoom: 12, weight: 1.6 },
  { enemyId: 'spellbane', minRoom: 13, weight: 1.8 },
  { enemyId: 'banshee', minRoom: 13, weight: 1.6 },
  { enemyId: 'cyclops', minRoom: 13, weight: 1.6 },
  { enemyId: 'golem', minRoom: 14, weight: 1.6 },
  // Act III (Floors 21–30)
  { enemyId: 'void_vanguard', minRoom: 21, weight: 2.2 },
  { enemyId: 'rift_stalker', minRoom: 21, weight: 2 },
  { enemyId: 'starshard_archer', minRoom: 21, weight: 2 },
  { enemyId: 'essence_devourer', minRoom: 21, weight: 2.2 },
  { enemyId: 'eclipsed_zealot', minRoom: 21, weight: 2 },
  { enemyId: 'abyssal_evoker', minRoom: 22, weight: 1.8 },
  { enemyId: 'shattered_cantor', minRoom: 22, weight: 1.6 },
  { enemyId: 'mirror_sentinel', minRoom: 22, weight: 1.8 },
  { enemyId: 'null_automaton', minRoom: 23, weight: 1.7 },
  { enemyId: 'riftbreaker_hulk', minRoom: 23, weight: 1.8 },
];

/** Dedicated Elite Guard mini-bosses by Act. */
export const ELITE_TABLE: SpawnEntry[] = [
  // Act I Elites
  { enemyId: 'dread_centurion', minRoom: 3, weight: 2 },
  { enemyId: 'gloomstalker', minRoom: 3, weight: 2 },
  { enemyId: 'ossuary_butcher', minRoom: 4, weight: 2 },
  { enemyId: 'plague_cauldron', minRoom: 5, weight: 1.8 },
  // Act II Elites
  { enemyId: 'pyre_executioner', minRoom: 12, weight: 2 },
  { enemyId: 'chainbinder', minRoom: 12, weight: 2 },
  { enemyId: 'obsidian_sentinel', minRoom: 13, weight: 2 },
  { enemyId: 'crimson_matriarch', minRoom: 13, weight: 2 },
  // Act III Elites
  { enemyId: 'void_dreadnought', minRoom: 22, weight: 2 },
  { enemyId: 'rift_inquisitor', minRoom: 22, weight: 2 },
  { enemyId: 'abyssal_choirister', minRoom: 22, weight: 1.8 },
  { enemyId: 'star_weaver', minRoom: 23, weight: 2 },
  { enemyId: 'oblivion_knight', minRoom: 23, weight: 2 },
];

interface WeightedFormation {
  item: readonly string[];
  weight: number;
}

interface ActEncounterPools {
  easy: readonly WeightedFormation[];
  hard: readonly WeightedFormation[];
  horde: readonly WeightedFormation[];
  ritual: readonly WeightedFormation[];
  elites: readonly WeightedFormation[];
}

const ACT_ENCOUNTERS: Record<ActNumber, ActEncounterPools> = {
  1: {
    easy: [
      { item: ['ghoul', 'zombie', 'zombie'], weight: 2.5 },
      { item: ['ghoul', 'skeleton_archer'], weight: 2.2 },
      { item: ['zombie', 'skeleton_archer', 'ash_initiate'], weight: 2 },
      { item: ['blight_hound', 'blight_hound', 'zombie'], weight: 2 },
      { item: ['bloater', 'zombie', 'skeleton_archer'], weight: 1.8 },
      { item: ['shieldbearer', 'skeleton_archer'], weight: 1.8 },
    ],
    hard: [
      { item: ['shieldbearer', 'bone_pikeman', 'skeleton_archer'], weight: 2.2 },
      { item: ['brute', 'ash_initiate', 'skeleton_archer'], weight: 2 },
      { item: ['blight_hound', 'blight_hound', 'ghoul', 'hex_caster'], weight: 2 },
      { item: ['tomb_warden', 'ash_initiate', 'hex_caster'], weight: 2 },
      { item: ['tomb_warden', 'brute', 'skeleton_archer', 'ash_initiate'], weight: 2 },
      { item: ['bloater', 'bloater', 'ash_initiate', 'wisp'], weight: 1.8 },
      { item: ['brute', 'shieldbearer', 'bone_pikeman'], weight: 1.8 },
      { item: ['tomb_warden', 'wisp', 'wisp', 'hex_caster'], weight: 1.6 },
      { item: ['bone_pikeman', 'bone_pikeman', 'ghoul', 'ash_initiate'], weight: 1.8 },
    ],
    horde: [
      { item: ['zombie', 'zombie', 'zombie', 'ghoul', 'ghoul', 'skeleton_archer'], weight: 2.2 },
      { item: ['blight_hound', 'blight_hound', 'zombie', 'zombie', 'bloater', 'wisp'], weight: 2 },
      { item: ['thrall', 'thrall', 'zombie', 'zombie', 'ghoul', 'ash_initiate', 'skeleton_archer'], weight: 1.8 },
    ],
    ritual: [
      { item: ['shieldbearer', 'hex_caster', 'zombie'], weight: 2 },
      { item: ['tomb_warden', 'ash_initiate'], weight: 2 },
      { item: ['bone_pikeman', 'ghoul', 'wisp'], weight: 2 },
    ],
    elites: [
      // Solo powerhouse
      { item: ['ossuary_butcher'], weight: 2 },
      // Assassin + hunting hounds
      { item: ['gloomstalker', 'blight_hound', 'blight_hound'], weight: 2 },
      // Phalanx formation
      { item: ['dread_centurion', 'shieldbearer', 'bone_pikeman', 'skeleton_archer'], weight: 2 },
      // Siege shrine + undead swarm
      { item: ['plague_cauldron', 'bone_pikeman', 'ghoul', 'ghoul', 'zombie', 'zombie', 'hex_caster'], weight: 1.8 },
    ],
  },
  2: {
    easy: [
      { item: ['drowned_templar', 'siege_arbalest'], weight: 2.2 },
      { item: ['vampire', 'sanguine_priest'], weight: 2.2 },
      { item: ['spellbane', 'shade', 'skeleton_archer'], weight: 2 },
      { item: ['null_wight', 'null_wight', 'acolyte'], weight: 2 },
      { item: ['golem', 'lantern_wraith'], weight: 1.8 },
    ],
    hard: [
      { item: ['vampire', 'vampire', 'sanguine_priest', 'shade'], weight: 2 },
      { item: ['drowned_templar', 'drowned_templar', 'siege_arbalest', 'lantern_wraith'], weight: 2 },
      { item: ['spellbane', 'null_wight', 'siege_arbalest', 'acolyte'], weight: 2 },
      { item: ['cyclops', 'acolyte', 'siege_arbalest'], weight: 1.8 },
      { item: ['golem', 'banshee', 'lantern_wraith', 'hex_caster'], weight: 1.8 },
      { item: ['necromancer', 'drowned_templar', 'shieldbearer', 'banshee'], weight: 1.8 },
      { item: ['cyclops', 'brute', 'sanguine_priest'], weight: 1.6 },
      { item: ['shade', 'shade', 'banshee', 'null_wight'], weight: 1.6 },
    ],
    horde: [
      { item: ['necromancer', 'necromancer', 'ghoul', 'ghoul', 'zombie', 'zombie', 'banshee'], weight: 2 },
      { item: ['sanguine_priest', 'vampire', 'blight_hound', 'blight_hound', 'shade', 'thrall', 'thrall'], weight: 2 },
      { item: ['drowned_templar', 'null_wight', 'null_wight', 'wisp', 'wisp', 'skeleton_archer'], weight: 1.8 },
    ],
    ritual: [
      { item: ['necromancer', 'drowned_templar', 'acolyte'], weight: 2 },
      { item: ['golem', 'lantern_wraith', 'null_wight'], weight: 2 },
      { item: ['spellbane', 'sanguine_priest', 'shieldbearer'], weight: 2 },
    ],
    elites: [
      // Solo armored thorns monolith
      { item: ['obsidian_sentinel'], weight: 2 },
      // Molten juggernaut + pyre cultists
      { item: ['pyre_executioner', 'ash_initiate', 'ash_initiate'], weight: 2 },
      // Hook warlock + frontline punishers
      { item: ['chainbinder', 'drowned_templar', 'spellbane', 'null_wight'], weight: 2 },
      // Full vampire blood-court warband
      { item: ['crimson_matriarch', 'vampire', 'vampire', 'sanguine_priest', 'acolyte', 'blight_hound'], weight: 2 },
    ],
  },
  3: {
    easy: [
      { item: ['void_vanguard', 'starshard_archer'], weight: 2.2 },
      { item: ['rift_stalker', 'essence_devourer', 'essence_devourer'], weight: 2 },
      { item: ['null_automaton', 'abyssal_evoker'], weight: 2 },
      { item: ['riftbreaker_hulk', 'shattered_cantor'], weight: 2 },
      { item: ['mirror_sentinel', 'eclipsed_zealot', 'shade'], weight: 1.8 },
    ],
    hard: [
      { item: ['void_vanguard', 'shattered_cantor', 'starshard_archer', 'abyssal_evoker'], weight: 2.2 },
      { item: ['riftbreaker_hulk', 'abyssal_evoker', 'mirror_sentinel'], weight: 2 },
      { item: ['rift_stalker', 'rift_stalker', 'starshard_archer', 'essence_devourer'], weight: 2 },
      { item: ['null_automaton', 'spellbane', 'shattered_cantor', 'eclipsed_zealot'], weight: 1.8 },
      { item: ['null_automaton', 'golem', 'mirror_sentinel'], weight: 1.6 },
      { item: ['void_vanguard', 'eclipsed_zealot', 'eclipsed_zealot', 'sanguine_priest'], weight: 1.8 },
      { item: ['riftbreaker_hulk', 'abyssal_evoker', 'eclipsed_zealot', 'starshard_archer'], weight: 2 },
      { item: ['shattered_cantor', 'mirror_sentinel', 'rift_stalker', 'drowned_templar'], weight: 1.8 },
    ],
    horde: [
      { item: ['essence_devourer', 'essence_devourer', 'essence_devourer', 'eclipsed_zealot', 'eclipsed_zealot', 'shattered_cantor'], weight: 2.2 },
      { item: ['essence_devourer', 'essence_devourer', 'vampire', 'rift_stalker', 'wisp', 'wisp', 'abyssal_evoker'], weight: 1.8 },
      { item: ['eclipsed_zealot', 'eclipsed_zealot', 'null_wight', 'null_wight', 'starshard_archer', 'shattered_cantor'], weight: 1.8 },
    ],
    ritual: [
      { item: ['void_vanguard', 'shattered_cantor', 'abyssal_evoker'], weight: 2 },
      { item: ['null_automaton', 'mirror_sentinel', 'essence_devourer'], weight: 2 },
      { item: ['riftbreaker_hulk', 'starshard_archer', 'eclipsed_zealot'], weight: 2 },
    ],
    elites: [
      // Solo raid dreadnought
      { item: ['void_dreadnought'], weight: 2 },
      // Twin anti-mage inquisitors
      { item: ['rift_inquisitor', 'rift_inquisitor'], weight: 2 },
      // Deathless champion + choir priest
      { item: ['oblivion_knight', 'shattered_cantor'], weight: 2 },
      // Astral horror + twin dimensional stalkers
      { item: ['star_weaver', 'rift_stalker', 'rift_stalker'], weight: 2 },
      // Full 8-unit Void Congregation warband
      {
        item: [
          'abyssal_choirister',
          'void_vanguard',
          'eclipsed_zealot',
          'eclipsed_zealot',
          'essence_devourer',
          'essence_devourer',
          'essence_devourer',
          'shattered_cantor',
        ],
        weight: 1.8,
      },
    ],
  },
};

/** Bespoke starting retinue for each Boss (ranging from 0 solo titans up to 6-unit legions). */
export const BOSS_RETINUES: Record<string, readonly string[]> = {
  // Act I Bosses (Floor 10)
  colossus: ['bone_pikeman', 'skeleton_archer', 'skeleton_archer'],
  crypt_weaver: ['blight_hound', 'ghoul', 'thrall', 'thrall'],
  ashen_hierophant: ['shieldbearer', 'ash_initiate', 'ash_initiate', 'bloater'],
  // Act II Bosses (Floor 20)
  fallen_seraph: ['lantern_wraith'],
  drowned_leviathan: ['drowned_templar', 'siege_arbalest'],
  bone_monarch: ['shieldbearer', 'shieldbearer', 'drowned_templar', 'acolyte'],
  // Act III Final Bosses (Floor 30)
  abyssal_maw: [],
  architect_of_ruin: ['mirror_sentinel', 'null_automaton'],
  lich: ['void_vanguard', 'shattered_cantor', 'essence_devourer', 'essence_devourer', 'thrall', 'thrall'],
};

/** Door hints for each combat theme. */
export const THEME_INFO: Record<RoomTheme, { title: string; tag: string; text: string }> = {
  standard: { title: 'Battle', tag: 'Skirmish', text: 'Enemies lie in wait. Win, and each survivor learns a new technique.' },
  horde: { title: 'Swarm Chamber', tag: 'Swarm', text: 'A surging pack of foes. Area attacks and chokepoints shine here.' },
  hazard: { title: 'Hazard Chamber', tag: 'High Hazard / Pits', text: 'Pits, spikes, lava and oil barrels. Pushes and fire are deadly here — for both sides.' },
  elite: { title: 'Elite Guard', tag: 'Elite — Bonus Treasure', text: 'A deadly champion or warband blocks the way. Clear it for an extra piece of treasure.' },
  ritual: { title: 'Phylactery Vault', tag: 'Objective: Phylactery', text: 'A soul-jar raises thralls until broken. Shatter it quickly for bonus treasure.' },
};

export const ACT1_BOSSES = ['colossus', 'crypt_weaver', 'ashen_hierophant'] as const;
export const ACT2_BOSSES = ['bone_monarch', 'fallen_seraph', 'drowned_leviathan'] as const;
export const ACT3_BOSSES = ['lich', 'architect_of_ruin', 'abyssal_maw'] as const;

export const BOSSES: Record<number, string> = {
  10: 'colossus',
  20: 'bone_monarch',
  30: 'lich',
};

/** Pre-roll the Act I (Floor 10), Act II (Floor 20), and Act III (Floor 30) bosses for a new run. */
export function rollRunBosses(rng: RngHolder): Record<number, string> {
  return {
    10: pick(rng, [...ACT1_BOSSES]),
    20: pick(rng, [...ACT2_BOSSES]),
    30: pick(rng, [...ACT3_BOSSES]),
  };
}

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
  /** Contested arcane ley-line hexes (grant Shield + resource/Empower at end of turn). */
  leyConduits?: number;
  /** Conductive obelisks that discharge AoE lightning when struck by lightning abilities. */
  stormPylons?: number;
  /** Tall iron stands of burning coals that topple away from melee/push hits, spilling temporary lava. */
  braziers?: number;
  /** Support effigy structures that pulse Regeneration + Shield onto nearby enemies. */
  cursedTotems?: number;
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
export const MAX_RADIUS = 7;

/**
 * Board radius from encounter footprint: solo/small skirmishes stay tight (radius 4–5),
 * medium groups and bosses open up (radius 5–6), and large warbands/legions use radius 6–7.
 */
export function roomRadius(enemies: string[], boss: string | null, room?: number): number {
  let footprint = boss ? 3.8 : 0;
  let hasElite = false;
  for (const id of enemies) {
    const def = getEnemy(id);
    if (def.elite) hasElite = true;
    const bulk = Math.min(0.6, Math.max(0, (def.maxHp - 18) / 40));
    footprint += 1 + bulk + (def.elite ? 1.5 : 0) + (def.attributes?.includes('big') ? 0.35 : 0);
  }
  const radius = footprint >= 8.0 ? 7 : footprint >= 4.8 ? 6 : footprint >= 3.4 ? 5 : MIN_RADIUS;
  if (!boss && hasElite && (room ?? 1) <= ACT_FLOORS) return Math.min(6, radius);
  return radius;
}

/** Hex count of a board of radius r, relative to the smallest board (scales terrain counts). */
function areaFactor(r: number): number {
  return (3 * r * r + 3 * r + 1) / (3 * MIN_RADIUS * MIN_RADIUS + 3 * MIN_RADIUS + 1);
}

/** No per-floor enemy stat inflation: toughness comes from each Act's enemy archetypes. */
export function roomScaling(_room: number): RoomScaling {
  void _room;
  return { hp: 1, dmg: 1 };
}

export function regularEnemyCount(room: number): number {
  const floorInAct = ((Math.max(1, room) - 1) % ACT_FLOORS) + 1;
  return floorInAct <= 2 ? 3 : 4;
}

export function isBossRoom(room: number): boolean {
  return Boolean(BOSSES[room]) || room === FINAL_ROOM;
}

export function buildRoomSpec(room: number, rng: RngHolder, theme: RoomTheme = 'standard', bossOverride?: string): RoomSpec {
  const act = actOfRoom(room);
  const floorInAct = ((Math.max(1, room) - 1) % ACT_FLOORS) + 1;
  const boss = isBossRoom(room) ? (bossOverride ?? BOSSES[room] ?? 'colossus') : null;
  if (boss) theme = 'standard';

  const pools = ACT_ENCOUNTERS[act];
  const pickFormation = (list: readonly WeightedFormation[]): readonly string[] => {
    if (room <= 4) {
      const safe = list.filter((f) => f.item.every((id) => !(getEnemy(id).immune?.length)));
      if (safe.length > 0) return weightedPick(rng, safe);
    }
    return weightedPick(rng, [...list]);
  };
  let chosen: readonly string[];
  if (boss) {
    chosen = BOSS_RETINUES[boss] ?? [];
  } else if (theme === 'elite') {
    chosen = pickFormation(pools.elites);
  } else if (theme === 'horde') {
    chosen = pickFormation(pools.horde);
  } else if (theme === 'ritual') {
    chosen = pickFormation(pools.ritual);
  } else if (floorInAct <= 2) {
    chosen = pickFormation(pools.easy);
  } else {
    chosen = pickFormation(pools.hard);
  }

  // Respect the board's enemy cap (boss included).
  const enemies = chosen.slice(0, MAX_ENEMIES_ON_BOARD - (boss ? 1 : 0));

  const hazard = theme === 'hazard';
  const radius = roomRadius(enemies, boss, room);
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
    pillars: scaled(randInt(rng, hazard ? 2 : 3, hazard ? 3 : 5)),
    lavaClusters: scaled(room === 1 ? 1 : hazard ? randInt(rng, 1, 3) : random(rng) < 0.75 ? 1 : 0),
    pits: scaled(hazard ? randInt(rng, 2, 3) : room === 1 ? 0 : random(rng) < 0.55 ? 1 : 0),
    rubble: scaled(randInt(rng, 1, 2)),
    spikes: scaled(hazard ? randInt(rng, 2, 3) : room === 1 ? 0 : random(rng) < 0.6 ? 1 : 0),
    barrels: scaled(hazard ? randInt(rng, 2, 3) : random(rng) < 0.5 ? 1 : 0),
    leyConduits: room === 1 ? 0 : hazard ? 1 : random(rng) < 0.45 ? 1 : 0,
    stormPylons: room === 1 ? 0 : hazard ? randInt(rng, 1, 2) : random(rng) < 0.35 ? 1 : 0,
    braziers: scaled(hazard ? randInt(rng, 1, 2) : room === 1 ? 0 : random(rng) < 0.35 ? 1 : 0),
    cursedTotems: !boss && theme !== 'elite' && floorInAct >= 3 && (theme === 'horde' || theme === 'ritual' || theme === 'standard') && random(rng) < 0.28 ? 1 : 0,
    phylactery: theme === 'ritual',
    bonusTreasure: theme === 'elite',
    radius,
    edges,
  };
}
