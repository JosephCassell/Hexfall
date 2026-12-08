/**
 * Enemy turn planning. Pure functions over a scratch copy of the combat state.
 * Each enemy decides what to do when its own turn comes up in the initiative order.
 * Taunt is the only constraint: a taunted enemy must hit (or chase) its taunter.
 */

import {
  aStar,
  directionBetween,
  hasLineOfSight,
  hexDistance,
  hexEquals,
  hexKey,
  hexNeighbors,
  pathFromReach,
  pushPath,
  reachableHexes,
  type Hex,
  type ReachNode,
} from './hex';
import { getAbility } from './data/abilities';
import { pick } from './rng';
import { getEnemy } from './data/enemies';
import { BRAZIER_DAMAGE, bumpDamageForRoom, LAVA_DAMAGE, MAX_ENEMIES_ON_BOARD, SPIKE_DAMAGE, STORM_PYLON_DAMAGE, STORM_PYLON_RADIUS } from './data/constants';
import { canToppleBrazier, isLightningAbility } from './combos';
import { getStatus } from './data/statuses';
import { abilityDamageType, computeDamage, damageBase, effectiveArmor, hitChance, isAreaAttack, isBackstab, recipients } from './formulas';
import {
  brazierSpillHexes,
  canEnterHex,
  canStopAt,
  cloneCombat,
  getUnit,
  hasAttr,
  inBoard,
  isChasmFor,
  isHazard,
  isLava,
  isLeyConduit,
  isObstacle,
  isPillar,
  isPit,
  isSpikes,
  isBrazier,
  isStormPylon,
  livingUnits,
  moveCost,
  statusFlags,
  unitAt,
} from './state';
import { hexesInRange } from './hex';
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

/** Score a push/pull on `u` by simulating its trajectory into hazards, chasms, pits and obstacles. */
function pushScore(
  state: CombatState,
  caster: Unit,
  u: Unit,
  targetHex: Hex,
  def: AbilityDef,
  distance: number,
  pull: boolean,
): number {
  if (u.stable) return 0;
  let origin = caster.pos;
  if (def.aoe.kind === 'radius') {
    if (!hexEquals(u.pos, targetHex)) origin = targetHex;
    else if (pull) return 0;
  }
  if (hexEquals(origin, u.pos)) return 0;

  const away = directionBetween(origin, u.pos);
  const dir = pull ? (away + 3) % 6 : away;
  const steps = pull ? Math.min(distance, hexDistance(u.pos, origin)) : distance;
  const big = hasAttr(u, 'big');
  const flying = hasAttr(u, 'flying');
  const { path, blockedBy } = pushPath(
    u.pos,
    dir,
    steps,
    (h) => (!inBoard(state, h) && !isChasmFor(state, h, u)) || isObstacle(state, h) || !!unitAt(state, h) || (big && isPit(state, h)),
  );

  let hazardValue = 0;
  let stopped = false;
  for (const step of path) {
    if (!inBoard(state, step) || (isPit(state, step) && !flying && !big)) {
      hazardValue += u.hp + u.shield + 10;
      stopped = true;
      break;
    }
    if (isLava(state, step) && !flying) {
      hazardValue += Math.min(LAVA_DAMAGE, u.hp + u.shield) + 4;
      stopped = true;
      break;
    }
    if (isSpikes(state, step)) {
      hazardValue += Math.min(SPIKE_DAMAGE, u.hp + u.shield);
    }
  }
  if (!stopped && blockedBy) {
    const occupant = unitAt(state, blockedBy);
    if (!(pull && occupant?.id === caster.id)) {
      const baseBump = bumpDamageForRoom(state.room);
      hazardValue += baseBump;
      const bleed = u.statuses.find((st) => st.id === 'bleed' && st.potency > 0);
      if (bleed) hazardValue += bleed.potency;
      if (occupant) hazardValue += occupant.team !== caster.team ? baseBump : -baseBump;
    }
  }

  const total = (path.length > 0 || blockedBy ? 1.5 : 0) + hazardValue;
  return u.team !== caster.team ? total : -total * 1.5;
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
          const melee = def.target !== 'self' && def.range.max <= 1;
          const dmg = computeDamage(caster, u, damageBase(state, effect, level, caster, u, def), 'attack', abilityDamageType(def, caster), isAreaAttack(def), false, def.elements, melee);
          // Expected value: scaled by the odds of missing, being dodged or blocked.
          const chance = hitChance(def, caster.pos, u, caster, state).chance;
          if (u.team !== caster.team) {
            const effective = Math.min(dmg, u.hp + u.shield);
            const flankBonus = !isAreaAttack(def) && isBackstab(caster, u) ? (hasAttr(caster, 'shadow_cloak') ? 10 : 3) : 0;
            const armorVal = effectiveArmor(u);
            const squishyBonus =
              u.team === 'hero'
                ? Math.max(0, 6 - armorVal * 2) + (u.maxHp <= 28 ? 4 : 0) + (u.hp < u.maxHp * 0.5 ? 3 : 0)
                : 0;
            value += (effective + (dmg >= u.hp + u.shield ? 10 : 0) + flankBonus) * chance + squishyBonus + (u.hp < u.maxHp * 0.4 ? 1 : 0);
            hitsFoe = true;
          } else {
            value -= dmg * chance * 1.5;
          }
        }
        break;
      case 'push':
        for (const u of recips) {
          const s = pushScore(state, caster, u, target, def, effect.distance, !!effect.pull);
          value += s;
          if (u.team !== caster.team && s > 0) hitsFoe = true;
        }
        break;
      case 'swap':
        value += recips.filter((u) => u.team !== caster.team && !u.stable).length * 2.5;
        if (recips.some((u) => u.team !== caster.team && !u.stable)) hitsFoe = true;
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
  // Storm Pylon awareness for lightning casters: bonus for shocking heroes near a pylon, penalty for shocking allies.
  if (isLightningAbility(def)) {
    for (const h of affected) {
      if (!isStormPylon(state, h)) continue;
      for (const n of hexesInRange(h, STORM_PYLON_RADIUS)) {
        const u = unitAt(state, n);
        if (!u) continue;
        if (u.team !== caster.team) {
          value += Math.min(STORM_PYLON_DAMAGE, u.hp + u.shield);
          hitsFoe = true;
        } else {
          value -= STORM_PYLON_DAMAGE * 1.5;
        }
      }
    }
  }
  // Toppleable Brazier awareness: bonus for spilling coals onto foes, penalty for spilling onto allies.
  if (canToppleBrazier(def)) {
    for (const h of affected) {
      if (!isBrazier(state, h)) continue;
      const origin = def.aoe.kind === 'radius' && !hexEquals(h, target) ? target : caster.pos;
      if (hexEquals(origin, h)) continue;
      for (const sHex of brazierSpillHexes(state, h, origin)) {
        const u = unitAt(state, sHex);
        if (!u) continue;
        if (u.team !== caster.team) {
          value += Math.min(BRAZIER_DAMAGE, u.hp + u.shield) + 3;
          hitsFoe = true;
        } else {
          value -= BRAZIER_DAMAGE * 1.5;
        }
      }
    }
  }
  // A wind-up can be dodged or interrupted: worth a bit less than a sure hit.
  if (def.telegraph) value *= 0.75;
  return hitsFoe || helps ? value : 0;
}

function positionalScore(state: CombatState, caster: Unit, dest: Hex, heroes: Unit[]): number {
  if (heroes.length === 0) return 0;
  const ai = getEnemy(caster.defId).ai;
  const nearest = Math.min(...heroes.map((h) => hexDistance(h.pos, dest)));
  let score = 0;

  // Avoid ending on spikes or beside a pit/chasm edge when a hero is close enough to shove.
  if (isSpikes(state, dest)) score -= 2.5;
  if (isLeyConduit(state, dest)) score += 1.8;
  if (!caster.stable && nearest <= 3) {
    const nearDrop = hexNeighbors(dest).some((n) => (!inBoard(state, n) && isChasmFor(state, n, caster)) || (isPit(state, n) && !hasAttr(caster, 'big') && !hasAttr(caster, 'flying')));
    if (nearDrop) score -= 1.5;
  }

  if (ai === 'melee') {
    const allies = livingUnits(state, 'enemy').filter((u) => u.id !== caster.id && !hasAttr(u, 'object'));
    for (const h of heroes) {
      if (hexDistance(h.pos, dest) !== 1) continue;
      const dir = directionBetween(h.pos, dest);
      const rel = (dir - h.facing + 6) % 6;
      if (rel === 3) score += hasAttr(caster, 'shadow_cloak') ? 7.5 : 2.5;
      else if (rel === 2 || rel === 4) score += hasAttr(caster, 'shadow_cloak') ? 3 : 1.2;
      if (effectiveArmor(h) <= 1) score += 1.5;
      // Flanking: bonus if another enemy is already adjacent to this hero on a different angle.
      if (allies.some((a) => hexDistance(a.pos, h.pos) === 1 && !hexEquals(a.pos, dest))) score += 1.0;
    }
    return score;
  }

  // Ranged & support kiting: keep distance (up to 6), avoid melee adjacency, stay out of corners, keep LoS.
  score += Math.min(nearest, 6) * 0.9;
  if (nearest <= 1) score -= 3;
  const openNeighbors = hexNeighbors(dest).filter((n) => inBoard(state, n) && !isObstacle(state, n) && !isPit(state, n) && !isHazard(state, n)).length;
  if (openNeighbors < 3) score += (openNeighbors - 3) * 0.8;
  if (ai === 'ranged') {
    const hasSight = heroes.some((h) => hexDistance(dest, h.pos) <= 5 && hasLineOfSight(dest, h.pos, (x) => isPillar(state, x)));
    if (hasSight) score += 1.2;
  }
  return score;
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

  // Loot Carriers never fight: they scurry around randomly to reachable tiles before escaping.
  if (hasAttr(enemy, 'loot_carrier')) {
    if (flags.preventsMove || opts.stay) {
      return emptyPlan(flags.preventsAction ? 'stunned' : 'idle');
    }
    const moves = [...dests.entries()].filter(([k]) => k !== originKey);
    const safeMoves = moves.filter(([, node]) => !isSpikes(s, node.hex));
    const pool = safeMoves.length > 0 ? safeMoves : moves;
    if (pool.length === 0) return emptyPlan('idle');
    const seed = ((s.rng ^ (s.turn * 2654435761) ^ (origin.q * 73856093) ^ (origin.r * 19349663)) >>> 0) || 1;
    const [chosenKey] = pick({ rng: seed }, pool);
    return { kind: 'move', path: pathFromReach(reach, chosenKey) };
  }

  let best: Candidate | null = null;

  if (!flags.preventsAction) {
    for (const inst of enemy.abilities) {
      const def = getAbility(inst.id);
      if (inst.cooldown > 0 || enemy.ap < def.apCost) continue;
      for (const [destKey, node] of dests) {
        enemy.pos = node.hex;
        for (const target of validTargets(s, enemy, def)) {
          const affected = affectedHexes(s, enemy, def, target);
          if (constraint.kind === 'unit' && !(enemy.boss && def.aoe.kind !== 'single')) {
            const locked = getUnit(s, constraint.unitId);
            if (!locked || !affected.some((h) => hexEquals(h, locked.pos))) continue;
          }
          const value = evaluateAction(s, enemy, def, inst.level, target, affected);
          if (value <= 0) continue;
          const score = value * 10 - node.steps * 0.5 + positionalScore(s, enemy, node.hex, heroes);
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
