/**
 * Enemy turn planning. Pure functions over a scratch copy of the combat state.
 * Each enemy decides what to do when its own turn comes up in the initiative order.
 * Taunt is the only constraint: a taunted enemy must hit (or chase) its taunter.
 */

import {
  aStar,
  hexDistance,
  hexEquals,
  hexKey,
  pathFromReach,
  reachableHexes,
  type Hex,
  type ReachNode,
} from './hex';
import { getAbility } from './data/abilities';
import { getEnemy } from './data/enemies';
import { MAX_ENEMIES_ON_BOARD } from './data/constants';
import { getStatus } from './data/statuses';
import { computeDamage, damageBase, hitChance, recipients } from './formulas';
import { canEnterHex, canStopAt, cloneCombat, getUnit, hasAttr, isLava, livingUnits, moveCost, statusFlags, unitAt } from './state';
import { affectedHexes, scaledAmount, validTargets } from './targeting';
import type { AbilityDef, CombatState, Unit } from './types';

export interface EnemyPlan {
  kind: 'attack' | 'move' | 'stunned' | 'idle';
  abilityId?: string;
  target?: Hex;
  /** Movement, excluding the start hex. */
  path: Hex[];
}

type Constraint = { kind: 'none' } | { kind: 'unit'; unitId: string };

interface Candidate {
  abilityId: string;
  def: AbilityDef;
  destKey: string;
  target: Hex;
  affected: Hex[];
  score: number;
}

function emptyPlan(kind: EnemyPlan['kind']): EnemyPlan {
  return { kind, path: [] };
}

function unitsIn(state: CombatState, hexes: Hex[]): Unit[] {
  const out: Unit[] = [];
  for (const h of hexes) {
    const u = unitAt(state, h);
    if (u && !out.includes(u)) out.push(u);
  }
  return out;
}

/** Heuristic value of casting `def` at `target` (positive = worth doing). */
function evaluateAction(state: CombatState, caster: Unit, def: AbilityDef, level: number, target: Hex, affected: Hex[]): number {
  const inArea = unitsIn(state, affected);
  let value = 0;
  let hitsFoe = false;
  /** Support units (heal / ward) are worth casting even without a foe in the area. */
  let helps = false;
  for (const effect of def.effects) {
    const recips = recipients(effect, caster, inArea, def);
    switch (effect.type) {
      case 'damage':
        for (const u of recips) {
          const dmg = computeDamage(caster, u, damageBase(state, effect, level, caster, u, def), 'attack');
          // Expected value: scaled by the odds of missing, being dodged or blocked.
          const chance = hitChance(def, caster.pos, u).chance;
          if (u.team !== caster.team) {
            const effective = Math.min(dmg, u.hp + u.shield);
            value += (effective + (dmg >= u.hp + u.shield ? 10 : 0)) * chance + (u.hp < u.maxHp * 0.4 ? 1 : 0);
            hitsFoe = true;
          } else {
            value -= dmg * chance * 1.5;
          }
        }
        break;
      case 'push':
        value += recips.filter((u) => u.team !== caster.team && !u.stable).length * 1.5;
        break;
      case 'status': {
        const harmful = getStatus(effect.status).harmful;
        for (const u of recips) {
          if (harmful && u.team !== caster.team) value += 2 + effect.duration;
          // Buffs are worth more on fighters than on structures or the caster itself.
          if (!harmful && u.team === caster.team && !hasAttr(u, 'object')) value += u.id === caster.id ? 1 : 2;
        }
        break;
      }
      case 'heal':
        for (const u of recips) {
          const gain = Math.min(scaledAmount(effect.amount, effect.perLevel, level), u.maxHp - u.hp) * 0.6;
          value += gain;
          if (gain > 0 && effect.affects !== 'caster') helps = true;
        }
        break;
      case 'shield':
        for (const u of recips) {
          if (hasAttr(u, 'object')) continue;
          value += effect.amount * 0.4;
          helps = true;
        }
        break;
      case 'summon': {
        if (isLava(state, target)) return -1;
        const room = MAX_ENEMIES_ON_BOARD - livingUnits(state, 'enemy').length;
        value += room > 0 ? 6 * Math.min(room, effect.count) : 0;
        hitsFoe = true;
        break;
      }
      default:
        break;
    }
  }
  // A wind-up can be dodged or interrupted: worth a bit less than a sure hit.
  if (def.telegraph) value *= 0.75;
  return hitsFoe || helps ? value : 0;
}

function positionalScore(caster: Unit, dest: Hex, heroes: Unit[]): number {
  const ai = getEnemy(caster.defId).ai;
  if (ai === 'melee' || heroes.length === 0) return 0;
  const nearest = Math.min(...heroes.map((h) => hexDistance(h.pos, dest)));
  return Math.min(nearest, 4) * 0.8;
}

function resolveConstraint(state: CombatState, enemy: Unit): Constraint {
  const flags = statusFlags(enemy);
  if (flags.tauntedBy) {
    const taunter = getUnit(state, flags.tauntedBy);
    if (taunter && taunter.alive) return { kind: 'unit', unitId: taunter.id };
  }
  return { kind: 'none' };
}

/** Pathing step cost for an enemy (rubble is slow). */
const stepCostFor = (state: CombatState, enemy: Unit) => (h: Hex) => moveCost(state, h, enemy);

/** Whom a unit walks toward when it has nothing to do: the nearest hero, or for healers the nearest friend. */
function chaseTarget(state: CombatState, enemy: Unit): Unit | undefined {
  if (getEnemy(enemy.defId).ai === 'support' && !enemy.abilities.some((a) => getAbility(a.id).effects.some((e) => e.type === 'damage'))) {
    const friends = livingUnits(state, 'enemy').filter((u) => u.id !== enemy.id && !hasAttr(u, 'object'));
    if (friends.length > 0) return nearestOf(state, enemy, friends);
  }
  return nearestOf(state, enemy, livingUnits(state, 'hero'));
}

function nearestOf(state: CombatState, enemy: Unit, units: Unit[]): Unit | undefined {
  let best: Unit | undefined;
  let bestLen = Infinity;
  for (const h of units) {
    const path = aStar(enemy.pos, h.pos, (x) => canEnterHex(state, x, enemy, false), { stopAdjacent: true, stepCost: stepCostFor(state, enemy) });
    const len = path ? path.length : 100 + hexDistance(enemy.pos, h.pos);
    if (len < bestLen || (len === bestLen && best && h.hp < best.hp)) {
      best = h;
      bestLen = len;
    }
  }
  return best;
}

/** Best reachable stopping hex on the way toward `target`. */
function advanceDestination(state: CombatState, enemy: Unit, target: Unit, dests: Map<string, ReachNode>): string {
  const startKey = hexKey(enemy.pos);
  const path = aStar(enemy.pos, target.pos, (x) => canEnterHex(state, x, enemy, false), {
    stopAdjacent: true,
    stepCost: stepCostFor(state, enemy),
  });
  if (path) {
    for (let i = path.length - 1; i >= 0; i--) {
      const k = hexKey(path[i]);
      if (dests.has(k)) return k;
    }
  }
  let bestKey = startKey;
  let bestDist = hexDistance(enemy.pos, target.pos);
  for (const [k, node] of dests) {
    const d = hexDistance(node.hex, target.pos);
    if (d < bestDist) {
      bestDist = d;
      bestKey = k;
    }
  }
  return bestKey;
}

/** Plan one action. With `stay`, only attacks from the current hex are considered. */
export function planTurn(state: CombatState, enemyId: string, opts: { stay?: boolean } = {}): EnemyPlan {
  const s = cloneCombat(state);
  const enemy = getUnit(s, enemyId);
  if (!enemy || !enemy.alive) return emptyPlan('idle');

  const flags = statusFlags(enemy);
  if (flags.preventsAction && flags.preventsMove) return emptyPlan('stunned');

  const origin = enemy.pos;
  const originKey = hexKey(origin);
  const reach: Map<string, ReachNode> = flags.preventsMove || opts.stay
    ? new Map([[originKey, { hex: origin, steps: 0, prev: null, weight: 0 }]])
    : reachableHexes(origin, enemy.mp, (h) => canEnterHex(s, h, enemy, false), undefined, stepCostFor(s, enemy));
  const dests = new Map<string, ReachNode>();
  for (const [k, node] of reach) {
    if (k === originKey || canStopAt(s, node.hex, enemy.id)) dests.set(k, node);
  }

  const constraint = resolveConstraint(s, enemy);
  const heroes = livingUnits(s, 'hero');
  let best: Candidate | null = null;

  if (!flags.preventsAction) {
    for (const inst of enemy.abilities) {
      const def = getAbility(inst.id);
      if (inst.cooldown > 0 || enemy.ap < def.apCost) continue;
      for (const [destKey, node] of dests) {
        enemy.pos = node.hex;
        for (const target of validTargets(s, enemy, def)) {
          const affected = affectedHexes(s, enemy, def, target);
          if (constraint.kind === 'unit') {
            const locked = getUnit(s, constraint.unitId);
            if (!locked || !affected.some((h) => hexEquals(h, locked.pos))) continue;
          }
          const value = evaluateAction(s, enemy, def, inst.level, target, affected);
          if (value <= 0) continue;
          const score = value * 10 - node.steps * 0.5 + positionalScore(enemy, node.hex, heroes);
          if (!best || score > best.score) best = { abilityId: def.id, def, destKey, target, affected, score };
        }
      }
      enemy.pos = origin;
    }
  }

  if (best) {
    return { kind: 'attack', abilityId: best.abilityId, target: best.target, path: pathFromReach(reach, best.destKey) };
  }

  // No attack available: advance toward the taunter or the nearest hero.
  const lockedTarget = constraint.kind === 'unit' ? getUnit(s, constraint.unitId) : undefined;
  const chase = lockedTarget ?? chaseTarget(s, enemy);
  if (!chase || flags.preventsMove || opts.stay) return emptyPlan(flags.preventsAction ? 'stunned' : 'idle');
  const destKey = advanceDestination(s, enemy, chase, dests);
  return { kind: 'move', path: pathFromReach(reach, destKey) };
}
