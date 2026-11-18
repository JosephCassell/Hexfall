/** Hand-built combat fixtures: an open radius-4 board with units placed exactly where a test needs them. */

import { getEnemy } from '../src/engine/data/enemies';
import { getHeroClass, isHeroClassId } from '../src/engine/data/heroes';
import { hex, hexesInRange, hexKey, ORIGIN, type Hex } from '../src/engine/hex';
import type { CombatState, Terrain, Tile, Unit } from '../src/engine/types';

export const RADIUS = 4;

export function makeTiles(terrain: [Hex, Terrain][] = [], radius = RADIUS): Record<string, Tile> {
  const tiles: Record<string, Tile> = {};
  for (const h of hexesInRange(ORIGIN, radius)) tiles[hexKey(h)] = { hex: h, terrain: 'floor' };
  for (const [h, t] of terrain) tiles[hexKey(h)] = { hex: h, terrain: t };
  return tiles;
}

/**
 * A unit from game data. `defId` is a hero class (guardian, archer, mage, rogue, cleric) or an
 * enemy id; abilities default to that definition's kit.
 */
export function makeUnit(id: string, defId: string, pos: Hex, over: Partial<Unit> = {}): Unit {
  const hero = isHeroClassId(defId);
  const cls = hero ? getHeroClass(defId) : null;
  const enemy = hero ? null : getEnemy(defId);
  const maxHp = cls ? cls.maxHp : enemy!.maxHp;
  const mp = cls ? cls.mp : enemy!.mp;
  const ap = cls ? cls.ap : 2;
  const abilityIds = cls ? cls.starting : enemy!.abilities;
  return {
    id,
    team: hero ? 'hero' : 'enemy',
    defId,
    name: id,
    pos,
    hp: maxHp,
    maxHp,
    shield: 0,
    mp,
    maxMp: mp,
    ap,
    maxAp: ap,
    initiative: cls ? cls.initiative : enemy!.initiative,
    mana: hero ? 3 : 0,
    maxMana: hero ? 3 : 0,
    attributes: [...(enemy?.attributes ?? [])],
    facing: hero ? 1 : 4,
    canTurn: false,
    damageMult: 1,
    stats: { strength: 0, dexterity: 0, intellect: 0, armor: 0, dodge: 0 },
    block: { front: 0, frontLeft: 0, frontRight: 0 },
    abilities: abilityIds.map((a) => ({ id: a, level: 1, cooldown: 0 })),
    statuses: [],
    alive: true,
    boss: !!enemy?.boss,
    stable: !!enemy?.stable,
    ...over,
  };
}

/** Abilities override helper: `withAbilities(unit, 'r_backstab', 'g_shield_bash')`. */
export function withAbilities(u: Unit, ...ids: string[]): Unit {
  return { ...u, abilities: ids.map((id) => ({ id, level: 1, cooldown: 0 })) };
}

/**
 * A state mid-combat where `controlled` (default: the first hero) holds the turn alone.
 * `order` is the units in the order given.
 */
export function combatState(units: Unit[], opts: { terrain?: [Hex, Terrain][]; controlled?: string } = {}): CombatState {
  const controlled = opts.controlled ?? units.find((u) => u.team === 'hero')?.id;
  const order = units.map((u) => u.id);
  const idx = controlled ? order.indexOf(controlled) : 0;
  return {
    room: 1,
    radius: RADIUS,
    tiles: makeTiles(opts.terrain),
    units,
    traps: [],
    phase: 'COMBAT',
    turn: 1,
    order,
    activeIndex: idx,
    group: controlled ? [controlled] : [],
    groupEnd: idx,
    undo: [],
    rng: 12345,
    nextId: 100,
    scaling: { hp: 1, dmg: 1 },
  };
}

/** A pre-battle state: call `startBattle` on it to run initiative from the top. */
export function deployState(units: Unit[], terrain: [Hex, Terrain][] = []): CombatState {
  return { ...combatState(units, { terrain }), phase: 'DEPLOY', turn: 0, activeIndex: -1, group: [], groupEnd: -1 };
}

export { hex };
