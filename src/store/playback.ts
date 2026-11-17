/** Sequential playback of engine combat events into the view layer (positions, HP, FX). */

import { playSfx, setMusicMood, type Sfx } from '../audio/audio';
import { getAbility } from '../engine/data/abilities';
import { getStatus } from '../engine/data/statuses';
import { hexDistance, type Point } from '../engine/hex';
import { getUnit } from '../engine/state';
import { getEnemy } from '../engine/data/enemies';
import type { CombatEvent, DamageSource, StatusId, VfxKind } from '../engine/types';
import { toPixel } from '../ui/layout';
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

function floatAt(get: Get, set: Set, at: Point, text: string, tone: Extract<Fx, { kind: 'float' }>['tone'], color?: string) {
  const stacked = get().fx.filter((f) => f.kind === 'float' && Math.abs(f.at.x - at.x) < 1 && f.at.y <= at.y + 1 && f.at.y > at.y - 60).length;
  addFx(get, set, { kind: 'float', at: { x: at.x, y: at.y - stacked * 15 }, text, tone, color }, 1150);
}

function patchView(get: Get, set: Set, unitId: string, patch: (v: UnitView) => Partial<UnitView>): void {
  const view = get().view;
  const v = view[unitId];
  if (!v) return;
  set({ view: { ...view, [unitId]: { ...v, ...patch(v) } } });
}

function unitPoint(get: Get, unitId: string): Point | null {
  const v = get().view[unitId];
  return v ? toPixel(v.pos) : null;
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
      return 130;
    case 'BUMP':
      return 140;
    case 'DEATH':
      return 380;
    case 'SUMMON':
      return 360;
    case 'TRAP_PLACED':
    case 'TRAP_TRIGGERED':
      return 220;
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
      if (e.backstab) return 'backstab';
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
      return 'bump';
    case 'MOVE_STEP': {
      const u = unitOf(e.unitId);
      if (u?.attributes.includes('flying')) return 'wings';
      if (u?.attributes.includes('big') || u?.boss) return 'stomp';
      return 'step';
    }
    case 'PUSH':
      return 'step';
    case 'RESOURCE':
      return 'buff';
    case 'CLEANSE':
      return 'holy';
    case 'TELEPORT':
      return 'blink';
    case 'SKIP':
      return e.reason === 'Into the pit!' ? 'pit' : null;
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
  hazard: ' from lava',
  bump: ' from the impact',
  trap: ' from the trap',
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
      pushLog(get, set, { text, tone: e.source === 'hazard' || e.source === 'trap' ? 'hazard' : e.amount > 0 ? 'damage' : 'shield' });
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
      const text = e.phase === 'COMBAT' ? 'Battle Begins' : e.phase === 'VICTORY' ? 'Room Cleared' : 'Defeat';
      const sub = e.phase === 'COMBAT' ? 'Round 1' : undefined;
      set({ banner: { text, sub, tone, tick: Date.now() }, activeUnitId: null });
      break;
    }
    case 'ROUND':
      set({ banner: { text: `Round ${e.round}`, tone: 'room', tick: Date.now() } });
      break;
    case 'TURN':
      set({ activeUnitId: e.unitId });
      break;
    case 'FACE':
      patchView(get, set, e.unitId, () => ({ facing: e.facing }));
      break;
    case 'ABILITY': {
      const caster = combat ? getUnit(combat, e.unitId) : undefined;
      const at = unitPoint(get, e.unitId);
      if (caster && caster.team === 'enemy' && at) floatAt(get, set, { x: at.x, y: at.y - 34 }, getAbility(e.abilityId).name, 'ability');
      break;
    }
    case 'MOVE_STEP':
    case 'PUSH':
      patchView(get, set, e.unitId, () => ({ pos: e.to }));
      break;
    case 'TELEPORT': {
      const color = combat && getUnit(combat, e.unitId)?.team === 'hero' ? '#a78bfa' : '#d946ef';
      addFx(get, set, { kind: 'poof', at: toPixel(e.from), color }, 650);
      patchView(get, set, e.unitId, () => ({ pos: e.to }));
      addFx(get, set, { kind: 'poof', at: toPixel(e.to), color }, 650);
      break;
    }
    case 'ATTACK': {
      const a = toPixel(e.from);
      const b = toPixel(e.to);
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      patchView(get, set, e.unitId, (v) => ({ lungeTick: v.lungeTick + 1, lunge: { x: ((b.x - a.x) / len) * 16, y: ((b.y - a.y) / len) * 16 } }));
      break;
    }
    case 'PROJECTILE': {
      const duration = Math.round(Math.min(440, 150 + 50 * hexDistance(e.from, e.to)) / get().speed);
      addFx(get, set, { kind: 'projectile', from: toPixel(e.from), to: toPixel(e.to), projectile: e.kind, duration }, duration + 40);
      break;
    }
    case 'AOE': {
      const c = toPixel(e.center);
      e.hexes.forEach((h) => {
        const p = toPixel(h);
        const angle = (Math.atan2(p.y - c.y, p.x - c.x) * 180) / Math.PI;
        addFx(
          get,
          set,
          { kind: 'vfx', at: p, vfx: e.vfx, angle: Number.isFinite(angle) ? angle : 0, delay: (hexDistance(h, e.center) * 50) / get().speed },
          900,
        );
      });
      break;
    }
    case 'DAMAGE': {
      patchView(get, set, e.unitId, (v) => ({ hp: e.hp, shield: e.shield, hitTick: v.hitTick + 1 }));
      const at = unitPoint(get, e.unitId);
      if (at) {
        if (e.backstab) floatAt(get, set, { x: at.x, y: at.y - 12 }, 'Backstab!', 'status', '#e879f9');
        if (e.amount > 0 || e.absorbed === 0) floatAt(get, set, at, `-${e.amount}`, e.heavy ? 'heavy' : 'damage');
        if (e.absorbed > 0) floatAt(get, set, at, `-${e.absorbed} shield`, 'shield');
      }
      if (e.heavy) set({ shakeTick: get().shakeTick + 1 });
      break;
    }
    case 'HEAL': {
      patchView(get, set, e.unitId, (v) => ({ hp: e.hp, healTick: v.healTick + 1 }));
      const at = unitPoint(get, e.unitId);
      if (at) floatAt(get, set, at, `+${e.amount}`, 'heal');
      break;
    }
    case 'SHIELD': {
      patchView(get, set, e.unitId, () => ({ shield: e.shield }));
      const at = unitPoint(get, e.unitId);
      if (at) floatAt(get, set, at, `+${e.amount} shield`, 'shield');
      break;
    }
    case 'STATUS': {
      const at = unitPoint(get, e.unitId);
      const def = getStatus(e.status);
      if (at) floatAt(get, set, at, def.name, 'status', def.color);
      break;
    }
    case 'CLEANSE': {
      const at = unitPoint(get, e.unitId);
      if (at) floatAt(get, set, at, 'Cleansed', 'heal');
      break;
    }
    case 'RESOURCE': {
      const at = unitPoint(get, e.unitId);
      const text = [e.mp ? `+${e.mp} MP` : '', e.ap ? `+${e.ap} AP` : ''].filter(Boolean).join(' ');
      if (at && text) floatAt(get, set, at, text, 'info');
      break;
    }
    case 'BUMP': {
      const at = unitPoint(get, e.unitId);
      const b = toPixel(e.at);
      if (at) addFx(get, set, { kind: 'bump', at: { x: (at.x + b.x) / 2, y: (at.y + b.y) / 2 } }, 600);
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
            lungeTick: 0,
            lunge: { x: 0, y: 0 },
            hitTick: 0,
            healTick: 0,
          },
        },
      });
      addFx(get, set, { kind: 'poof', at: toPixel(e.unit.pos), color: '#22d3ee' }, 650);
      break;
    }
    case 'TRAP_PLACED':
      addFx(get, set, { kind: 'trap', at: toPixel(e.trap.pos) }, 700);
      break;
    case 'TRAP_TRIGGERED':
      addFx(get, set, { kind: 'vfx', at: toPixel(e.at), vfx: 'slash', angle: 90, delay: 0 }, 800);
      break;
    case 'SKIP': {
      const at = unitPoint(get, e.unitId);
      if (at) floatAt(get, set, { x: at.x, y: at.y - 10 }, e.reason, 'info');
      break;
    }
  }
}

export async function playEvents(events: CombatEvent[], get: Get, set: Set): Promise<void> {
  for (let i = 0; i < events.length; i++) {
    applyEvent(events[i], get, set);
    // Read the speed every step so changing it mid-turn takes effect immediately.
    const delay = delayFor(events[i], events[i + 1]) / get().speed;
    if (delay > 0) await sleep(delay);
  }
}
