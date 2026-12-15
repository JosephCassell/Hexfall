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
import { getItem, ownedItemIds } from './data/items';
import {
  ARCHER_PREP,
  BARREL_DAMAGE,
  BASTION_END_SHIELD,
  BASTION_EXIT_DAMAGE_MULT,
  BASTION_EXIT_PUSH_BONUS,
  BOARD_RADIUS,
  BRAZIER_BURN,
  BRAZIER_DAMAGE,
  BRAZIER_LAVA_ROUNDS,
  bumpDamageForRoom,
  CONDUIT_MULT,
  UPROOT_DAMAGE,
  EXPLOSION_BURN,
  EXPLOSION_RADIUS,
  GUARDIAN_GUARD_SHIELD,
  GUARDIAN_PUSH_SHIELD,
  GUARDIAN_STANCE_SHIFT_AP,
  GUARDIAN_START_SHIELD,
  LAVA_BURN,
  LAVA_DAMAGE,
  LEY_CONDUIT_RESOURCE,
  LEY_CONDUIT_SHIELD,
  LOOT_CARRIER_CHANCE,
  LOOT_CARRIER_TURNS,
  MAGE_BONUS_MAX_MANA,
  MAGE_MANA_TO_AP_COST,
  MALICE_CEILING,
  MAX_ELUSIVE,
  MAX_ENEMIES_ON_BOARD,
  ENEMY_BONUS_HP,
  ELITE_BONUS_HP,
  MANA_CEILING,
  MAX_MALICE,
  MAX_MANA,
  MAX_ZEAL,
  MEDITATE_AP_COST,
  MEDITATE_MANA_GAIN,
  MOVE_AP_COST,
  PHYLACTERY_DEADLINE,
  ROGUE_BACKSTAB_MALICE,
  ROGUE_HIT_MALICE,
  ROGUE_KILL_MALICE,
  ROGUE_SLIP_AWAY_COST,
  SENTINEL_END_GUARD,
  SENTINEL_EXIT_FREE_MOVES,
  SENTINEL_EXIT_MP,
  SPIKE_DAMAGE,
  STORM_PYLON_DAMAGE,
  STORM_PYLON_RADIUS,
  VANGUARD_EXIT_HEAL,
  VANGUARD_EXIT_TAUNT_DURATION,
  VANGUARD_PUSH_BONUS,
  VAULT_SMASH_DAMAGE,
  VOLATILE_DAMAGE,
  ZEAL_CEILING,
} from './data/constants';
import { getEnemy } from './data/enemies';
import { getHeroClass } from './data/heroes';
import { buildRoomSpec, roomScaling } from './data/rooms';
import { getStance, STANCE_ORDER } from './data/stances';
import { canToppleBrazier, comboName, isFireAbility, isLightningAbility } from './combos';
import { getStatus } from './data/statuses';
import { heroBlock, heroPassives, heroStats, NO_BLOCK, passiveTotal, unitStatsOf, ZERO_UNIT_STATS } from './stats';
import {
  abilityDamageType,
  bastionEndHeal,
  bumpDamageBonus,
  computeDamage,
  critChance,
  damageBase,
  damageOnPushBonus,
  elusiveOnBackstab,
  elusiveStacks,
  fortifiedThorns,
  hasNoSpellFocus,
  healShieldBonus,
  hitChance,
  hungeringDark,
  isAreaAttack,
  isAttack,
  isBackstab,
  isHarmful,
  isImmuneTo,
  levelScaled,
  maliceReserve,
  manaReserve,
  onMissedGains,
  reactionAbilityIndex,
  recipients,
  sourceDamageType,
  stanceFlowStats,
  vulnerableOnCcDuration,
  wardenAuraStats,
  zealGainShield,
  zealReserve,
  zealSpendHealStats,
} from './formulas';
import { random } from './rng';
import {
  activeFeatureAt,
  areFoes,
  brazierSpillHexes,
  canEnterHex,
  canStopAt,
  activeUnit,
  cloneCombat,
  edgeAt,
  facingToward,
  getUnit,
  hasAttr,
  inBoard,
  isBarrel,
  isBrazier,
  isChasmFor,
  isDeployHex,
  isEscaped,
  isExitHex,
  isHazard,
  isLava,
  isLeyConduit,
  isObstacle,
  isPit,
  isSpikes,
  isStormPylon,
  hasStatus,
  livingUnits,
  moveCost,
  tileAt,
  statusFlags,
  trapAt,
  unitAt,
} from './state';
import {
  abilityInteractsFeature,
  abilityMatchesFeature,
  chestSpotFor,
  collapseHexesForRound,
  generateVaultLayout,
  VAULT_CURSE,
  VAULT_FEATURE_INFO,
} from './vault';
import { abilityAt, affectedHexes, canCast, consumableAbilityFor, isValidTarget, scaledAmount, type CastCheck } from './targeting';
import type {
  DamageElement,
  AbilityDef,
  AvoidReason,
  ActionResult,
  CombatEvent,
  CombatState,
  DamageSource,
  DamageType,
  Effect,
  HeroRunState,
  ItemInstance,
  LogTone,
  Outcome,
  RoomTheme,
  StanceId,
  StatusApplication,
  StatusInstance,
  Telegraph,
  Unit,
  VaultFeature,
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

export function makeHeroUnit(hero: HeroRunState, pos: Hex, sharpen = 0, extraCurses: StatusApplication[] = []): Unit {
  const cls = getHeroClass(hero.classId);
  const stats = heroStats(hero);
  const statuses: StatusInstance[] = [];
  for (const c of [...(hero.curse ?? []), ...extraCurses]) {
    const existing = statuses.find((st) => st.id === c.status);
    const pot = c.potency ?? 0;
    if (existing) {
      existing.duration = Math.max(existing.duration, c.duration);
      existing.potency = getStatus(c.status).stacking === 'intensify' ? existing.potency + pot : Math.max(existing.potency, pot);
    } else {
      statuses.push({ id: c.status, duration: c.duration, potency: pot });
    }
  }
  // Campfire whetstones: Empowered for the whole fight.
  if (sharpen > 0) statuses.push({ id: 'empower', duration: 99, potency: sharpen });
  const passives = heroPassives(hero);
  const usesMalice = hero.classId === 'rogue';
  const usesPrep = hero.classId === 'archer';
  const usesStances = hero.classId === 'guardian';
  const usesZeal = hero.classId === 'cleric';
  // Ley Conduit, Void Conduit, Abyssal Heart, Shroud of the Hollow: a deeper resource pool and some of it filled up front.
  const reserve = manaReserve(hero);
  const mReserve = maliceReserve(hero);
  const zReserve = zealReserve(hero);
  const mageMana = hero.classId === 'mage' ? MAGE_BONUS_MAX_MANA : 0;
  const maxMana = usesMalice || usesPrep || usesStances || usesZeal ? 0 : Math.min(MANA_CEILING, MAX_MANA + mageMana + reserve.maxMana + passiveTotal(passives, 'maxMana'));
  const startMana = usesMalice || usesPrep || usesStances || usesZeal ? 0 : Math.min(maxMana, reserve.startMana + passiveTotal(passives, 'startMana'));
  const maxMalice = usesMalice ? Math.min(MALICE_CEILING, MAX_MALICE + mReserve.maxMalice + passiveTotal(passives, 'maxMana') + passiveTotal(passives, 'maxMalice')) : 0;
  const startMalice = usesMalice ? Math.min(maxMalice, mReserve.startMalice + passiveTotal(passives, 'startMana') + passiveTotal(passives, 'startMalice')) : 0;
  const maxZeal = usesZeal ? Math.min(ZEAL_CEILING, MAX_ZEAL + zReserve.maxZeal + passiveTotal(passives, 'maxMana') + passiveTotal(passives, 'maxZeal')) : 0;
  const startZeal = usesZeal ? Math.min(maxZeal, zReserve.startZeal + passiveTotal(passives, 'startMana') + passiveTotal(passives, 'startZeal')) : 0;
  const innateShield = usesStances ? GUARDIAN_START_SHIELD : 0;
  const maxPrep = usesPrep ? ARCHER_PREP : 0;
  const consumables = (hero.backpack ?? []).filter((it): it is ItemInstance => !!it && !!getItem(it.defId).consumableAbility);
  return {
    passives,
    ...(consumables.length > 0 ? { consumables: consumables.map((it) => ({ ...it })) } : {}),
    id: hero.id,
    team: 'hero',
    defId: hero.classId,
    name: hero.name,
    pos,
    hp: hero.hp,
    maxHp: hero.maxHp,
    shield: innateShield + passiveTotal(passives, 'startShield'),
    mp: stats.mobility,
    maxMp: stats.mobility,
    ap: cls.ap,
    maxAp: cls.ap,
    prep: maxPrep,
    maxPrep,
    ...(usesPrep ? { steady: true } : {}),
    ...(usesStances
      ? {
          stance: (passiveTotal(passives, 'bastionStart') > 0 ? 'bastion' : 'sentinel') as StanceId,
          pushesThisTurn: 0,
          freeMoves: 0,
          bastionExitBoost: false,
        }
      : {}),
    initiative: cls.initiative,
    mana: startMana,
    maxMana,
    malice: startMalice,
    maxMalice,
    zeal: startZeal,
    maxZeal,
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
  // Every real enemy (not objects like the phylactery) gets a flat bonus on top of room scaling.
  const bonus = def.attributes?.includes('object') ? 0 : ENEMY_BONUS_HP + (def.elite ? ELITE_BONUS_HP : 0);
  const baseHp = Math.round(def.maxHp * s.scaling.hp) + bonus;
  const maxHp = s.enemyHpMult && s.enemyHpMult !== 1 ? Math.max(1, Math.round(baseHp * s.enemyHpMult)) : baseHp;
  const maxAp = def.ap ?? 2;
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
    ap: maxAp,
    maxAp,
    initiative: def.initiative,
    mana: 0,
    maxMana: 0,
    attributes: [...(def.attributes ?? [])],
    facing: 4,
    canTurn: false,
    damageMult: (def.damageMult ?? 1) * s.scaling.dmg,
    stats: { ...ZERO_UNIT_STATS, ...(def.stats ?? {}) },
    block: { ...NO_BLOCK, ...(def.block ?? {}) },
    abilities: def.abilities.map((id) => ({ id, level: 1, cooldown: 0 })),
    statuses: [],
    alive: true,
    boss: !!def.boss,
    ...(def.elite ? { elite: true } : {}),
    stable: !!def.stable,
    ...(def.thorns ? { passives: [{ kind: 'thorns', amount: def.thorns }] } : {}),
    ...(def.immune ? { immune: [...def.immune] } : {}),
    ...(def.resist ? { resist: [...def.resist] } : {}),
    ...(def.weak ? { weak: [...def.weak] } : {}),
    ...(def.statusImmune ? { statusImmune: [...def.statusImmune] } : {}),
  };
}

// ------------------------------------------------------------------ core rules

function killUnit(ctx: Ctx, u: Unit): void {
  if (!u.alive) return;
  u.alive = false;
  u.hp = 0;
  u.shield = 0;
  u.statuses = [];
  if (u.defId === 'loot_carrier') {
    ctx.s.bonusTreasure = true;
    log(ctx, `${u.name} drops its stolen cache — bonus treasure secured!`, 'victory');
  }
  emit(ctx, { type: 'DEATH', unitId: u.id });
  log(ctx, `${u.name} ${hasAttr(u, 'object') ? 'shatters' : 'falls'}.`, 'death');
  const s = ctx.s;
  for (const other of s.units) {
    if (other.immuneSuppressedBy === u.id) other.immuneSuppressedBy = undefined;
  }
  for (const tg of (s.telegraphs ?? []).filter((t) => t.unitId === u.id)) endTelegraph(ctx, tg, 'caster');
  const obj = s.objective;
  if (obj && obj.unitId === u.id) {
    if (obj.status === 'active') {
      obj.status = s.turn <= obj.deadline ? 'done' : 'failed';
      if (obj.status === 'done') s.bonusTreasure = true;
      emit(ctx, { type: 'OBJECTIVE', objective: { ...obj } });
      log(ctx, obj.status === 'done' ? 'Objective complete: the phylactery is broken in time!' : 'The phylactery is broken — too late for the bonus.', 'victory');
    }
  }
  // Everything it raised (a necromancer's thralls, a phylactery's dead) crumbles with it.
  for (const t of s.units.filter((x) => x.alive && x.summonerId === u.id)) {
    log(ctx, `${t.name} crumbles to dust.`, 'enemy');
    killUnit(ctx, t);
  }
}

/** Give `u` up to `amount` mana (never past its max). Returns how much it actually gained. */
function gainMana(ctx: Ctx, u: Unit, amount: number): number {
  if (!u.alive || amount <= 0 || u.maxMana <= 0) return 0;
  const gain = Math.min(amount, u.maxMana - u.mana);
  if (gain <= 0) return 0;
  u.mana += gain;
  emit(ctx, { type: 'RESOURCE', unitId: u.id, mp: 0, ap: 0, mana: gain });
  return gain;
}

/** Give `u` up to `amount` Malice (never past its max). Returns how much it actually gained. */
function gainMalice(ctx: Ctx, u: Unit, amount: number): number {
  const max = u.maxMalice ?? 0;
  if (!u.alive || amount <= 0 || max <= 0) return 0;
  const cur = u.malice ?? 0;
  const gain = Math.min(amount, max - cur);
  if (gain <= 0) return 0;
  u.malice = cur + gain;
  emit(ctx, { type: 'RESOURCE', unitId: u.id, mp: 0, ap: 0, malice: gain });
  return gain;
}

/** Give `u` Prep (Archer resource; may temporarily exceed `maxPrep` during a turn). */
function gainPrep(ctx: Ctx, u: Unit, amount: number): number {
  if (!u.alive || amount <= 0 || (u.maxPrep ?? 0) <= 0) return 0;
  u.prep = (u.prep ?? 0) + amount;
  emit(ctx, { type: 'RESOURCE', unitId: u.id, mp: 0, ap: 0, prep: amount });
  return amount;
}

/** Give `u` up to `amount` Zeal (never past its max). Triggers Templar's Mail shield when Zeal increases. */
function gainZeal(ctx: Ctx, u: Unit, amount: number): number {
  const max = u.maxZeal ?? 0;
  if (!u.alive || amount <= 0 || max <= 0) return 0;
  const cur = u.zeal ?? 0;
  const gain = Math.min(amount, max - cur);
  if (gain <= 0) return 0;
  u.zeal = cur + gain;
  emit(ctx, { type: 'RESOURCE', unitId: u.id, mp: 0, ap: 0, zeal: gain });
  const shield = zealGainShield(u);
  if (shield > 0) shieldUnit(ctx, u, shield);
  return gain;
}

/** Give `u` its primary class resource (Malice for Rogue, Prep for Archer, Zeal for Cleric, Mana for Mana-based heroes). */
function gainEnergy(ctx: Ctx, u: Unit, amount: number): number {
  if ((u.maxMalice ?? 0) > 0) return gainMalice(ctx, u, amount);
  if ((u.maxPrep ?? 0) > 0) return gainPrep(ctx, u, amount);
  if ((u.maxZeal ?? 0) > 0) return gainZeal(ctx, u, amount);
  return gainMana(ctx, u, amount);
}

/** Item passives on a kill: mana/malice, MP and cooldown resets. */
function onKill(ctx: Ctx, killer: Unit): void {
  const mp = passiveTotal(killer.passives, 'mpOnKill');
  if (mp > 0) {
    killer.mp += mp;
    emit(ctx, { type: 'RESOURCE', unitId: killer.id, mp, ap: 0 });
  }
  for (const p of killer.passives ?? []) {
    if (p.kind !== 'resetOnKill') continue;
    const inst = killer.abilities.find((a) => a.id === p.abilityId);
    if (inst && inst.cooldown > 0) {
      inst.cooldown = 0;
      log(ctx, `${killer.name}'s ${getAbility(p.abilityId).name} is ready again.`, 'hero');
    }
  }
  gainEnergy(ctx, killer, passiveTotal(killer.passives, 'manaOnKill'));
  gainMalice(ctx, killer, ((killer.maxMalice ?? 0) > 0 ? ROGUE_KILL_MALICE : 0) + passiveTotal(killer.passives, 'maliceOnKill'));
  gainZeal(ctx, killer, passiveTotal(killer.passives, 'zealOnKill'));
}

/** Item & stance passives: whoever strikes the wearer in melee gets hurt back. */
function thorns(ctx: Ctx, source: Unit | null, target: Unit, kind: DamageSource): void {
  if (kind !== 'attack' || !source || !source.alive || source.id === target.id) return;
  const n = passiveTotal(target.passives, 'thorns') + fortifiedThorns(target);
  if (n <= 0 || hexDistance(source.pos, target.pos) !== 1) return;
  dealDamage(ctx, null, source, n, 'thorns');
}

function combo(ctx: Ctx, u: Unit, id: ComboId): void {
  emit(ctx, { type: 'COMBO', unitId: u.id, combo: id });
}

/** Passive technique: a landed backstab leaves the attacker Elusive (capped at MAX_ELUSIVE stacks). */
function grantElusive(ctx: Ctx, u: Unit): void {
  const fromAttr = hasAttr(u, 'shadow_cloak') ? 1 : 0;
  const stacks = Math.min(elusiveOnBackstab(u) + fromAttr, MAX_ELUSIVE - elusiveStacks(u));
  if (stacks <= 0 || !u.alive) return;
  applyStatus(ctx, u, { status: 'elusive', duration: 99, potency: stacks });
  log(ctx, `${u.name} slips into the shadows (Elusive).`, 'status');
}

/** Spend one Elusive stack: the attack that would have landed is dodged instead. */
function useElusive(target: Unit): void {
  const st = target.statuses.find((x) => x.id === 'elusive' && x.duration > 0);
  if (!st) return;
  st.potency -= 1;
  if (st.potency <= 0) target.statuses = target.statuses.filter((x) => x !== st);
}

/** A foe attack was aimed at `u`: each dodge-boosting status (Veil) covers one fewer attack. */
function useVeil(u: Unit): void {
  for (const st of u.statuses) if (getStatus(st.id).dodgeBonus && st.potency > 0) st.potency -= 1;
  u.statuses = u.statuses.filter((st) => !getStatus(st.id).dodgeBonus || st.potency > 0);
}

/** Item & ability passives on a landed backstab: Bleed on the target, resource for the first one each turn. */
function onBackstab(ctx: Ctx, source: Unit, target: Unit): void {
  for (const p of source.passives ?? []) {
    if (p.kind === 'backstabBleed' && target.alive) applyStatus(ctx, target, { status: 'bleed', duration: p.duration, potency: p.potency }, source.id);
  }
  for (const a of source.abilities) {
    const p = getAbility(a.id).passive;
    if (p?.kind === 'bleedOnBackstab' && target.alive) {
      applyStatus(ctx, target, { status: 'bleed', duration: p.duration, potency: levelScaled(p.potency, p.potencyPerLevel, a.level) }, source.id);
    }
  }
  const mana = passiveTotal(source.passives, 'backstabMana');
  const malice = passiveTotal(source.passives, 'backstabMalice');
  if (!source.backstabManaUsed && (mana > 0 || malice > 0)) {
    const gained = (mana > 0 ? gainEnergy(ctx, source, mana) : 0) + (malice > 0 ? gainMalice(ctx, source, malice) : 0);
    if (gained > 0) source.backstabManaUsed = true;
  }
}

/** Item passives on a landed critical hit: Bleed on the target, resource for the first one each turn. */
function onCrit(ctx: Ctx, source: Unit, target: Unit): void {
  for (const p of source.passives ?? []) {
    if (p.kind === 'critBleed' && target.alive) applyStatus(ctx, target, { status: 'bleed', duration: p.duration, potency: p.potency }, source.id);
  }
  const mana = passiveTotal(source.passives, 'critMana');
  if (mana > 0 && !source.critManaUsed && gainEnergy(ctx, source, mana) > 0) {
    source.critManaUsed = true;
  }
}

/** Shield from Hungering Dark: never raises the unit's Shield above the passive's cap. */
function hungerShield(ctx: Ctx, u: Unit, amount: number): void {
  const hunger = hungeringDark(u);
  if (!hunger) return;
  shieldUnit(ctx, u, Math.min(amount, hunger.cap - u.shield));
}

/** `area`: the hit comes from an area attack (Mist Form softens those). */
function dealDamage(
  ctx: Ctx,
  source: Unit | null,
  target: Unit,
  base: number,
  kind: DamageSource,
  type: DamageType = sourceDamageType(kind),
  area = false,
  critRate = 0,
  elements?: DamageElement[],
  melee = false,
): number {
  if (!target.alive) return 0;
  const crit = kind === 'attack' && !!source && critRate > 0 && (critRate >= 1 || (!ctx.assumeHit && random(ctx.s) < critRate));
  const amount = computeDamage(source, target, base, kind, type, area, crit, elements, melee);
  const shatter = kind === 'attack' && hasStatus(target, 'freeze') && amount > 0;
  const conduit =
    kind === 'attack' &&
    !!elements?.includes('lightning') &&
    (hasStatus(target, 'chill') || hasStatus(target, 'freeze')) &&
    amount > 0;
  const purgeBurn =
    kind === 'attack' && !!elements?.includes('holy') && amount > 0
      ? target.statuses.find((st) => st.id === 'burn' && st.duration > 0 && st.potency > 0)
      : undefined;
  const backstab = kind === 'attack' && !area && isBackstab(source, target);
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
    heavy: amount >= 8 || target.hp === 0 || crit,
    source: kind,
    backstab,
    crit,
    damageType: type,
    ...(elements?.length ? { elements } : {}),
    ...(isImmuneTo(target, type) ? { immune: true } : {}),
  });
  if (backstab) log(ctx, `${source?.name ?? 'Someone'} backstabs ${target.name}!`, 'damage');
  if (crit && source) {
    log(ctx, `${source.name} lands a critical hit on ${target.name}!`, 'damage');
    onCrit(ctx, source, target);
    if (hasAttr(target, 'one_eyed') && target.alive) {
      applyStatus(ctx, target, { status: 'root', duration: 1 }, source.id);
      log(ctx, `${target.name}'s eye is struck — it is Rooted!`, 'status');
    }
    if (source.alive && source.team !== target.team && !source.critApUsed) {
      for (const a of source.abilities) {
        const p = getAbility(a.id).passive;
        if (p?.kind === 'apOnCrit') {
          source.critApUsed = true;
          source.ap += p.ap;
          emit(ctx, { type: 'RESOURCE', unitId: source.id, mp: 0, ap: p.ap });
          log(ctx, `${source.name}'s ${getAbility(a.id).name} refunds ${p.ap} AP!`, 'hero');
          break;
        }
      }
    }
  }
  if (backstab && source) {
    grantElusive(ctx, source);
    onBackstab(ctx, source, target);
  }
  if (target.hp <= 0) {
    const deathPos = target.pos;
    killUnit(ctx, target);
    if (source && source.alive && source.team !== target.team) onKill(ctx, source);
    thorns(ctx, source, target, kind);
    if (conduit) triggerConduit(ctx, source, target, deathPos, amount);
    return amount;
  }
  thorns(ctx, source, target, kind);
  // Abyssal Heart: the first time each fight the wearer drops below half HP, the relic floods them with power.
  const heart = passiveTotal(target.passives, 'manaAtHalfHp');
  if (heart > 0 && !target.halfHpManaUsed && target.alive && target.hp * 2 < target.maxHp) {
    target.halfHpManaUsed = true;
    if (gainEnergy(ctx, target, heart) > 0) log(ctx, `${target.name}'s Abyssal Heart pulses with power.`, 'hero');
  }
  // Shatter: the blow breaks the ice (the bonus damage is in computeDamage).
  if (shatter) {
    target.statuses = target.statuses.filter((st) => st.id !== 'freeze');
    combo(ctx, target, 'shatter');
    log(ctx, `${comboName('shatter')}! ${target.name} is no longer frozen.`, 'damage');
  }
  // Conduit: lightning striking a Chilled/Frozen unit arcs 50% damage to adjacent foes.
  if (conduit) {
    triggerConduit(ctx, source, target, target.pos, amount);
  }
  // Purge: holy damage consumes Burn on the target to deal its remaining total damage immediately.
  if (purgeBurn && target.alive) {
    const burst = purgeBurn.potency * purgeBurn.duration;
    target.statuses = target.statuses.filter((st) => st.id !== 'burn');
    combo(ctx, target, 'purge');
    log(ctx, `${comboName('purge')}! ${target.name}'s flames burst for ${burst} holy damage!`, 'damage');
    dealDamage(ctx, source, target, burst, 'dot', 'magical', true);
    if (!target.alive) return amount + burst;
  }
  // Boss Bloodied phase shift: fires once when a boss first drops to <= 50% HP.
  if (target.boss && !target.bloodied && target.alive && !ctx.assumeHit && target.hp * 2 <= target.maxHp) {
    triggerBossBloodied(ctx, target);
  }
  // A winding-up boss that takes enough punishment loses its focus.
  for (const tg of (ctx.s.telegraphs ?? []).filter((t) => t.unitId === target.id)) {
    tg.breakHp -= amount;
    if (tg.breakHp <= 0) endTelegraph(ctx, tg, 'interrupted');
  }
  // Shade: magical hits strip its physical resistance until the start of the caster's next turn.
  if (kind === 'attack' && type !== 'physical' && amount > 0 && target.alive && source && target.immune?.includes('physical') && hasAttr(target, 'shadow_cloak')) {
    if (target.immuneSuppressedBy !== source.id) {
      target.immuneSuppressedBy = source.id;
      log(ctx, `${target.name}'s shadow veil is pierced — its physical resistance is stripped!`, 'status');
    }
  }
  // Spellbane Slayer: magical hits empower it.
  if (kind === 'attack' && type !== 'physical' && amount > 0 && target.alive && hasAttr(target, 'mage_purge')) {
    applyStatus(ctx, target, { status: 'empower', duration: 2, potency: 2 });
    log(ctx, `${target.name}'s Mage Purge feeds on the spell (+2 Empower)!`, 'enemy');
  }
  // Void Wisp: teleports to a nearby open hex when it survives an attack.
  if (kind === 'attack' && amount > 0 && target.alive && !ctx.assumeHit && hasAttr(target, 'phase_flicker')) {
    const candidates = hexesInRange(target.pos, 2).filter(
      (h) => !hexEquals(h, target.pos) && inBoard(ctx.s, h) && canStopAt(ctx.s, h, target.id),
    );
    const far = candidates.filter((h) => hexDistance(target.pos, h) === 2);
    const pool = far.length > 0 ? far : candidates;
    if (pool.length > 0) {
      const dest = pool[Math.floor(random(ctx.s) * pool.length)];
      const from = target.pos;
      target.pos = dest;
      emit(ctx, { type: 'TELEPORT', unitId: target.id, from, to: dest });
      log(ctx, `${target.name} flickers through the void!`, 'enemy');
    }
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

/** Conduit combo: lightning striking a Chilled/Frozen target arcs 50% damage to adjacent foes. */
function triggerConduit(ctx: Ctx, source: Unit | null, target: Unit, at: Hex, hitAmount: number): void {
  const arcDmg = Math.max(1, Math.round(hitAmount * CONDUIT_MULT));
  const foeTeam = source ? (source.team === 'hero' ? 'enemy' : 'hero') : target.team;
  const adjacentFoes = hexNeighbors(at)
    .map((h) => unitAt(ctx.s, h))
    .filter((u): u is Unit => !!u && u.alive && u.id !== target.id && u.team === foeTeam);
  combo(ctx, target, 'conduit');
  if (adjacentFoes.length === 0) {
    log(ctx, `${comboName('conduit')}! Lightning Crackles across the frost.`, 'damage');
    return;
  }
  emit(ctx, { type: 'AOE', center: at, hexes: adjacentFoes.map((u) => u.pos), vfx: 'lightning' });
  log(ctx, `${comboName('conduit')}! Lightning arcs from ${target.name} for ${arcDmg} damage!`, 'damage');
  for (const adj of adjacentFoes) {
    if (adj.alive) dealDamage(ctx, source, adj, arcDmg, 'explosion', 'magical', true, 0, ['lightning']);
  }
}

/** Storm Pylon: when struck by a lightning ability, pulses lightning damage in radius 1 and chains to nearby pylons. */
function dischargeStormPylon(ctx: Ctx, at: Hex, triggered: Set<string>): void {
  const key = hexKey(at);
  if (triggered.has(key) || !isStormPylon(ctx.s, at)) return;
  triggered.add(key);
  const ring = hexesInRange(at, STORM_PYLON_RADIUS).filter((h) => inBoard(ctx.s, h) && !hexEquals(h, at));
  emit(ctx, { type: 'AOE', center: at, hexes: [at, ...ring], vfx: 'lightning' });
  log(ctx, 'A Storm Pylon discharges a surge of lightning!', 'hazard');
  for (const h of ring) {
    const u = unitAt(ctx.s, h);
    if (u && u.alive) {
      dealDamage(ctx, null, u, STORM_PYLON_DAMAGE, 'explosion', 'magical', true, 0, ['lightning']);
    }
  }
  for (const h of ring) {
    if (isStormPylon(ctx.s, h)) dischargeStormPylon(ctx, h, triggered);
  }
}

/** Tip a Toppleable Brazier away from `origin`, clearing its tile and spilling burning coals forward. */
function toppleBrazier(ctx: Ctx, at: Hex, origin: Hex): void {
  const tile = tileAt(ctx.s, at);
  if (!tile || tile.terrain !== 'brazier') return;
  const spill = brazierSpillHexes(ctx.s, at, origin);
  tile.terrain = 'floor';
  delete tile.tempTerrain;
  emit(ctx, { type: 'TERRAIN', at, terrain: 'floor' });
  emit(ctx, { type: 'AOE', center: at, hexes: [at, ...spill], vfx: 'fire' });
  log(ctx, 'A brazier topples, spilling burning coals!', 'hazard');
  for (const h of spill) {
    const t = tileAt(ctx.s, h);
    const wasFloor = t?.terrain === 'floor';
    const wasBarrel = t?.terrain === 'barrel';
    if (wasFloor && t) {
      t.terrain = 'lava';
      t.tempTerrain = { revertTo: 'floor', turnsLeft: BRAZIER_LAVA_ROUNDS };
      emit(ctx, { type: 'TERRAIN', at: h, terrain: 'lava' });
    }
    const u = unitAt(ctx.s, h);
    if (u && u.alive) {
      dealDamage(ctx, null, u, BRAZIER_DAMAGE, 'explosion', 'magical', true, 0, ['fire']);
      if (u.alive) applyStatus(ctx, u, BRAZIER_BURN);
    }
    if (wasBarrel) igniteBarrel(ctx, h);
  }
}

/** One-time 50% HP phase shift for bosses. */
function triggerBossBloodied(ctx: Ctx, boss: Unit): void {
  boss.bloodied = true;
  // Bloodied surge shakes off weakening and chilling hexes.
  boss.statuses = boss.statuses.filter((st) => st.id !== 'weaken' && st.id !== 'chill');
  const s = ctx.s;
  const openFloorNear = (minDist: number, maxDist: number): Hex[] =>
    Object.values(s.tiles)
      .map((t) => t.hex)
      .filter((h) => {
        const d = hexDistance(boss.pos, h);
        return d >= minDist && d <= maxDist && tileAt(s, h)?.terrain === 'floor' && !unitAt(s, h) && !trapAt(s, h);
      })
      .sort((a, b) => hexDistance(boss.pos, a) - hexDistance(boss.pos, b));

  switch (boss.defId) {
    case 'colossus': {
      const pillars = Object.values(s.tiles)
        .filter((t) => t.terrain === 'pillar')
        .sort((a, b) => hexDistance(boss.pos, a.hex) - hexDistance(boss.pos, b.hex))
        .slice(0, 2);
      for (const p of pillars) {
        p.terrain = 'lava';
        emit(ctx, { type: 'TERRAIN', at: p.hex, terrain: 'lava' });
      }
      for (const h of livingUnits(s, 'hero').filter((u) => hexDistance(boss.pos, u.pos) <= 1)) {
        dealDamage(ctx, boss, h, 12, 'attack', 'physical', true);
        if (h.alive) pushUnit(ctx, boss, h, boss.pos, 1, false);
      }
      shieldUnit(ctx, boss, 28);
      applyStatus(ctx, boss, { status: 'empower', duration: 3, potency: 4 }, boss.id);
      emit(ctx, { type: 'AOE', center: boss.pos, hexes: hexesInRange(boss.pos, 1).filter((h) => inBoard(s, h)), vfx: 'smash' });
      log(ctx, `${boss.name} roars at half health — pillars shatter into magma, nearby foes are thrown back, and its core surges (+28 Shield, +4 Empower)!`, 'enemy');
      break;
    }
    case 'crypt_weaver': {
      const nearHeroes = livingUnits(s, 'hero').filter((h) => hexDistance(boss.pos, h.pos) <= 2);
      for (const h of nearHeroes) applyStatus(ctx, h, { status: 'root', duration: 1 }, boss.id);
      placeSummons(ctx, boss, 'blight_hound', boss.pos, 2);
      shieldUnit(ctx, boss, 26);
      applyStatus(ctx, boss, { status: 'haste', duration: 2, potency: 2 }, boss.id);
      emit(ctx, { type: 'AOE', center: boss.pos, hexes: hexesInRange(boss.pos, 2).filter((h) => inBoard(s, h)), vfx: 'frost' });
      log(ctx, `${boss.name} shrieks in frenzy — ossified webs snare nearby foes and ravenous hounds surge forth!`, 'enemy');
      break;
    }
    case 'ashen_hierophant': {
      const candidates = openFloorNear(2, 4);
      for (const h of candidates.slice(0, 2)) {
        const t = tileAt(s, h);
        if (t) {
          t.terrain = 'lava';
          emit(ctx, { type: 'TERRAIN', at: h, terrain: 'lava' });
        }
      }
      for (const h of candidates.slice(2, 4)) {
        const t = tileAt(s, h);
        if (t) {
          t.terrain = 'barrel';
          emit(ctx, { type: 'TERRAIN', at: h, terrain: 'barrel' });
        }
      }
      for (const h of livingUnits(s, 'hero').filter((u) => hexDistance(boss.pos, u.pos) <= 2)) {
        applyStatus(ctx, h, { status: 'burn', duration: 2, potency: 3 }, boss.id);
      }
      shieldUnit(ctx, boss, 28);
      applyStatus(ctx, boss, { status: 'empower', duration: 2, potency: 2 }, boss.id);
      emit(ctx, { type: 'AOE', center: boss.pos, hexes: hexesInRange(boss.pos, 2).filter((h) => inBoard(s, h)), vfx: 'fire' });
      log(ctx, `${boss.name}'s censer overflows — the sanctum cracks into lava, volatile barrels erupt, and nearby foes catch fire (+28 Shield, +2 Empower)!`, 'enemy');
      break;
    }
    case 'lich': {
      if (s.edges) {
        const wallKeys = Object.keys(s.edges).filter((k) => s.edges![k] === 'wall');
        for (let i = 0; i < wallKeys.length; i += 2) s.edges[wallKeys[i]] = 'chasm';
      }
      placeSummons(ctx, boss, 'essence_devourer', boss.pos, 2);
      shieldUnit(ctx, boss, 70);
      applyStatus(ctx, boss, { status: 'empower', duration: 3, potency: 5 }, boss.id);
      emit(ctx, { type: 'AOE', center: boss.pos, hexes: hexesInRange(boss.pos, 2).filter((h) => inBoard(s, h)), vfx: 'void' });
      log(ctx, `${boss.name} shatters the sanctum walls into open chasm and calls Essence Devourers (+70 Shield, +5 Empower)!`, 'enemy');
      break;
    }
    case 'drowned_leviathan': {
      for (const h of openFloorNear(2, 4).slice(0, 3)) {
        const t = tileAt(s, h);
        if (t) {
          t.terrain = 'rubble';
          emit(ctx, { type: 'TERRAIN', at: h, terrain: 'rubble' });
        }
      }
      for (const h of livingUnits(s, 'hero').filter((u) => hexDistance(boss.pos, u.pos) <= 2)) {
        applyStatus(ctx, h, { status: 'chill', duration: 2, potency: 2 }, boss.id);
      }
      placeSummons(ctx, boss, 'drowned_templar', boss.pos, 1);
      shieldUnit(ctx, boss, 38);
      applyStatus(ctx, boss, { status: 'empower', duration: 3, potency: 3 }, boss.id);
      emit(ctx, { type: 'AOE', center: boss.pos, hexes: hexesInRange(boss.pos, 2).filter((h) => inBoard(s, h)), vfx: 'frost' });
      log(ctx, `${boss.name} surges from the flooded abyss — freezing surf batters the floor and a Drowned Templar rises (+38 Shield)!`, 'enemy');
      break;
    }
    case 'architect_of_ruin': {
      const candidates = openFloorNear(2, 4);
      for (const h of candidates.slice(0, 2)) {
        const t = tileAt(s, h);
        if (t) {
          t.terrain = 'storm_pylon';
          emit(ctx, { type: 'TERRAIN', at: h, terrain: 'storm_pylon' });
        }
      }
      for (const h of candidates.slice(2, 4)) {
        const t = tileAt(s, h);
        if (t) {
          t.terrain = 'ley_conduit';
          emit(ctx, { type: 'TERRAIN', at: h, terrain: 'ley_conduit' });
        }
      }
      shieldUnit(ctx, boss, 75);
      applyStatus(ctx, boss, { status: 'empower', duration: 3, potency: 5 }, boss.id);
      emit(ctx, { type: 'AOE', center: boss.pos, hexes: hexesInRange(boss.pos, 2).filter((h) => inBoard(s, h)), vfx: 'arcane' });
      log(ctx, `${boss.name} reconfigures the sanctum — Storm Pylons and Ley Conduits erupt from the stone (+75 Shield, +5 Empower)!`, 'enemy');
      break;
    }
    case 'abyssal_maw': {
      for (const h of openFloorNear(2, 4).slice(0, 2)) {
        const t = tileAt(s, h);
        if (t) {
          t.terrain = 'pit';
          emit(ctx, { type: 'TERRAIN', at: h, terrain: 'pit' });
        }
      }
      placeSummons(ctx, boss, 'essence_devourer', boss.pos, 2);
      shieldUnit(ctx, boss, 65);
      applyStatus(ctx, boss, { status: 'haste', duration: 2, potency: 2 }, boss.id);
      emit(ctx, { type: 'AOE', center: boss.pos, hexes: hexesInRange(boss.pos, 2).filter((h) => inBoard(s, h)), vfx: 'void' });
      log(ctx, `${boss.name} splits the abyss wide — bottomless pits yawn open and Essence Devourers swarm forth (+65 Shield, +2 Haste)!`, 'enemy');
      break;
    }
    case 'bone_monarch': {
      for (const h of livingUnits(s, 'hero').filter((u) => hexDistance(boss.pos, u.pos) === 1)) {
        pushUnit(ctx, boss, h, boss.pos, 1, false);
      }
      placeSummons(ctx, boss, 'shieldbearer', boss.pos, 1);
      shieldUnit(ctx, boss, 36);
      applyStatus(ctx, boss, { status: 'empower', duration: 3, potency: 3 }, boss.id);
      emit(ctx, { type: 'AOE', center: boss.pos, hexes: hexesInRange(boss.pos, 1).filter((h) => inBoard(s, h)), vfx: 'smash' });
      log(ctx, `${boss.name} raises the Royal Banner — honor guards march forth (+36 Shield, +3 Empower)!`, 'enemy');
      break;
    }
    case 'fallen_seraph': {
      for (const h of openFloorNear(2, 3).slice(0, 2)) {
        const t = tileAt(s, h);
        if (t) {
          t.terrain = 'lava';
          emit(ctx, { type: 'TERRAIN', at: h, terrain: 'lava' });
        }
      }
      for (const h of livingUnits(s, 'hero').filter((u) => hexDistance(boss.pos, u.pos) <= 2)) {
        applyStatus(ctx, h, { status: 'vulnerable', duration: 2 }, boss.id);
      }
      shieldUnit(ctx, boss, 32);
      applyStatus(ctx, boss, { status: 'elusive', duration: 2, potency: 2 }, boss.id);
      emit(ctx, { type: 'AOE', center: boss.pos, hexes: hexesInRange(boss.pos, 2).filter((h) => inBoard(s, h)), vfx: 'fire' });
      log(ctx, `${boss.name} unfurls six eclipse wings — shadow and hellfire sweep the sanctum (+2 Elusive, +32 Shield)!`, 'enemy');
      break;
    }
    default: {
      shieldUnit(ctx, boss, 12);
      applyStatus(ctx, boss, { status: 'empower', duration: 2, potency: 2 }, boss.id);
      log(ctx, `${boss.name} enters a bloodied rage!`, 'enemy');
      break;
    }
  }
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

/** Returns the HP actually restored (healing past max HP is lost). */
function healUnit(ctx: Ctx, u: Unit, amount: number): number {
  if (!u.alive) return 0;
  const actual = Math.min(amount, u.maxHp - u.hp);
  if (actual <= 0) return 0;
  u.hp += actual;
  emit(ctx, { type: 'HEAL', unitId: u.id, amount: actual, hp: u.hp });
  return actual;
}

function shieldUnit(ctx: Ctx, u: Unit, amount: number): void {
  if (!u.alive || amount <= 0) return;
  const actual = u.stance === 'vanguard' ? Math.floor(amount / 2) : amount;
  if (actual <= 0) return;
  u.shield += actual;
  emit(ctx, { type: 'SHIELD', unitId: u.id, amount: actual, shield: u.shield });
}

function enterStance(ctx: Ctx, u: Unit, next: StanceId): void {
  if (!u.alive) return;
  const prev = u.stance ?? 'sentinel';
  if (u.stance === next) return;
  u.stance = next;
  emit(ctx, { type: 'STANCE', unitId: u.id, from: prev, to: next });
  log(ctx, `${u.name} shifts into ${getStance(next).name} stance.`, 'hero');
  if (prev === 'bastion' && !u.reacting) {
    u.bastionExitBoost = true;
    const pct = Math.round((BASTION_EXIT_DAMAGE_MULT - 1) * 100);
    log(ctx, `${u.name} leaves Bastion (+${pct}% attack damage, +${BASTION_EXIT_PUSH_BONUS} push/pull this turn)!`, 'hero');
  } else if (prev === 'sentinel' && !u.reacting) {
    u.freeMoves = (u.freeMoves ?? 0) + SENTINEL_EXIT_FREE_MOVES;
    u.mp += SENTINEL_EXIT_MP;
    emit(ctx, { type: 'RESOURCE', unitId: u.id, mp: SENTINEL_EXIT_MP, ap: 0 });
    log(ctx, `${u.name} leaves Sentinel (+${SENTINEL_EXIT_FREE_MOVES} free move, +${SENTINEL_EXIT_MP} MP)!`, 'hero');
  } else if (prev === 'vanguard') {
    healUnit(ctx, u, VANGUARD_EXIT_HEAL);
    for (const foe of livingUnits(ctx.s, u.team === 'hero' ? 'enemy' : 'hero')) {
      if (hexDistance(u.pos, foe.pos) === 1) {
        applyStatus(ctx, foe, { status: 'taunt', duration: VANGUARD_EXIT_TAUNT_DURATION, potency: 0 }, u.id);
      }
    }
    log(ctx, `${u.name} leaves Vanguard (+${VANGUARD_EXIT_HEAL} HP, Taunt adjacent)!`, 'hero');
  }
  const flow = stanceFlowStats(u);
  const shiftShield = flow.shieldOnShift + passiveTotal(u.passives, 'stanceShiftShield');
  if (shiftShield > 0) shieldUnit(ctx, u, shiftShield);
  const shiftMp = passiveTotal(u.passives, 'mpOnStanceShift');
  if (shiftMp > 0) {
    u.mp += shiftMp;
    emit(ctx, { type: 'RESOURCE', unitId: u.id, mp: shiftMp, ap: 0 });
  }
  if (prev === 'bastion' && flow.healOnExitBastion > 0) healUnit(ctx, u, flow.healOnExitBastion);
}

/** Extra push/pull hexes from active stance (Vanguard pushes only) and Bastion exit boost (both push and pull). */
function stancePushBonus(caster: Unit, pull: boolean): number {
  return (!pull && caster.stance === 'vanguard' ? VANGUARD_PUSH_BONUS : 0) + (caster.bastionExitBoost ? BASTION_EXIT_PUSH_BONUS : 0);
}

function applyStatus(ctx: Ctx, u: Unit, app: StatusApplication, sourceId?: string): void {
  if (!u.alive) return;
  if (
    u.statusImmune?.includes(app.status) ||
    (hasAttr(u, 'skeleton') && app.status === 'bleed') ||
    (hasAttr(u, 'object') && ['bleed', 'burn', 'freeze', 'stun', 'root', 'taunt'].includes(app.status))
  ) {
    emit(ctx, { type: 'SKIP', unitId: u.id, reason: 'Immune' });
    return;
  }
  // Bosses and Elites never lose turns or movement to hard CC; Freeze downgrades to Chill, and Taunt caps at 1 turn with 1-turn immunity afterward.
  if (u.boss || u.elite) {
    if (app.status === 'freeze' && !u.statusImmune?.includes('chill')) {
      app = { status: 'chill', duration: app.duration, potency: 1 };
    } else if (getStatus(app.status).preventsAction || getStatus(app.status).preventsMove) {
      emit(ctx, { type: 'SKIP', unitId: u.id, reason: 'Immune' });
      return;
    } else if (app.status === 'taunt') {
      if ((u.tauntImmuneTurns ?? 0) > 0 || hasStatus(u, 'taunt')) {
        emit(ctx, { type: 'SKIP', unitId: u.id, reason: 'Immune' });
        return;
      }
      app = { ...app, duration: 1 };
    }
  }
  const def = getStatus(app.status);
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
  const source = sourceId ? getUnit(ctx.s, sourceId) : undefined;
  const isFoeSource = !!(source && areFoes(source.team, u.team));
  const extraDuration =
    isFoeSource && (app.status === 'weaken' || app.status === 'vulnerable' || app.status === 'root')
      ? passiveTotal(source.passives, 'debuffDurationBonus')
      : 0;
  const duration = app.duration + extraDuration;
  const existing = u.statuses.find((s) => s.id === app.status);
  if (existing) {
    existing.potency = def.stacking === 'intensify' ? existing.potency + potency : Math.max(existing.potency, potency);
    if (def.elusive) existing.potency = Math.min(MAX_ELUSIVE, existing.potency);
    existing.duration = Math.max(existing.duration, duration);
    if (sourceId) existing.sourceId = sourceId;
  } else {
    u.statuses.push({ id: app.status, duration, potency, sourceId });
  }
  const final = u.statuses.find((s) => s.id === app.status);
  emit(ctx, {
    type: 'STATUS',
    unitId: u.id,
    status: app.status,
    duration: final?.duration ?? duration,
    potency: final?.potency ?? potency,
  });
  // Hexbinder item passives & Shatterpoint on hard CC (Freeze, Stun, Root).
  if ((def.preventsAction || def.preventsMove) && isFoeSource && source) {
    const ccMana = passiveTotal(source.passives, 'manaOnCc');
    if (ccMana > 0) gainEnergy(ctx, source, ccMana);
    const ccZeal = passiveTotal(source.passives, 'zealOnCc');
    if (ccZeal > 0) gainZeal(ctx, source, ccZeal);
    const vulnDur = vulnerableOnCcDuration(source);
    if (vulnDur > 0) applyStatus(ctx, u, { status: 'vulnerable', duration: vulnDur }, sourceId);
  }
  // Living Bastion / Oathkeeper Amulet: Taunting a foe grants Shield; gaining Guard heals HP.
  if (app.status === 'taunt' && isFoeSource && source) {
    const aura = wardenAuraStats(source);
    const tauntShield = aura.shieldOnTaunt + passiveTotal(source.passives, 'shieldOnTaunt');
    if (tauntShield > 0) shieldUnit(ctx, source, tauntShield);
  }
  if (app.status === 'guard' && u.alive) {
    const aura = wardenAuraStats(u);
    if (aura.healOnGuard > 0) healUnit(ctx, u, aura.healOnGuard);
  }
}

/** Hazards and traps on entering a hex. Returns true if movement should stop. */
function enterTile(ctx: Ctx, u: Unit, h: Hex): boolean {
  const s = ctx.s;
  if (s.vault) pickUpVaultLoot(ctx, u, h);
  // Flyers glide over lava, pits and traps untouched.
  if (hasAttr(u, 'flying')) return false;
  if (isPit(s, h) && !hasAttr(u, 'big')) {
    emit(ctx, { type: 'SKIP', unitId: u.id, reason: 'Into the pit!' });
    log(ctx, `${u.name} plunges into a bottomless pit!`, 'hazard');
    killUnit(ctx, u);
    return true;
  }
  if (isLava(s, h)) {
    dealDamage(ctx, null, u, LAVA_DAMAGE, 'hazard', 'magical');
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
    if (trap.radius) {
      const hexes = hexesInRange(h, trap.radius).filter((x) => inBoard(s, x));
      emit(ctx, { type: 'AOE', center: h, hexes, vfx: 'smash' });
      for (const x of hexes) {
        const other = unitAt(s, x);
        if (!other || !other.alive || other.team === trap.team) continue;
        dealDamage(ctx, null, other, trap.damage, 'trap');
        if (other.alive && trap.status) applyStatus(ctx, other, trap.status);
      }
    } else {
      dealDamage(ctx, null, u, trap.damage, 'trap');
      if (u.alive && trap.status) applyStatus(ctx, u, trap.status);
    }
    return true;
  }
  if (!u.alive) return true;
  if (u.team === 'hero' && isExitHex(s, h) && !isEscaped(s, u.id) && s.vault) {
    s.vault.escapedIds.push(u.id);
    emit(ctx, { type: 'ESCAPE', unitId: u.id, at: h });
    log(ctx, `${u.name} reaches the exit and escapes the vault!`, 'victory');
    return true;
  }
  return false;
}

function onFoePushed(ctx: Ctx, source: Unit, target: Unit): void {
  if (!areFoes(source.team, target.team)) return;
  source.pushesThisTurn = (source.pushesThisTurn ?? 0) + 1;
  if (source.defId === 'guardian' && source.alive) shieldUnit(ctx, source, GUARDIAN_PUSH_SHIELD);
  const pushDmg = damageOnPushBonus(source);
  if (pushDmg > 0 && target.alive) dealDamage(ctx, source, target, pushDmg, 'bump', 'physical');
  if (target.alive) {
    for (const p of source.passives ?? []) {
      if (p.kind === 'vulnerableOnPush' && target.alive) {
        applyStatus(ctx, target, { status: 'vulnerable', duration: p.duration }, source.id);
      }
    }
  }
}

function isRooted(u: Unit): boolean {
  return u.alive && u.statuses.some((st) => st.id === 'root');
}

/** A Rooted unit forced off its hex takes UPROOT_DAMAGE (it stays Rooted where it lands). */
function uproot(ctx: Ctx, u: Unit): void {
  combo(ctx, u, 'uproot');
  log(ctx, `${comboName('uproot')}! ${u.name} is torn from its roots.`, 'damage');
  dealDamage(ctx, null, u, UPROOT_DAMAGE, 'bump');
}

function pushUnit(ctx: Ctx, source: Unit, target: Unit, origin: Hex, distance: number, pull: boolean): void {
  const s = ctx.s;
  if (!target.alive || hexEquals(origin, target.pos)) return;
  if (target.stable) {
    emit(ctx, { type: 'SKIP', unitId: target.id, reason: 'Stable' });
    return;
  }
  if (hasAttr(target, 'heavy') && distance < 2) {
    emit(ctx, { type: 'SKIP', unitId: target.id, reason: 'Heavy' });
    return;
  }
  const away = directionBetween(origin, target.pos);
  const dir = pull ? (away + 3) % 6 : away;
  const steps = pull ? Math.min(distance, hexDistance(target.pos, origin)) : distance;
  // Big units are too large to topple into a pit: its edge stops them like a wall (so does a tutorial noFall unit).
  const big = hasAttr(target, 'big') || !!target.noFall;
  const { path, blockedBy } = pushPath(
    target.pos,
    dir,
    steps,
    (h) => (!inBoard(s, h) && !isChasmFor(s, h, target)) || isObstacle(s, h) || !!unitAt(s, h) || (big && isPit(s, h)),
  );

  // Rooted units are torn free by forced movement (checked before the push, which may kill or drop it).
  const rooted = path.length > 0 && isRooted(target);
  for (const [i, step] of path.entries()) {
    const from = target.pos;
    target.pos = step;
    emit(ctx, { type: 'PUSH', unitId: target.id, from, to: step });
    if (i === 0 && rooted) uproot(ctx, target);
    if (!target.alive) {
      onFoePushed(ctx, source, target);
      return;
    }
    // Shoved off the edge of the board into the chasm.
    if (!inBoard(s, step)) {
      emit(ctx, { type: 'SKIP', unitId: target.id, reason: 'Into the abyss!' });
      log(ctx, `${target.name} is hurled over the edge into the chasm!`, 'hazard');
      killUnit(ctx, target);
      onFoePushed(ctx, source, target);
      return;
    }
    checkTelegraphMoved(ctx, target);
    if (enterTile(ctx, target, step)) {
      onFoePushed(ctx, source, target);
      return;
    }
  }
  const occupant = blockedBy ? unitAt(s, blockedBy) : undefined;
  const selfPullStop = pull && occupant?.id === source.id;
  if (path.length > 0 || (!!blockedBy && !selfPullStop)) onFoePushed(ctx, source, target);
  if (!blockedBy || selfPullStop) return;
  const bumpDmg = bumpDamageForRoom(s.room) + bumpDamageBonus(source);
  emit(ctx, { type: 'BUMP', unitId: target.id, at: blockedBy });
  dealDamage(ctx, null, target, bumpDmg, 'bump');
  // Rupture: slamming a bleeding unit tears its wounds open.
  const bleed = target.alive ? target.statuses.find((st) => st.id === 'bleed' && st.potency > 0) : undefined;
  if (bleed) {
    combo(ctx, target, 'rupture');
    log(ctx, `${comboName('rupture')}! ${target.name}'s wounds tear open.`, 'damage');
    dealDamage(ctx, null, target, bleed.potency, 'bump');
  }
  if (occupant) dealDamage(ctx, null, occupant, bumpDmg, 'bump');
  if (isBrazier(s, blockedBy)) toppleBrazier(ctx, blockedBy, target.pos);
}

/** Push or pull an oil barrel along a line; lava ignites it, pits/chasms swallow it, and unit collisions deal bump damage. */
function pushBarrel(ctx: Ctx, source: Unit, barrelHex: Hex, origin: Hex, distance: number, pull: boolean): Hex | null {
  const s = ctx.s;
  if (!isBarrel(s, barrelHex) || hexEquals(origin, barrelHex)) return null;
  const away = directionBetween(origin, barrelHex);
  const dir = pull ? (away + 3) % 6 : away;
  const steps = pull ? Math.min(distance, hexDistance(barrelHex, origin)) : distance;
  const { path, blockedBy } = pushPath(
    barrelHex,
    dir,
    steps,
    (h) => (!inBoard(s, h) && edgeAt(s, h) !== 'chasm') || isObstacle(s, h) || !!unitAt(s, h),
  );
  let cur = barrelHex;
  for (const step of path) {
    const fromTile = tileAt(s, cur);
    if (fromTile && fromTile.terrain === 'barrel') {
      fromTile.terrain = 'floor';
      emit(ctx, { type: 'TERRAIN', at: cur, terrain: 'floor' });
    }
    emit(ctx, { type: 'BARREL_PUSH', from: cur, to: step });
    if (!inBoard(s, step)) {
      log(ctx, 'An oil barrel plunges into the chasm!', 'hazard');
      return null;
    }
    const destTile = tileAt(s, step);
    if (!destTile) return null;
    if (destTile.terrain === 'pit') {
      log(ctx, 'An oil barrel plunges into a pit!', 'hazard');
      return null;
    }
    if (destTile.terrain === 'lava') {
      log(ctx, 'An oil barrel rolls into the lava and explodes!', 'hazard');
      explode(ctx, step, BARREL_DAMAGE);
      return null;
    }
    destTile.terrain = 'barrel';
    emit(ctx, { type: 'TERRAIN', at: step, terrain: 'barrel' });
    cur = step;
  }
  if (blockedBy) {
    const occupant = unitAt(s, blockedBy);
    const selfPullStop = pull && occupant?.id === source.id;
    if (!selfPullStop) {
      emit(ctx, { type: 'BARREL_BUMP', at: cur });
      if (occupant) {
        const bumpDmg = bumpDamageForRoom(s.room) + bumpDamageBonus(source);
        emit(ctx, { type: 'BUMP', unitId: occupant.id, at: blockedBy });
        dealDamage(ctx, null, occupant, bumpDmg, 'bump');
      } else if (isBrazier(s, blockedBy)) {
        toppleBrazier(ctx, blockedBy, cur);
      }
    }
  }
  return cur;
}

function tickStartOfTurn(ctx: Ctx, u: Unit): void {
  // A shield from items (startShield) or Guardian innate holds through the first round;
  // Aegis of Eternity retains a share of Shield into subsequent turns.
  if (!(ctx.s.turn <= 1 && (u.defId === 'guardian' || passiveTotal(u.passives, 'startShield') > 0))) {
    const retainPct = Math.min(1, passiveTotal(u.passives, 'retainShieldPct'));
    u.shield = retainPct > 0 ? Math.floor(u.shield * retainPct) : 0;
  }
  for (const inst of [...u.statuses]) {
    if (!u.alive) return;
    const def = getStatus(inst.id);
    if (def.damagePerTurn && inst.potency > 0) dealDamage(ctx, null, u, inst.potency, 'dot', sourceDamageType('dot', inst.id));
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

function applyVaultFeature(ctx: Ctx, caster: Unit, def: AbilityDef, feat: VaultFeature): void {
  const s = ctx.s;
  if (!s.vault || feat.state !== 'active') return;
  if (!abilityInteractsFeature(def, feat.kind)) return;
  const info = VAULT_FEATURE_INFO[feat.kind];

  if (abilityMatchesFeature(caster, def, feat.kind)) {
    feat.state = 'claimed';
    emit(ctx, { type: 'VAULT_FEATURE', featureId: feat.id, pos: feat.pos, outcome: 'claimed', unitId: caster.id, item: feat.item });
    log(ctx, `${caster.name} opens the ${info.name} cleanly.`, 'victory');
    raiseVaultChest(ctx, feat, false);
    return;
  }

  // Attack fallback: forces it open at the cost of recoil damage + a curse for the next fight.
  feat.state = 'smashed';
  emit(ctx, { type: 'VAULT_FEATURE', featureId: feat.id, pos: feat.pos, outcome: 'smashed', unitId: caster.id, item: feat.item });
  log(ctx, `${caster.name} smashes open the ${info.name}, suffering a curse!`, 'hazard');
  s.vault.curses[caster.id] = [...(s.vault.curses[caster.id] ?? []), ...VAULT_CURSE];
  dealDamage(ctx, null, caster, VAULT_SMASH_DAMAGE, 'hazard', 'magical');
  raiseVaultChest(ctx, feat, true);
}

/** A solved trigger leaves a chest behind; a hero must walk onto it to take the item. */
function raiseVaultChest(ctx: Ctx, feat: VaultFeature, smashed: boolean): void {
  const s = ctx.s;
  const v = s.vault;
  if (!v) return;
  const pos = chestSpotFor(s, feat);
  if (!pos) {
    log(ctx, `The ${getItem(feat.item.defId).name} tumbles into the dark — nowhere for a chest to land.`, 'hazard');
    return;
  }
  const chest = { id: `chest-${feat.id}`, featureId: feat.id, pos, item: feat.item, smashed };
  v.chests.push(chest);
  emit(ctx, { type: 'VAULT_CHEST', chest });
  log(ctx, `A treasure chest appears! Walk a hero onto it to take the ${getItem(feat.item.defId).name}.`, 'victory');
}

/** A hero stepping onto a chest or gold pile picks it up. */
function pickUpVaultLoot(ctx: Ctx, u: Unit, h: Hex): void {
  const v = ctx.s.vault;
  if (!v || u.team !== 'hero' || !u.alive) return;
  const chest = v.chests.find((c) => hexEquals(c.pos, h));
  if (chest) {
    v.chests = v.chests.filter((c) => c.id !== chest.id);
    v.collected.push({ heroId: u.id, item: chest.item, smashed: chest.smashed });
    emit(ctx, { type: 'VAULT_PICKUP', lootId: chest.id, pos: h, unitId: u.id, item: chest.item });
    log(ctx, `${u.name} loots ${getItem(chest.item.defId).name} from the chest.`, 'victory');
  }
  const coin = v.coins.find((c) => hexEquals(c.pos, h));
  if (coin) {
    v.coins = v.coins.filter((c) => c.id !== coin.id);
    v.gold += coin.gold;
    emit(ctx, { type: 'VAULT_PICKUP', lootId: coin.id, pos: h, unitId: u.id, gold: coin.gold });
    log(ctx, `${u.name} scoops up ${coin.gold} gold.`, 'victory');
  }
}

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

/** `manaSpent` / `maliceSpent` / `zealSpent`: resource spent on the cast (Cataclysm / Eclipse / Smite / Dawn's Judgement grow with it). */
function applyUnitEffect(ctx: Ctx, caster: Unit, def: AbilityDef, level: number, effect: Effect, u: Unit, center: Hex, manaSpent = 0, maliceSpent = 0, zealSpent = 0): void {
  switch (effect.type) {
    case 'damage': {
      const foe = u.team !== caster.team;
      const type = abilityDamageType(def, caster);
      // Checked before the blow lands, in case it kills or changes the target.
      const manaGain = effect.manaOnHit && foe && (!effect.manaOnHit.ifStatus || hasStatus(u, effect.manaOnHit.ifStatus)) ? effect.manaOnHit.amount : 0;
      const maliceGain = effect.maliceOnHit && foe && (!effect.maliceOnHit.ifStatus || hasStatus(u, effect.maliceOnHit.ifStatus)) ? effect.maliceOnHit.amount : 0;
      const zealGain =
        effect.zealOnHit &&
        foe &&
        (!effect.zealOnHit.ifStatus || hasStatus(u, effect.zealOnHit.ifStatus)) &&
        (!effect.zealOnHit.ifNoZealSpent || zealSpent === 0)
          ? effect.zealOnHit.amount
          : 0;
      const smiteBonus = def.id === 'c_smite' || def.id === 'c_zealous_strike' ? passiveTotal(caster.passives, 'smiteZealBonus') : 0;
      const maliceSpendBonus = maliceSpent > 0 ? passiveTotal(caster.passives, 'maliceSpendDamageBonus') * maliceSpent : 0;
      const base =
        damageBase(ctx.s, effect, level, caster, u, def) +
        (effect.perManaSpent ?? 0) * manaSpent +
        (effect.perMaliceSpent ?? 0) * maliceSpent +
        maliceSpendBonus +
        ((effect.perZealSpent ?? 0) + smiteBonus) * zealSpent;
      const crit = foe ? critChance(caster, u, def, effect) : 0;
      const dealt = dealDamage(ctx, caster, u, base, 'attack', type, isAreaAttack(def), crit, def.elements, isMelee(def));
      // A killing blow can hand action points back.
      if (effect.refundApOnKill && foe && !u.alive && caster.alive) {
        caster.ap += effect.refundApOnKill;
        emit(ctx, { type: 'RESOURCE', unitId: caster.id, mp: 0, ap: effect.refundApOnKill });
      }
      const magical = type !== 'physical';
      const steal = foe ? (effect.lifesteal ?? 0) + passiveTotal(caster.passives, 'lifesteal') + (magical ? passiveTotal(caster.passives, 'magicLifesteal') : 0) : 0;
      if (steal > 0 && dealt > 0 && caster.alive) {
        const heal = Math.round(dealt * steal);
        // Hungering Dark / Bloodshield: healing past max HP becomes Shield.
        const overflow = heal - healUnit(ctx, caster, heal);
        if (overflow > 0) {
          if (hasAttr(caster, 'bloodshield')) shieldUnit(ctx, caster, overflow);
          else hungerShield(ctx, caster, overflow);
        }
      }
      if (foe && magical && dealt > 0 && caster.alive) {
        const hunger = hungeringDark(caster);
        if (hunger) hungerShield(ctx, caster, hunger.shieldPerHit);
      }
      if (manaGain > 0) gainMana(ctx, caster, manaGain);
      if (maliceGain > 0) gainMalice(ctx, caster, maliceGain);
      if (zealGain > 0) gainZeal(ctx, caster, zealGain);
      // Rogue innate: attacks grant +1 Malice per foe hit (+2 on a backstab).
      if (foe && dealt > 0 && caster.alive && (caster.maxMalice ?? 0) > 0) {
        gainMalice(ctx, caster, !isAreaAttack(def) && isBackstab(caster, u) ? ROGUE_BACKSTAB_MALICE : ROGUE_HIT_MALICE);
      }
      // Item passive: spells set foes alight.
      const burn = def.scaling === 'intellect' && foe ? passiveTotal(caster.passives, 'spellBurn') : 0;
      if (burn > 0 && dealt > 0 && u.alive) applyStatus(ctx, u, { status: 'burn', duration: 2, potency: burn }, caster.id);
      // Splintering Tips: area attacks apply Bleed to every foe hit.
      if (foe && dealt > 0 && u.alive && isAreaAttack(def)) {
        for (const a of caster.abilities) {
          const p = getAbility(a.id).passive;
          if (p?.kind === 'areaBleed') {
            applyStatus(ctx, u, { status: 'bleed', duration: p.duration, potency: levelScaled(p.potency, p.potencyPerLevel, a.level) }, caster.id);
          }
        }
      }
      // Shrapnel: foes killed by area attacks burst and bleed nearby enemies.
      if (foe && !u.alive && caster.alive && isAreaAttack(def)) {
        for (const a of caster.abilities) {
          const p = getAbility(a.id).passive;
          if (p?.kind !== 'shrapnelOnKill') continue;
          const burstDmg = levelScaled(p.damage, p.damagePerLevel, a.level);
          const hexes = hexesInRange(u.pos, p.radius).filter((x) => inBoard(ctx.s, x) && !hexEquals(x, u.pos));
          emit(ctx, { type: 'AOE', center: u.pos, hexes, vfx: 'slash' });
          for (const x of hexes) {
            const other = unitAt(ctx.s, x);
            if (!other || !other.alive || !areFoes(caster.team, other.team)) continue;
            dealDamage(ctx, caster, other, burstDmg, 'explosion');
            if (other.alive) applyStatus(ctx, other, { status: 'bleed', duration: p.bleedDuration, potency: p.bleed }, caster.id);
          }
        }
      }
      break;
    }
    case 'heal':
      healUnit(
        ctx,
        u,
        scaledAmount(effect.amount, effect.perLevel, level) +
          (effect.perZealSpent ?? 0) * zealSpent +
          healShieldBonus(caster) +
          passiveTotal(caster.passives, 'healBonus'),
      );
      break;
    case 'shield':
      shieldUnit(ctx, u, scaledAmount(effect.amount, effect.perLevel, level) + healShieldBonus(caster));
      break;
    case 'push': {
      const keepsReactionPush = (caster.passives ?? []).some(
        (p) => p.kind === 'reactionPush' && p.abilityId === def.id && (caster.stance ?? 'sentinel') === p.stance,
      );
      if (caster.reacting && effect.skipOnReaction && !keepsReactionPush) break;
      let origin = caster.pos;
      if (def.aoe.kind === 'radius') {
        if (!hexEquals(u.pos, center)) origin = center;
        else if (effect.pull) return;
      }
      const itemPush = (isMelee(def) && !effect.pull ? passiveTotal(caster.passives, 'meleePush') : 0) + passiveTotal(caster.passives, 'pushDistanceBonus');
      const stancePush = stancePushBonus(caster, !!effect.pull);
      pushUnit(ctx, caster, u, origin, effect.distance + itemPush + stancePush, !!effect.pull);
      break;
    }
    case 'status': {
      if (effect.skipOnReaction && caster.reacting) break;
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
      if (effect.mp || effect.ap) emit(ctx, { type: 'RESOURCE', unitId: u.id, mp: effect.mp ?? 0, ap: effect.ap ?? 0 });
      if (effect.mana) gainMana(ctx, u, effect.mana);
      if (effect.malice) gainMalice(ctx, u, effect.malice);
      if (effect.prep) gainPrep(ctx, u, effect.prep);
      if (effect.zeal) gainZeal(ctx, u, effect.zeal);
      break;
    case 'clarity': {
      const amt = effect.amount;
      if (u.maxMana > 0) {
        gainMana(ctx, u, amt);
      } else if ((u.maxMalice ?? 0) > 0) {
        gainMalice(ctx, u, amt);
      } else if ((u.maxZeal ?? 0) > 0) {
        gainZeal(ctx, u, amt);
      } else if (u.defId === 'archer') {
        u.prep = (u.prep ?? 0) + amt;
        emit(ctx, { type: 'RESOURCE', unitId: u.id, mp: 0, ap: 0, prep: amt });
      } else {
        shieldUnit(ctx, u, 10);
        applyStatus(ctx, u, { status: 'empower', duration: 2, potency: 2 }, u.id);
      }
      break;
    }
    default:
      break;
  }
}

/** Close-quarters attacks: what melee item passives (extra push) apply to. */
function isMelee(def: AbilityDef): boolean {
  return def.target !== 'self' && def.range.max <= 1 && isAttack(def);
}

/**
 * Roll whether an attack connects with `target`: projectiles can miss, then dodge (an Elusive target always
 * dodges, using up a stack), then block. Area attacks always connect.
 */
function rollHit(ctx: Ctx, caster: Unit, def: AbilityDef, target: Unit): boolean {
  if (!ctx.assumeHit && isAttack(def) && areFoes(caster.team, target.team)) {
    if ((caster.maxMalice ?? 0) > 0) caster.maliceEngaged = true;
    if ((target.maxMalice ?? 0) > 0) target.maliceEngaged = true;
  }
  if (ctx.assumeHit || isAreaAttack(def) || (ctx.s.sureHits && caster.team === 'hero')) return true;
  const h = hitChance(def, caster.pos, target, caster, ctx.s);
  const s = ctx.s;
  if (areFoes(caster.team, target.team)) useVeil(target);
  const elusive = elusiveStacks(target) > 0;
  const reason: AvoidReason | null =
    random(s) >= h.accuracy ? 'miss' : random(s) < h.dodge ? 'dodge' : random(s) < h.block ? 'block' : null;
  if (!reason) return true;
  if (reason === 'dodge' && elusive) useElusive(target);
  emit(ctx, { type: 'AVOID', unitId: target.id, attackerId: caster.id, reason });
  // Brittle Aftermath: dodging or blocking its swing leaves it Vulnerable.
  if ((reason === 'dodge' || reason === 'block') && caster.alive && hasAttr(caster, 'brittle_aftermath')) {
    applyStatus(ctx, caster, { status: 'vulnerable', duration: 2 });
    log(ctx, `${caster.name} overextends and becomes Vulnerable!`, 'info');
  }
  // Shadow Siphon / Duskmantle Cowl: a foe's whiff or a dodge feeds the target mana or Malice.
  if (reason !== 'block' && areFoes(caster.team, target.team)) {
    const siphon = onMissedGains(target);
    gainMana(ctx, target, siphon.mana);
    gainMalice(ctx, target, siphon.malice + passiveTotal(target.passives, 'maliceWhenMissed'));
    shieldUnit(ctx, target, siphon.shield);
  }
  if (reason === 'block' && areFoes(caster.team, target.team)) {
    const blockZeal = passiveTotal(target.passives, 'zealOnBlock');
    if (blockZeal > 0) gainZeal(ctx, target, blockZeal);
  }
  // Mirror-Edge Cloak: every miss winds the wearer up for their next turn.
  const bonus = passiveTotal(target.passives, 'mpWhenMissed');
  if (bonus > 0) target.bonusMp = (target.bonusMp ?? 0) + bonus;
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
function resolveAbility(
  ctx: Ctx,
  caster: Unit,
  index: number,
  target: Hex,
  free = false,
  forced?: Hex[],
  zealBoost = 0,
  customDef?: AbilityDef,
  stanceChoice?: StanceId,
): void {
  const s = ctx.s;
  const entry = customDef ? { inst: { id: customDef.id, level: 1, cooldown: 0 }, def: customDef } : abilityAt(caster, index);
  if (!entry) return;
  const { inst, def } = entry;
  const spendsAllAp = !!def.spendsAllAp && !hasNoSpellFocus(caster);
  let manaSpent = 0;
  let maliceSpent = 0;
  let zealSpent = 0;
  if (!free) {
    caster.ap = spendsAllAp ? 0 : caster.ap - def.apCost;
    if (caster.team === 'hero') {
      const hpCost = def.hpCost ?? 0;
      if (hpCost > 0) {
        caster.hp = Math.max(1, caster.hp - hpCost);
        emit(ctx, { type: 'RESOURCE', unitId: caster.id, mp: 0, ap: 0, hp: -hpCost, newHp: caster.hp });
      }
      manaSpent = def.spendsAllMana ? caster.mana : def.manaCost;
      caster.mana -= manaSpent;
      const mCost = def.maliceCost ?? 0;
      if (def.spendsAllMalice || mCost > 0) {
        maliceSpent = def.spendsAllMalice ? (caster.malice ?? 0) : mCost;
        caster.malice = Math.max(0, (caster.malice ?? 0) - maliceSpent);
      }
      const pCost = def.prepCost ?? 0;
      if (pCost > 0 && caster.prep !== undefined) {
        caster.prep = Math.max(0, caster.prep - pCost);
      }
      const zCost = def.zealCost ?? 0;
      const zBoost = def.variableZeal ? Math.max(0, Math.floor(zealBoost)) : 0;
      if (def.spendsAllZeal || zCost > 0 || zBoost > 0) {
        zealSpent = def.spendsAllZeal ? (caster.zeal ?? 0) : zCost + zBoost;
        caster.zeal = Math.max(0, (caster.zeal ?? 0) - zealSpent);
      }
    }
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
      case 'stance': {
        if (def.variableStance) {
          if (free) break;
          const current = caster.stance ?? 'sentinel';
          const next = stanceChoice && stanceChoice !== current ? stanceChoice : STANCE_ORDER.find((id) => id !== current);
          if (next) enterStance(ctx, caster, next);
        } else {
          enterStance(ctx, caster, effect.stance);
        }
        break;
      }
      case 'teleport': {
        const from = caster.pos;
        caster.pos = target;
        emit(ctx, { type: 'TELEPORT', unitId: caster.id, from, to: target });
        enterTile(ctx, caster, target);
        if (def.id === 'r_shadowstep' && caster.alive) caster.canTurn = true;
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
        // Swapping a Rooted foe (or ally) rips it out of place.
        if (isRooted(other)) uproot(ctx, other);
        if (other.alive) checkTelegraphMoved(ctx, other);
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
          ...(effect.radius ? { radius: effect.radius } : {}),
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
          if (connects(effect, u)) {
            applyUnitEffect(ctx, caster, def, inst.level, effect, u, center, manaSpent, maliceSpent, zealSpent);
          }
        }
      }
    }
  }
  present();
  // Item passive: melee blows that don't already push knock the target back.
  const shove =
    isMelee(def) && !def.effects.some((e) => e.type === 'push')
      ? passiveTotal(caster.passives, 'meleePush') + passiveTotal(caster.passives, 'pushDistanceBonus')
      : 0;
  if (shove > 0 && caster.alive) {
    const stancePush = stancePushBonus(caster, false);
    for (const [id, hit] of hits) {
      const u = getUnit(s, id);
      if (hit && u && u.alive && u.team !== caster.team) pushUnit(ctx, caster, u, caster.pos, shove + stancePush, false);
    }
  }
  // Fire sets off any oil barrel it touches.
  if (isFireAbility(def)) for (const h of affected) if (isBarrel(s, h)) igniteBarrel(ctx, h);
  // Hero push/pull abilities (and meleePush passives) shove oil barrels unless fire already exploded them.
  if (caster.team === 'hero' && caster.alive && !isFireAbility(def)) {
    const pushEffects = def.effects.filter((e): e is Extract<Effect, { type: 'push' }> => e.type === 'push');
    if (pushEffects.length > 0) {
      const barrelHexes = affected.filter((h) => isBarrel(s, h));
      for (const eff of pushEffects) {
        const keepsReactionPush = (caster.passives ?? []).some(
          (p) => p.kind === 'reactionPush' && p.abilityId === def.id && (caster.stance ?? 'sentinel') === p.stance,
        );
        if (caster.reacting && eff.skipOnReaction && !keepsReactionPush) continue;
        const itemPush = (isMelee(def) && !eff.pull ? passiveTotal(caster.passives, 'meleePush') : 0) + passiveTotal(caster.passives, 'pushDistanceBonus');
        const stancePush = stancePushBonus(caster, !!eff.pull);
        const dist = eff.distance + itemPush + stancePush;
        for (let i = 0; i < barrelHexes.length; i++) {
          const bh = barrelHexes[i];
          if (!isBarrel(s, bh)) continue;
          const origin = def.aoe.kind === 'radius' && !hexEquals(bh, center) ? center : caster.pos;
          if (def.aoe.kind === 'radius' && hexEquals(bh, center) && eff.pull) continue;
          present();
          const nextHex = pushBarrel(ctx, caster, bh, origin, dist, !!eff.pull);
          if (nextHex) barrelHexes[i] = nextHex;
        }
      }
    } else if (shove > 0) {
      const stancePush = stancePushBonus(caster, false);
      for (const h of affected) {
        if (!isBarrel(s, h)) continue;
        const origin = def.aoe.kind === 'radius' && !hexEquals(h, center) ? center : caster.pos;
        present();
        pushBarrel(ctx, caster, h, origin, shove + stancePush, false);
      }
    }
  }
  // Lightning discharges any Storm Pylon it touches (chaining to adjacent pylons once per cast).
  if (isLightningAbility(def)) {
    const triggeredPylons = new Set<string>();
    for (const h of affected) {
      if (isStormPylon(s, h)) dischargeStormPylon(ctx, h, triggeredPylons);
    }
  }
  // Melee attacks and push/knockback abilities topple any Toppleable Brazier they hit, away from the attacker.
  if (canToppleBrazier(def)) {
    for (const h of affected) {
      if (!isBrazier(s, h)) continue;
      present();
      const origin = def.aoe.kind === 'radius' && !hexEquals(h, center) ? center : caster.pos;
      if (!hexEquals(origin, h)) toppleBrazier(ctx, h, origin);
    }
  }
  // Collapsing vault: a hero's ability interacts with any active feature inside the affected hexes.
  if (s.vault && caster.team === 'hero') {
    for (const h of affected) {
      const feat = activeFeatureAt(s, h);
      if (feat) applyVaultFeature(ctx, caster, def, feat);
    }
  }
  // Crown of Echoes / Cataclysm Rod: hitting multiple foes with an area attack restores mana.
  if (caster.alive && isAreaAttack(def) && isAttack(def)) {
    let foeHits = 0;
    for (const [id, hit] of hits) {
      const u = getUnit(s, id);
      if (hit && u && areFoes(caster.team, u.team)) foeHits++;
    }
    for (const p of caster.passives ?? []) {
      if (p.kind === 'manaOnMultiHit' && foeHits >= p.minHits) gainEnergy(ctx, caster, p.amount);
      if (p.kind === 'maliceOnMultiHit' && foeHits >= p.minHits) gainMalice(ctx, caster, p.amount);
      if (p.kind === 'zealOnMultiHit' && foeHits >= p.minHits) gainZeal(ctx, caster, p.amount);
    }
    for (const a of caster.abilities) {
      const p = getAbility(a.id).passive;
      if (p?.kind === 'areaPrep' && foeHits >= p.minHits) gainPrep(ctx, caster, p.amount);
    }
  }
  // Eternal Grace & Sunfire Chalice / Thurible of Grace: spending Zeal heals allies and/or shields caster.
  if (!free && zealSpent > 0 && caster.alive) {
    const spendHeal = zealSpendHealStats(caster);
    if (spendHeal) {
      const healAmt = spendHeal.amount * zealSpent;
      for (const ally of livingUnits(s, caster.team)) {
        if (hexDistance(caster.pos, ally.pos) <= spendHeal.radius) {
          healUnit(ctx, ally, healAmt);
        }
      }
    }
    const spendShield = passiveTotal(caster.passives, 'shieldOnZealSpend');
    if (spendShield > 0 && caster.alive) shieldUnit(ctx, caster, spendShield * zealSpent);
  }
  // Grim Talisman / Cloak of Endless Dusk: spending Malice grants Shield.
  if (!free && maliceSpent > 0 && caster.alive) {
    const spendShield = passiveTotal(caster.passives, 'shieldOnMaliceSpend');
    if (spendShield > 0) shieldUnit(ctx, caster, spendShield * maliceSpent);
  }
  // Censer of Night / Censer of Vows: a 0 AP cast restores mana/malice/zeal, once per turn.
  const censer = !free && def.apCost === 0 && !spendsAllAp ? passiveTotal(caster.passives, 'manaOnFreeCast') : 0;
  const maliceCenser = !free && def.apCost === 0 && !spendsAllAp ? passiveTotal(caster.passives, 'maliceOnFreeCast') : 0;
  const vowCenser = !free && def.apCost === 0 && !spendsAllAp ? passiveTotal(caster.passives, 'zealOnFreeCast') : 0;
  if (!caster.freeCastManaUsed && (censer > 0 || maliceCenser > 0 || vowCenser > 0)) {
    const gained =
      (censer > 0 ? gainEnergy(ctx, caster, censer) : 0) +
      (maliceCenser > 0 ? gainMalice(ctx, caster, maliceCenser) : 0) +
      (vowCenser > 0 ? gainZeal(ctx, caster, vowCenser) : 0);
    if (gained > 0) caster.freeCastManaUsed = true;
  }
  // Focused: consumed after resolving an attack.
  if (attack && caster.alive) caster.statuses = caster.statuses.filter((st) => !getStatus(st.id).critBonus);
}

function checkEnd(ctx: Ctx): boolean {
  const s = ctx.s;
  if (s.phase === 'VICTORY' || s.phase === 'DEFEAT') return true;
  if (s.vault) {
    if (livingUnits(s, 'hero').length === 0) {
      const escaped = s.vault.escapedIds.length;
      s.phase = escaped > 0 ? 'VICTORY' : 'DEFEAT';
      emit(ctx, { type: 'PHASE', phase: s.phase, turn: s.turn });
      log(
        ctx,
        escaped > 0 ? 'The vault collapses behind you!' : 'No one escaped the collapsing vault.',
        escaped > 0 ? 'victory' : 'defeat',
      );
      return true;
    }
    return false;
  }
  const livingEnemies = livingUnits(s, 'enemy');
  if (!s.dev && livingEnemies.length > 0 && livingEnemies.every((e) => e.defId === 'cursed_totem')) {
    for (const totem of livingEnemies) {
      log(ctx, `${totem.name} crumbles with no warriors left to ward.`, 'info');
      killUnit(ctx, totem);
    }
  }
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
  return { damage: 0, absorbed: 0, heal: 0, shield: 0, statuses: [], pushPath: [], bumped: false, killed: false, backstab: false, crit: false };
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
        if (e.crit) get(e.unitId).crit = true;
        if (e.immune) get(e.unitId).immune = true;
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
  // Shade illumination: physical resistance returns at the start of the caster's next turn.
  for (const other of ctx.s.units) {
    if (other.immuneSuppressedBy === u.id) other.immuneSuppressedBy = undefined;
  }
  // Guarding lasts until the unit's next turn.
  u.statuses = u.statuses.filter((st) => st.id !== 'guard');
  tickStartOfTurn(ctx, u);
  if (!u.alive) return;
  for (const a of u.abilities) a.cooldown = Math.max(0, a.cooldown - 1);
  const flags = statusFlags(u);
  u.mp = flags.preventsMove ? 0 : Math.max(0, u.maxMp + flags.mpBonus - flags.mpPenalty);
  u.ap = flags.preventsAction && flags.preventsMove ? 0 : u.maxAp;
  u.prep = u.maxPrep ?? 0;
  if (u.defId === 'archer') {
    u.steady = true;
    u.steadyMoveUsed = false;
  }
  u.pushesThisTurn = 0;
  u.freeMoves = 0;
  u.bastionExitBoost = false;
  u.stanceShiftUsed = false;
  u.manaToApUsed = false;
  u.slipAwayUsed = false;
  if ((u.maxMalice ?? 0) > 0) {
    if (u.maliceTurnStarted && !u.maliceEngaged && (u.malice ?? 0) > 0) {
      u.malice = (u.malice ?? 0) - 1;
      emit(ctx, { type: 'RESOURCE', unitId: u.id, mp: 0, ap: 0, malice: -1 });
      log(ctx, `${u.name}'s Malice fades (-1).`, 'info');
    }
    u.maliceTurnStarted = true;
    u.maliceEngaged = false;
  }
  u.mana = Math.min(u.maxMana, u.mana + 1);
  u.canTurn = false;
  u.backstabManaUsed = false;
  u.freeCastManaUsed = false;
  u.critApUsed = false;
  u.critManaUsed = false;
  if (u.bonusMp) {
    if (!flags.preventsMove) {
      u.mp += u.bonusMp;
      emit(ctx, { type: 'RESOURCE', unitId: u.id, mp: u.bonusMp, ap: 0 });
    }
    u.bonusMp = 0;
  }
}

function endUnitTurn(u: Unit): void {
  u.canTurn = false;
  u.freeMoves = 0;
  u.bastionExitBoost = false;
  if (!u.alive) return;
  const hadTaunt = hasStatus(u, 'taunt');
  decrementStatuses(u);
  if (u.boss || u.elite) {
    if (hadTaunt && !hasStatus(u, 'taunt')) {
      u.tauntImmuneTurns = 1;
    } else if ((u.tauntImmuneTurns ?? 0) > 0) {
      u.tauntImmuneTurns = (u.tauntImmuneTurns ?? 0) - 1;
    }
  }
}

/** Ley Conduit: standing on an arcane conduit at the end of your turn grants Shield + class resource / Empower. */
function applyLeyConduit(ctx: Ctx, u: Unit): void {
  if (!u.alive || isEscaped(ctx.s, u.id) || !isLeyConduit(ctx.s, u.pos) || hasAttr(u, 'object')) return;
  shieldUnit(ctx, u, LEY_CONDUIT_SHIELD);
  if (u.team === 'hero') {
    if (u.maxMana > 0) gainMana(ctx, u, LEY_CONDUIT_RESOURCE);
    else if ((u.maxMalice ?? 0) > 0) gainMalice(ctx, u, LEY_CONDUIT_RESOURCE);
    else if ((u.maxZeal ?? 0) > 0) gainZeal(ctx, u, LEY_CONDUIT_RESOURCE);
    else applyStatus(ctx, u, { status: 'empower', duration: 1, potency: 1 }, u.id);
    log(ctx, `${u.name} draws power from the Ley Conduit (+${LEY_CONDUIT_SHIELD} Shield)!`, 'hero');
  } else {
    applyStatus(ctx, u, { status: 'empower', duration: 1, potency: 1 }, u.id);
    log(ctx, `${u.name} channels the Ley Conduit (+${LEY_CONDUIT_SHIELD} Shield, +1 Empower)!`, 'enemy');
  }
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
    if (hasAttr(e, 'loot_carrier')) {
      log(ctx, `${e.name} is incapacitated and cannot open its escape rift!`, 'info');
    }
    return;
  }
  let hostileAttacks = 0;
  let moved = false;
  for (let guard = 0; guard < 6 && e.alive && e.ap > 0 && !checkEnd(ctx); guard++) {
    const here = planTurn(s, e.id, { stay: true });
    const hereDef = here.abilityId ? getAbility(here.abilityId) : null;
    const hereIsSelfBuff = !!hereDef && hereDef.target === 'self' && !isAttack(hereDef);
    if (here.kind === 'attack' && here.abilityId && here.target && (!hereIsSelfBuff || moved)) {
      const index = e.abilities.findIndex((a) => a.id === here.abilityId);
      if (index >= 0 && canCast(e, index).ok && isValidTarget(s, e, getAbility(here.abilityId), here.target)) {
        resolveAbility(ctx, e, index, here.target);
        if (!hereIsSelfBuff) hostileAttacks++;
        continue;
      }
    }
    if ((e.maxAp <= 2 && hostileAttacks > 0) || moved || e.ap < MOVE_AP_COST) break;
    const plan = planTurn(s, e.id);
    if (plan.path.length > 0) {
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
      continue;
    }
    if (here.kind === 'attack' && here.abilityId && here.target) {
      const index = e.abilities.findIndex((a) => a.id === here.abilityId);
      if (index >= 0 && canCast(e, index).ok && isValidTarget(s, e, getAbility(here.abilityId), here.target)) {
        resolveAbility(ctx, e, index, here.target);
        if (!hereIsSelfBuff) hostileAttacks++;
        continue;
      }
    }
    break;
  }
  // An enemy that only moved ends its turn facing the closest hero (guarding its back).
  if (hostileAttacks === 0 && moved && e.alive) {
    const foe = nearestFoe(s, e);
    if (foe) faceUnit(ctx, e, facingToward(e.pos, foe.pos, e.facing));
  }
  // Loot Carrier countdown: slips into a rift after LOOT_CARRIER_TURNS unless immobilized.
  if (e.alive && hasAttr(e, 'loot_carrier')) {
    if (statusFlags(e).preventsMove) {
      log(ctx, `${e.name} is pinned down and cannot open its escape rift!`, 'info');
    } else {
      e.fleeTurns = (e.fleeTurns ?? LOOT_CARRIER_TURNS) - 1;
      if (e.fleeTurns <= 0) {
        s.escapedEnemyIds = [...(s.escapedEnemyIds ?? []), e.id];
        e.statuses = [];
        emit(ctx, { type: 'ESCAPE', unitId: e.id, at: e.pos });
        log(ctx, `${e.name} slips into a shadowy rift with its sack of plunder!`, 'enemy');
      } else {
        log(
          ctx,
          `${e.name} clutches its loot sack (${e.fleeTurns} turn${e.fleeTurns === 1 ? '' : 's'} until it escapes)!`,
          'enemy',
        );
      }
    }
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
    const aura = wardenAuraStats(g);
    if (aura.healOnGuard > 0) healUnit(ctx, g, aura.healOnGuard);
    g.reacting = true;
    try {
      resolveAbility(ctx, g, index, mover.pos, true);
    } finally {
      g.reacting = false;
    }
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
    if (!v || !v.alive || isEscaped(s, v.id)) continue;
    if (v.team !== 'hero') return;
    s.groupEnd = j;
    startUnitTurn(ctx, v);
    if (!v.alive) continue;
    if (isIncapacitated(v)) {
      emit(ctx, { type: 'SKIP', unitId: v.id, reason: skipReason(v) });
      endUnitTurn(v);
      applyLeyConduit(ctx, v);
      continue;
    }
    s.group.push(v.id);
  }
}

function resolveVaultRoundEnd(ctx: Ctx): void {
  const s = ctx.s;
  const v = s.vault;
  if (!v) return;
  for (const h of v.collapseNext) {
    const tile = tileAt(s, h);
    if (tile && tile.terrain !== 'pit') {
      tile.terrain = 'pit';
      emit(ctx, { type: 'TERRAIN', at: h, terrain: 'pit' });
    }
    const feat = activeFeatureAt(s, h);
    if (feat) {
      feat.state = 'collapsed';
      emit(ctx, { type: 'VAULT_FEATURE', featureId: feat.id, pos: feat.pos, outcome: 'collapsed' });
      log(ctx, `${VAULT_FEATURE_INFO[feat.kind].name} is swallowed by the collapse!`, 'hazard');
    }
    for (const loot of [...v.chests.filter((c) => hexEquals(c.pos, h)), ...v.coins.filter((c) => hexEquals(c.pos, h))]) {
      emit(ctx, { type: 'VAULT_PICKUP', lootId: loot.id, pos: h, lost: true });
      log(ctx, 'item' in loot ? `A chest holding ${getItem(loot.item.defId).name} falls into the abyss!` : `${loot.gold} gold slides into the abyss.`, 'hazard');
    }
    v.chests = v.chests.filter((c) => !hexEquals(c.pos, h));
    v.coins = v.coins.filter((c) => !hexEquals(c.pos, h));
    const occupant = unitAt(s, h);
    if (occupant) {
      emit(ctx, { type: 'SKIP', unitId: occupant.id, reason: 'Into the abyss!' });
      log(ctx, `${occupant.name} falls as the floor gives way!`, 'death');
      killUnit(ctx, occupant);
    }
  }
  if (s.turn >= v.maxRounds) {
    for (const u of [...livingUnits(s, 'hero')]) {
      emit(ctx, { type: 'SKIP', unitId: u.id, reason: 'Trapped!' });
      log(ctx, `${u.name} failed to reach the exit before the vault collapsed!`, 'death');
      killUnit(ctx, u);
    }
    return;
  }
  v.collapseNext = collapseHexesForRound(s.tiles, s.radius, v.exitHexes, s.turn + 1, v.maxRounds);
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
      if (s.vault) {
        resolveVaultRoundEnd(ctx);
        if (checkEnd(ctx)) return;
      }
      s.activeIndex = 0;
      s.turn += 1;
      emit(ctx, { type: 'ROUND', round: s.turn });
      for (const t of Object.values(s.tiles)) {
        if (!t.tempTerrain) continue;
        t.tempTerrain.turnsLeft -= 1;
        if (t.tempTerrain.turnsLeft <= 0) {
          t.terrain = t.tempTerrain.revertTo;
          delete t.tempTerrain;
          emit(ctx, { type: 'TERRAIN', at: t.hex, terrain: t.terrain });
        }
      }
      if (s.vault && s.turn === s.vault.maxRounds) {
        log(ctx, 'Final round! Reach the exit or be buried in the collapse!', 'hazard');
      }
      const obj = s.objective;
      if (obj && obj.status === 'active' && s.turn > obj.deadline) {
        obj.status = 'failed';
        emit(ctx, { type: 'OBJECTIVE', objective: { ...obj } });
        log(ctx, 'Too slow — the phylactery bonus is lost. It still raises the dead until broken.', 'enemy');
      }
    }
    const u = getUnit(s, s.order[s.activeIndex]);
    if (!u || !u.alive || isEscaped(s, u.id)) continue;
    emit(ctx, { type: 'TURN', unitId: u.id });
    if (u.team === 'enemy') {
      startUnitTurn(ctx, u);
      if (u.alive) resolveTelegraphs(ctx, u);
      if (u.alive && !checkEnd(ctx)) {
        runEnemyTurn(ctx, u);
        endUnitTurn(u);
        applyLeyConduit(ctx, u);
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
  if (hero) {
    endUnitTurn(hero);
    applyLeyConduit(ctx, hero);
  }
  if (hero && hero.alive && hero.defId === 'guardian' && !s.vault && hero.stance === 'bastion') {
    shieldUnit(ctx, hero, BASTION_END_SHIELD);
    const regen = bastionEndHeal(hero);
    if (regen > 0) healUnit(ctx, hero, regen);
  }
  const sentinelGuard =
    hero &&
    hero.alive &&
    hero.defId === 'guardian' &&
    hero.stance === 'sentinel' &&
    !s.vault &&
    !statusFlags(hero).preventsAction &&
    reactionAbilityIndex(hero) >= 0
      ? SENTINEL_END_GUARD
      : 0;
  const baseGuard = guard + sentinelGuard;
  const alreadyGuarding = !!hero && hasStatus(hero, 'guard');
  const extraGuard =
    hero && hero.alive && baseGuard > 0 && !alreadyGuarding && reactionAbilityIndex(hero) >= 0
      ? passiveTotal(hero.passives, 'extraGuardReaction')
      : 0;
  const totalGuard = baseGuard + extraGuard;
  if (hero && hero.alive && totalGuard > 0) {
    if (guard > 0) hero.ap = 0;
    applyStatus(ctx, hero, { status: 'guard', duration: 1, potency: totalGuard });
    if (hero.defId === 'guardian' && guard > 0 && !alreadyGuarding) shieldUnit(ctx, hero, GUARDIAN_GUARD_SHIELD);
    log(ctx, `${hero.name} stands guard.`, 'hero');
  }
  s.group = s.group.filter((id) => id !== heroId);
  s.undo = [];
  continueGroup(ctx);
}

/** Drop fallen or escaped heroes from the group, merge any newly adjacent heroes, and advance if nobody is left. */
function continueGroup(ctx: Ctx): void {
  const s = ctx.s;
  if (checkEnd(ctx)) return;
  s.group = s.group.filter((id) => {
    const u = getUnit(s, id);
    return u?.alive && !isEscaped(s, id);
  });
  extendGroup(ctx);
  if (checkEnd(ctx)) return;
  if (s.group.length > 0) {
    emit(ctx, { type: 'TURN', unitId: s.group[0] });
    return;
  }
  s.activeIndex = s.groupEnd;
  advanceTurn(ctx);
}

/** After a hero acts: end the battle, merge groups if a separating enemy died, or move on if the hero fell or escaped. */
function afterHeroAction(ctx: Ctx, heroId: string): void {
  const s = ctx.s;
  if (checkEnd(ctx)) return;
  const hero = getUnit(s, heroId);
  if (!hero || !hero.alive || isEscaped(s, heroId)) {
    s.group = s.group.filter((id) => id !== heroId);
    s.undo = [];
    continueGroup(ctx);
    return;
  }
  s.group = s.group.filter((id) => getUnit(s, id)?.alive && !isEscaped(s, id));
  extendGroup(ctx);
}

// ------------------------------------------------------------------ public API

export interface CombatOptions {
  ambush?: boolean;
  /** The door's room theme (horde, hazard, elite, ritual). */
  theme?: RoomTheme;
  /** Campfire Sharpen: heroes start Empowered by this much. */
  sharpen?: number;
  /** Multiplier on enemy max HP (Marked by the Lich). */
  enemyHpMult?: number;
  /** Multiplier on enemy gold drops (Marked by the Lich). */
  goldMult?: number;
  /** Flat bonus gold awarded on victory (Trial by Fire). */
  bonusGold?: number;
  /** Extra start-of-combat statuses applied to every hero (Cursed Arsenal). */
  extraCurses?: StatusApplication[];
  /** Pre-rolled run boss override for boss rooms. */
  bossOverride?: string;
}

export function createCombat(party: HeroRunState[], room: number, seed: number, opts: CombatOptions = {}): CombatState {
  const rng = { rng: seed };
  const spec = buildRoomSpec(room, rng, opts.theme, opts.bossOverride);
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
    seed,
    nextId: 1,
    scaling: spec.scaling,
    theme: spec.theme,
    ...(opts.ambush ? { ambush: true } : {}),
    ...(spec.bonusTreasure ? { bonusTreasure: true } : {}),
    ...(opts.enemyHpMult && opts.enemyHpMult !== 1 ? { enemyHpMult: opts.enemyHpMult } : {}),
    ...(opts.goldMult && opts.goldMult !== 1 ? { goldMult: opts.goldMult } : {}),
    ...(opts.bonusGold ? { bonusGold: opts.bonusGold } : {}),
  };
  heroes.forEach((h, i) => s.units.push(makeHeroUnit(h, layout.heroSpawns[i], opts.sharpen ?? 0, opts.extraCurses ?? [])));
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
  for (let i = 0; i < (spec.cursedTotems ?? 0); i++) {
    if (s.units.filter((u) => u.team === 'enemy').length >= MAX_ENEMIES_ON_BOARD) break;
    const pos = spawns.shift();
    if (pos) s.units.push(makeEnemyUnit(s, 'cursed_totem', pos));
  }
  spec.enemies.forEach((id, i) => {
    const pos = spawns[i];
    if (pos) s.units.push(makeEnemyUnit(s, id, pos));
  });
  // Random hidden chance in regular fights to spawn a fleeing Loot Carrier (never revealed on doors).
  const carrierPos = spawns[spec.enemies.length];
  if (!spec.boss && !opts.ambush && carrierPos && s.units.filter((u) => u.team === 'enemy').length < MAX_ENEMIES_ON_BOARD) {
    const carrierRng = { rng: ((seed ^ 0x9e3779b9) >>> 0) || 1 };
    if (random(carrierRng) < LOOT_CARRIER_CHANCE) {
      const carrier = makeEnemyUnit(s, 'loot_carrier', carrierPos);
      carrier.fleeTurns = LOOT_CARRIER_TURNS;
      s.units.push(carrier);
    }
  }
  // Everyone starts facing the middle of the board.
  for (const u of s.units) u.facing = facingToward(u.pos, ORIGIN, u.team === 'hero' ? 1 : 4);
  s.order = initiativeOrder(s.units);
  return s;
}

/** Collapsing vault: starts immediately in COMBAT phase with no deployment step, guards already in place. */
/** `seen`: items already offered this run, kept out of the vault's chests. */
export function createVaultCombat(party: HeroRunState[], room: number, seed: number, seen?: ReadonlySet<string>): CombatState {
  const rng = { rng: seed };
  const heroes = party.filter((h) => h.alive);
  const taken = new Set<string>([...(seen ?? []), ...ownedItemIds(party)]);
  const layout = generateVaultLayout(rng, heroes.length, room, party.map((h) => h.classId), taken);
  const s: CombatState = {
    room,
    radius: layout.radius,
    tiles: layout.tiles,
    edges: layout.edges,
    units: [],
    traps: [],
    phase: 'COMBAT',
    turn: 1,
    order: [],
    activeIndex: -1,
    group: [],
    groupEnd: -1,
    undo: [],
    rng: rng.rng,
    seed,
    nextId: 1,
    scaling: roomScaling(room),
    vault: {
      maxRounds: layout.maxRounds,
      exitHexes: layout.exitHexes,
      collapseNext: collapseHexesForRound(layout.tiles, layout.radius, layout.exitHexes, 1, layout.maxRounds),
      entrantIds: heroes.map((h) => h.id),
      escapedIds: [],
      features: layout.features,
      chests: [],
      coins: layout.coins,
      gold: 0,
      collected: [],
      curses: {},
    },
  };
  heroes.forEach((h, i) => {
    const u = makeHeroUnit(h, layout.heroSpawns[i], 0);
    // Blood-pact / vault curses only apply in actual combats, not inside the vault itself.
    u.statuses = [];
    u.facing = facingToward(u.pos, ORIGIN, 4);
    s.units.push(u);
  });
  for (const e of layout.enemies) {
    const u = makeEnemyUnit(s, e.defId, e.pos);
    u.facing = facingToward(u.pos, layout.heroSpawns[0] ?? ORIGIN, 1);
    s.units.push(u);
  }
  s.order = initiativeOrder(s.units);
  advanceTurn({ s, events: [] });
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
  if (s.units.some((u) => u.defId === 'loot_carrier' && u.alive)) {
    log(ctx, 'A Loot Carrier is pilfering the chamber — slay it within 3 turns for bonus treasure!', 'info');
  }
  advanceTurn(ctx);
  return { ok: true, state: s, events: ctx.events };
}

export interface MoveOptions {
  reach: Map<string, ReachNode>;
  /** Hex keys where the unit may end its move (excludes its current hex). */
  destinations: Set<string>;
}

/** A move costs 1 AP (or 1 Prep with 0 AP for Archers) and reaches up to the unit's MP in hexes. */
export function heroMoveOptions(state: CombatState, unitId: string): MoveOptions {
  const u = getUnit(state, unitId);
  const empty: MoveOptions = { reach: new Map(), destinations: new Set() };
  if (!u || !u.alive || statusFlags(u).preventsMove || u.mp <= 0 || ((u.prep ?? 0) < 1 && (u.freeMoves ?? 0) < 1 && u.ap < MOVE_AP_COST)) return empty;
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

/** Sum of MP costs along `path` for `unit`. */
function pathMoveCost(state: CombatState, path: Hex[], unit: Unit): number {
  let cost = 0;
  for (const h of path) cost += moveCost(state, h, unit);
  return cost;
}

/** Whether `path` is a valid step-by-step walk for `unit` from its current position to `dest`. */
function isValidMovePath(state: CombatState, unit: Unit, dest: Hex, path: Hex[], reach: Map<string, ReachNode>): boolean {
  if (path.length === 0 || !hexEquals(path[path.length - 1], dest)) return false;
  let prev = unit.pos;
  let cost = 0;
  for (const step of path) {
    if (hexDistance(prev, step) !== 1 || !canEnterHex(state, step, unit, true)) return false;
    cost += moveCost(state, step, unit);
    if (cost > unit.mp) return false;
    prev = step;
  }
  return reach.has(hexKey(dest));
}

/**
 * Update the player's hovered movement path when the cursor moves to `hover`.
 * Hovering a hex adjacent to the current path tip extends the path if within MP;
 * hovering a hex already in the path backtracks to it; jumping directly to a
 * non-adjacent hex falls back to the shortest reachable path.
 */
export function nextHoverPath(state: CombatState, unitId: string, prevPath: Hex[], hover: Hex | null): Hex[] {
  if (!hover) return [];
  const u = getUnit(state, unitId);
  if (!u || !u.alive || !isHeroTurn(state, unitId)) return [];
  if (hexEquals(hover, u.pos)) return [];
  const idx = prevPath.findIndex((p) => hexEquals(p, hover));
  if (idx !== -1) return prevPath.slice(0, idx + 1);
  const { reach } = heroMoveOptions(state, unitId);
  if (reach.size === 0) return [];
  const tip = prevPath.length > 0 ? prevPath[prevPath.length - 1] : u.pos;
  if (hexDistance(tip, hover) === 1 && canEnterHex(state, hover, u, true)) {
    const next = [...prevPath, hover];
    if (pathMoveCost(state, next, u) <= u.mp) return next;
  }
  return reach.has(hexKey(hover)) ? pathFromReach(reach, hexKey(hover)) : [];
}

export function moveUnit(state: CombatState, unitId: string, dest: Hex, customPath?: Hex[]): ActionResult {
  if (!isHeroTurn(state, unitId)) return fail(state, 'Not your turn');
  const s = cloneCombat(state);
  const u = getUnit(s, unitId);
  if (!u || !u.alive || u.team !== 'hero') return fail(state, 'Invalid unit');
  const { reach, destinations } = heroMoveOptions(s, unitId);
  const key = hexKey(dest);
  if (!destinations.has(key)) return fail(state, 'Unreachable');
  const steps = customPath && isValidMovePath(s, u, dest, customPath, reach) ? customPath : pathFromReach(reach, key);
  const snapshot = cloneCombat(state);
  snapshot.undo = [];
  s.undo = [...state.undo, snapshot];
  const ctx: Ctx = { s, events: [] };
  if ((u.freeMoves ?? 0) > 0) {
    u.freeMoves = (u.freeMoves ?? 0) - 1;
  } else if ((u.prep ?? 0) > 0) {
    u.prep = (u.prep ?? 0) - 1;
  } else {
    u.ap -= MOVE_AP_COST;
  }
  if (u.defId === 'archer') {
    if (!u.steadyMoveUsed && passiveTotal(u.passives, 'steadyMove') > 0) {
      u.steadyMoveUsed = true;
    } else {
      u.steady = false;
    }
  }
  u.canTurn = true;
  for (const step of steps) {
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

export function useAbility(
  state: CombatState,
  unitId: string,
  index: number,
  target: Hex,
  zealBoost = 0,
  stanceChoice?: StanceId,
): ActionResult {
  if (!isHeroTurn(state, unitId)) return fail(state, 'Not your turn');
  const s = cloneCombat(state);
  const u = getUnit(s, unitId);
  if (!u || u.team !== 'hero') return fail(state, 'Invalid unit');
  const check = canCast(u, index, zealBoost, stanceChoice);
  if (!check.ok) return fail(state, check.reason ?? 'Cannot cast');
  const entry = abilityAt(u, index);
  if (!entry || !isValidTarget(s, u, entry.def, target)) return fail(state, 'Invalid target');
  const ctx: Ctx = { s, events: [] };
  s.undo = [];
  resolveAbility(ctx, u, index, target, false, undefined, zealBoost, undefined, stanceChoice);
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

/** Spend 1 AP to gain +1 Guard reaction against a moving enemy until the hero's next turn. */
export function guardHero(state: CombatState): ActionResult {
  const u = activeUnit(state);
  if (!u || u.team !== 'hero') return fail(state, 'Not your turn');
  const issue = guardIssue(state, u.id);
  if (issue) return fail(state, issue);
  const s = cloneCombat(state);
  const ctx: Ctx = { s, events: [] };
  const hero = getUnit(s, u.id);
  if (hero) {
    s.undo = [];
    hero.ap -= 1;
    hero.canTurn = false;
    const alreadyGuarding = hasStatus(hero, 'guard');
    const extraGuard = !alreadyGuarding ? passiveTotal(hero.passives, 'extraGuardReaction') : 0;
    applyStatus(ctx, hero, { status: 'guard', duration: 2, potency: 1 + extraGuard });
    if (hero.defId === 'guardian' && !alreadyGuarding) shieldUnit(ctx, hero, GUARDIAN_GUARD_SHIELD);
    log(ctx, `${hero.name} stands guard.`, 'hero');
    afterHeroAction(ctx, hero.id);
  }
  return { ok: true, state: s, events: ctx.events };
}

/** Why the active hero can't meditate right now, or null if they can. */
export function meditateIssue(state: CombatState, unitId: string): string | null {
  if (state.turn <= 1) return 'Cannot meditate on turn 1';
  const u = getUnit(state, unitId);
  if (!u || !isHeroTurn(state, unitId)) return 'Not your turn';
  if (u.ap < MEDITATE_AP_COST) return `Requires ${MEDITATE_AP_COST} AP`;
  if (statusFlags(u).preventsAction) return "Can't act";
  if (u.maxMana <= 0) return 'Does not use Mana';
  if (u.mana >= u.maxMana) return 'Mana is full';
  return null;
}

/** End the controlled hero's turn by meditating: spend 2 AP for +1 mana (unavailable on turn 1). */
export function meditateHero(state: CombatState): ActionResult {
  const u = activeUnit(state);
  if (!u || u.team !== 'hero') return fail(state, 'Not your turn');
  const issue = meditateIssue(state, u.id);
  if (issue) return fail(state, issue);
  const s = cloneCombat(state);
  const ctx: Ctx = { s, events: [] };
  const hero = getUnit(s, u.id);
  if (hero) {
    hero.ap -= MEDITATE_AP_COST;
    gainMana(ctx, hero, MEDITATE_MANA_GAIN);
    log(ctx, `${hero.name} meditates (+${MEDITATE_MANA_GAIN} Mana).`, 'hero');
  }
  finishHero(ctx, u.id);
  return { ok: true, state: s, events: ctx.events };
}

/** Why the active Mage can't convert Mana into +1 AP right now, or null if they can. */
export function manaSurgeIssue(state: CombatState, unitId: string): string | null {
  const u = getUnit(state, unitId);
  if (!u || !isHeroTurn(state, unitId)) return 'Not your turn';
  if (u.defId !== 'mage') return 'Mage only';
  if (statusFlags(u).preventsAction) return "Can't act";
  if (u.manaToApUsed) return 'Already used this turn';
  if (u.mana < MAGE_MANA_TO_AP_COST) return `Needs ${MAGE_MANA_TO_AP_COST} Mana`;
  return null;
}

/** Mage innate: spend 4 Mana to gain +1 AP, once per turn. */
export function manaSurgeHero(state: CombatState): ActionResult {
  const u = activeUnit(state);
  if (!u || u.team !== 'hero') return fail(state, 'Not your turn');
  const issue = manaSurgeIssue(state, u.id);
  if (issue) return fail(state, issue);
  const s = cloneCombat(state);
  const ctx: Ctx = { s, events: [] };
  const hero = getUnit(s, u.id);
  if (hero) {
    hero.mana -= MAGE_MANA_TO_AP_COST;
    hero.ap += 1;
    hero.manaToApUsed = true;
    emit(ctx, { type: 'RESOURCE', unitId: hero.id, mp: 0, ap: 1, mana: -MAGE_MANA_TO_AP_COST });
    log(ctx, `${hero.name} channels ${MAGE_MANA_TO_AP_COST} Mana for +1 AP!`, 'hero');
  }
  return { ok: true, state: s, events: ctx.events };
}

/** Why the active Rogue can't use Slip Away right now, or null if they can. */
export function slipAwayIssue(state: CombatState, unitId: string): string | null {
  const u = getUnit(state, unitId);
  if (!u || !isHeroTurn(state, unitId)) return 'Not your turn';
  if (u.defId !== 'rogue') return 'Rogue only';
  if (statusFlags(u).preventsAction) return "Can't act";
  if (u.slipAwayUsed) return 'Already used this turn';
  const shadowstep = u.abilities.find((a) => a.id === 'r_shadowstep');
  if (!shadowstep) return 'No Shadowstep';
  if (shadowstep.cooldown <= 0) return 'Shadowstep is ready';
  if ((u.malice ?? 0) < ROGUE_SLIP_AWAY_COST) return `Needs ${ROGUE_SLIP_AWAY_COST} Malice`;
  return null;
}

/** Rogue innate: spend 2 Malice (0 AP, once per turn) to reset Shadowstep's cooldown. */
export function slipAwayHero(state: CombatState): ActionResult {
  const u = activeUnit(state);
  if (!u || u.team !== 'hero') return fail(state, 'Not your turn');
  const issue = slipAwayIssue(state, u.id);
  if (issue) return fail(state, issue);
  const s = cloneCombat(state);
  const ctx: Ctx = { s, events: [] };
  const hero = getUnit(s, u.id);
  const shadowstep = hero?.abilities.find((a) => a.id === 'r_shadowstep');
  if (hero && shadowstep) {
    hero.malice = (hero.malice ?? 0) - ROGUE_SLIP_AWAY_COST;
    shadowstep.cooldown = 0;
    hero.slipAwayUsed = true;
    emit(ctx, { type: 'RESOURCE', unitId: hero.id, mp: 0, ap: 0, malice: -ROGUE_SLIP_AWAY_COST });
    log(ctx, `${hero.name} slips away — Shadowstep is ready!`, 'hero');
  }
  return { ok: true, state: s, events: ctx.events };
}

/** Why the active Guardian can't manually shift stances right now, or null if they can. */
export function shiftStanceIssue(state: CombatState, unitId: string, stance?: StanceId): string | null {
  const u = getUnit(state, unitId);
  if (!u || !isHeroTurn(state, unitId)) return 'Not your turn';
  if (u.defId !== 'guardian') return 'Guardian only';
  if (statusFlags(u).preventsAction) return "Can't act";
  if (u.stanceShiftUsed) return 'Already shifted this turn';
  if (u.ap < GUARDIAN_STANCE_SHIFT_AP) return 'No AP left';
  if (stance && (u.stance ?? 'sentinel') === stance) return 'Already in this stance';
  return null;
}

/** Guardian innate: spend 1 AP (once per turn) to shift into any other stance. */
export function shiftStanceHero(state: CombatState, stance: StanceId): ActionResult {
  const u = activeUnit(state);
  if (!u || u.team !== 'hero') return fail(state, 'Not your turn');
  const issue = shiftStanceIssue(state, u.id, stance);
  if (issue) return fail(state, issue);
  const s = cloneCombat(state);
  const ctx: Ctx = { s, events: [] };
  const hero = getUnit(s, u.id);
  if (hero) {
    s.undo = [];
    hero.ap -= GUARDIAN_STANCE_SHIFT_AP;
    hero.stanceShiftUsed = true;
    hero.canTurn = false;
    enterStance(ctx, hero, stance);
    afterHeroAction(ctx, hero.id);
  }
  return { ok: true, state: s, events: ctx.events };
}

export interface VaultPreviewOutcome {
  featureId: string;
  pos: Hex;
  outcome: 'claimed' | 'smashed';
  itemName: string;
  damage?: number;
}

export interface BarrelPushPreview {
  from: Hex;
  path: Hex[];
  bumped?: boolean;
}

function summarizeBarrelPushes(events: CombatEvent[]): BarrelPushPreview[] {
  const out: BarrelPushPreview[] = [];
  for (const e of events) {
    if (e.type === 'BARREL_PUSH') {
      const existing = out.find((b) => hexEquals(b.path[b.path.length - 1] ?? b.from, e.from));
      if (existing) existing.path.push(e.to);
      else out.push({ from: e.from, path: [e.to] });
    } else if (e.type === 'BARREL_BUMP') {
      const existing = out.find((b) => hexEquals(b.path[b.path.length - 1] ?? b.from, e.at));
      if (existing) existing.bumped = true;
      else out.push({ from: e.at, path: [], bumped: true });
    }
  }
  return out;
}

export interface AbilityPreview {
  valid: boolean;
  affected: Hex[];
  outcomes: Record<string, Outcome>;
  barrelPushes?: BarrelPushPreview[];
  casterTo?: Hex;
  trapAt?: Hex;
  summonAt: Hex[];
  vaultOutcomes?: VaultPreviewOutcome[];
}

/** Dry-run an ability on a copy of the state to preview AoE, pushes and numbers. */
export function previewAbility(
  state: CombatState,
  unitId: string,
  index: number,
  target: Hex,
  zealBoost = 0,
  stanceChoice?: StanceId,
): AbilityPreview {
  const none: AbilityPreview = { valid: false, affected: [], outcomes: {}, summonAt: [] };
  const sim = cloneCombat(state);
  const u = getUnit(sim, unitId);
  if (!u || !canCast(u, index, zealBoost, stanceChoice).ok) return none;
  const entry = abilityAt(u, index);
  if (!entry || !isValidTarget(sim, u, entry.def, target)) return none;
  const start = u.pos;
  const affected = affectedHexes(sim, u, entry.def, target);
  const ctx: Ctx = { s: sim, events: [], assumeHit: true };
  resolveAbility(ctx, u, index, target, false, undefined, zealBoost, undefined, stanceChoice);
  const trap = ctx.events.find((e) => e.type === 'TRAP_PLACED');
  const outcomes = summarizeOutcomes(ctx.events);
  const barrelPushes = summarizeBarrelPushes(ctx.events);
  const vaultOutcomes: VaultPreviewOutcome[] = ctx.events.flatMap((e) =>
    e.type === 'VAULT_FEATURE' && (e.outcome === 'claimed' || e.outcome === 'smashed') && e.item
      ? [
          {
            featureId: e.featureId,
            pos: e.pos,
            outcome: e.outcome,
            itemName: getItem(e.item.defId).name,
            ...(e.outcome === 'smashed' ? { damage: VAULT_SMASH_DAMAGE } : {}),
          },
        ]
      : [],
  );
  if (isAttack(entry.def)) {
    const casterBefore = getUnit(state, unitId);
    // Odds are judged from where the caster strikes (after any dash) against each target as it stood.
    for (const [id, out] of Object.entries(outcomes)) {
      const before = getUnit(state, id);
      const harmed = out.damage + out.absorbed > 0 || out.pushPath.length > 0 || out.statuses.length > 0;
      if (!before || id === unitId || !harmed) continue;
      const chance = state.sureHits && u.team === 'hero' ? 1 : hitChance(entry.def, u.pos, before, u, state).chance;
      if (chance < 1) out.hitChance = chance;
      if (casterBefore && before.team !== casterBefore.team && !out.crit) {
        let bestCrit = 0;
        for (const eff of entry.def.effects) {
          if (eff.type === 'damage') bestCrit = Math.max(bestCrit, critChance({ ...casterBefore, pos: u.pos }, before, entry.def, eff));
        }
        if (bestCrit > 0 && bestCrit < 1) out.critChance = bestCrit;
      }
    }
  }
  const affectedSet = new Set(affected.map(hexKey));
  const previewAffected = [...affected];
  for (const e of ctx.events) {
    if (e.type === 'TERRAIN' && e.terrain === 'lava' && !affectedSet.has(hexKey(e.at))) {
      affectedSet.add(hexKey(e.at));
      previewAffected.push(e.at);
    }
  }
  return {
    valid: true,
    affected: previewAffected,
    outcomes,
    ...(barrelPushes.length > 0 ? { barrelPushes } : {}),
    casterTo: hexEquals(start, u.pos) ? undefined : u.pos,
    trapAt: trap && trap.type === 'TRAP_PLACED' ? trap.trap.pos : undefined,
    summonAt: ctx.events.flatMap((e) => (e.type === 'SUMMON' ? [e.unit.pos] : [])),
    ...(vaultOutcomes.length > 0 ? { vaultOutcomes } : {}),
  };
}

export function canUseConsumable(unit: Unit, itemUid: string): CastCheck {
  const item = (unit.consumables ?? []).find((c) => c.uid === itemUid);
  if (!item) return { ok: false, reason: 'No item' };
  if (!unit.alive) return { ok: false, reason: 'Fallen' };
  if (statusFlags(unit).preventsAction) return { ok: false, reason: 'Cannot act' };
  const def = consumableAbilityFor(unit, item.defId);
  if (!def) return { ok: false, reason: 'Not usable' };
  const prepCost = def.prepCost ?? 0;
  if (unit.team === 'hero' && prepCost > 0 && (unit.prep ?? 0) < prepCost) return { ok: false, reason: 'Not enough prep' };
  if (unit.ap < def.apCost) return { ok: false, reason: 'Not enough AP' };
  return { ok: true };
}

export function useConsumable(state: CombatState, unitId: string, itemUid: string, target: Hex): ActionResult {
  if (!isHeroTurn(state, unitId)) return fail(state, 'Not your turn');
  const s = cloneCombat(state);
  const u = getUnit(s, unitId);
  if (!u || u.team !== 'hero') return fail(state, 'Invalid unit');
  const check = canUseConsumable(u, itemUid);
  if (!check.ok) return fail(state, check.reason ?? 'Cannot use');
  const item = (u.consumables ?? []).find((c) => c.uid === itemUid);
  const def = item ? consumableAbilityFor(u, item.defId) : null;
  if (!item || !def || !isValidTarget(s, u, def, target)) return fail(state, 'Invalid target');
  const ctx: Ctx = { s, events: [] };
  s.undo = [];
  u.consumables = (u.consumables ?? []).filter((c) => c.uid !== itemUid);
  resolveAbility(ctx, u, -1, target, false, undefined, 0, def);
  afterHeroAction(ctx, u.id);
  return { ok: true, state: s, events: ctx.events };
}

export function previewConsumable(state: CombatState, unitId: string, itemUid: string, target: Hex): AbilityPreview {
  const none: AbilityPreview = { valid: false, affected: [], outcomes: {}, summonAt: [] };
  const sim = cloneCombat(state);
  const u = getUnit(sim, unitId);
  if (!u || !canUseConsumable(u, itemUid).ok) return none;
  const item = (u.consumables ?? []).find((c) => c.uid === itemUid);
  const def = item ? consumableAbilityFor(u, item.defId) : null;
  if (!item || !def || !isValidTarget(sim, u, def, target)) return none;
  const start = u.pos;
  const affected = affectedHexes(sim, u, def, target);
  const ctx: Ctx = { s: sim, events: [], assumeHit: true };
  u.consumables = (u.consumables ?? []).filter((c) => c.uid !== itemUid);
  resolveAbility(ctx, u, -1, target, false, undefined, 0, def);
  const outcomes = summarizeOutcomes(ctx.events);
  const barrelPushes = summarizeBarrelPushes(ctx.events);
  const affectedSet = new Set(affected.map(hexKey));
  const previewAffected = [...affected];
  for (const e of ctx.events) {
    if (e.type === 'TERRAIN' && e.terrain === 'lava' && !affectedSet.has(hexKey(e.at))) {
      affectedSet.add(hexKey(e.at));
      previewAffected.push(e.at);
    }
  }
  return {
    valid: true,
    affected: previewAffected,
    outcomes,
    ...(barrelPushes.length > 0 ? { barrelPushes } : {}),
    casterTo: hexEquals(start, u.pos) ? undefined : u.pos,
    summonAt: ctx.events.flatMap((e) => (e.type === 'SUMMON' ? [e.unit.pos] : [])),
  };
}

export { canCast, consumableAbilityFor, isValidTarget, validTargets, affectedHexes } from './targeting';
