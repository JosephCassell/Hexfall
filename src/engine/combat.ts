/**
 * Combat rules and turn resolution. Every public function takes an immutable
 * CombatState and returns a new state plus the ordered list of events the UI
 * should animate.
 */

import {
  directionBetween,
  hexDistance,
  hexEquals,
  hexKey,
  hexLine,
  hexNeighbors,
  pathFromReach,
  pushPath,
  reachableHexes,
  ORIGIN,
  type Hex,
  type ReachNode,
} from './hex';
import { planTurn } from './ai';
import { generateBoard } from './board';
import { getAbility } from './data/abilities';
import { BOARD_RADIUS, BUMP_DAMAGE, LAVA_BURN, LAVA_DAMAGE, MAX_ENEMIES_ON_BOARD, MAX_MANA, MOVE_AP_COST } from './data/constants';
import { getEnemy } from './data/enemies';
import { getHeroClass } from './data/heroes';
import { buildRoomSpec } from './data/rooms';
import { getStatus } from './data/statuses';
import { computeDamage, damageBase, isBackstab, recipients } from './formulas';
import {
  canEnterHex,
  canStopAt,
  activeUnit,
  cloneCombat,
  facingToward,
  getUnit,
  hasAttr,
  inBoard,
  isDeployHex,
  isLava,
  isPillar,
  isPit,
  livingUnits,
  statusFlags,
  trapAt,
  unitAt,
} from './state';
import { abilityAt, affectedHexes, canCast, isValidTarget, scaledAmount } from './targeting';
import type {
  AbilityDef,
  ActionResult,
  CombatEvent,
  CombatState,
  DamageSource,
  Effect,
  HeroRunState,
  LogTone,
  Outcome,
  StatusApplication,
  Unit,
} from './types';

interface Ctx {
  s: CombatState;
  events: CombatEvent[];
}

const emit = (ctx: Ctx, e: CombatEvent) => ctx.events.push(e);
const log = (ctx: Ctx, text: string, tone: LogTone = 'info') => emit(ctx, { type: 'LOG', text, tone });

// ------------------------------------------------------------------ unit factories

function makeHeroUnit(hero: HeroRunState, pos: Hex): Unit {
  const cls = getHeroClass(hero.classId);
  return {
    id: hero.id,
    team: 'hero',
    defId: hero.classId,
    name: hero.name,
    pos,
    hp: hero.hp,
    maxHp: hero.maxHp,
    shield: 0,
    mp: cls.mp,
    maxMp: cls.mp,
    ap: cls.ap,
    maxAp: cls.ap,
    initiative: cls.initiative,
    mana: 0,
    maxMana: MAX_MANA,
    attributes: [],
    facing: 1,
    canTurn: false,
    damageMult: 1,
    abilities: hero.abilities.map((a) => ({ ...a, cooldown: 0 })),
    statuses: [],
    alive: true,
    boss: false,
    stable: false,
  };
}

function makeEnemyUnit(s: CombatState, defId: string, pos: Hex): Unit {
  const def = getEnemy(defId);
  const maxHp = Math.round(def.maxHp * s.scaling.hp);
  return {
    id: `e${s.nextId++}`,
    team: 'enemy',
    defId,
    name: def.name,
    pos,
    hp: maxHp,
    maxHp,
    shield: 0,
    mp: def.mp,
    maxMp: def.mp,
    ap: 2,
    maxAp: 2,
    initiative: def.initiative,
    mana: 0,
    maxMana: 0,
    attributes: [...(def.attributes ?? [])],
    facing: 4,
    canTurn: false,
    damageMult: (def.damageMult ?? 1) * s.scaling.dmg,
    abilities: def.abilities.map((id) => ({ id, level: 1, cooldown: 0 })),
    statuses: [],
    alive: true,
    boss: !!def.boss,
    stable: !!def.stable,
  };
}

// ------------------------------------------------------------------ core rules

function killUnit(ctx: Ctx, u: Unit): void {
  u.alive = false;
  u.hp = 0;
  u.shield = 0;
  u.statuses = [];
  emit(ctx, { type: 'DEATH', unitId: u.id });
  log(ctx, `${u.name} falls.`, 'death');
}

function dealDamage(ctx: Ctx, source: Unit | null, target: Unit, base: number, kind: DamageSource): number {
  if (!target.alive) return 0;
  const amount = computeDamage(source, target, base, kind);
  const backstab = kind === 'attack' && isBackstab(source, target);
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  const hpLoss = amount - absorbed;
  target.hp = Math.max(0, target.hp - hpLoss);
  emit(ctx, {
    type: 'DAMAGE',
    unitId: target.id,
    amount: hpLoss,
    absorbed,
    hp: target.hp,
    shield: target.shield,
    heavy: amount >= 8 || target.hp === 0,
    source: kind,
    backstab,
  });
  if (backstab) log(ctx, `${source?.name ?? 'Someone'} backstabs ${target.name}!`, 'damage');
  if (target.hp <= 0) killUnit(ctx, target);
  return amount;
}

function healUnit(ctx: Ctx, u: Unit, amount: number): void {
  if (!u.alive) return;
  const actual = Math.min(amount, u.maxHp - u.hp);
  if (actual <= 0) return;
  u.hp += actual;
  emit(ctx, { type: 'HEAL', unitId: u.id, amount: actual, hp: u.hp });
}

function shieldUnit(ctx: Ctx, u: Unit, amount: number): void {
  if (!u.alive || amount <= 0) return;
  u.shield += amount;
  emit(ctx, { type: 'SHIELD', unitId: u.id, amount, shield: u.shield });
}

function applyStatus(ctx: Ctx, u: Unit, app: StatusApplication, sourceId?: string): void {
  if (!u.alive) return;
  const def = getStatus(app.status);
  if (u.boss && (def.preventsAction || def.preventsMove)) {
    emit(ctx, { type: 'SKIP', unitId: u.id, reason: 'Immune' });
    return;
  }
  const potency = app.potency ?? 0;
  const existing = u.statuses.find((s) => s.id === app.status);
  if (existing) {
    existing.potency = def.stacking === 'intensify' ? existing.potency + potency : Math.max(existing.potency, potency);
    existing.duration = Math.max(existing.duration, app.duration);
    if (sourceId) existing.sourceId = sourceId;
  } else {
    u.statuses.push({ id: app.status, duration: app.duration, potency, sourceId });
  }
  const final = u.statuses.find((s) => s.id === app.status);
  emit(ctx, {
    type: 'STATUS',
    unitId: u.id,
    status: app.status,
    duration: final?.duration ?? app.duration,
    potency: final?.potency ?? potency,
  });
}

/** Hazards and traps on entering a hex. Returns true if movement should stop. */
function enterTile(ctx: Ctx, u: Unit, h: Hex): boolean {
  const s = ctx.s;
  // Flyers glide over lava, pits and traps untouched.
  if (hasAttr(u, 'flying')) return false;
  if (isPit(s, h) && !hasAttr(u, 'big')) {
    emit(ctx, { type: 'SKIP', unitId: u.id, reason: 'Into the pit!' });
    log(ctx, `${u.name} plunges into a bottomless pit!`, 'hazard');
    killUnit(ctx, u);
    return true;
  }
  if (isLava(s, h)) {
    dealDamage(ctx, null, u, LAVA_DAMAGE, 'hazard');
    if (u.alive) applyStatus(ctx, u, LAVA_BURN);
  }
  if (!u.alive) return true;
  const trap = trapAt(s, h);
  if (trap && trap.team !== u.team) {
    s.traps = s.traps.filter((t) => t.id !== trap.id);
    emit(ctx, { type: 'TRAP_TRIGGERED', trapId: trap.id, at: h });
    log(ctx, `${u.name} springs a trap!`, 'hazard');
    dealDamage(ctx, null, u, trap.damage, 'trap');
    if (u.alive && trap.status) applyStatus(ctx, u, trap.status);
    return true;
  }
  return !u.alive;
}

function pushUnit(ctx: Ctx, source: Unit, target: Unit, origin: Hex, distance: number, pull: boolean): void {
  const s = ctx.s;
  if (!target.alive || hexEquals(origin, target.pos)) return;
  if (target.stable) {
    emit(ctx, { type: 'SKIP', unitId: target.id, reason: 'Stable' });
    return;
  }
  const away = directionBetween(origin, target.pos);
  const dir = pull ? (away + 3) % 6 : away;
  const steps = pull ? Math.min(distance, hexDistance(target.pos, origin)) : distance;
  // Big units are too large to topple into a pit: its edge stops them like a wall.
  const big = hasAttr(target, 'big');
  const { path, blockedBy } = pushPath(
    target.pos,
    dir,
    steps,
    (h) => !inBoard(s, h) || isPillar(s, h) || !!unitAt(s, h) || (big && isPit(s, h)),
  );

  for (const step of path) {
    const from = target.pos;
    target.pos = step;
    emit(ctx, { type: 'PUSH', unitId: target.id, from, to: step });
    if (enterTile(ctx, target, step)) return;
  }
  if (!blockedBy) return;
  const occupant = unitAt(s, blockedBy);
  if (pull && occupant?.id === source.id) return;
  emit(ctx, { type: 'BUMP', unitId: target.id, at: blockedBy });
  dealDamage(ctx, null, target, BUMP_DAMAGE, 'bump');
  if (occupant) dealDamage(ctx, null, occupant, BUMP_DAMAGE, 'bump');
}

function tickStartOfTurn(ctx: Ctx, u: Unit): void {
  u.shield = 0;
  for (const inst of [...u.statuses]) {
    if (!u.alive) return;
    const def = getStatus(inst.id);
    if (def.damagePerTurn && inst.potency > 0) dealDamage(ctx, null, u, inst.potency, 'dot');
    if (def.healPerTurn && inst.potency > 0) healUnit(ctx, u, inst.potency);
  }
}

function faceUnit(ctx: Ctx, u: Unit, facing: number): void {
  if (u.facing === facing) return;
  u.facing = facing;
  emit(ctx, { type: 'FACE', unitId: u.id, facing });
}

function decrementStatuses(u: Unit): void {
  u.statuses = u.statuses.map((st) => ({ ...st, duration: st.duration - 1 })).filter((st) => st.duration > 0);
}

// ------------------------------------------------------------------ ability resolution

function placeSummons(ctx: Ctx, summoner: Unit, enemyId: string, at: Hex, count: number): void {
  const s = ctx.s;
  const spots = [at, ...hexNeighbors(at)].filter(
    (h) => inBoard(s, h) && !isPillar(s, h) && !isLava(s, h) && !isPit(s, h) && !unitAt(s, h),
  );
  for (const spot of spots.slice(0, count)) {
    if (livingUnits(s, 'enemy').length >= MAX_ENEMIES_ON_BOARD) break;
    const unit = makeEnemyUnit(s, enemyId, spot);
    s.units.push(unit);
    // Summons act right after their summoner, like a newly joined combatant.
    const at = s.order.indexOf(summoner.id);
    if (at >= 0) s.order.splice(at + 1, 0, unit.id);
    else s.order.push(unit.id);
    emit(ctx, { type: 'SUMMON', unit: JSON.parse(JSON.stringify(unit)) as Unit });
    log(ctx, `A ${unit.name} claws its way out of the ground.`, 'enemy');
  }
}

function applyUnitEffect(ctx: Ctx, caster: Unit, def: AbilityDef, level: number, effect: Effect, u: Unit, center: Hex): void {
  switch (effect.type) {
    case 'damage':
      dealDamage(ctx, caster, u, damageBase(ctx.s, effect, level, caster, u), 'attack');
      break;
    case 'heal':
      healUnit(ctx, u, scaledAmount(effect.amount, effect.perLevel, level));
      break;
    case 'shield':
      shieldUnit(ctx, u, scaledAmount(effect.amount, effect.perLevel, level));
      break;
    case 'push': {
      let origin = caster.pos;
      if (def.aoe.kind === 'radius') {
        if (!hexEquals(u.pos, center)) origin = center;
        else if (effect.pull) return;
      }
      pushUnit(ctx, caster, u, origin, effect.distance, !!effect.pull);
      break;
    }
    case 'status': {
      const potency = effect.potency !== undefined ? scaledAmount(effect.potency, effect.perLevel, level) : 0;
      applyStatus(ctx, u, { status: effect.status, duration: effect.duration, potency }, caster.id);
      break;
    }
    case 'cleanse':
      u.statuses = u.statuses.filter((st) => !getStatus(st.id).harmful);
      emit(ctx, { type: 'CLEANSE', unitId: u.id });
      break;
    case 'resource':
      u.mp += effect.mp ?? 0;
      u.ap += effect.ap ?? 0;
      emit(ctx, { type: 'RESOURCE', unitId: u.id, mp: effect.mp ?? 0, ap: effect.ap ?? 0 });
      break;
    default:
      break;
  }
}

function resolveAbility(ctx: Ctx, caster: Unit, index: number, target: Hex): void {
  const s = ctx.s;
  const entry = abilityAt(caster, index);
  if (!entry) return;
  const { inst, def } = entry;
  caster.ap -= def.apCost;
  if (caster.team === 'hero') caster.mana -= def.manaCost;
  inst.cooldown = def.cooldown;
  caster.canTurn = false;

  const center = def.target === 'self' ? caster.pos : target;
  // Attacking turns the caster toward its target, and it stays that way.
  if (!hexEquals(center, caster.pos)) faceUnit(ctx, caster, facingToward(caster.pos, center, caster.facing));
  const affected = affectedHexes(s, caster, def, target);
  const unitIds: string[] = [];
  for (const h of affected) {
    const u = unitAt(s, h);
    if (u && !unitIds.includes(u.id)) unitIds.push(u.id);
  }

  emit(ctx, { type: 'ABILITY', unitId: caster.id, abilityId: def.id, target: center });
  const primary = unitAt(s, center);
  log(ctx, `${caster.name} uses ${def.name}${primary && primary.id !== caster.id ? ` on ${primary.name}` : ''}.`, caster.team);

  let presented = false;
  const present = () => {
    if (presented) return;
    presented = true;
    if (def.projectile) {
      if (def.aoe.kind === 'chain') {
        let from = caster.pos;
        for (const h of affected) {
          emit(ctx, { type: 'PROJECTILE', from, to: h, kind: def.projectile });
          from = h;
        }
      } else {
        const to = def.aoe.kind === 'line' && affected.length > 0 ? affected[affected.length - 1] : center;
        emit(ctx, { type: 'PROJECTILE', from: caster.pos, to, kind: def.projectile });
      }
    } else if (def.target !== 'self' && hexDistance(caster.pos, center) === 1) {
      emit(ctx, { type: 'ATTACK', unitId: caster.id, from: caster.pos, to: center, vfx: def.vfx });
    }
    if (def.vfx !== 'none' && affected.length > 0) {
      emit(ctx, { type: 'AOE', center, hexes: affected, vfx: def.vfx });
    }
  };

  for (const effect of def.effects) {
    if (!caster.alive) break;
    switch (effect.type) {
      case 'teleport': {
        const from = caster.pos;
        caster.pos = target;
        emit(ctx, { type: 'TELEPORT', unitId: caster.id, from, to: target });
        enterTile(ctx, caster, target);
        break;
      }
      case 'dash': {
        for (const step of hexLine(caster.pos, target).slice(1, -1)) {
          const from = caster.pos;
          caster.pos = step;
          faceUnit(ctx, caster, facingToward(from, step, caster.facing));
          emit(ctx, { type: 'MOVE_STEP', unitId: caster.id, from, to: step });
          if (enterTile(ctx, caster, step)) break;
        }
        break;
      }
      case 'swap': {
        const other = unitAt(s, target);
        if (!other) break;
        const a = caster.pos;
        caster.pos = other.pos;
        other.pos = a;
        emit(ctx, { type: 'TELEPORT', unitId: caster.id, from: a, to: caster.pos });
        emit(ctx, { type: 'TELEPORT', unitId: other.id, from: caster.pos, to: a });
        break;
      }
      case 'trap': {
        present();
        if (trapAt(s, target)) break;
        const trap = {
          id: `t${s.nextId++}`,
          pos: target,
          team: caster.team,
          damage: scaledAmount(effect.damage, effect.perLevel, inst.level),
          status: effect.status,
        };
        s.traps.push(trap);
        emit(ctx, { type: 'TRAP_PLACED', trap });
        break;
      }
      case 'summon':
        present();
        placeSummons(ctx, caster, effect.enemyId, target, effect.count);
        break;
      default: {
        present();
        const inArea = unitIds.map((id) => getUnit(s, id)).filter((u): u is Unit => !!u && u.alive);
        for (const u of recipients(effect, caster, inArea, def)) applyUnitEffect(ctx, caster, def, inst.level, effect, u, center);
      }
    }
  }
  present();
}

function checkEnd(ctx: Ctx): boolean {
  const s = ctx.s;
  if (s.phase === 'VICTORY' || s.phase === 'DEFEAT') return true;
  if (livingUnits(s, 'enemy').length === 0) {
    s.phase = 'VICTORY';
    emit(ctx, { type: 'PHASE', phase: 'VICTORY', turn: s.turn });
    log(ctx, 'The room is cleared!', 'victory');
    return true;
  }
  if (livingUnits(s, 'hero').length === 0) {
    s.phase = 'DEFEAT';
    emit(ctx, { type: 'PHASE', phase: 'DEFEAT', turn: s.turn });
    log(ctx, 'The party has fallen.', 'defeat');
    return true;
  }
  return false;
}

// ------------------------------------------------------------------ outcomes & intents

function blankOutcome(): Outcome {
  return { damage: 0, absorbed: 0, heal: 0, shield: 0, statuses: [], pushPath: [], bumped: false, killed: false, backstab: false };
}

export function summarizeOutcomes(events: CombatEvent[]): Record<string, Outcome> {
  const out: Record<string, Outcome> = {};
  const get = (id: string) => (out[id] ??= blankOutcome());
  for (const e of events) {
    switch (e.type) {
      case 'DAMAGE':
        get(e.unitId).damage += e.amount;
        get(e.unitId).absorbed += e.absorbed;
        if (e.backstab) get(e.unitId).backstab = true;
        break;
      case 'HEAL':
        get(e.unitId).heal += e.amount;
        break;
      case 'SHIELD':
        get(e.unitId).shield += e.amount;
        break;
      case 'STATUS':
        if (!get(e.unitId).statuses.includes(e.status)) get(e.unitId).statuses.push(e.status);
        break;
      case 'PUSH':
        get(e.unitId).pushPath.push(e.to);
        get(e.unitId).pushedTo = e.to;
        break;
      case 'BUMP':
        get(e.unitId).bumped = true;
        break;
      case 'DEATH':
        get(e.unitId).killed = true;
        break;
      default:
        break;
    }
  }
  return out;
}

// ------------------------------------------------------------------ turn flow

/** Initiative order: highest first; heroes win ties, then original order. */
function initiativeOrder(units: Unit[]): string[] {
  return units
    .map((u, i) => ({ u, i }))
    .sort((a, b) => b.u.initiative - a.u.initiative || (a.u.team === b.u.team ? 0 : a.u.team === 'hero' ? -1 : 1) || a.i - b.i)
    .map(({ u }) => u.id);
}

function isIncapacitated(u: Unit): boolean {
  const flags = statusFlags(u);
  return flags.preventsAction && flags.preventsMove;
}

function skipReason(u: Unit): string {
  return u.statuses.some((st) => st.id === 'freeze') ? 'Frozen' : 'Stunned';
}

function startUnitTurn(ctx: Ctx, u: Unit): void {
  tickStartOfTurn(ctx, u);
  if (!u.alive) return;
  for (const a of u.abilities) a.cooldown = Math.max(0, a.cooldown - 1);
  const flags = statusFlags(u);
  u.mp = flags.preventsMove ? 0 : u.maxMp + flags.mpBonus;
  u.ap = flags.preventsAction && flags.preventsMove ? 0 : u.maxAp;
  u.mana = Math.min(u.maxMana, u.mana + 1);
  u.canTurn = false;
}

function endUnitTurn(u: Unit): void {
  u.canTurn = false;
  if (u.alive) decrementStatuses(u);
}

function nearestFoe(s: CombatState, u: Unit): Unit | undefined {
  let best: Unit | undefined;
  for (const f of livingUnits(s, u.team === 'hero' ? 'enemy' : 'hero')) {
    if (!best || hexDistance(u.pos, f.pos) < hexDistance(u.pos, best.pos)) best = f;
  }
  return best;
}

/**
 * Enemies have 2 AP. If a hero is already in reach they attack twice without moving;
 * otherwise they spend 1 AP moving (toward an attack spot if one exists) and then attack.
 */
function runEnemyTurn(ctx: Ctx, e: Unit): void {
  const s = ctx.s;
  if (isIncapacitated(e)) {
    emit(ctx, { type: 'SKIP', unitId: e.id, reason: skipReason(e) });
    return;
  }
  let attacks = 0;
  let moved = false;
  for (let guard = 0; guard < 6 && e.alive && e.ap > 0 && !checkEnd(ctx); guard++) {
    const here = planTurn(s, e.id, { stay: true });
    if (here.kind === 'attack' && here.abilityId && here.target) {
      const index = e.abilities.findIndex((a) => a.id === here.abilityId);
      if (index >= 0 && canCast(e, index).ok && isValidTarget(s, e, getAbility(here.abilityId), here.target)) {
        resolveAbility(ctx, e, index, here.target);
        attacks++;
        continue;
      }
    }
    if (attacks > 0 || moved || e.ap < MOVE_AP_COST) break;
    const plan = planTurn(s, e.id);
    if (plan.path.length === 0) break;
    e.ap -= MOVE_AP_COST;
    moved = true;
    for (const step of plan.path) {
      const from = e.pos;
      e.pos = step;
      faceUnit(ctx, e, facingToward(from, step, e.facing));
      emit(ctx, { type: 'MOVE_STEP', unitId: e.id, from, to: step });
      if (enterTile(ctx, e, step)) break;
    }
  }
  // An enemy that only moved ends its turn facing the closest hero (guarding its back).
  if (attacks === 0 && moved && e.alive) {
    const foe = nearestFoe(s, e);
    if (foe) faceUnit(ctx, e, facingToward(e.pos, foe.pos, e.facing));
  }
}

/**
 * Pull further heroes into the current group: every living hero after `groupEnd` in the order,
 * up to the next living enemy. Dead units in between don't break the chain, so killing the enemy
 * that separated two heroes merges their turns.
 */
function extendGroup(ctx: Ctx): void {
  const s = ctx.s;
  for (let j = s.groupEnd + 1; j < s.order.length; j++) {
    const v = getUnit(s, s.order[j]);
    if (!v || !v.alive) continue;
    if (v.team !== 'hero') return;
    s.groupEnd = j;
    startUnitTurn(ctx, v);
    if (!v.alive) continue;
    if (isIncapacitated(v)) {
      emit(ctx, { type: 'SKIP', unitId: v.id, reason: skipReason(v) });
      endUnitTurn(v);
      continue;
    }
    s.group.push(v.id);
  }
}

/**
 * Pass the turn to the next unit in initiative order. Enemy turns (and incapacitated heroes)
 * resolve immediately; stops when a hero group needs player input or the battle ends.
 */
function advanceTurn(ctx: Ctx): void {
  const s = ctx.s;
  s.group = [];
  s.undo = [];
  for (let guard = 0; guard < 1000; guard++) {
    if (checkEnd(ctx)) return;
    s.activeIndex += 1;
    if (s.activeIndex >= s.order.length) {
      s.activeIndex = 0;
      s.turn += 1;
      emit(ctx, { type: 'ROUND', round: s.turn });
    }
    const u = getUnit(s, s.order[s.activeIndex]);
    if (!u || !u.alive) continue;
    emit(ctx, { type: 'TURN', unitId: u.id });
    if (u.team === 'enemy') {
      startUnitTurn(ctx, u);
      if (u.alive) {
        runEnemyTurn(ctx, u);
        endUnitTurn(u);
      }
      continue;
    }
    // A hero's turn: gather every hero that acts back-to-back with it.
    s.groupEnd = s.activeIndex - 1;
    extendGroup(ctx);
    if (s.group.length > 0) return;
    s.activeIndex = s.groupEnd;
  }
}

/** Finish the controlled hero's turn; move on once the whole group is done. */
function finishHero(ctx: Ctx, heroId: string): void {
  const s = ctx.s;
  const hero = getUnit(s, heroId);
  if (hero) endUnitTurn(hero);
  s.group = s.group.filter((id) => id !== heroId);
  s.undo = [];
  continueGroup(ctx);
}

/** Drop fallen heroes from the group, merge any newly adjacent heroes, and advance if nobody is left. */
function continueGroup(ctx: Ctx): void {
  const s = ctx.s;
  if (checkEnd(ctx)) return;
  s.group = s.group.filter((id) => getUnit(s, id)?.alive);
  extendGroup(ctx);
  if (checkEnd(ctx)) return;
  if (s.group.length > 0) {
    emit(ctx, { type: 'TURN', unitId: s.group[0] });
    return;
  }
  s.activeIndex = s.groupEnd;
  advanceTurn(ctx);
}

/** After a hero acts: end the battle, merge groups if a separating enemy died, or move on if the hero fell. */
function afterHeroAction(ctx: Ctx, heroId: string): void {
  const s = ctx.s;
  if (checkEnd(ctx)) return;
  const hero = getUnit(s, heroId);
  if (!hero || !hero.alive) {
    s.group = s.group.filter((id) => id !== heroId);
    s.undo = [];
    continueGroup(ctx);
    return;
  }
  s.group = s.group.filter((id) => getUnit(s, id)?.alive);
  extendGroup(ctx);
}

// ------------------------------------------------------------------ public API

export function createCombat(party: HeroRunState[], room: number, seed: number): CombatState {
  const rng = { rng: seed };
  const spec = buildRoomSpec(room, rng);
  const heroes = party.filter((h) => h.alive);
  const layout = generateBoard(rng, spec, BOARD_RADIUS, heroes.length);
  const s: CombatState = {
    room,
    radius: BOARD_RADIUS,
    tiles: layout.tiles,
    units: [],
    traps: [],
    phase: 'DEPLOY',
    turn: 0,
    order: [],
    activeIndex: -1,
    group: [],
    groupEnd: -1,
    undo: [],
    rng: rng.rng,
    nextId: 1,
    scaling: spec.scaling,
  };
  heroes.forEach((h, i) => s.units.push(makeHeroUnit(h, layout.heroSpawns[i])));
  if (spec.boss) s.units.push(makeEnemyUnit(s, spec.boss, layout.bossSpawn));
  spec.enemies.forEach((id, i) => {
    const pos = layout.enemySpawns[i];
    if (pos) s.units.push(makeEnemyUnit(s, id, pos));
  });
  // Everyone starts facing the middle of the board.
  for (const u of s.units) u.facing = facingToward(u.pos, ORIGIN, u.team === 'hero' ? 1 : 4);
  s.order = initiativeOrder(s.units);
  return s;
}

/** Deployment: place a hero on a free deploy hex, or swap places with another hero. */
export function deployHero(state: CombatState, heroId: string, dest: Hex): ActionResult {
  if (state.phase !== 'DEPLOY') return fail(state, 'Deployment is over');
  if (!isDeployHex(state, dest)) return fail(state, 'Outside the deployment zone');
  const s = cloneCombat(state);
  const hero = getUnit(s, heroId);
  if (!hero || hero.team !== 'hero') return fail(state, 'Invalid unit');
  const occupant = unitAt(s, dest);
  if (occupant && occupant.team !== 'hero') return fail(state, 'Occupied');
  if (occupant) occupant.pos = hero.pos;
  hero.pos = dest;
  return { ok: true, state: s, events: [] };
}

export function startBattle(state: CombatState): ActionResult {
  if (state.phase !== 'DEPLOY') return fail(state, 'Already started');
  const s = cloneCombat(state);
  const ctx: Ctx = { s, events: [] };
  s.phase = 'COMBAT';
  s.turn = 1;
  s.activeIndex = -1;
  emit(ctx, { type: 'PHASE', phase: 'COMBAT', turn: 1 });
  log(ctx, 'Battle begins! Turn order is set by initiative.', 'header');
  advanceTurn(ctx);
  return { ok: true, state: s, events: ctx.events };
}

export interface MoveOptions {
  reach: Map<string, ReachNode>;
  /** Hex keys where the unit may end its move (excludes its current hex). */
  destinations: Set<string>;
}

/** A move costs 1 AP and reaches up to the unit's MP in hexes. */
export function heroMoveOptions(state: CombatState, unitId: string): MoveOptions {
  const u = getUnit(state, unitId);
  const empty: MoveOptions = { reach: new Map(), destinations: new Set() };
  if (!u || !u.alive || statusFlags(u).preventsMove || u.mp <= 0 || u.ap < MOVE_AP_COST) return empty;
  const reach = reachableHexes(
    u.pos,
    u.mp,
    (h) => canEnterHex(state, h, u, true),
    (h) => isLava(state, h),
  );
  const destinations = new Set<string>();
  for (const [k, node] of reach) if (node.steps > 0 && canStopAt(state, node.hex, u.id)) destinations.add(k);
  return { reach, destinations };
}

const fail = (state: CombatState, error: string): ActionResult => ({ ok: false, state, events: [], error });

function isHeroTurn(state: CombatState, unitId: string): boolean {
  const u = activeUnit(state);
  return !!u && u.id === unitId && u.team === 'hero' && u.alive;
}

export function moveUnit(state: CombatState, unitId: string, dest: Hex): ActionResult {
  if (!isHeroTurn(state, unitId)) return fail(state, 'Not your turn');
  const s = cloneCombat(state);
  const u = getUnit(s, unitId);
  if (!u || !u.alive || u.team !== 'hero') return fail(state, 'Invalid unit');
  const { reach, destinations } = heroMoveOptions(s, unitId);
  const key = hexKey(dest);
  if (!destinations.has(key)) return fail(state, 'Unreachable');
  const snapshot = cloneCombat(state);
  snapshot.undo = [];
  s.undo = [...state.undo, snapshot];
  const ctx: Ctx = { s, events: [] };
  u.ap -= MOVE_AP_COST;
  u.canTurn = true;
  for (const step of pathFromReach(reach, key)) {
    const from = u.pos;
    u.pos = step;
    faceUnit(ctx, u, facingToward(from, step, u.facing));
    emit(ctx, { type: 'MOVE_STEP', unitId: u.id, from, to: step });
    if (enterTile(ctx, u, step)) break;
  }
  afterHeroAction(ctx, u.id);
  return { ok: true, state: s, events: ctx.events };
}

/** Revert the controlled hero's last move. Only possible until they use an ability or the turn passes. */
export function undoMove(state: CombatState): ActionResult {
  const prev = state.undo[state.undo.length - 1];
  if (!prev || state.phase !== 'COMBAT') return fail(state, 'Nothing to undo');
  const s = cloneCombat(prev);
  s.undo = state.undo.slice(0, -1);
  return { ok: true, state: s, events: [] };
}

/** Turn a unit in place: free during deployment, or after a move that was the hero's latest action. */
export function setFacing(state: CombatState, unitId: string, facing: number): ActionResult {
  const u = getUnit(state, unitId);
  if (!u || u.team !== 'hero' || facing < 0 || facing > 5) return fail(state, 'Invalid');
  if (state.phase === 'COMBAT' && !(isHeroTurn(state, unitId) && u.canTurn)) return fail(state, 'Cannot turn now');
  if (state.phase !== 'COMBAT' && state.phase !== 'DEPLOY') return fail(state, 'Cannot turn now');
  const s = cloneCombat(state);
  const unit = getUnit(s, unitId);
  if (unit) unit.facing = facing;
  return { ok: true, state: s, events: [] };
}

/** Hand control to another hero in the same initiative group. Commits the current hero's moves. */
export function switchHero(state: CombatState, heroId: string): ActionResult {
  if (state.phase !== 'COMBAT' || !state.group.includes(heroId)) return fail(state, 'Not in this turn group');
  if (state.group[0] === heroId) return fail(state, 'Already active');
  const s = cloneCombat(state);
  // Rotate so repeated switching cycles through every hero in the group.
  const at = s.group.indexOf(heroId);
  s.group = [...s.group.slice(at), ...s.group.slice(0, at)];
  s.undo = [];
  return { ok: true, state: s, events: [{ type: 'TURN', unitId: heroId }] };
}

export function useAbility(state: CombatState, unitId: string, index: number, target: Hex): ActionResult {
  if (!isHeroTurn(state, unitId)) return fail(state, 'Not your turn');
  const s = cloneCombat(state);
  const u = getUnit(s, unitId);
  if (!u || u.team !== 'hero') return fail(state, 'Invalid unit');
  const check = canCast(u, index);
  if (!check.ok) return fail(state, check.reason ?? 'Cannot cast');
  const entry = abilityAt(u, index);
  if (!entry || !isValidTarget(s, u, entry.def, target)) return fail(state, 'Invalid target');
  const ctx: Ctx = { s, events: [] };
  s.undo = [];
  resolveAbility(ctx, u, index, target);
  afterHeroAction(ctx, u.id);
  return { ok: true, state: s, events: ctx.events };
}

/** End the controlled hero's turn. Others in its group keep their turns; otherwise initiative moves on. */
export function endHeroTurn(state: CombatState): ActionResult {
  const u = activeUnit(state);
  if (!u || u.team !== 'hero') return fail(state, 'Not your turn');
  const s = cloneCombat(state);
  const ctx: Ctx = { s, events: [] };
  finishHero(ctx, u.id);
  return { ok: true, state: s, events: ctx.events };
}

export interface AbilityPreview {
  valid: boolean;
  affected: Hex[];
  outcomes: Record<string, Outcome>;
  casterTo?: Hex;
  trapAt?: Hex;
  summonAt: Hex[];
}

/** Dry-run an ability on a copy of the state to preview AoE, pushes and numbers. */
export function previewAbility(state: CombatState, unitId: string, index: number, target: Hex): AbilityPreview {
  const none: AbilityPreview = { valid: false, affected: [], outcomes: {}, summonAt: [] };
  const sim = cloneCombat(state);
  const u = getUnit(sim, unitId);
  if (!u || !canCast(u, index).ok) return none;
  const entry = abilityAt(u, index);
  if (!entry || !isValidTarget(sim, u, entry.def, target)) return none;
  const start = u.pos;
  const affected = affectedHexes(sim, u, entry.def, target);
  const ctx: Ctx = { s: sim, events: [] };
  resolveAbility(ctx, u, index, target);
  const trap = ctx.events.find((e) => e.type === 'TRAP_PLACED');
  return {
    valid: true,
    affected,
    outcomes: summarizeOutcomes(ctx.events),
    casterTo: hexEquals(start, u.pos) ? undefined : u.pos,
    trapAt: trap && trap.type === 'TRAP_PLACED' ? trap.trap.pos : undefined,
    summonAt: ctx.events.flatMap((e) => (e.type === 'SUMMON' ? [e.unit.pos] : [])),
  };
}

export { canCast, isValidTarget, validTargets, affectedHexes } from './targeting';
