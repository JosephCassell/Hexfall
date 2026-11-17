import { directionBetween, hexDistance, hexEquals, hexKey, ORIGIN, type Hex } from './hex';
import { getStatus } from './data/statuses';
import type { CombatState, StatusInstance, Team, Tile, Trap, Unit, UnitAttribute } from './types';

export function cloneCombat(state: CombatState): CombatState {
  return JSON.parse(JSON.stringify(state)) as CombatState;
}

export function getUnit(state: CombatState, id: string): Unit | undefined {
  return state.units.find((u) => u.id === id);
}

export function unitAt(state: CombatState, h: Hex): Unit | undefined {
  return state.units.find((u) => u.alive && hexEquals(u.pos, h));
}

export function livingUnits(state: CombatState, team?: Team): Unit[] {
  return state.units.filter((u) => u.alive && (team === undefined || u.team === team));
}

export function tileAt(state: CombatState, h: Hex): Tile | undefined {
  return state.tiles[hexKey(h)];
}

export function inBoard(state: CombatState, h: Hex): boolean {
  return hexDistance(h, ORIGIN) <= state.radius && tileAt(state, h) !== undefined;
}

export function isPillar(state: CombatState, h: Hex): boolean {
  return tileAt(state, h)?.terrain === 'pillar';
}

export function isLava(state: CombatState, h: Hex): boolean {
  return tileAt(state, h)?.terrain === 'lava';
}

export function isPit(state: CombatState, h: Hex): boolean {
  return tileAt(state, h)?.terrain === 'pit';
}

export function trapAt(state: CombatState, h: Hex): Trap | undefined {
  return state.traps.find((t) => hexEquals(t.pos, h));
}

export function areFoes(a: Team, b: Team): boolean {
  return a !== b;
}

export function hasStatus(unit: Unit, id: StatusInstance['id']): boolean {
  return unit.statuses.some((s) => s.id === id && s.duration > 0);
}

export interface StatusFlags {
  preventsMove: boolean;
  preventsAction: boolean;
  damageDealtMult: number;
  damageDealtFlat: number;
  damageTakenMult: number;
  mpBonus: number;
  tauntedBy: string | null;
}

export function statusFlags(unit: Unit): StatusFlags {
  const flags: StatusFlags = {
    preventsMove: false,
    preventsAction: false,
    damageDealtMult: 1,
    damageDealtFlat: 0,
    damageTakenMult: 1,
    mpBonus: 0,
    tauntedBy: null,
  };
  for (const inst of unit.statuses) {
    if (inst.duration <= 0) continue;
    const def = getStatus(inst.id);
    if (def.preventsMove) flags.preventsMove = true;
    if (def.preventsAction) flags.preventsAction = true;
    if (def.damageDealtMult !== undefined) flags.damageDealtMult *= def.damageDealtMult;
    if (def.damageDealtFlat) flags.damageDealtFlat += inst.potency;
    if (def.damageTakenMult !== undefined) flags.damageTakenMult *= def.damageTakenMult;
    if (def.mpBonus) flags.mpBonus += inst.potency;
    if (def.taunt && inst.sourceId) flags.tauntedBy = inst.sourceId;
  }
  return flags;
}

export function hasAttr(u: Unit, attr: UnitAttribute): boolean {
  return u.attributes.includes(attr);
}

/** Walkable for `unit`: on board, not a pillar, not held by a foe. Pits block (except flyers); lava is optional for walkers. */
export function canEnterHex(state: CombatState, h: Hex, unit: Unit, allowLava: boolean): boolean {
  if (!inBoard(state, h) || isPillar(state, h)) return false;
  const flying = hasAttr(unit, 'flying');
  if (!flying && isPit(state, h)) return false;
  if (!flying && !allowLava && isLava(state, h)) return false;
  const occupant = unitAt(state, h);
  return !occupant || occupant.team === unit.team;
}

/** A hex where a unit can end its movement. */
export function canStopAt(state: CombatState, h: Hex, selfId: string): boolean {
  const occupant = unitAt(state, h);
  return !occupant || occupant.id === selfId;
}

/** Hexes a hero may be deployed onto before the battle: the two rows nearest the party's edge. */
export function isDeployHex(state: CombatState, h: Hex): boolean {
  return h.r >= state.radius - 1 && inBoard(state, h) && tileAt(state, h)?.terrain === 'floor';
}

export function deployHexes(state: CombatState): Hex[] {
  return Object.values(state.tiles)
    .map((t) => t.hex)
    .filter((h) => isDeployHex(state, h));
}

/** The unit whose turn it currently is: the controlled hero of a hero group, or the acting enemy. */
export function activeUnit(state: CombatState): Unit | undefined {
  if (state.phase !== 'COMBAT' || state.activeIndex < 0) return undefined;
  if (state.group.length > 0) return getUnit(state, state.group[0]);
  return getUnit(state, state.order[state.activeIndex]);
}

/** Heroes the player may switch to right now (the current initiative group). */
export function switchableHeroes(state: CombatState): string[] {
  return state.phase === 'COMBAT' ? state.group : [];
}

/** Direction (0–5) from `from` toward `to`, or `fallback` when they coincide. */
export function facingToward(from: Hex, to: Hex, fallback: number): number {
  const d = directionBetween(from, to);
  return d < 0 ? fallback : d;
}

