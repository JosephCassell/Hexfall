import {
  hasLineOfSight,
  hexDistance,
  hexEquals,
  hexesInRange,
  hexLine,
  shapeHexes,
  type Hex,
} from './hex';
import { abilityForClass, getAbility } from './data/abilities';
import { getItem } from './data/items';
import { getStatus } from './data/statuses';
import { activeFeatureAt, areFoes, inBoard, isBarrel, isBoardEdge, isBrazier, isHazard, isObstacle, isPillar, isPit, isStormPylon, livingUnits, statusFlags, unitAt } from './state';
import type { AbilityDef, AbilityInstance, AoEShape, CombatState, Effect, StanceId, Unit } from './types';

/** Resolve the ability definition for a tactical consumable item carried by `unit` (Archers may spend 1 Prep instead of 1 AP). */
export function consumableAbilityFor(unit: Unit, itemDefId: string): AbilityDef | null {
  const item = getItem(itemDefId);
  if (!item.consumableAbility) return null;
  const base = getAbility(item.consumableAbility);
  if (unit.defId === 'archer' && ((unit.prep ?? 0) >= 1 || unit.ap < base.apCost)) {
    return { ...base, apCost: 0, prepCost: 1 };
  }
  return base;
}

export function scaledAmount(amount: number, perLevel: number | undefined, level: number): number {
  const step = perLevel ?? Math.max(1, Math.ceil(amount * 0.4));
  return amount + step * Math.max(0, level - 1);
}

export function abilityAt(unit: Unit, index: number): { inst: AbilityInstance; def: AbilityDef } | null {
  const inst = unit.abilities[index];
  if (!inst) return null;
  return { inst, def: abilityForClass(getAbility(inst.id), unit.team === 'hero' ? unit.defId : undefined) };
}

export interface CastCheck {
  ok: boolean;
  reason?: string;
}

/** True when `u` is an Archer who has moved this turn (`steady === false`), reducing range/crit/AoE. */
export function isUnsteady(u?: Pick<Unit, 'defId' | 'steady'> | null): boolean {
  return !!u && u.defId === 'archer' && u.steady === false;
}

/** Effective min/max range for `def` (unsteady Archers lose 1 max range; Steady Aim enemies gain +1 max range when no foe is within 3 hexes). */
export function effectiveRange(
  def: AbilityDef,
  caster?: Pick<Unit, 'defId' | 'steady' | 'attributes' | 'pos' | 'team'> | null,
  state?: CombatState | null,
): { min: number; max: number } {
  if (isUnsteady(caster) && def.target !== 'self' && def.range.max > 1) {
    return { min: def.range.min, max: Math.max(def.range.min, def.range.max - 1) };
  }
  if (
    state &&
    caster &&
    'attributes' in caster &&
    caster.attributes?.includes('steady_aim') &&
    def.target !== 'self' &&
    def.range.max > 1
  ) {
    const closeFoe = livingUnits(state).some(
      (u) => areFoes(caster.team, u.team) && hexDistance(caster.pos, u.pos) <= 3,
    );
    if (!closeFoe) return { min: def.range.min, max: def.range.max + 1 };
  }
  return def.range;
}

/** Effective AoE shape for `def` (unsteady Archers shrink area shots by 1 step). */
export function effectiveAoE(def: AbilityDef, caster?: Pick<Unit, 'defId' | 'steady'> | null): AoEShape {
  if (!isUnsteady(caster)) return def.aoe;
  switch (def.aoe.kind) {
    case 'radius':
      return { ...def.aoe, radius: Math.max(0, def.aoe.radius - 1) };
    case 'line':
      return { ...def.aoe, length: Math.max(1, def.aoe.length - 1) };
    case 'chain':
      return { ...def.aoe, jumps: Math.max(0, def.aoe.jumps - 1) };
    case 'arc':
      return { kind: 'single' };
    default:
      return def.aoe;
  }
}

export function canCast(unit: Unit, index: number, zealBoost = 0, stanceChoice?: StanceId): CastCheck {
  const entry = abilityAt(unit, index);
  if (!entry) return { ok: false, reason: 'No ability' };
  if (!unit.alive) return { ok: false, reason: 'Fallen' };
  if (entry.def.passive) return { ok: false, reason: 'Passive' };
  const flags = statusFlags(unit);
  if (flags.preventsAction) return { ok: false, reason: 'Cannot act' };
  if (entry.inst.cooldown > 0) return { ok: false, reason: `Cooldown ${entry.inst.cooldown}` };
  if (entry.def.requiresStance && (unit.stance ?? 'sentinel') !== entry.def.requiresStance)
    return { ok: false, reason: `Needs ${entry.def.requiresStance[0].toUpperCase()}${entry.def.requiresStance.slice(1)} stance` };
  const prepCost = entry.def.prepCost ?? 0;
  if (unit.team === 'hero' && prepCost > 0 && (unit.prep ?? 0) < prepCost) return { ok: false, reason: 'Not enough prep' };
  if (unit.ap < entry.def.apCost) return { ok: false, reason: 'Not enough AP' };
  const hpCost = entry.def.hpCost ?? 0;
  if (unit.team === 'hero' && hpCost > 0 && unit.hp <= hpCost) return { ok: false, reason: 'Not enough HP' };
  if (unit.team === 'hero' && unit.mana < entry.def.manaCost) return { ok: false, reason: 'Not enough mana' };
  const maliceCost = entry.def.maliceCost ?? 0;
  if (unit.team === 'hero' && maliceCost > 0 && (unit.malice ?? 0) < maliceCost) return { ok: false, reason: 'Not enough malice' };
  if (zealBoost < 0 || !Number.isInteger(zealBoost)) return { ok: false, reason: 'Invalid zeal' };
  if (zealBoost > 0 && !entry.def.variableZeal) return { ok: false, reason: 'Cannot infuse zeal' };
  const zealCost = (entry.def.zealCost ?? 0) + zealBoost;
  if (unit.team === 'hero' && zealCost > 0 && (unit.zeal ?? 0) < zealCost) return { ok: false, reason: 'Not enough zeal' };
  if (entry.def.variableStance && stanceChoice && stanceChoice === (unit.stance ?? 'sentinel')) {
    return { ok: false, reason: 'Choose a different stance' };
  }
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

/**
 * Area blasts may be aimed at a pillar or wall itself, catching everyone packed around it.
 * Anything that would put something on the hex (traps, summons, movement) still can't.
 */
export function canAimAtPillar(def: AbilityDef): boolean {
  if (def.aoe.kind !== 'radius') return false;
  if (def.effects.some((e) => e.type === 'trap' || e.type === 'summon' || e.type === 'dash' || e.type === 'teleport' || e.type === 'swap')) return false;
  return def.target === 'tile' || allowsEmptyTarget(def);
}

/** Multi-hex radius blasts may also be aimed at map edge barriers/chasms to catch or pull rim foes. */
export function canAimAtEdge(def: AbilityDef, caster?: Pick<Unit, 'defId' | 'steady'> | null): boolean {
  const aoe = effectiveAoE(def, caster);
  return aoe.kind === 'radius' && aoe.radius > 0 && canAimAtPillar(def);
}

/** Why the hex can't be reached by the ability from `from`, ignoring who stands on it. Null if it can. */
export function geometryIssue(
  state: CombatState,
  from: Hex,
  def: AbilityDef,
  target: Hex,
  caster?: Pick<Unit, 'defId' | 'steady' | 'attributes' | 'pos' | 'team'> | null,
): string | null {
  const onEdge = isBoardEdge(state, target) && canAimAtEdge(def, caster);
  if (!inBoard(state, target) && !onEdge) return 'Off the board';
  if (def.target === 'self') return hexEquals(target, from) ? null : 'Self only';
  const dist = hexDistance(from, target);
  const range = effectiveRange(def, caster, state);
  if (dist > range.max) return 'Out of range';
  if (dist < range.min) return 'Too close';
  if (isPillar(state, target) && !canAimAtPillar(def)) return 'Blocked by a pillar';
  if (def.los && !hasLineOfSight(from, target, (h) => isPillar(state, h))) return 'No line of sight';
  if (def.clearPath && !pathIsClear(state, from, target)) return 'Path is blocked';
  return null;
}

/** Human-readable reason `target` is not a legal target for `def`, or null when it is. */
export function targetIssue(state: CombatState, caster: Unit, def: AbilityDef, target: Hex): string | null {
  const geo = geometryIssue(state, caster.pos, def, target, caster);
  if (geo || def.target === 'self') return geo;

  const feat = activeFeatureAt(state, target);
  if (feat) {
    if (def.effects.some((e) => e.type === 'swap' || e.type === 'teleport' || e.type === 'trap' || e.type === 'summon')) {
      return 'Occupied';
    }
    if (def.target === 'emptyTile') return 'Occupied';
    if (def.target === 'ally') {
      const heals = def.effects.some((e) => e.type === 'heal' && e.affects !== 'caster');
      return heals && feat.kind === 'reliquary' ? null : 'Needs an ally';
    }
    if (def.target === 'enemy' || def.target === 'tile') return null;
  }

  const occupant = unitAt(state, target);
  // Stable units (bosses, structures) can't be swapped around.
  if (occupant && occupant.id !== caster.id && occupant.stable && def.effects.some((e) => e.type === 'swap')) return "Can't be moved";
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
      if (isStormPylon(state, target)) return 'Blocked by a pylon';
      if (isBrazier(state, target)) return 'Blocked by a brazier';
      return isPit(state, target) ? 'Over a pit' : null;
  }
}

export function isValidTarget(state: CombatState, caster: Unit, def: AbilityDef, target: Hex): boolean {
  return targetIssue(state, caster, def, target) === null;
}

export function validTargets(state: CombatState, caster: Unit, def: AbilityDef): Hex[] {
  if (def.target === 'self') return [caster.pos];
  return hexesInRange(caster.pos, effectiveRange(def, caster, state).max).filter((h) => isValidTarget(state, caster, def, h));
}

function chainHexes(state: CombatState, caster: Unit, target: Hex, jumps: number, jumpRange: number): Hex[] {
  const hit: Unit[] = [];
  const first = unitAt(state, target);
  const out: Hex[] = [];
  let lastPos: Hex = target;
  if (first) {
    hit.push(first);
    out.push(first.pos);
    lastPos = first.pos;
  } else if (isStormPylon(state, target)) {
    out.push(target);
  } else {
    return [target];
  }
  for (let i = 0; i < jumps; i++) {
    const candidates = livingUnits(state)
      .filter((u) => areFoes(caster.team, u.team) && !hit.includes(u) && hexDistance(u.pos, lastPos) <= jumpRange)
      .sort((a, b) => hexDistance(a.pos, lastPos) - hexDistance(b.pos, lastPos) || a.hp - b.hp || a.id.localeCompare(b.id));
    const next = candidates[0];
    if (!next) break;
    hit.push(next);
    out.push(next.pos);
    lastPos = next.pos;
  }
  return out;
}

/** Every hex the ability touches when aimed at `target` (in resolution order for chains). */
export function affectedHexes(state: CombatState, caster: Unit, def: AbilityDef, target: Hex): Hex[] {
  const center = def.target === 'self' ? caster.pos : target;
  const aoe = effectiveAoE(def, caster);
  if (aoe.kind === 'chain') return chainHexes(state, caster, center, aoe.jumps, aoe.jumpRange);
  return shapeHexes(aoe, caster.pos, center, {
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
    case 'clarity':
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
