/**
 * Dev room: a sandbox fight built from a hand-picked setup — any heroes with any abilities and items,
 * any enemies (optionally immortal training dummies or dormant ones), and board size / terrain / edges.
 * Pure helpers over CombatState, like the rest of the engine.
 */

import { generateBoard } from './board';
import { initiativeOrder, makeEnemyUnit, makeHeroUnit } from './combat';
import { getAbility } from './data/abilities';
import { MALICE_CEILING, MAX_ABILITY_LEVEL, MAX_MALICE, MAX_ZEAL, ZEAL_CEILING } from './data/constants';
import { maliceReserve, zealReserve } from './formulas';
import { hasRoomFor, sortKit } from './kit';
import { getEnemy } from './data/enemies';
import { getItem } from './data/items';
import { MAX_RADIUS, MIN_RADIUS, type EdgeStyle, type RoomSpec } from './data/rooms';
import { hexEquals, ORIGIN, type Hex } from './hex';
import { createParty } from './run';
import { cloneCombat, facingToward, getUnit, inBoard, isObstacle, isPit, unitAt } from './state';
import { EQUIP_SLOTS, giveItem, slotsFor } from './inventory';
import { heroBlock, heroPassives, heroStats, makeItem, passiveTotal, refreshHero, unitStatsOf } from './stats';
import type { ActionResult, CombatEvent, CombatState, EquipSlot, HeroClassId, HeroRunState, ItemInstance, StanceId, Unit } from './types';

export interface DevHeroConfig {
  classId: HeroClassId;
  abilities: { id: string; level: number }[];
  items: string[];
  /** Explicit slot assignments (when set, takes precedence over auto-slotting `items`). */
  equipped?: Partial<Record<EquipSlot, string>>;
  /** Backpack items (e.g. tactical consumables). */
  backpack?: string[];
}

export interface DevEnemyConfig {
  enemyId: string;
  /** Takes damage but never loses HP. */
  immortal: boolean;
  /** Never acts. */
  dormant: boolean;
}

export type DevTerrain = 'empty' | 'light' | 'hazard';

export interface DevConfig {
  heroes: DevHeroConfig[];
  enemies: DevEnemyConfig[];
  radius: number;
  terrain: DevTerrain;
  edges: EdgeStyle;
  /** Heroes can't lose HP either. */
  godMode: boolean;
}

export const DEV_MAX_HEROES = 5;
export const DEV_MAX_ENEMIES = 12;

/** Turn a single dev setup hero into a HeroRunState (stats, slotted gear, backpack, full HP). */
export function devHeroToRunState(c: DevHeroConfig, base: HeroRunState): HeroRunState {
  const kit: { id: string; level: number; cooldown: number }[] = [];
  for (const a of c.abilities) {
    getAbility(a.id);
    if (hasRoomFor(kit, a.id)) kit.push({ id: a.id, level: Math.max(1, Math.min(MAX_ABILITY_LEVEL, a.level)), cooldown: 0 });
  }
  const abilities = sortKit(kit);
  let geared: HeroRunState = { ...base, abilities, items: [], backpack: [] };
  if (c.equipped) {
    let n = 0;
    const worn: ItemInstance[] = [];
    for (const slot of EQUIP_SLOTS) {
      const defId = c.equipped[slot];
      if (!defId) continue;
      getItem(defId);
      worn.push({ ...makeItem(defId, `${base.id}-dev${n++}`), slot });
    }
    geared = { ...geared, items: worn };
    for (const defId of c.backpack ?? []) {
      getItem(defId);
      geared = giveItem(geared, makeItem(defId, `${base.id}-dev${n++}`));
    }
  } else {
    c.items.forEach((id, n) => {
      getItem(id);
      geared = giveItem(geared, makeItem(id, `${base.id}-dev${n}`));
    });
  }
  const refreshed = refreshHero(geared);
  return { ...refreshed, hp: refreshed.maxHp };
}

/** Turn the setup's heroes into run heroes: class base stats, chosen kit and gear, full health. */
export function devParty(config: DevConfig, seed = 1): HeroRunState[] {
  const base = createParty(
    config.heroes.map((h) => h.classId),
    { rng: seed },
  );
  return base.map((hero, i) => devHeroToRunState(config.heroes[i], hero));
}

const TERRAIN: Record<DevTerrain, Pick<RoomSpec, 'pillars' | 'lavaClusters' | 'pits' | 'rubble' | 'spikes' | 'barrels' | 'leyConduits' | 'stormPylons' | 'braziers'>> = {
  empty: { pillars: 0, lavaClusters: 0, pits: 0, rubble: 0, spikes: 0, barrels: 0, leyConduits: 0, stormPylons: 0, braziers: 0 },
  light: { pillars: 4, lavaClusters: 1, pits: 1, rubble: 2, spikes: 1, barrels: 2, leyConduits: 1, stormPylons: 1, braziers: 1 },
  hazard: { pillars: 3, lavaClusters: 3, pits: 3, rubble: 2, spikes: 4, barrels: 4, leyConduits: 2, stormPylons: 2, braziers: 3 },
};

export function createDevCombat(party: HeroRunState[], config: DevConfig, seed: number): CombatState {
  const rng = { rng: seed };
  const enemies = config.enemies.slice(0, DEV_MAX_ENEMIES);
  const radius = Math.max(MIN_RADIUS, Math.min(MAX_RADIUS, config.radius));
  const scale = (3 * radius * radius + 3 * radius + 1) / 61;
  const t = TERRAIN[config.terrain];
  const spec: RoomSpec = {
    room: 1,
    theme: 'standard',
    enemies: enemies.map((e) => e.enemyId),
    boss: null,
    scaling: { hp: 1, dmg: 1 },
    pillars: Math.round(t.pillars * scale),
    lavaClusters: Math.round(t.lavaClusters * scale),
    pits: Math.round(t.pits * scale),
    rubble: Math.round(t.rubble * scale),
    spikes: Math.round(t.spikes * scale),
    barrels: Math.round(t.barrels * scale),
    leyConduits: Math.round((t.leyConduits ?? 0) * scale),
    stormPylons: Math.round((t.stormPylons ?? 0) * scale),
    braziers: Math.round((t.braziers ?? 0) * scale),
    phylactery: false,
    bonusTreasure: false,
    radius,
    edges: config.edges,
  };
  const layout = generateBoard(rng, spec, radius, party.length);
  const s: CombatState = {
    room: 1,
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
    dev: true,
  };
  party.forEach((h, i) => {
    const u = makeHeroUnit(h, layout.heroSpawns[i]);
    if (config.godMode) u.immortal = true;
    s.units.push(u);
  });
  // Bosses first, so they get the big back-row spot when there's room.
  enemies.forEach((e, i) => {
    const pos = layout.enemySpawns[i];
    if (!pos) return;
    const u = makeEnemyUnit(s, e.enemyId, pos);
    if (e.immortal) u.immortal = true;
    if (e.dormant) u.dormant = true;
    s.units.push(u);
  });
  for (const u of s.units) u.facing = facingToward(u.pos, ORIGIN, u.team === 'hero' ? 1 : 4);
  s.order = initiativeOrder(s.units);
  return s;
}

const fail = (state: CombatState, error: string): ActionResult => ({ ok: false, state, events: [], error });

/** Why an enemy can't be dropped on `h`, or null. */
export function devSpawnIssue(state: CombatState, h: Hex): string | null {
  if (!inBoard(state, h)) return 'Off the board';
  if (isObstacle(state, h) || isPit(state, h)) return 'Blocked';
  if (unitAt(state, h)) return 'Occupied';
  return null;
}

/** Drop an enemy onto the board (it joins the end of the initiative order). */
export function devSpawn(state: CombatState, enemyId: string, h: Hex, opts: { immortal?: boolean; dormant?: boolean } = {}): ActionResult {
  getEnemy(enemyId);
  const issue = devSpawnIssue(state, h);
  if (issue) return fail(state, issue);
  const s = cloneCombat(state);
  const u = makeEnemyUnit(s, enemyId, h);
  if (opts.immortal) u.immortal = true;
  if (opts.dormant) u.dormant = true;
  const hero = s.units.find((x) => x.team === 'hero' && x.alive);
  u.facing = facingToward(h, hero?.pos ?? ORIGIN, 4);
  s.units.push(u);
  if (s.phase === 'DEPLOY') s.order = initiativeOrder(s.units);
  else s.order.push(u.id);
  const events: CombatEvent[] = [
    { type: 'SUMMON', unit: JSON.parse(JSON.stringify(u)) as Unit },
    { type: 'LOG', text: `[dev] ${u.name} spawned${u.immortal ? ' (immortal)' : ''}${u.dormant ? ' (dormant)' : ''}.`, tone: 'info' },
  ];
  return { ok: true, state: s, events };
}

/** Remove a unit at once (no death throes, no on-death effects). */
export function devRemove(state: CombatState, unitId: string): ActionResult {
  const s = cloneCombat(state);
  const u = getUnit(s, unitId);
  if (!u || !u.alive) return fail(state, 'No such unit');
  u.alive = false;
  u.hp = 0;
  s.telegraphs = (s.telegraphs ?? []).filter((t) => t.unitId !== unitId);
  return { ok: true, state: s, events: [{ type: 'DEATH', unitId }] };
}

/** Flip a unit's immortal / dormant flag. */
export function devToggle(state: CombatState, unitId: string, flag: 'immortal' | 'dormant'): CombatState {
  const s = cloneCombat(state);
  const u = getUnit(s, unitId);
  if (u) {
    u[flag] = !u[flag];
    if (flag === 'immortal' && u.immortal) u.hp = u.maxHp;
  }
  return s;
}

export type DevResourceKind = 'ap' | 'mana' | 'malice' | 'prep' | 'zeal';

const RESOURCE_MAX_KEY: Record<DevResourceKind, 'maxAp' | 'maxMana' | 'maxMalice' | 'maxPrep' | 'maxZeal'> = {
  ap: 'maxAp',
  mana: 'maxMana',
  malice: 'maxMalice',
  prep: 'maxPrep',
  zeal: 'maxZeal',
};

/** Add or remove a unit's class resource in the Dev Room, clamped to [0, max]. */
export function devAdjustResource(state: CombatState, unitId: string, resource: DevResourceKind, delta: number): CombatState {
  const s = cloneCombat(state);
  const u = getUnit(s, unitId);
  if (!u || !u.alive) return state;
  const max = u[RESOURCE_MAX_KEY[resource]] ?? 0;
  if (max <= 0) return state;
  const cur = u[resource] ?? 0;
  u[resource] = Math.max(0, Math.min(max, cur + delta));
  return s;
}

/** Switch a Guardian's combat stance in the Dev Room. */
export function devSetStance(state: CombatState, unitId: string, stance: StanceId): CombatState {
  const s = cloneCombat(state);
  const u = getUnit(s, unitId);
  if (!u || !u.alive || u.stance === undefined) return state;
  u.stance = stance;
  return s;
}

/**
 * Heroes back to full: HP, AP, MP, mana and cooldowns; fallen heroes stand up where they fell (if the hex is free).
 * Doesn't touch whose turn it is.
 */
export function devRefill(state: CombatState): CombatState {
  const s = cloneCombat(state);
  for (const u of s.units) {
    if (u.team !== 'hero') continue;
    if (!u.alive) {
      if (s.units.some((o) => o.alive && o.id !== u.id && hexEquals(o.pos, u.pos)) || !inBoard(s, u.pos)) continue;
      u.alive = true;
    }
    u.hp = u.maxHp;
    u.ap = u.maxAp;
    u.mp = u.maxMp;
    u.mana = u.maxMana;
    if (u.maxMalice) u.malice = u.maxMalice;
    if (u.maxPrep) u.prep = u.maxPrep;
    if (u.maxZeal) u.zeal = u.maxZeal;
    if (u.defId === 'archer') {
      u.steady = true;
      u.steadyMoveUsed = false;
    }
    if (u.defId === 'guardian') {
      u.stance = passiveTotal(u.passives, 'bastionStart') > 0 ? 'bastion' : 'sentinel';
      u.pushesThisTurn = 0;
      u.freeMoves = 0;
      u.bastionExitBoost = false;
    }
    u.statuses = u.statuses.filter((st) => !['burn', 'bleed', 'freeze', 'stun', 'root', 'weaken', 'vulnerable', 'taunt'].includes(st.id));
    for (const a of u.abilities) a.cooldown = 0;
  }
  return s;
}

/** A sensible starting setup: one hero of each class with their starting kit, two immortal dummies. */
export function defaultDevConfig(): DevConfig {
  const party = createParty(['guardian', 'archer', 'mage'], { rng: 1 });
  return {
    heroes: party.map((h) => ({ classId: h.classId, abilities: h.abilities.map((a) => ({ id: a.id, level: 1 })), items: h.items.map((it) => it.defId) })),
    enemies: [
      { enemyId: 'brute', immortal: true, dormant: true },
      { enemyId: 'ghoul', immortal: true, dormant: false },
    ],
    radius: 4,
    terrain: 'light',
    edges: 'mixed',
    godMode: false,
  };
}

// ------------------------------------------------------------------ mid-fight hero edits

export type DevHeroEdit =
  | { kind: 'level'; index: number; level: number }
  | { kind: 'learn'; abilityId: string; level?: number; replaceIndex?: number }
  | { kind: 'forget'; index: number }
  | { kind: 'equip'; defId: string; slot?: EquipSlot }
  | { kind: 'unequip'; uid: string };

/** Apply a dev edit to a run hero: abilities (any level, any owner) and worn/backpack items. */
export function devEditHero(hero: HeroRunState, edit: DevHeroEdit, uid: string): HeroRunState {
  switch (edit.kind) {
    case 'level':
      return {
        ...hero,
        abilities: hero.abilities.map((a, i) => (i === edit.index ? { ...a, level: Math.max(1, Math.min(MAX_ABILITY_LEVEL, edit.level)) } : a)),
      };
    case 'learn': {
      getAbility(edit.abilityId);
      const lvl = Math.max(1, Math.min(MAX_ABILITY_LEVEL, edit.level ?? 1));
      if (edit.replaceIndex !== undefined && edit.replaceIndex >= 0 && edit.replaceIndex < hero.abilities.length) {
        const next = hero.abilities
          .map((a, i) => (i === edit.replaceIndex ? { id: edit.abilityId, level: lvl, cooldown: 0 } : a))
          .filter((a, i) => i === edit.replaceIndex || a.id !== edit.abilityId);
        return { ...hero, abilities: sortKit(next) };
      }
      if (!hasRoomFor(hero.abilities, edit.abilityId) || hero.abilities.some((a) => a.id === edit.abilityId)) return hero;
      return { ...hero, abilities: sortKit([...hero.abilities, { id: edit.abilityId, level: lvl, cooldown: 0 }]) };
    }
    case 'forget':
      return { ...hero, abilities: hero.abilities.filter((_, i) => i !== edit.index) };
    case 'equip': {
      getItem(edit.defId);
      const slots = slotsFor(edit.defId);
      if (slots.length === 0) {
        return giveItem(hero, makeItem(edit.defId, uid));
      }
      const slot =
        edit.slot && slots.includes(edit.slot)
          ? edit.slot
          : slots.find((sl) => !hero.items.some((it) => it.slot === sl)) ?? slots[0];
      const items = hero.items.filter((it) => it.slot !== slot);
      return refreshHero({ ...hero, items: [...items, { ...makeItem(edit.defId, uid), slot }] });
    }
    case 'unequip':
      return refreshHero({
        ...hero,
        items: hero.items.filter((it) => it.uid !== edit.uid),
        backpack: (hero.backpack ?? []).map((it) => (it?.uid === edit.uid ? null : it)),
      });
  }
}

/**
 * Rebuild a hero unit mid-fight from its (edited) run hero: stats, block, passives, max HP / MP and kit change;
 * position, facing, statuses, AP, mana and the cooldowns of abilities it kept stay as they were.
 */
export function devApplyHero(state: CombatState, hero: HeroRunState): CombatState {
  const s = cloneCombat(state);
  const u = getUnit(s, hero.id);
  if (!u) return state;
  const stats = heroStats(hero);
  const hpDelta = hero.maxHp - u.maxHp;
  const mpDelta = stats.mobility - u.maxMp;
  u.maxHp = hero.maxHp;
  u.hp = u.alive ? Math.max(1, Math.min(u.maxHp, u.hp + hpDelta)) : 0;
  if (u.immortal) u.hp = u.maxHp;
  u.maxMp = stats.mobility;
  u.mp = Math.max(0, u.mp + mpDelta);
  u.stats = unitStatsOf(stats);
  u.block = heroBlock(hero);
  u.passives = heroPassives(hero);
  u.abilities = hero.abilities.map((a) => ({ id: a.id, level: a.level, cooldown: u.abilities.find((x) => x.id === a.id)?.cooldown ?? 0 }));
  const consumables = (hero.backpack ?? []).filter((it): it is ItemInstance => !!it && !!getItem(it.defId).consumableAbility);
  u.consumables = consumables.length > 0 ? consumables.map((it) => ({ ...it })) : undefined;
  if (u.defId === 'rogue') {
    const mReserve = maliceReserve(hero);
    u.maxMalice = Math.min(MALICE_CEILING, MAX_MALICE + mReserve.maxMalice + passiveTotal(u.passives, 'maxMana') + passiveTotal(u.passives, 'maxMalice'));
    u.malice = Math.min(u.maxMalice, u.malice ?? 0);
  }
  if (u.defId === 'cleric') {
    const zReserve = zealReserve(hero);
    u.maxZeal = Math.min(ZEAL_CEILING, MAX_ZEAL + zReserve.maxZeal + passiveTotal(u.passives, 'maxMana') + passiveTotal(u.passives, 'maxZeal'));
    u.zeal = Math.min(u.maxZeal, u.zeal ?? 0);
  }
  return s;
}
