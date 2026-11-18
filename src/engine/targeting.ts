import {
  hasLineOfSight,
  hexDistance,
  hexEquals,
  hexesInRange,
  hexLine,
  shapeHexes,
  type Hex,
} from './hex';
import { getAbility } from './data/abilities';
import { getStatus } from './data/statuses';
import { areFoes, inBoard, isBarrel, isHazard, isObstacle, isPillar, isPit, livingUnits, statusFlags, unitAt } from './state';
import type { AbilityDef, AbilityInstance, CombatState, Effect, Unit } from './types';

export function scaledAmount(amount: number, perLevel: number | undefined, level: number): number {
  const step = perLevel ?? Math.max(1, Math.ceil(amount * 0.4));
  return amount + step * Math.max(0, level - 1);
}

export function abilityAt(unit: Unit, index: number): { inst: AbilityInstance; def: AbilityDef } | null {
  const inst = unit.abilities[index];
  if (!inst) return null;
  return { inst, def: getAbility(inst.id) };
}

export interface CastCheck {
  ok: boolean;
  reason?: string;
}

export function canCast(unit: Unit, index: number): CastCheck {
  const entry = abilityAt(unit, index);
  if (!entry) return { ok: false, reason: 'No ability' };
  if (!unit.alive) return { ok: false, reason: 'Fallen' };
  const flags = statusFlags(unit);
  if (flags.preventsAction) return { ok: false, reason: 'Cannot act' };
  if (entry.inst.cooldown > 0) return { ok: false, reason: `Cooldown ${entry.inst.cooldown}` };
  if (unit.ap < entry.def.apCost) return { ok: false, reason: 'Not enough AP' };
  if (unit.team === 'hero' && unit.mana < entry.def.manaCost) return { ok: false, reason: 'Not enough mana' };
  return { ok: true };
}

function pathIsClear(state: CombatState, from: Hex, to: Hex): boolean {
  return hexLine(from, to)
    .slice(1, -1)
    .every((h) => inBoard(state, h) && !isObstacle(state, h) && !isHazard(state, h) && !isPit(state, h) && !unitAt(state, h));
}

/**
 * Attacks aimed at an enemy may also be fired at an empty hex (to hit whoever is there later, or
 * splash an area). Movement-style abilities (dash, blink, swap) still need a real target, so
 * they can't be used as free repositioning.
 */
export function allowsEmptyTarget(def: AbilityDef): boolean {
  return def.target === 'enemy' && !def.effects.some((e) => e.type === 'dash' || e.type === 'teleport' || e.type === 'swap');
}

/** Why the hex can't be reached by the ability from `from`, ignoring who stands on it. Null if it can. */
export function geometryIssue(state: CombatState, from: Hex, def: AbilityDef, target: Hex): string | null {
  if (!inBoard(state, target)) return 'Off the board';
  if (def.target === 'self') return hexEquals(target, from) ? null : 'Self only';
  const dist = hexDistance(from, target);
  if (dist > def.range.max) return 'Out of range';
  if (dist < def.range.min) return 'Too close';
  if (isPillar(state, target)) return 'Blocked by a pillar';
  if (def.los && !hasLineOfSight(from, target, (h) => isPillar(state, h))) return 'No line of sight';
  if (def.clearPath && !pathIsClear(state, from, target)) return 'Path is blocked';
  return null;
}

/** Human-readable reason `target` is not a legal target for `def`, or null when it is. */
export function targetIssue(state: CombatState, caster: Unit, def: AbilityDef, target: Hex): string | null {
  const geo = geometryIssue(state, caster.pos, def, target);
  if (geo || def.target === 'self') return geo;

  const occupant = unitAt(state, target);
  switch (def.target) {
    case 'enemy':
      if (occupant) return areFoes(caster.team, occupant.team) ? null : 'Needs an enemy target';
      return allowsEmptyTarget(def) ? null : 'Needs an enemy target';
    case 'ally':
      return occupant && occupant.team === caster.team ? null : 'Needs an ally';
    case 'unit':
      return occupant ? null : 'Needs a unit';
    case 'tile':
      return null;
    case 'emptyTile':
      if (occupant) return 'Occupied';
      if (isBarrel(state, target)) return 'Blocked by a barrel';
      return isPit(state, target) ? 'Over a pit' : null;
  }
}

export function isValidTarget(state: CombatState, caster: Unit, def: AbilityDef, target: Hex): boolean {
  return targetIssue(state, caster, def, target) === null;
}

export function validTargets(state: CombatState, caster: Unit, def: AbilityDef): Hex[] {
  if (def.target === 'self') return [caster.pos];
  return hexesInRange(caster.pos, def.range.max).filter((h) => isValidTarget(state, caster, def, h));
}

function chainHexes(state: CombatState, caster: Unit, target: Hex, jumps: number, jumpRange: number): Hex[] {
  const hit: Unit[] = [];
  const first = unitAt(state, target);
  if (!first) return [target];
  hit.push(first);
  let last = first;
  for (let i = 0; i < jumps; i++) {
    const candidates = livingUnits(state)
      .filter((u) => areFoes(caster.team, u.team) && !hit.includes(u) && hexDistance(u.pos, last.pos) <= jumpRange)
      .sort((a, b) => hexDistance(a.pos, last.pos) - hexDistance(b.pos, last.pos) || a.hp - b.hp || a.id.localeCompare(b.id));
    const next = candidates[0];
    if (!next) break;
    hit.push(next);
    last = next;
  }
  return hit.map((u) => u.pos);
}

/** Every hex the ability touches when aimed at `target` (in resolution order for chains). */
export function affectedHexes(state: CombatState, caster: Unit, def: AbilityDef, target: Hex): Hex[] {
  const center = def.target === 'self' ? caster.pos : target;
  if (def.aoe.kind === 'chain') return chainHexes(state, caster, center, def.aoe.jumps, def.aoe.jumpRange);
  return shapeHexes(def.aoe, caster.pos, center, {
    inBounds: (h) => inBoard(state, h),
    blocksLine: (h) => isPillar(state, h),
  });
}

export function defaultAffects(effect: Effect): 'enemies' | 'allies' | 'caster' {
  switch (effect.type) {
    case 'damage':
    case 'push':
      return 'enemies';
    case 'heal':
    case 'shield':
    case 'cleanse':
      return 'allies';
    case 'resource':
      return 'caster';
    case 'status':
      return getStatus(effect.status).harmful ? 'enemies' : 'allies';
    default:
      return 'enemies';
  }
}

export function effectAppliesTo(effect: Effect, caster: Unit, unit: Unit): boolean {
  const affects = ('affects' in effect && effect.affects) || defaultAffects(effect);
  switch (affects) {
    case 'caster':
      return unit.id === caster.id;
    case 'enemies':
      return areFoes(caster.team, unit.team);
    case 'allies':
      return unit.team === caster.team;
    case 'all':
      return true;
  }
}
