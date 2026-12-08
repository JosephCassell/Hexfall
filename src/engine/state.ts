import { directionBetween, hexDistance, hexEquals, hexKey, hexNeighbor, ORIGIN, type Hex } from './hex';
import { BRAZIER_SPILL_LENGTH, RUBBLE_EXTRA_MP } from './data/constants';
import { getStatus } from './data/statuses';
import type { CombatState, EdgeKind, StatusInstance, Team, Tile, Trap, Unit, UnitAttribute, VaultFeature } from './types';

export function cloneCombat(state: CombatState): CombatState {
  return JSON.parse(JSON.stringify(state)) as CombatState;
}

export function isEscaped(state: CombatState, unitId: string): boolean {
  return !!state.vault?.escapedIds.includes(unitId) || !!state.escapedEnemyIds?.includes(unitId);
}

export function isExitHex(state: CombatState, h: Hex): boolean {
  return !!state.vault?.exitHexes.some((x) => hexEquals(x, h));
}

export function activeFeatureAt(state: CombatState, h: Hex): VaultFeature | undefined {
  return state.vault?.features.find((f) => f.state === 'active' && hexEquals(f.pos, h));
}

export function getUnit(state: CombatState, id: string): Unit | undefined {
  return state.units.find((u) => u.id === id);
}

export function unitAt(state: CombatState, h: Hex): Unit | undefined {
  return state.units.find((u) => u.alive && !isEscaped(state, u.id) && hexEquals(u.pos, h));
}

export function livingUnits(state: CombatState, team?: Team): Unit[] {
  return state.units.filter((u) => u.alive && !isEscaped(state, u.id) && (team === undefined || u.team === team));
}

export function tileAt(state: CombatState, h: Hex): Tile | undefined {
  return state.tiles[hexKey(h)];
}

export function inBoard(state: CombatState, h: Hex): boolean {
  return hexDistance(h, ORIGIN) <= state.radius && tileAt(state, h) !== undefined;
}

/** True when `h` is in the 1-hex border ring just outside the board (wall or chasm). */
export function isBoardEdge(state: CombatState, h: Hex): boolean {
  if (inBoard(state, h)) return false;
  if (state.edges) return hexKey(h) in state.edges;
  return hexDistance(h, ORIGIN) === state.radius + 1;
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

/** What lies just past the board at `h` (only meaningful one step outside it). */
export function edgeAt(state: CombatState, h: Hex): EdgeKind {
  return state.edges?.[hexKey(h)] ?? 'wall';
}

/** A unit pushed here goes over the edge into the chasm (big and flying units bounce off instead). */
export function isChasmFor(state: CombatState, h: Hex, unit: Unit): boolean {
  return !inBoard(state, h) && edgeAt(state, h) === 'chasm' && !hasAttr(unit, 'big') && !hasAttr(unit, 'flying');
}

export function isSpikes(state: CombatState, h: Hex): boolean {
  return tileAt(state, h)?.terrain === 'spikes';
}

export function isRubble(state: CombatState, h: Hex): boolean {
  return tileAt(state, h)?.terrain === 'rubble';
}

export function isBarrel(state: CombatState, h: Hex): boolean {
  return tileAt(state, h)?.terrain === 'barrel';
}

export function isLeyConduit(state: CombatState, h: Hex): boolean {
  return tileAt(state, h)?.terrain === 'ley_conduit';
}

export function isStormPylon(state: CombatState, h: Hex): boolean {
  return tileAt(state, h)?.terrain === 'storm_pylon';
}

export function isBrazier(state: CombatState, h: Hex): boolean {
  return tileAt(state, h)?.terrain === 'brazier';
}

/** The 2–3 hexes in front of a brazier at `at` away from `origin` (stopping at pillars or board edges). */
export function brazierSpillHexes(state: CombatState, at: Hex, origin: Hex): Hex[] {
  const dir = directionBetween(origin, at);
  if (dir < 0) return [];
  const spill: Hex[] = [];
  let cur = at;
  for (let i = 0; i < BRAZIER_SPILL_LENGTH; i++) {
    cur = hexNeighbor(cur, dir);
    if (!inBoard(state, cur) || isPillar(state, cur)) break;
    spill.push(cur);
  }
  return spill;
}

/** Blocks movement and pushes (pillars, oil barrels, storm pylons, braziers, and active vault features). Only pillars block line of sight. */
export function isObstacle(state: CombatState, h: Hex): boolean {
  const t = tileAt(state, h)?.terrain;
  return t === 'pillar' || t === 'barrel' || t === 'storm_pylon' || t === 'brazier' || !!activeFeatureAt(state, h);
}

/** Hurts a walker that enters it (lava, spikes). */
export function isHazard(state: CombatState, h: Hex): boolean {
  const t = tileAt(state, h)?.terrain;
  return t === 'lava' || t === 'spikes';
}

/** MP it costs `unit` to step into `h` (rubble is slow going, except for flyers). */
export function moveCost(state: CombatState, h: Hex, unit: Unit): number {
  return isRubble(state, h) && !hasAttr(unit, 'flying') ? 1 + RUBBLE_EXTRA_MP : 1;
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
  mpPenalty: number;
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
    mpPenalty: 0,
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
    if (def.mpPenalty) flags.mpPenalty += inst.potency;
    if (def.taunt && inst.sourceId) flags.tauntedBy = inst.sourceId;
  }
  return flags;
}

export function hasAttr(u: Unit, attr: UnitAttribute): boolean {
  return u.attributes.includes(attr);
}

/**
 * Walkable for `unit`: on board, not an obstacle, not held by a foe. Pits block (except flyers and the mindless,
 * who blunder in); lava and spikes are optional for walkers (`allowHazard`), and the mindless always walk them.
 */
export function canEnterHex(state: CombatState, h: Hex, unit: Unit, allowHazard: boolean): boolean {
  if (!inBoard(state, h) || isObstacle(state, h)) return false;
  const flying = hasAttr(unit, 'flying');
  const mindless = hasAttr(unit, 'mindless');
  if (!flying && !mindless && isPit(state, h)) return false;
  if (!flying && !mindless && !allowHazard && isHazard(state, h)) return false;
  const occupant = unitAt(state, h);
  return !occupant || occupant.team === unit.team;
}

/** A hex where a unit can end its movement. */
export function canStopAt(state: CombatState, h: Hex, selfId: string): boolean {
  const occupant = unitAt(state, h);
  return !occupant || occupant.id === selfId;
}

/**
 * Hexes a hero may be deployed onto before the battle: the two rows nearest the party's edge,
 * or the centre seven hexes in an ambush.
 */
export function isDeployHex(state: CombatState, h: Hex): boolean {
  const zone = state.ambush ? hexDistance(h, ORIGIN) <= 1 : h.r >= state.radius - 1;
  return zone && inBoard(state, h) && tileAt(state, h)?.terrain === 'floor';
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

