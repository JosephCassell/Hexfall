/** Sequential playback of engine combat events into the view layer (positions, HP, FX). */

import { playSfx, setMusicMood, type Sfx } from '../audio/audio';
import { getAbility } from '../engine/data/abilities';
import { getStance } from '../engine/data/stances';
import { getStatus } from '../engine/data/statuses';
import { COMBOS } from '../engine/combos';
import { hexDistance, hexEquals, hexKey, type Hex } from '../engine/hex';
import { getUnit } from '../engine/state';
import { getEnemy } from '../engine/data/enemies';
import { speedBonusGold } from '../engine/run';
import type { ComboId, CombatEvent, DamageSource, StatusId, VfxKind } from '../engine/types';
import { hexNoise, hexToWorld } from '../ui/layout';
import type { Fx, GameState, LogEntry, UnitView } from './gameStore';

type Get = () => GameState;
type Set = (partial: Partial<GameState>) => void;

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

let fxId = 0;
let logId = 0;

export function nextLogId(): number {
  return ++logId;
}

/** After restoring a saved log, keep new ids above the restored ones (they are React keys). */
export function bumpLogId(atLeast: number): void {
  logId = Math.max(logId, atLeast);
}

type FxInput = Fx extends infer T ? (T extends { id: number } ? Omit<T, 'id'> : never) : never;

function addFx(get: Get, set: Set, fx: FxInput, lifetime: number): void {
  const id = ++fxId;
  set({ fx: [...get().fx, { ...fx, id } as Fx] });
  window.setTimeout(() => set({ fx: get().fx.filter((f) => f.id !== id) }), lifetime);
}

/** Floating text over a unit's head. `liftPx` raises it on screen; floats on the same unit stack upward. */
function floatAt(
  get: Get,
  set: Set,
  unitId: string,
  text: string,
  tone: Extract<Fx, { kind: 'float' }>['tone'],
  color?: string,
  liftPx = 0,
) {
  if (!get().view[unitId]) return;
  const stacked = get().fx.filter((f) => f.kind === 'float' && f.unitId === unitId).length;
  addFx(get, set, { kind: 'float', unitId, lift: liftPx + stacked * 15, text, tone, color }, 1150);
}

function floatHex(
  get: Get,
  set: Set,
  at: Hex,
  text: string,
  tone: Extract<Fx, { kind: 'hexFloat' }>['tone'],
  color?: string,
  liftPx = 0,
) {
  const stacked = get().fx.filter((f) => f.kind === 'hexFloat' && hexDistance(f.at, at) === 0).length;
  addFx(get, set, { kind: 'hexFloat', at, lift: liftPx + stacked * 15, text, tone, color }, 1150);
}

function patchView(get: Get, set: Set, unitId: string, patch: (v: UnitView) => Partial<UnitView>): void {
  const view = get().view;
  const v = view[unitId];
  if (!v) return;
  set({ view: { ...view, [unitId]: { ...v, ...patch(v) } } });
}

/** Direction from one hex to another on the floor plane (world x/z), normalised. */
function floorDir(from: Hex, to: Hex): { x: number; z: number } {
  const a = hexToWorld(from);
  const b = hexToWorld(to);
  const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return { x: (b.x - a.x) / len, z: (b.z - a.z) / len };
}

const NUMBER_EVENTS = new Set<CombatEvent['type']>(['DAMAGE', 'HEAL', 'SHIELD', 'STATUS', 'RESOURCE', 'CLEANSE', 'SKIP']);

function delayFor(e: CombatEvent, next: CombatEvent | undefined): number {
  if (NUMBER_EVENTS.has(e.type)) return next && NUMBER_EVENTS.has(next.type) ? 70 : 300;
  switch (e.type) {
    case 'PHASE':
      return e.phase === 'COMBAT' ? 900 : 400;
    case 'ROUND':
      return 650;
    case 'TURN':
      return 320;
    case 'ABILITY':
      return 120;
    case 'MOVE_STEP':
      return 170;
    case 'TELEPORT':
      return 300;
    case 'ATTACK':
      return 170;
    case 'PROJECTILE':
      return Math.min(440, 150 + 50 * hexDistance(e.from, e.to));
    case 'AOE':
      return 200;
    case 'PUSH':
    case 'BARREL_PUSH':
      return 130;
    case 'BUMP':
    case 'BARREL_BUMP':
      return 140;
    case 'DEATH':
      return 380;
    case 'SUMMON':
      return 360;
    case 'TRAP_PLACED':
    case 'TRAP_TRIGGERED':
      return 220;
    case 'AVOID':
      return 300;
    case 'REACTION':
      return 260;
    case 'STANCE':
      return 240;
    case 'EXPLODE':
      return 420;
    case 'COMBO':
      return 260;
    case 'TELEGRAPH':
      return 700;
    case 'TELEGRAPH_END':
      return 120;
    case 'OBJECTIVE':
      return 500;
    case 'ESCAPE':
      return 340;
    case 'VAULT_FEATURE':
      return 320;
    case 'VAULT_CHEST':
      return 380;
    case 'VAULT_PICKUP':
      return 260;
    default:
      return 0;
  }
}

const VFX_SFX: Record<VfxKind, Sfx | null> = {
  slash: 'slash',
  smash: 'smash',
  pulse: 'arcane',
  fire: 'fire',
  frost: 'frost',
  holy: 'holy',
  shadow: 'shadow',
  arcane: 'arcane',
  heal: 'heal',
  poison: 'poison',
  void: 'shadow',
  lightning: 'lightning',
  none: null,
};

const STATUS_SFX: Record<StatusId, Sfx> = {
  burn: 'burn',
  bleed: 'bleed',
  freeze: 'freeze',
  stun: 'stun',
  root: 'curse',
  weaken: 'curse',
  vulnerable: 'curse',
  empower: 'buff',
  haste: 'buff',
  regen: 'buff',
  taunt: 'roar',
  guard: 'buff',
  elusive: 'buff',
  veil: 'buff',
  focus: 'buff',
  chill: 'freeze',
};

const COMBO_SFX: Record<ComboId, Sfx> = {
  shatter: 'heavy',
  rupture: 'bleed',
  uproot: 'heavy',
  detonate: 'fire',
  purge: 'holy',
  conduit: 'lightning',
  extinguish: 'sizzle',
  thaw: 'sizzle',
};

function soundFor(e: CombatEvent, get: Get): Sfx | null {
  const combat = get().combat;
  const unitOf = (id: string) => (combat ? getUnit(combat, id) : undefined);
  switch (e.type) {
    case 'PHASE':
      if (e.phase === 'COMBAT') setMusicMood(combat?.units.some((u) => u.boss) ? 'boss' : 'battle');
      if (e.phase === 'VICTORY' || e.phase === 'DEFEAT') setMusicMood('calm');
      return e.phase === 'COMBAT' ? 'battle' : e.phase === 'VICTORY' ? 'victory' : e.phase === 'DEFEAT' ? 'defeat' : null;
    case 'ROUND':
      return 'round';
    case 'TURN': {
      const u = unitOf(e.unitId);
      if (!u) return null;
      if (u.team === 'hero') return 'turn';
      if (u.boss) return 'roar';
      return getEnemy(u.defId).ai === 'melee' ? 'growl' : 'cackle';
    }
    case 'ABILITY':
      return getAbility(e.abilityId).projectile ? 'whoosh' : null;
    case 'AOE':
      return VFX_SFX[e.vfx];
    case 'DAMAGE':
      if (e.amount + e.absorbed <= 0) return null;
      if (e.backstab || e.crit) return 'backstab';
      if (e.source === 'hazard') return 'sizzle';
      if (e.source === 'dot') return 'hit';
      return e.heavy ? 'heavy' : 'hit';
    case 'HEAL':
      return 'heal';
    case 'SHIELD':
      return 'shield';
    case 'STATUS':
      return STATUS_SFX[e.status] ?? 'status';
    case 'DEATH':
      return 'death';
    case 'SUMMON':
      return 'summon';
    case 'TRAP_PLACED':
    case 'TRAP_TRIGGERED':
      return 'trap';
    case 'BUMP':
    case 'BARREL_BUMP':
      return 'bump';
    case 'MOVE_STEP': {
      const u = unitOf(e.unitId);
      if (u?.attributes.includes('flying')) return 'wings';
      if (u?.attributes.includes('big') || u?.boss) return 'stomp';
      return 'step';
    }
    case 'PUSH':
    case 'BARREL_PUSH':
      return 'step';
    case 'RESOURCE':
      return 'buff';
    case 'STANCE':
      return e.to === 'bastion' ? 'shield' : e.to === 'vanguard' ? 'roar' : 'buff';
    case 'CLEANSE':
      return 'holy';
    case 'TELEPORT':
      return 'blink';
    case 'SKIP':
      return e.reason === 'Into the pit!' || e.reason === 'Into the abyss!' ? 'pit' : null;
    case 'AVOID':
      return e.reason === 'block' ? 'shield' : 'step';
    case 'EXPLODE':
      return 'fire';
    case 'COMBO':
      return COMBO_SFX[e.combo];
    case 'TELEGRAPH':
      return 'roar';
    case 'OBJECTIVE':
      return e.objective.status === 'done' ? 'levelup' : 'curse';
    case 'ESCAPE':
      return 'blink';
    case 'VAULT_FEATURE':
      return e.outcome === 'claimed' ? 'levelup' : e.outcome === 'smashed' ? 'heavy' : 'pit';
    case 'VAULT_CHEST':
      return 'buff';
    case 'VAULT_PICKUP':
      return e.lost ? 'pit' : e.item ? 'levelup' : 'mana';
    default:
      return null;
  }
}

const LOG_LIMIT = 150;

function pushLog(get: Get, set: Set, entry: Omit<LogEntry, 'id'>): void {
  set({ log: [...get().log, { ...entry, id: nextLogId() }].slice(-LOG_LIMIT) });
}

const DAMAGE_SOURCE_TEXT: Record<DamageSource, string> = {
  attack: '',
  dot: ' over time',
  hazard: ' from the terrain',
  bump: ' from the impact',
  trap: ' from the trap',
  explosion: ' from the blast',
  thorns: ' from thorns',
  fall: ' from the fall',
};

/** Chronicle lines for numeric events (the engine only logs actions, deaths and hazards). */
function logEvent(e: CombatEvent, get: Get, set: Set): void {
  const combat = get().combat;
  const nameOf = (id: string) => (combat ? getUnit(combat, id)?.name : undefined) ?? 'Someone';
  switch (e.type) {
    case 'ROUND':
      pushLog(get, set, { text: `Round ${e.round}`, tone: 'header' });
      break;
    case 'DAMAGE': {
      if (e.amount + e.absorbed <= 0) break;
      const blocked = e.absorbed > 0 ? (e.amount > 0 ? ` (${e.absorbed} blocked)` : '') : '';
      const text =
        e.amount > 0
          ? `${nameOf(e.unitId)} takes ${e.amount} damage${DAMAGE_SOURCE_TEXT[e.source]}${blocked}.`
          : `${nameOf(e.unitId)}'s shield absorbs ${e.absorbed}${DAMAGE_SOURCE_TEXT[e.source]}.`;
      pushLog(get, set, {
        text,
        tone: e.source === 'hazard' || e.source === 'trap' || e.source === 'explosion' ? 'hazard' : e.amount > 0 ? 'damage' : 'shield',
      });
      break;
    }
    case 'HEAL':
      pushLog(get, set, { text: `${nameOf(e.unitId)} recovers ${e.amount} HP.`, tone: 'heal' });
      break;
    case 'SHIELD':
      pushLog(get, set, { text: `${nameOf(e.unitId)} gains ${e.amount} shield.`, tone: 'shield' });
      break;
    case 'STATUS': {
      const def = getStatus(e.status);
      const text = def.harmful
        ? `${nameOf(e.unitId)} suffers ${def.name} (${e.duration}).`
        : `${nameOf(e.unitId)} gains ${def.name} (${e.duration}).`;
      pushLog(get, set, { text, tone: 'status', color: def.color });
      break;
    }
    case 'CLEANSE':
      pushLog(get, set, { text: `${nameOf(e.unitId)} is cleansed.`, tone: 'heal' });
      break;
    case 'LOG':
      pushLog(get, set, { text: e.text, tone: e.tone ?? 'info' });
      break;
    default:
      break;
  }
}

function applyEvent(e: CombatEvent, get: Get, set: Set): void {
  logEvent(e, get, set);
  const sfx = soundFor(e, get);
  if (sfx) playSfx(sfx);
  const combat = get().combat;
  switch (e.type) {
    case 'PHASE': {
      if (e.phase === 'DEPLOY') break;
      const tone = e.phase === 'COMBAT' ? 'player' : e.phase === 'VICTORY' ? 'victory' : 'defeat';
      const text =
        e.phase === 'COMBAT'
          ? 'Battle Begins'
          : combat?.vault
            ? e.phase === 'VICTORY'
              ? 'Vault Escaped'
              : 'Lost in the Collapse'
            : e.phase === 'VICTORY'
              ? 'Room Cleared'
              : 'Defeat';
      const speed = e.phase === 'VICTORY' && combat && !combat.vault ? speedBonusGold(combat) : 0;
      const sub = e.phase === 'COMBAT' ? 'Round 1' : speed > 0 ? `Speed bonus: +${speed} gold` : undefined;
      set({ banner: { text, sub, tone, tick: Date.now() }, activeUnitId: null });
      break;
    }
    case 'ROUND':
      set({ banner: { text: `Round ${e.round}`, tone: 'room', tick: Date.now() } });
      break;
    case 'TURN':
      set({ activeUnitId: e.unitId, cameraCue: { tick: (get().cameraCue?.tick ?? 0) + 1, unitId: e.unitId } });
      break;
    case 'FACE':
      patchView(get, set, e.unitId, () => ({ facing: e.facing }));
      break;
    case 'ABILITY': {
      const caster = combat ? getUnit(combat, e.unitId) : undefined;
      patchView(get, set, e.unitId, (v) => ({
        castTick: v.castTick + 1,
        castAbilityId: e.abilityId,
        projectileCast: !!getAbility(e.abilityId).projectile,
      }));
      // During enemy actions the follow camera looks at what's being hit.
      if (caster?.team === 'enemy') set({ cameraCue: { tick: (get().cameraCue?.tick ?? 0) + 1, hex: e.target } });
      if (caster && caster.team === 'enemy') floatAt(get, set, e.unitId, getAbility(e.abilityId).name, 'ability', undefined, 34);
      break;
    }
    case 'MOVE_STEP':
    case 'PUSH':
      patchView(get, set, e.unitId, () => ({ pos: e.to, motion: e.type === 'PUSH' ? 'push' : 'walk' }));
      break;
    case 'TELEPORT': {
      const color = combat && getUnit(combat, e.unitId)?.team === 'hero' ? '#a78bfa' : '#d946ef';
      addFx(get, set, { kind: 'poof', at: e.from, color }, 650);
      patchView(get, set, e.unitId, () => ({ pos: e.to, motion: 'teleport' }));
      addFx(get, set, { kind: 'poof', at: e.to, color }, 650);
      break;
    }
    case 'ATTACK': {
      const lunge = floorDir(e.from, e.to);
      patchView(get, set, e.unitId, (v) => ({ lungeTick: v.lungeTick + 1, lunge }));
      break;
    }
    case 'PROJECTILE': {
      const duration = Math.round(Math.min(440, 150 + 50 * hexDistance(e.from, e.to)) / get().speed);
      addFx(get, set, { kind: 'projectile', from: e.from, to: e.to, projectile: e.kind, duration }, duration + 40);
      break;
    }
    case 'AOE': {
      e.hexes.forEach((h) => {
        // Floor-plane angle (radians) pointing away from the blast centre; 0 for the centre itself.
        const d = floorDir(e.center, h);
        const angle = hexDistance(h, e.center) === 0 ? 0 : Math.atan2(d.z, d.x);
        addFx(get, set, { kind: 'vfx', at: h, vfx: e.vfx, angle, delay: (hexDistance(h, e.center) * 50) / get().speed }, 900);
      });
      break;
    }
    case 'DAMAGE': {
      if (e.immune) floatAt(get, set, e.unitId, 'Resisted', 'status', '#a5b4fc', 10);
      patchView(get, set, e.unitId, (v) => ({ hp: e.hp, shield: e.shield, hitTick: v.hitTick + 1 }));
      if (e.backstab) floatAt(get, set, e.unitId, 'Backstab!', 'status', '#e879f9', 12);
      if (e.crit) floatAt(get, set, e.unitId, 'Crit!', 'status', '#fbbf24', 12);
      if (e.amount > 0 || e.absorbed === 0) floatAt(get, set, e.unitId, `-${e.amount}`, e.heavy ? 'heavy' : 'damage');
      if (e.absorbed > 0) floatAt(get, set, e.unitId, `-${e.absorbed} shield`, 'shield');
      if (e.heavy) set({ shakeTick: get().shakeTick + 1 });
      break;
    }
    case 'HEAL': {
      patchView(get, set, e.unitId, (v) => ({ hp: e.hp, healTick: v.healTick + 1 }));
      floatAt(get, set, e.unitId, `+${e.amount}`, 'heal');
      break;
    }
    case 'SHIELD': {
      patchView(get, set, e.unitId, () => ({ shield: e.shield }));
      floatAt(get, set, e.unitId, `+${e.amount} shield`, 'shield');
      break;
    }
    case 'STATUS': {
      const def = getStatus(e.status);
      floatAt(get, set, e.unitId, def.name, 'status', def.color);
      break;
    }
    case 'CLEANSE': {
      floatAt(get, set, e.unitId, 'Cleansed', 'heal');
      break;
    }
    case 'RESOURCE': {
      if (e.newHp !== undefined) patchView(get, set, e.unitId, () => ({ hp: e.newHp }));
      const text = [
        e.hp ? `${e.hp > 0 ? '+' : ''}${e.hp} HP` : '',
        e.mp ? `+${e.mp} MP` : '',
        e.ap ? `+${e.ap} AP` : '',
        e.mana ? `+${e.mana} Mana` : '',
        e.malice ? `+${e.malice} Malice` : '',
        e.prep ? `+${e.prep} Prep` : '',
        e.zeal ? `+${e.zeal} Zeal` : '',
      ].filter(Boolean).join(' ');
      const hpLossOnly = !!e.hp && e.hp < 0 && !e.mp && !e.ap && !e.mana && !e.malice && !e.prep && !e.zeal;
      if (text) {
        floatAt(
          get,
          set,
          e.unitId,
          text,
          hpLossOnly ? 'damage' : 'info',
          hpLossOnly ? '#fb7185' : e.zeal && !e.mp && !e.ap && !e.mana ? '#fde047' : undefined,
        );
      }
      break;
    }
    case 'STANCE': {
      const st = getStance(e.to);
      floatAt(get, set, e.unitId, `${st.name}!`, 'status', st.color, 20);
      break;
    }
    case 'BUMP': {
      const at = get().view[e.unitId]?.pos;
      if (at) addFx(get, set, { kind: 'bump', at, toward: e.at }, 600);
      break;
    }
    case 'DEATH':
      patchView(get, set, e.unitId, () => ({ alive: false, dying: true, hp: 0, shield: 0 }));
      window.setTimeout(() => patchView(get, set, e.unitId, () => ({ dying: false })), 520);
      break;
    case 'SUMMON': {
      const view = get().view;
      set({
        view: {
          ...view,
          [e.unit.id]: {
            pos: e.unit.pos,
            facing: e.unit.facing,
            hp: e.unit.hp,
            shield: 0,
            alive: true,
            dying: false,
            motion: 'walk',
            castTick: 0,
            lungeTick: 0,
            lunge: { x: 0, z: 1 },
            hitTick: 0,
            healTick: 0,
          },
        },
      });
      addFx(get, set, { kind: 'poof', at: e.unit.pos, color: '#22d3ee' }, 650);
      break;
    }
    case 'TRAP_PLACED':
      addFx(get, set, { kind: 'trap', at: e.trap.pos }, 700);
      break;
    case 'TRAP_TRIGGERED':
      addFx(get, set, { kind: 'vfx', at: e.at, vfx: 'slash', angle: Math.PI / 2, delay: 0 }, 800);
      break;
    case 'SKIP': {
      floatAt(get, set, e.unitId, e.reason, 'info', undefined, 10);
      break;
    }
    case 'AVOID': {
      const text = e.reason === 'miss' ? 'Miss' : e.reason === 'dodge' ? 'Dodged!' : 'Blocked!';
      const color = e.reason === 'miss' ? '#cbd5e1' : e.reason === 'dodge' ? '#fbbf24' : '#93c5fd';
      floatAt(get, set, e.unitId, text, 'status', color, 10);
      break;
    }
    case 'REACTION':
      floatAt(get, set, e.unitId, 'Reaction!', 'ability', '#38bdf8', 34);
      break;
    case 'BARREL_PUSH': {
      const fromKey = hexKey(e.from);
      const list = get().movingBarrels;
      const idx = list.findIndex((b) => hexEquals(b.pos, e.from));
      const next =
        idx !== -1
          ? list.map((b, i) => (i === idx ? { ...b, from: e.from, pos: e.to, tick: b.tick + 1 } : b))
          : [
              ...list,
              {
                id: `mb-${fromKey}-${Date.now()}-${Math.random()}`,
                from: e.from,
                pos: e.to,
                rotY: hexNoise(e.from) * Math.PI * 2,
                tick: 1,
              },
            ];
      set({
        ghostBarrels: get().ghostBarrels.filter((g) => g !== fromKey),
        movingBarrels: next,
      });
      break;
    }
    case 'BARREL_BUMP': {
      addFx(get, set, { kind: 'poof', at: e.at, color: '#fbbf24' }, 450);
      break;
    }
    case 'EXPLODE': {
      set({ movingBarrels: get().movingBarrels.filter((b) => !hexEquals(b.pos, e.at)) });
      e.hexes.forEach((h) => {
        const d = floorDir(e.at, h);
        const angle = hexDistance(h, e.at) === 0 ? 0 : Math.atan2(d.z, d.x);
        addFx(get, set, { kind: 'vfx', at: h, vfx: 'fire', angle, delay: (hexDistance(h, e.at) * 60) / get().speed }, 900);
      });
      set({ shakeTick: get().shakeTick + 1 });
      break;
    }
    case 'TERRAIN': {
      // The board drew the barrel until now; let it go.
      const k = hexKey(e.at);
      set({ ghostBarrels: get().ghostBarrels.filter((g) => g !== k) });
      break;
    }
    case 'COMBO': {
      const c = COMBOS[e.combo];
      floatAt(get, set, e.unitId, `${c.name}!`, 'status', c.color, 22);
      break;
    }
    case 'TELEGRAPH': {
      set({ telegraphs: [...get().telegraphs.filter((t) => t.id !== e.telegraph.id), e.telegraph] });
      floatAt(get, set, e.telegraph.unitId, 'Winding up!', 'ability', '#f97316', 50);
      set({ banner: { text: getAbility(e.telegraph.abilityId).name, sub: 'Get clear of the marked hexes — or interrupt it', tone: 'enemy', tick: Date.now() } });
      break;
    }
    case 'TELEGRAPH_END':
      set({ telegraphs: get().telegraphs.filter((t) => t.id !== e.id) });
      break;
    case 'OBJECTIVE': {
      const done = e.objective.status === 'done';
      set({ banner: { text: done ? 'Objective Complete' : 'Objective Failed', sub: done ? 'Bonus treasure awaits' : 'The phylactery bonus is lost', tone: done ? 'victory' : 'enemy', tick: Date.now() } });
      break;
    }
    case 'ESCAPE': {
      const foe = e.unitId.startsWith('e');
      addFx(get, set, { kind: 'poof', at: e.at, color: foe ? '#f59e0b' : '#34d399' }, 650);
      patchView(get, set, e.unitId, () => ({ alive: false, dying: false }));
      floatHex(get, set, e.at, foe ? 'Fled!' : 'Escaped!', foe ? 'status' : 'heal', foe ? '#f59e0b' : '#34d399', 16);
      break;
    }
    case 'VAULT_FEATURE': {
      set({ ghostFeatures: get().ghostFeatures.filter((f) => f.id !== e.featureId) });
      const color = e.outcome === 'claimed' ? '#4ade80' : e.outcome === 'smashed' ? '#f43f5e' : '#64748b';
      addFx(get, set, { kind: 'poof', at: e.pos, color }, 650);
      if (e.outcome === 'claimed') floatHex(get, set, e.pos, 'Unlocked!', 'heal', '#4ade80', 18);
      else if (e.outcome === 'smashed') {
        floatHex(get, set, e.pos, 'Smashed!', 'heavy', '#fb7185', 18);
        if (e.unitId) floatAt(get, set, e.unitId, 'Cursed!', 'status', '#e879f9', 22);
      }
      break;
    }
    case 'VAULT_CHEST': {
      set({ hiddenLoot: get().hiddenLoot.filter((id) => id !== e.chest.id) });
      addFx(get, set, { kind: 'poof', at: e.chest.pos, color: '#fbbf24' }, 650);
      floatHex(get, set, e.chest.pos, 'Chest!', 'heal', '#fcd34d', 18);
      break;
    }
    case 'VAULT_PICKUP': {
      set({ ghostLoot: get().ghostLoot.filter((l) => l.id !== e.lootId), hiddenLoot: get().hiddenLoot.filter((id) => id !== e.lootId) });
      if (e.lost) {
        addFx(get, set, { kind: 'poof', at: e.pos, color: '#64748b' }, 650);
      } else if (e.gold) {
        addFx(get, set, { kind: 'poof', at: e.pos, color: '#facc15' }, 500);
        floatHex(get, set, e.pos, `+${e.gold} gold`, 'heal', '#facc15', 18);
      } else if (e.item) {
        addFx(get, set, { kind: 'poof', at: e.pos, color: '#fbbf24' }, 650);
        floatHex(get, set, e.pos, 'Looted!', 'heal', '#fcd34d', 18);
      }
      break;
    }
  }
}

let playbackGen = 0;

/** Abandon any playback in flight (e.g. leaving a fight mid-animation): it stops applying events at its next step. */
export function cancelPlayback(): void {
  playbackGen++;
}

/** Resolves true when every event played, false if the playback was cancelled part-way. */
export async function playEvents(events: CombatEvent[], get: Get, set: Set): Promise<boolean> {
  const gen = playbackGen;
  for (let i = 0; i < events.length; i++) {
    if (gen !== playbackGen) return false;
    applyEvent(events[i], get, set);
    // Read the speed every step so changing it mid-turn takes effect immediately.
    const delay = delayFor(events[i], events[i + 1]) / get().speed;
    if (delay > 0) await sleep(delay);
  }
  return gen === playbackGen;
}
