import { create } from 'zustand';
import { playSfx, setMusicMood, startMusic, unlockAudio } from '../audio/audio';
import {
  createCombat,
  deployHero,
  endHeroTurn,
  heroMoveOptions,
  moveUnit,
  setFacing,
  startBattle,
  switchHero,
  undoMove,
  useAbility,
} from '../engine/combat';
import { FINAL_ROOM } from '../engine/data/constants';
import { hexEquals, hexKey, type Hex, type Point } from '../engine/hex';
import { random, type RngHolder } from '../engine/rng';
import {
  applyDraftChoice,
  createParty,
  generateDraftOffers,
  recoverParty,
  syncPartyFromCombat,
  type DraftChoice,
  type DraftOffer,
} from '../engine/run';
import { activeUnit, getUnit, isDeployHex, livingUnits, unitAt } from '../engine/state';
import { abilityAt, canCast, isValidTarget, targetIssue } from '../engine/targeting';
import type { ActionResult, CombatState, HeroClassId, HeroRunState, LogTone, ProjectileKind, VfxKind } from '../engine/types';
import { bumpLogId, nextLogId, playEvents } from './playback';
import { clearRun, loadRun, saveRun } from './persist';

export type Screen = 'select' | 'combat' | 'draft' | 'victory' | 'defeat';

/** Animation speed multiplier for combat playback. */
export type PlaybackSpeed = 1 | 2 | 3;
export const PLAYBACK_SPEEDS: PlaybackSpeed[] = [1, 2, 3];
const SPEED_KEY = 'hexfall.speed';

function loadSpeed(): PlaybackSpeed {
  try {
    const n = Number(localStorage.getItem(SPEED_KEY));
    return (PLAYBACK_SPEEDS as number[]).includes(n) ? (n as PlaybackSpeed) : 1;
  } catch {
    return 1;
  }
}

export interface UnitView {
  pos: Hex;
  facing: number;
  hp: number;
  shield: number;
  alive: boolean;
  dying: boolean;
  lungeTick: number;
  lunge: Point;
  hitTick: number;
  healTick: number;
}

export type FloatTone = 'damage' | 'heavy' | 'heal' | 'shield' | 'status' | 'info' | 'ability';

export type Fx =
  | { id: number; kind: 'projectile'; from: Point; to: Point; projectile: ProjectileKind; duration: number }
  | { id: number; kind: 'float'; at: Point; text: string; tone: FloatTone; color?: string }
  | { id: number; kind: 'vfx'; at: Point; vfx: VfxKind; angle: number; delay: number }
  | { id: number; kind: 'bump'; at: Point }
  | { id: number; kind: 'poof'; at: Point; color: string }
  | { id: number; kind: 'trap'; at: Point };

export interface Banner {
  text: string;
  sub?: string;
  tone: 'player' | 'enemy' | 'victory' | 'defeat' | 'room';
  tick: number;
}

export interface LogEntry {
  id: number;
  text: string;
  tone: LogTone;
  /** Overrides the tone colour (statuses use their own colour). */
  color?: string;
}

export interface RunStats {
  kills: number;
  turns: number;
  damageDealt: number;
}

export interface GameState {
  screen: Screen;
  rng: number;
  party: HeroRunState[];
  room: number;
  combat: CombatState | null;
  view: Record<string, UnitView>;
  fx: Fx[];
  log: LogEntry[];
  isAnimating: boolean;
  activeUnitId: string | null;
  banner: Banner | null;
  shakeTick: number;
  selectedUnitId: string | null;
  selectedAbility: number | null;
  hoverHex: Hex | null;
  inspectUnitId: string | null;
  draftOffers: DraftOffer[];
  draftChoices: Record<string, DraftChoice>;
  stats: RunStats;
  speed: PlaybackSpeed;

  setSpeed: (speed: PlaybackSpeed) => void;
  /** Step through 1× → 2× → 3× → 1×. */
  cycleSpeed: () => void;
  startRun: (classIds: HeroClassId[]) => void;
  /** Resume the run saved in localStorage (no-op if there is none). */
  continueRun: () => void;
  /** Delete the saved run. */
  discardRun: () => void;
  backToMenu: () => void;
  selectUnit: (id: string | null) => void;
  selectAbility: (index: number | null) => void;
  setHover: (h: Hex | null) => void;
  clickHex: (h: Hex) => void;
  /** Ends the active hero's turn, or starts the battle during deployment. */
  endTurn: () => void;
  /** Revert the controlled hero's last move (until they use an ability). */
  undoMove: () => void;
  /** Turn the controlled hero to face a direction (0–5), when allowed. */
  faceDirection: (dir: number) => void;
  cycleHero: () => void;
  setDraftChoice: (heroId: string, choice: DraftChoice | undefined) => void;
  confirmDraft: () => void;
}

/** Save after every settled change to the run; finished runs delete their save. */
function persistRun(s: GameState, prev: GameState): void {
  const changed =
    s.screen !== prev.screen ||
    s.combat !== prev.combat ||
    s.party !== prev.party ||
    s.room !== prev.room ||
    s.draftChoices !== prev.draftChoices ||
    s.draftOffers !== prev.draftOffers ||
    (prev.isAnimating && !s.isAnimating);
  if (!changed) return;
  if (s.screen === 'victory' || s.screen === 'defeat') {
    clearRun();
    return;
  }
  if (s.screen !== 'combat' && s.screen !== 'draft') return;
  saveRun({
    screen: s.screen,
    party: s.party,
    room: s.room,
    combat: s.combat,
    stats: s.stats,
    rng: s.rng,
    log: s.log,
    draftOffers: s.draftOffers,
    draftChoices: s.draftChoices,
  });
}

export function viewFromCombat(combat: CombatState, prev: Record<string, UnitView> = {}): Record<string, UnitView> {
  const out: Record<string, UnitView> = {};
  for (const u of combat.units) {
    const p = prev[u.id];
    out[u.id] = {
      pos: u.pos,
      facing: u.facing,
      hp: u.hp,
      shield: u.shield,
      alive: u.alive,
      // Only true while the death animation plays; afterwards the token is removed for good.
      dying: !u.alive && (p?.dying ?? false),
      lungeTick: p?.lungeTick ?? 0,
      lunge: p?.lunge ?? { x: 0, y: 0 },
      hitTick: p?.hitTick ?? 0,
      healTick: p?.healTick ?? 0,
    };
  }
  return out;
}

function withRng<T>(get: () => GameState, set: (p: Partial<GameState>) => void, fn: (rng: RngHolder) => T): T {
  const holder = { rng: get().rng };
  const result = fn(holder);
  set({ rng: holder.rng });
  return result;
}

/** The hero the player controls right now: the active hero in combat, else the first hero. */
function controlledHero(combat: CombatState): string | null {
  if (combat.phase === 'DEPLOY') return livingUnits(combat, 'hero')[0]?.id ?? null;
  const u = activeUnit(combat);
  return u && u.team === 'hero' ? u.id : null;
}

export const useGame = create<GameState>((set, get) => {
  const startRoom = (room: number) => {
    const seed = withRng(get, set, (rng) => Math.floor(random(rng) * 2 ** 31));
    const combat = createCombat(get().party, room, seed);
    setMusicMood('calm');
    playSfx('door');
    set({
      screen: 'combat',
      room,
      combat,
      view: viewFromCombat(combat),
      fx: [],
      log: [{ id: nextLogId(), text: `— Room ${room} —`, tone: 'header' }],
      isAnimating: false,
      activeUnitId: null,
      selectedUnitId: controlledHero(combat),
      selectedAbility: null,
      hoverHex: null,
      inspectUnitId: null,
      banner: {
        text: combat.units.some((u) => u.boss) ? 'Boss Chamber' : `Room ${room}`,
        sub: 'Deploy your party in the bottom two rows',
        tone: 'room',
        tick: Date.now(),
      },
    });
  };

  const finishRoom = () => {
    const { combat, party, room } = get();
    if (!combat) return;
    if (combat.phase === 'DEFEAT') {
      set({ screen: 'defeat' });
      return;
    }
    const synced = syncPartyFromCombat(party, combat);
    if (room >= FINAL_ROOM) {
      set({ party: synced, screen: 'victory' });
      return;
    }
    const recovered = recoverParty(synced);
    const offers = withRng(get, set, (rng) => generateDraftOffers(recovered, rng));
    setMusicMood('calm');
    set({ party: recovered, draftOffers: offers, draftChoices: {}, screen: 'draft' });
  };

  const applyResult = (result: ActionResult, after?: () => void) => {
    if (!result.ok) return;
    set({ combat: result.state, isAnimating: true });
    const kills = result.events.filter((e) => e.type === 'DEATH' && getUnit(result.state, e.unitId)?.team === 'enemy').length;
    const dealt = result.events.reduce(
      (sum, e) => (e.type === 'DAMAGE' && getUnit(result.state, e.unitId)?.team === 'enemy' ? sum + e.amount + e.absorbed : sum),
      0,
    );
    const rounds = result.events.filter((e) => e.type === 'ROUND' || (e.type === 'PHASE' && e.phase === 'COMBAT')).length;
    const stats = get().stats;
    set({ stats: { kills: stats.kills + kills, turns: stats.turns + rounds, damageDealt: stats.damageDealt + dealt } });

    playEvents(result.events, get, set).then(() => {
      const combat = get().combat;
      if (!combat) return;
      set({ view: viewFromCombat(combat, get().view), isAnimating: false, activeUnitId: activeUnit(combat)?.id ?? null });
      after?.();
      if (combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') {
        window.setTimeout(finishRoom, 1300);
        return;
      }
      const hero = controlledHero(combat);
      if (hero !== get().selectedUnitId) set({ selectedUnitId: hero, selectedAbility: null });
    });
  };

  /** True unless it's a hero's turn and nothing is animating. */
  const locked = () => {
    const { isAnimating, combat } = get();
    if (isAnimating || !combat || combat.phase !== 'COMBAT') return true;
    return activeUnit(combat)?.team !== 'hero';
  };
  const deploying = () => {
    const { isAnimating, combat } = get();
    return !isAnimating && combat?.phase === 'DEPLOY';
  };

  return {
    screen: 'select',
    rng: (Date.now() ^ 0x5f3759df) | 0,
    party: [],
    room: 1,
    combat: null,
    view: {},
    fx: [],
    log: [],
    isAnimating: false,
    activeUnitId: null,
    banner: null,
    shakeTick: 0,
    selectedUnitId: null,
    selectedAbility: null,
    hoverHex: null,
    inspectUnitId: null,
    draftOffers: [],
    draftChoices: {},
    stats: { kills: 0, turns: 0, damageDealt: 0 },
    speed: loadSpeed(),

    setSpeed: (speed) => {
      try {
        localStorage.setItem(SPEED_KEY, String(speed));
      } catch {
        /* storage unavailable: the setting just won't persist */
      }
      set({ speed });
    },

    cycleSpeed: () => {
      const i = PLAYBACK_SPEEDS.indexOf(get().speed);
      get().setSpeed(PLAYBACK_SPEEDS[(i + 1) % PLAYBACK_SPEEDS.length]);
    },

    startRun: (classIds) => {
      unlockAudio();
      startMusic();
      const party = withRng(get, set, (rng) => createParty(classIds, rng));
      set({ party, stats: { kills: 0, turns: 0, damageDealt: 0 } });
      startRoom(1);
    },

    continueRun: () => {
      const run = loadRun();
      if (!run) return;
      unlockAudio();
      startMusic();
      bumpLogId(run.log.reduce((m, l) => Math.max(m, l.id), 0));
      const combat = run.combat;
      set({
        screen: run.screen,
        party: run.party,
        room: run.room,
        rng: run.rng,
        stats: run.stats,
        combat,
        log: run.log as LogEntry[],
        draftOffers: run.draftOffers,
        draftChoices: run.draftChoices,
        view: combat ? viewFromCombat(combat) : {},
        fx: [],
        isAnimating: false,
        activeUnitId: combat ? (activeUnit(combat)?.id ?? null) : null,
        selectedUnitId: combat ? controlledHero(combat) : null,
        selectedAbility: null,
        hoverHex: null,
        inspectUnitId: null,
        banner: run.screen === 'combat' ? { text: `Room ${run.room}`, sub: 'Run resumed', tone: 'room', tick: Date.now() } : null,
      });
      if (run.screen !== 'combat' || !combat) {
        setMusicMood('calm');
        return;
      }
      if (combat.phase === 'COMBAT') setMusicMood(combat.units.some((u) => u.boss && u.alive) ? 'boss' : 'battle');
      else setMusicMood('calm');
      // Saved in the moment between the last blow and the draft: carry on to the next screen.
      if (combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') window.setTimeout(finishRoom, 600);
    },

    discardRun: () => clearRun(),

    backToMenu: () => {
      setMusicMood('menu');
      set({ screen: 'select', combat: null, party: [], view: {}, fx: [] });
    },

    selectUnit: (id) => {
      const combat = get().combat;
      if (deploying()) {
        if (id) set({ selectedUnitId: id });
        return;
      }
      if (!combat || id === null) {
        set({ selectedAbility: null });
        return;
      }
      // Heroes sharing the current initiative slot can be swapped between; anyone else is just inspected.
      if (id === controlledHero(combat)) {
        set({ selectedUnitId: id, inspectUnitId: null });
        return;
      }
      if (!locked() && combat.group.includes(id)) {
        const result = switchHero(combat, id);
        if (result.ok) {
          playSfx('select');
          set({ combat: result.state, selectedUnitId: id, selectedAbility: null, inspectUnitId: null, activeUnitId: id });
          return;
        }
      }
      set({ inspectUnitId: id });
    },

    selectAbility: (index) => {
      if (locked()) return;
      const { combat, selectedUnitId, selectedAbility } = get();
      if (index === null || !combat || !selectedUnitId) {
        set({ selectedAbility: null });
        return;
      }
      const unit = getUnit(combat, selectedUnitId);
      if (!unit || !canCast(unit, index).ok) return;
      if (selectedAbility === index) {
        set({ selectedAbility: null });
        return;
      }
      const entry = abilityAt(unit, index);
      if (entry && entry.def.target === 'self') {
        applyResult(useAbility(combat, unit.id, index, unit.pos));
        set({ selectedAbility: null });
        return;
      }
      playSfx('select');
      set({ selectedAbility: index });
    },

    setHover: (h) => {
      const prev = get().hoverHex;
      if ((h === null && prev === null) || (h && prev && hexEquals(h, prev))) return;
      set({ hoverHex: h });
    },

    clickHex: (h) => {
      if (deploying()) {
        const { combat, selectedUnitId, view } = get();
        if (!combat) return;
        const clicked = unitAt(combat, h);
        if (clicked && clicked.team === 'hero' && clicked.id !== selectedUnitId) {
          set({ selectedUnitId: clicked.id });
          return;
        }
        if (selectedUnitId && isDeployHex(combat, h)) {
          const result = deployHero(combat, selectedUnitId, h);
          if (!result.ok) playSfx('error');
          if (result.ok) {
            playSfx('place');
            set({ combat: result.state, view: viewFromCombat(result.state, view) });
          }
        }
        return;
      }
      if (locked()) return;
      const { combat, selectedUnitId, selectedAbility } = get();
      if (!combat) return;
      const clicked = unitAt(combat, h);
      const selected = selectedUnitId ? getUnit(combat, selectedUnitId) : undefined;

      if (selected && selectedAbility !== null) {
        const entry = abilityAt(selected, selectedAbility);
        if (entry && isValidTarget(combat, selected, entry.def, h)) {
          applyResult(useAbility(combat, selected.id, selectedAbility, h));
          set({ selectedAbility: null });
          return;
        }
        // A near miss (no line of sight, too close, wrong kind of target) keeps the ability armed;
        // clicking somewhere clearly out of range cancels it.
        const why = entry ? targetIssue(combat, selected, entry.def, h) : null;
        if (why && why !== 'Out of range' && why !== 'Off the board' && !hexEquals(h, selected.pos)) {
          playSfx('error');
          return;
        }
        set({ selectedAbility: null });
        return;
      }

      if (clicked) {
        if (clicked.id !== selectedUnitId) get().selectUnit(clicked.id);
        return;
      }

      if (selected && selected.alive) {
        const { destinations } = heroMoveOptions(combat, selected.id);
        if (destinations.has(hexKey(h))) {
          applyResult(moveUnit(combat, selected.id, h));
          return;
        }
      }
      set({ inspectUnitId: null });
    },

    endTurn: () => {
      const combat = get().combat;
      if (!combat) return;
      if (deploying()) {
        set({ selectedAbility: null, selectedUnitId: null, inspectUnitId: null });
        applyResult(startBattle(combat));
        return;
      }
      if (locked()) return;
      set({ selectedAbility: null });
      applyResult(endHeroTurn(combat));
    },

    undoMove: () => {
      const combat = get().combat;
      if (locked() || !combat || combat.undo.length === 0) return;
      const result = undoMove(combat);
      if (!result.ok) return;
      playSfx('undo');
      set({ combat: result.state, view: viewFromCombat(result.state, get().view), selectedAbility: null });
    },

    faceDirection: (dir) => {
      const { combat, selectedUnitId, isAnimating } = get();
      if (!combat || !selectedUnitId || isAnimating) return;
      const result = setFacing(combat, selectedUnitId, dir);
      if (result.ok) {
        playSfx('ui');
        set({ combat: result.state, view: viewFromCombat(result.state, get().view) });
      }
    },

    cycleHero: () => {
      const { combat, selectedUnitId } = get();
      if (!combat) return;
      if (!deploying()) {
        // Tab rotates through the heroes sharing the current turn.
        if (locked() || combat.group.length < 2) return;
        get().selectUnit(combat.group[1]);
        return;
      }
      const heroes = livingUnits(combat, 'hero');
      if (heroes.length === 0) return;
      const idx = heroes.findIndex((h) => h.id === selectedUnitId);
      set({ selectedUnitId: heroes[(idx + 1) % heroes.length].id, selectedAbility: null });
    },

    setDraftChoice: (heroId, choice) => {
      const next = { ...get().draftChoices };
      if (choice) next[heroId] = choice;
      else delete next[heroId];
      set({ draftChoices: next });
    },

    confirmDraft: () => {
      playSfx('levelup');
      const { party, draftChoices, room } = get();
      const updated = party.map((h) => {
        const choice = draftChoices[h.id];
        return choice ? applyDraftChoice(h, choice) : h;
      });
      set({ party: updated, draftOffers: [], draftChoices: {} });
      startRoom(room + 1);
    },
  };
});

useGame.subscribe(persistRun);
