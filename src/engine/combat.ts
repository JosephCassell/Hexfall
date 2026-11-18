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
  hexesInRange,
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
import {
  BARREL_DAMAGE,
  BOARD_RADIUS,
  BUMP_DAMAGE,
  EXPLOSION_BURN,
  EXPLOSION_RADIUS,
  LAVA_BURN,
  LAVA_DAMAGE,
  MAX_ENEMIES_ON_BOARD,
  MAX_MANA,
  MOVE_AP_COST,
  PHYLACTERY_DEADLINE,
  SPIKE_DAMAGE,
  VOLATILE_DAMAGE,
} from './data/constants';
import { getEnemy } from './data/enemies';
import { getHeroClass } from './data/heroes';
import { buildRoomSpec } from './data/rooms';
import { comboName, isFireAbility } from './combos';
import { getStatus } from './data/statuses';
import { heroBlock, heroPassives, heroStats, NO_BLOCK, passiveTotal, unitStatsOf, ZERO_UNIT_STATS } from './stats';
import { computeDamage, damageBase, hitChance, isAttack, isBackstab, isHarmful, reactionAbilityIndex, recipients } from './formulas';
import { random } from './rng';
import {
  canEnterHex,
  canStopAt,
  activeUnit,
  cloneCombat,
  facingToward,
  getUnit,
  hasAttr,
  inBoard,
  isBarrel,
  isChasmFor,
  isDeployHex,
  isHazard,
  isLava,
  isObstacle,
  isPit,
  isSpikes,
  hasStatus,
  livingUnits,
  moveCost,
  tileAt,
  statusFlags,
  trapAt,
  unitAt,
} from './state';
import { abilityAt, affectedHexes, canCast, isValidTarget, scaledAmount } from './targeting';
import type {
  AbilityDef,
  AvoidReason,
  ActionResult,
  CombatEvent,
  CombatState,
  DamageSource,
  Effect,
  HeroRunState,
  LogTone,
  Outcome,
  RoomTheme,
  StatusApplication,
  Telegraph,
  Unit,
} from './types';
import type { ComboId } from './types';

interface Ctx {
  s: CombatState;
  events: CombatEvent[];
  /** Previews: every attack connects (no dice rolled), so numbers show the hit. */
  assumeHit?: boolean;
}

const emit = (ctx: Ctx, e: CombatEvent) => ctx.events.push(e);
const log = (ctx: Ctx, text: string, tone: LogTone = 'info') => emit(ctx, { type: 'LOG', text, tone });

// ------------------------------------------------------------------ unit factories

export function makeHeroUnit(hero: HeroRunState, pos: Hex, sharpen = 0): Unit {
  const cls = getHeroClass(hero.classId);
  const stats = heroStats(hero);
  const statuses = (hero.curse ?? []).map((c) => ({ id: c.status, duration: c.duration, potency: c.potency ?? 0 }));
  // Campfire whetstones: Empowered for the whole fight.
  if (sharpen > 0) statuses.push({ id: 'empower', duration: 99, potency: sharpen });
  const passives = heroPassives(hero);
  return {
    passives,
    id: hero.id,
    team: 'hero',
    defId: hero.classId,
    name: hero.name,
    pos,
    hp: hero.hp,
    maxHp: hero.maxHp,
    shield: passiveTotal(passives, 'startShield'),
    mp: stats.mobility,
    maxMp: stats.mobility,
    ap: cls.ap,
    maxAp: cls.ap,
    initiative: cls.initiative,
    mana: 0,
    maxMana: MAX_MANA,
    attributes: [],
    facing: 1,
    canTurn: false,
    damageMult: 1,
    stats: unitStatsOf(stats),
    block: heroBlock(hero),
    abilities: hero.abilities.map((a) => ({ ...a, cooldown: 0 })),
    statuses,
    alive: true,
    boss: false,
    stable: false,
  };
}

export function makeEnemyUnit(s: CombatState, defId: string, pos: Hex): Unit {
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
    stats: { ...ZERO_UNIT_STATS },
    block: { ...NO_BLOCK, ...(def.block ?? {}) },
    abilities: def.abilities.map((id) => ({ id, level: 1, cooldown: 0 })),
    statuses: [],
    alive: true,
    boss: !!def.boss,
    stable: !!def.stable,
  };
}

// ------------------------------------------------------------------ core rules

function killUnit(ctx: Ctx, u: Unit): void {
  if (!u.alive) return;
  u.alive = false;
  u.hp = 0;
  u.shield = 0;
  u.statuses = [];
  emit(ctx, { type: 'DEATH', unitId: u.id });
  log(ctx, `${u.name} ${hasAttr(u, 'object') ? 'shatters' : 'falls'}.`, 'death');
  const s = ctx.s;
  for (const tg of (s.telegraphs ?? []).filter((t) => t.unitId === u.id)) endTelegraph(ctx, tg, 'caster');
  const obj = s.objective;
  if (obj && obj.unitId === u.id) {
    if (obj.status === 'active') {
      obj.status = s.turn <= obj.deadline ? 'done' : 'failed';
      if (obj.status === 'done') s.bonusTreasure = true;
      emit(ctx, { type: 'OBJECTIVE', objective: { ...obj } });
      log(ctx, obj.status === 'done' ? 'Objective complete: the phylactery is broken in time!' : 'The phylactery is broken — too late for the bonus.', 'victory');
    }
    // Everything it raised crumbles with it.
    for (const t of s.units.filter((x) => x.alive && x.summonerId === u.id)) {
      log(ctx, `${t.name} crumbles to dust.`, 'enemy');
      killUnit(ctx, t);
    }
  }
}

/** Item passive: a kill restores mana. */
function onKill(ctx: Ctx, killer: Unit): void {
  const mana = passiveTotal(killer.passives, 'manaOnKill');
  if (mana <= 0 || killer.maxMana <= 0) return;
  const gain = Math.min(mana, killer.maxMana - killer.mana);
  if (gain <= 0) return;
  killer.mana += gain;
  emit(ctx, { type: 'RESOURCE', unitId: killer.id, mp: 0, ap: 0, mana: gain });
}

/** Item passive: whoever strikes the wearer in melee gets hurt back. */
function thorns(ctx: Ctx, source: Unit | null, target: Unit, kind: DamageSource): void {
  if (kind !== 'attack' || !source || !source.alive || source.id === target.id) return;
  const n = passiveTotal(target.passives, 'thorns');
  if (n <= 0 || hexDistance(source.pos, target.pos) !== 1) return;
  dealDamage(ctx, null, source, n, 'thorns');
}

function combo(ctx: Ctx, u: Unit, id: ComboId): void {
  emit(ctx, { type: 'COMBO', unitId: u.id, combo: id });
}

function dealDamage(ctx: Ctx, source: Unit | null, target: Unit, base: number, kind: DamageSource): number {
  if (!target.alive) return 0;
  const amount = computeDamage(source, target, base, kind);
  const shatter = kind === 'attack' && hasStatus(target, 'freeze') && amount > 0;
  const backstab = kind === 'attack' && isBackstab(source, target);
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  const hpLoss = amount - absorbed;
  target.hp = Math.max(0, target.hp - hpLoss);
  // Dev-room dummies: the number shows, the HP bar never moves.
  if (target.immortal) target.hp = target.maxHp;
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
  if (target.hp <= 0) {
    killUnit(ctx, target);
    if (source && source.alive && source.team !== target.team) onKill(ctx, source);
    thorns(ctx, source, target, kind);
    return amount;
  }
  thorns(ctx, source, target, kind);
  // Shatter: the blow breaks the ice (the bonus damage is in computeDamage).
  if (shatter) {
    target.statuses = target.statuses.filter((st) => st.id !== 'freeze');
    combo(ctx, target, 'shatter');
    log(ctx, `${comboName('shatter')}! ${target.name} is no longer frozen.`, 'damage');
  }
  // A winding-up boss that takes enough punishment loses its focus.
  for (const tg of (ctx.s.telegraphs ?? []).filter((t) => t.unitId === target.id)) {
    tg.breakHp -= amount;
    if (tg.breakHp <= 0) endTelegraph(ctx, tg, 'interrupted');
  }
  return amount;
}

// ------------------------------------------------------------------ fire, explosions & telegraphs

/** Blast every unit within EXPLOSION_RADIUS of `at`; neighbouring barrels go up too. */
function explode(ctx: Ctx, at: Hex, damage: number): void {
  const s = ctx.s;
  const hexes = hexesInRange(at, EXPLOSION_RADIUS).filter((h) => inBoard(s, h));
  emit(ctx, { type: 'EXPLODE', at, hexes });
  for (const h of hexes) {
    const u = unitAt(s, h);
    if (!u) continue;
    dealDamage(ctx, null, u, damage, 'explosion');
    if (u.alive) applyStatus(ctx, u, EXPLOSION_BURN);
  }
  for (const h of hexes) igniteBarrel(ctx, h);
}

/** An oil barrel caught by fire bursts and is gone. */
function igniteBarrel(ctx: Ctx, h: Hex): void {
  const tile = tileAt(ctx.s, h);
  if (!tile || tile.terrain !== 'barrel') return;
  tile.terrain = 'floor';
  emit(ctx, { type: 'TERRAIN', at: h, terrain: 'floor' });
  log(ctx, 'An oil barrel explodes!', 'hazard');
  explode(ctx, h, BARREL_DAMAGE);
}

/** Volatile units burst when set alight. */
function detonate(ctx: Ctx, u: Unit): void {
  combo(ctx, u, 'detonate');
  log(ctx, `${u.name} ignites and bursts!`, 'hazard');
  const at = u.pos;
  killUnit(ctx, u);
  explode(ctx, at, VOLATILE_DAMAGE);
}

function endTelegraph(ctx: Ctx, tg: Telegraph, reason: 'resolved' | 'interrupted' | 'caster'): void {
  const s = ctx.s;
  if (!(s.telegraphs ?? []).some((t) => t.id === tg.id)) return;
  s.telegraphs = (s.telegraphs ?? []).filter((t) => t.id !== tg.id);
  emit(ctx, { type: 'TELEGRAPH_END', id: tg.id, reason });
  if (reason === 'interrupted') {
    const caster = getUnit(s, tg.unitId);
    if (caster) {
      emit(ctx, { type: 'SKIP', unitId: caster.id, reason: 'Interrupted!' });
      log(ctx, `${caster.name}'s ${getAbility(tg.abilityId).name} is interrupted!`, 'hero');
    }
  }
}

/** A winding-up unit knocked off the hex it was casting from loses the attack. */
function checkTelegraphMoved(ctx: Ctx, u: Unit): void {
  for (const tg of (ctx.s.telegraphs ?? []).filter((t) => t.unitId === u.id)) {
    if (!hexEquals(tg.from, u.pos)) endTelegraph(ctx, tg, 'interrupted');
  }
}

/** Land every wind-up `u` started last turn on the hexes it marked. */
function resolveTelegraphs(ctx: Ctx, u: Unit): void {
  for (const tg of (ctx.s.telegraphs ?? []).filter((t) => t.unitId === u.id)) {
    endTelegraph(ctx, tg, 'resolved');
    const index = u.abilities.findIndex((a) => a.id === tg.abilityId);
    if (index < 0 || !u.alive) continue;
    resolveAbility(ctx, u, index, tg.target, true, tg.hexes);
  }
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
  // Elemental reactions.
  if (app.status === 'burn' && hasAttr(u, 'volatile')) {
    detonate(ctx, u);
    return;
  }
  if (app.status === 'burn' && hasStatus(u, 'freeze')) {
    u.statuses = u.statuses.filter((st) => st.id !== 'freeze');
    combo(ctx, u, 'thaw');
    log(ctx, `${comboName('thaw')}: the flames melt ${u.name}'s ice.`, 'status');
  }
  if (app.status === 'freeze' && hasStatus(u, 'burn')) {
    u.statuses = u.statuses.filter((st) => st.id !== 'burn');
    combo(ctx, u, 'extinguish');
    log(ctx, `${comboName('extinguish')}: the frost puts out ${u.name}'s flames.`, 'status');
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
  if (isSpikes(s, h)) {
    log(ctx, `${u.name} steps onto spikes!`, 'hazard');
    dealDamage(ctx, null, u, SPIKE_DAMAGE, 'hazard');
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
    (h) => (!inBoard(s, h) && !isChasmFor(s, h, target)) || isObstacle(s, h) || !!unitAt(s, h) || (big && isPit(s, h)),
  );

  for (const step of path) {
    const from = target.pos;
    target.pos = step;
    emit(ctx, { type: 'PUSH', unitId: target.id, from, to: step });
    // Shoved off the edge of the board into the chasm.
    if (!inBoard(s, step)) {
      emit(ctx, { type: 'SKIP', unitId: target.id, reason: 'Into the abyss!' });
      log(ctx, `${target.name} is hurled over the edge into the chasm!`, 'hazard');
      killUnit(ctx, target);
      return;
    }
    checkTelegraphMoved(ctx, target);
    if (enterTile(ctx, target, step)) return;
  }
  if (!blockedBy) return;
  const occupant = unitAt(s, blockedBy);
  if (pull && occupant?.id === source.id) return;
  emit(ctx, { type: 'BUMP', unitId: target.id, at: blockedBy });
  dealDamage(ctx, null, target, BUMP_DAMAGE, 'bump');
  // Rupture: slamming a bleeding unit tears its wounds open.
  const bleed = target.alive ? target.statuses.find((st) => st.id === 'bleed' && st.potency > 0) : undefined;
  if (bleed) {
    combo(ctx, target, 'rupture');
    log(ctx, `${comboName('rupture')}! ${target.name}'s wounds tear open.`, 'damage');
    dealDamage(ctx, null, target, bleed.potency, 'bump');
  }
  if (occupant) dealDamage(ctx, null, occupant, BUMP_DAMAGE, 'bump');
}

function tickStartOfTurn(ctx: Ctx, u: Unit): void {
  // A shield from items (startShield) holds through the first round.
  if (!(ctx.s.turn <= 1 && passiveTotal(u.passives, 'startShield') > 0)) u.shield = 0;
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
    (h) => inBoard(s, h) && !isObstacle(s, h) && !isHazard(s, h) && !isPit(s, h) && !unitAt(s, h),
  );
  for (const spot of spots.slice(0, count)) {
    if (livingUnits(s, 'enemy').length >= MAX_ENEMIES_ON_BOARD) break;
    const unit = makeEnemyUnit(s, enemyId, spot);
    unit.summonerId = summoner.id;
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
    case 'damage': {
      const dealt = dealDamage(ctx, caster, u, damageBase(ctx.s, effect, level, caster, u, def), 'attack');
      const foe = u.team !== caster.team;
      const steal = (effect.lifesteal ?? 0) + (foe ? passiveTotal(caster.passives, 'lifesteal') : 0);
      if (steal > 0 && dealt > 0 && caster.alive) healUnit(ctx, caster, Math.round(dealt * steal));
      // Item passive: spells set foes alight.
      const burn = def.scaling === 'intellect' && foe ? passiveTotal(caster.passives, 'spellBurn') : 0;
      if (burn > 0 && dealt > 0 && u.alive) applyStatus(ctx, u, { status: 'burn', duration: 2, potency: burn }, caster.id);
      break;
    }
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
      const extra = isMelee(def) && !effect.pull ? passiveTotal(caster.passives, 'meleePush') : 0;
      pushUnit(ctx, caster, u, origin, effect.distance + extra, !!effect.pull);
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

/** Close-quarters attacks: what melee item passives (extra push) apply to. */
function isMelee(def: AbilityDef): boolean {
  return def.target !== 'self' && def.range.max <= 1 && isAttack(def);
}

/** Roll whether an attack connects with `target`: projectiles can miss, then dodge, then block. */
function rollHit(ctx: Ctx, caster: Unit, def: AbilityDef, target: Unit): boolean {
  if (ctx.assumeHit) return true;
  const h = hitChance(def, caster.pos, target);
  const s = ctx.s;
  const reason: AvoidReason | null =
    random(s) >= h.accuracy ? 'miss' : random(s) < h.dodge ? 'dodge' : random(s) < h.block ? 'block' : null;
  if (!reason) return true;
  emit(ctx, { type: 'AVOID', unitId: target.id, attackerId: caster.id, reason });
  const text =
    reason === 'miss'
      ? `${caster.name}'s ${def.name} misses ${target.name}.`
      : reason === 'dodge'
        ? `${target.name} dodges ${caster.name}'s ${def.name}.`
        : `${target.name} blocks ${caster.name}'s ${def.name}.`;
  log(ctx, text, 'info');
  return false;
}

/**
 * `free`: a reaction attack or a landing wind-up, which costs no AP, mana or cooldown.
 * `forced`: the hexes a wind-up marked (instead of working them out now).
 */
function resolveAbility(ctx: Ctx, caster: Unit, index: number, target: Hex, free = false, forced?: Hex[]): void {
  const s = ctx.s;
  const entry = abilityAt(caster, index);
  if (!entry) return;
  const { inst, def } = entry;
  if (!free) {
    caster.ap -= def.apCost;
    if (caster.team === 'hero') caster.mana -= def.manaCost;
    inst.cooldown = def.cooldown;
    caster.canTurn = false;
  }

  const center = def.target === 'self' ? caster.pos : target;
  // Attacking turns the caster toward its target, and it stays that way.
  if (!hexEquals(center, caster.pos)) faceUnit(ctx, caster, facingToward(caster.pos, center, caster.facing));
  const affected = forced ?? affectedHexes(s, caster, def, target);

  // Wind-up: mark the hexes now, strike at the start of the caster's next turn.
  if (def.telegraph && !forced) {
    emit(ctx, { type: 'ABILITY', unitId: caster.id, abilityId: def.id, target: center });
    const tg: Telegraph = {
      id: `w${s.nextId++}`,
      unitId: caster.id,
      abilityId: def.id,
      target: center,
      hexes: affected,
      from: caster.pos,
      breakHp: Math.max(1, Math.round(caster.maxHp * def.telegraph.breakPct)),
    };
    s.telegraphs = [...(s.telegraphs ?? []), tg];
    emit(ctx, { type: 'TELEGRAPH', telegraph: tg });
    log(ctx, `${caster.name} winds up ${def.name}! Get out of the marked hexes — or interrupt it (knock it back, or deal ${tg.breakHp} damage).`, 'enemy');
    return;
  }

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

  // Each unit rolls once per attack; a miss, dodge or block shrugs off every harmful part of it.
  const attack = isAttack(def);
  const hits = new Map<string, boolean>();
  const connects = (effect: Effect, u: Unit): boolean => {
    if (!attack || u.id === caster.id || !isHarmful(effect)) return true;
    let hit = hits.get(u.id);
    if (hit === undefined) {
      hit = rollHit(ctx, caster, def, u);
      hits.set(u.id, hit);
    }
    return hit;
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
        checkTelegraphMoved(ctx, other);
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
        for (const u of recipients(effect, caster, inArea, def)) {
          if (connects(effect, u)) applyUnitEffect(ctx, caster, def, inst.level, effect, u, center);
        }
      }
    }
  }
  present();
  // Item passive: melee blows that don't already push knock the target back.
  const shove = isMelee(def) && !def.effects.some((e) => e.type === 'push') ? passiveTotal(caster.passives, 'meleePush') : 0;
  if (shove > 0 && caster.alive) {
    for (const [id, hit] of hits) {
      const u = getUnit(s, id);
      if (hit && u && u.alive && u.team !== caster.team) pushUnit(ctx, caster, u, caster.pos, shove, false);
    }
  }
  // Fire sets off any oil barrel it touches.
  if (isFireAbility(def)) for (const h of affected) if (isBarrel(s, h)) igniteBarrel(ctx, h);
}

function checkEnd(ctx: Ctx): boolean {
  const s = ctx.s;
  if (s.phase === 'VICTORY' || s.phase === 'DEFEAT') return true;
  if (livingUnits(s, 'enemy').length === 0 && !s.dev) {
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
export function initiativeOrder(units: Unit[]): string[] {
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
  // Guarding lasts until the unit's next turn.
  u.statuses = u.statuses.filter((st) => st.id !== 'guard');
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
  if (e.dormant) {
    emit(ctx, { type: 'SKIP', unitId: e.id, reason: 'Dormant' });
    return;
  }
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
    const reacted = new Set<string>();
    for (const step of plan.path) {
      const from = e.pos;
      e.pos = step;
      faceUnit(ctx, e, facingToward(from, step, e.facing));
      emit(ctx, { type: 'MOVE_STEP', unitId: e.id, from, to: step });
      if (enterTile(ctx, e, step)) break;
      triggerReactions(ctx, e, reacted);
      // A reaction may kill, knock back, root or stun the mover mid-path.
      if (!e.alive || !hexEquals(e.pos, step) || statusFlags(e).preventsMove) break;
    }
  }
  // An enemy that only moved ends its turn facing the closest hero (guarding its back).
  if (attacks === 0 && moved && e.alive) {
    const foe = nearestFoe(s, e);
    if (foe) faceUnit(ctx, e, facingToward(e.pos, foe.pos, e.facing));
  }
}

/**
 * Guarding foes strike `mover` when it steps within range of their reaction attack.
 * Each guard reacts at most once per move action (`reacted`) and once per AP it saved.
 */
function triggerReactions(ctx: Ctx, mover: Unit, reacted: Set<string>): void {
  const s = ctx.s;
  for (const g of s.units) {
    if (!mover.alive || s.phase !== 'COMBAT') return;
    if (!g.alive || g.team === mover.team || reacted.has(g.id)) continue;
    const guard = g.statuses.find((st) => st.id === 'guard' && st.potency > 0);
    if (!guard || statusFlags(g).preventsAction) continue;
    const index = reactionAbilityIndex(g);
    if (index < 0) continue;
    const def = getAbility(g.abilities[index].id);
    if (!isValidTarget(s, g, def, mover.pos)) continue;
    reacted.add(g.id);
    guard.potency -= 1;
    if (guard.potency <= 0) g.statuses = g.statuses.filter((st) => st !== guard);
    emit(ctx, { type: 'REACTION', unitId: g.id, targetId: mover.id });
    log(ctx, `${g.name} reacts to ${mover.name}'s movement!`, 'hero');
    resolveAbility(ctx, g, index, mover.pos, true);
    if (livingUnits(s, 'enemy').length === 0 || livingUnits(s, 'hero').length === 0) checkEnd(ctx);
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
      const obj = s.objective;
      if (obj && obj.status === 'active' && s.turn > obj.deadline) {
        obj.status = 'failed';
        emit(ctx, { type: 'OBJECTIVE', objective: { ...obj } });
        log(ctx, 'Too slow — the phylactery bonus is lost. It still raises the dead until broken.', 'enemy');
      }
    }
    const u = getUnit(s, s.order[s.activeIndex]);
    if (!u || !u.alive) continue;
    emit(ctx, { type: 'TURN', unitId: u.id });
    if (u.team === 'enemy') {
      startUnitTurn(ctx, u);
      if (u.alive) resolveTelegraphs(ctx, u);
      if (u.alive && !checkEnd(ctx)) {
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

/** Finish the controlled hero's turn; move on once the whole group is done. `guard`: reactions saved for enemy turns. */
function finishHero(ctx: Ctx, heroId: string, guard = 0): void {
  const s = ctx.s;
  const hero = getUnit(s, heroId);
  if (hero) endUnitTurn(hero);
  if (hero && guard > 0) {
    hero.ap = 0;
    applyStatus(ctx, hero, { status: 'guard', duration: 1, potency: guard });
    log(ctx, `${hero.name} stands guard.`, 'hero');
  }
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

export interface CombatOptions {
  ambush?: boolean;
  /** The door's room theme (horde, hazard, elite, ritual). */
  theme?: RoomTheme;
  /** Campfire Sharpen: heroes start Empowered by this much. */
  sharpen?: number;
}

export function createCombat(party: HeroRunState[], room: number, seed: number, opts: CombatOptions = {}): CombatState {
  const rng = { rng: seed };
  const spec = buildRoomSpec(room, rng, opts.theme);
  const heroes = party.filter((h) => h.alive);
  const radius = spec.radius ?? BOARD_RADIUS;
  const layout = generateBoard(rng, spec, radius, heroes.length, !!opts.ambush);
  const s: CombatState = {
    room,
    radius,
    tiles: layout.tiles,
    edges: layout.edges,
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
    theme: spec.theme,
    ...(opts.ambush ? { ambush: true } : {}),
    ...(spec.bonusTreasure ? { bonusTreasure: true } : {}),
  };
  heroes.forEach((h, i) => s.units.push(makeHeroUnit(h, layout.heroSpawns[i], opts.sharpen ?? 0)));
  if (spec.boss) s.units.push(makeEnemyUnit(s, spec.boss, layout.bossSpawn));
  const spawns = [...layout.enemySpawns];
  if (spec.phylactery) {
    const pos = spawns.shift();
    if (pos) {
      const jar = makeEnemyUnit(s, 'phylactery', pos);
      s.units.push(jar);
      s.objective = { kind: 'phylactery', unitId: jar.id, deadline: PHYLACTERY_DEADLINE, status: 'active' };
    }
  }
  spec.enemies.forEach((id, i) => {
    const pos = spawns[i];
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
    (h) => isHazard(state, h),
    (h) => moveCost(state, h, u),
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

/**
 * Revert the controlled hero's last move or missed attack. Only possible until they use an ability
 * that touches a unit or the board, or the turn passes.
 */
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
  // A missed attack (nothing touched, nothing placed, caster didn't move) can be taken back like a move.
  if (isWhiff(ctx.events)) {
    const snapshot = cloneCombat(state);
    snapshot.undo = [];
    s.undo = [...state.undo, snapshot];
  }
  afterHeroAction(ctx, u.id);
  return { ok: true, state: s, events: ctx.events };
}

/** Events that only present an ability; anything else means the cast changed the board. */
const WHIFF_EVENTS = new Set<CombatEvent['type']>(['ABILITY', 'PROJECTILE', 'ATTACK', 'AOE', 'FACE', 'LOG']);

/** True when an ability resolved without touching any unit or the board: an attack into an empty hex. */
export function isWhiff(events: CombatEvent[]): boolean {
  return events.some((e) => e.type === 'ABILITY') && events.every((e) => WHIFF_EVENTS.has(e.type));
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

/** Why the active hero can't guard right now, or null if they can. */
export function guardIssue(state: CombatState, unitId: string): string | null {
  const u = getUnit(state, unitId);
  if (!u || !isHeroTurn(state, unitId)) return 'Not your turn';
  if (u.ap < 1) return 'No AP left';
  if (statusFlags(u).preventsAction) return "Can't act";
  if (reactionAbilityIndex(u) < 0) return 'No single-target attack';
  return null;
}

/** End the controlled hero's turn on guard: each leftover AP becomes one reaction attack against a moving enemy. */
export function guardHero(state: CombatState): ActionResult {
  const u = activeUnit(state);
  if (!u || u.team !== 'hero') return fail(state, 'Not your turn');
  const issue = guardIssue(state, u.id);
  if (issue) return fail(state, issue);
  const s = cloneCombat(state);
  const ctx: Ctx = { s, events: [] };
  finishHero(ctx, u.id, u.ap);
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
  const ctx: Ctx = { s: sim, events: [], assumeHit: true };
  resolveAbility(ctx, u, index, target);
  const trap = ctx.events.find((e) => e.type === 'TRAP_PLACED');
  const outcomes = summarizeOutcomes(ctx.events);
  if (isAttack(entry.def)) {
    // Odds are judged from where the caster strikes (after any dash) against each target as it stood.
    for (const [id, out] of Object.entries(outcomes)) {
      const before = getUnit(state, id);
      const harmed = out.damage + out.absorbed > 0 || out.pushPath.length > 0 || out.statuses.length > 0;
      if (!before || id === unitId || !harmed) continue;
      const chance = hitChance(entry.def, u.pos, before).chance;
      if (chance < 1) out.hitChance = chance;
    }
  }
  return {
    valid: true,
    affected,
    outcomes,
    casterTo: hexEquals(start, u.pos) ? undefined : u.pos,
    trapAt: trap && trap.type === 'TRAP_PLACED' ? trap.trap.pos : undefined,
    summonAt: ctx.events.flatMap((e) => (e.type === 'SUMMON' ? [e.unit.pos] : [])),
  };
}

export { canCast, isValidTarget, validTargets, affectedHexes } from './targeting';
