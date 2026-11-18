import { create } from 'zustand';
import { playSfx, setMusicMood, startMusic, unlockAudio } from '../audio/audio';
import {
  createCombat,
  deployHero,
  endHeroTurn,
  guardHero,
  heroMoveOptions,
  moveUnit,
  setFacing,
  startBattle,
  switchHero,
  undoMove,
  useAbility,
} from '../engine/combat';
import { FINAL_ROOM } from '../engine/data/constants';
import { hexEquals, hexKey, type Hex } from '../engine/hex';
import {
  applyBoon,
  bonusTreasure,
  bossRelics,
  CAMPFIRE_INFO,
  corruptItem,
  drinkSpring,
  equipItem,
  generateEncounter,
  makePact,
  train,
  type CampfireChoice,
  type TrainingChoice,
} from '../engine/encounters';
import { random, type RngHolder } from '../engine/rng';
import {
  applyDraftChoice,
  bossRecovery,
  createParty,
  generateDraftOffers,
  generatePath,
  recoverParty,
  syncPartyFromCombat,
  type DraftChoice,
  type DraftOffer,
} from '../engine/run';
import { boonLabel } from '../engine/encounters';
import { getItem } from '../engine/data/items';
import { activeUnit, getUnit, isDeployHex, livingUnits, unitAt } from '../engine/state';
import { abilityAt, canCast, isValidTarget, targetIssue } from '../engine/targeting';
import type {
  ActionResult,
  CombatState,
  Door,
  Encounter,
  HeroClassId,
  HeroRunState,
  LogTone,
  ProjectileKind,
  RoomTheme,
  RunBuffs,
  Telegraph,
  TrainingCost,
  VfxKind,
} from '../engine/types';
import {
  createDevCombat,
  defaultDevConfig,
  devParty,
  devRefill,
  devRemove,
  devSpawn,
  devToggle,
  type DevConfig,
} from '../engine/dev';
import { bumpLogId, nextLogId, playEvents } from './playback';
import { clearRun, loadRun, saveRun } from './persist';

export type Screen = 'select' | 'combat' | 'draft' | 'path' | 'encounter' | 'victory' | 'defeat' | 'dev';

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
  /** How the unit last changed hex, so the 3D board can walk, slide or blink it there. */
  motion: UnitMotion;
  /** Bumped when the unit uses any ability (a casting/swing gesture in 3D). */
  castTick: number;
  lungeTick: number;
  /** Floor-plane direction (world x/z, unit length) of the last melee lunge. */
  lunge: { x: number; z: number };
  hitTick: number;
  healTick: number;
}

export type UnitMotion = 'walk' | 'push' | 'teleport';

/** Where the 3D follow camera should look next: the acting unit, or an enemy's target hex. */
export interface CameraCue {
  tick: number;
  unitId?: string;
  hex?: Hex;
}

export type FloatTone = 'damage' | 'heavy' | 'heal' | 'shield' | 'status' | 'info' | 'ability';

/** Short-lived visual effects, in board (hex) terms; the 3D board decides how to draw them. */
export type Fx =
  | { id: number; kind: 'projectile'; from: Hex; to: Hex; projectile: ProjectileKind; duration: number }
  | {
      id: number;
      kind: 'float';
      /** The unit it floats over (pinned to its head). */
      unitId: string;
      /** Screen pixels above the head, including stacking. */
      lift: number;
      text: string;
      tone: FloatTone;
      color?: string;
    }
  /** `angle`: floor-plane direction (radians, world x→z) away from the area's centre; `delay` in ms. */
  | { id: number; kind: 'vfx'; at: Hex; vfx: VfxKind; angle: number; delay: number }
  /** A unit (at `at`) slammed into whatever is at `toward`. */
  | { id: number; kind: 'bump'; at: Hex; toward: Hex }
  | { id: number; kind: 'poof'; at: Hex; color: string }
  | { id: number; kind: 'trap'; at: Hex };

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
  /** Barrels already gone in `combat` that the board keeps drawing until their explosion plays (hex keys). */
  ghostBarrels: string[];
  /** Boss wind-ups as the animation has reached them (the board marks these hexes). */
  telegraphs: Telegraph[];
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
  /** Doors on offer for the next room (path screen). */
  pathChoices: Door[];
  /** Campfire effects waiting for the next room / path. */
  runBuffs: RunBuffs;
  /** The non-combat room being visited. */
  encounter: Encounter | null;
  /** What happened in the encounter, once resolved (null while the player is still choosing). */
  encounterResult: string | null;
  stats: RunStats;
  speed: PlaybackSpeed;
  cameraCue: CameraCue | null;
  /** Dev room: the sandbox setup, whether the current fight is a sandbox, and an armed enemy spawn. */
  devConfig: DevConfig;
  devMode: boolean;
  devArm: DevArm | null;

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
  /** End the active hero's turn on guard (leftover AP become reaction attacks). */
  guard: () => void;
  /** Revert the controlled hero's last move or missed attack (until an ability hits something). */
  undoMove: () => void;
  /** Turn the controlled hero to face a direction (0–5), when allowed. */
  faceDirection: (dir: number) => void;
  cycleHero: () => void;
  setDraftChoice: (heroId: string, choice: DraftChoice | undefined) => void;
  confirmDraft: () => void;
  /** Walk through one of the doors on the path screen. */
  choosePath: (index: number) => void;
  /** Encounter: drink from the healing spring. */
  drinkSpring: () => void;
  /** Encounter: give treasure item `itemIndex` to a hero (replacing `replaceIndex` if their pack is full). */
  takeTreasure: (itemIndex: number, heroId: string, replaceIndex?: number) => void;
  /** Encounter: grant shrine boon `boonIndex` to a hero. */
  takeBoon: (boonIndex: number, heroId: string) => void;
  /** Encounter: corrupt one of a hero's items at the altar. */
  corruptAt: (heroId: string, itemUid: string) => void;
  /** Encounter: a hero makes blood pact `pactIndex` (upgrades: ability indices; replaceIndex: item to drop). */
  makePact: (pactIndex: number, heroId: string, choice: { upgrades?: number[]; replaceIndex?: number }) => void;
  /** Encounter: a hero drills at the training grounds. */
  trainHero: (heroId: string, choice: TrainingChoice, cost: TrainingCost) => void;
  /** Encounter: pick one campfire benefit. */
  campfire: (choice: CampfireChoice) => void;
  /** Leave the encounter (resolved or not) and return to the path. */
  leaveEncounter: () => void;
  /** Dev room: open the setup screen. */
  openDev: () => void;
  setDevConfig: (config: DevConfig) => void;
  /** Dev room: build the sandbox fight from the setup. */
  startDev: () => void;
  /** Dev room: the next board click drops this enemy (null disarms). */
  armDevSpawn: (arm: DevArm | null) => void;
  /** Dev room: heroes back to full HP / AP / MP / mana, cooldowns reset, fallen heroes revived. */
  devRefill: () => void;
  devRemove: (unitId: string) => void;
  devToggle: (unitId: string, flag: 'immortal' | 'dormant') => void;
}

export interface DevArm {
  enemyId: string;
  immortal: boolean;
  dormant: boolean;
}

const DEV_KEY = 'hexfall.dev';

function loadDevConfig(): DevConfig {
  try {
    const raw = localStorage.getItem(DEV_KEY);
    if (raw) return { ...defaultDevConfig(), ...(JSON.parse(raw) as Partial<DevConfig>) };
  } catch {
    /* fall through to the default */
  }
  return defaultDevConfig();
}

function saveDevConfig(config: DevConfig): void {
  try {
    localStorage.setItem(DEV_KEY, JSON.stringify(config));
  } catch {
    /* best effort */
  }
}

/** Save after every settled change to the run; finished runs delete their save. */
function persistRun(s: GameState, prev: GameState): void {
  // Sandbox fights never touch the saved run.
  if (s.devMode || s.screen === 'dev') return;
  const changed =
    s.screen !== prev.screen ||
    s.combat !== prev.combat ||
    s.party !== prev.party ||
    s.room !== prev.room ||
    s.draftChoices !== prev.draftChoices ||
    s.draftOffers !== prev.draftOffers ||
    s.pathChoices !== prev.pathChoices ||
    s.runBuffs !== prev.runBuffs ||
    s.encounter !== prev.encounter ||
    s.encounterResult !== prev.encounterResult ||
    (prev.isAnimating && !s.isAnimating);
  if (!changed) return;
  if (s.screen === 'victory' || s.screen === 'defeat') {
    clearRun();
    return;
  }
  if (s.screen === 'select') return;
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
    pathChoices: s.pathChoices,
    runBuffs: s.runBuffs,
    encounter: s.encounter,
    encounterResult: s.encounterResult,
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
      motion: p?.motion ?? 'walk',
      castTick: p?.castTick ?? 0,
      lungeTick: p?.lungeTick ?? 0,
      lunge: p?.lunge ?? { x: 0, z: 1 },
      hitTick: p?.hitTick ?? 0,
      healTick: p?.healTick ?? 0,
    };
  }
  return out;
}

const getItemName = (defId: string) => getItem(defId).name;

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
  const startRoom = (room: number, opts: { ambush?: boolean; seed?: number; theme?: RoomTheme } = {}) => {
    const ambush = !!opts.ambush;
    const seed = opts.seed ?? withRng(get, set, (rng) => Math.floor(random(rng) * 2 ** 31));
    const { sharpen, ...restBuffs } = get().runBuffs;
    const combat = createCombat(get().party, room, seed, { ambush, theme: opts.theme, sharpen });
    if (sharpen) set({ runBuffs: restBuffs });
    setMusicMood('calm');
    playSfx('door');
    set({
      screen: 'combat',
      room,
      combat,
      view: viewFromCombat(combat),
      fx: [],
      ghostBarrels: [],
      telegraphs: [],
      log: [{ id: nextLogId(), text: ambush ? `— Room ${room}: Ambush! —` : `— Room ${room} —`, tone: 'header' }],
      isAnimating: false,
      activeUnitId: null,
      selectedUnitId: controlledHero(combat),
      selectedAbility: null,
      hoverHex: null,
      inspectUnitId: null,
      banner: {
        text: ambush ? 'Ambush!' : combat.units.some((u) => u.boss) ? 'Boss Chamber' : `Room ${room}`,
        sub: ambush
          ? 'Surrounded! Deploy your party in the centre'
          : combat.objective
            ? 'Objective: shatter the phylactery'
            : 'Deploy your party in the bottom two rows',
        tone: ambush ? 'enemy' : 'room',
        tick: Date.now(),
      },
    });
  };

  /** Offer the doors to the next room. */
  const goToPath = () => {
    const next = get().room + 1;
    const { scout, ...restBuffs } = get().runBuffs;
    const pathChoices = withRng(get, set, (rng) => generatePath(next, rng, !!scout));
    setMusicMood('calm');
    set({ screen: 'path', pathChoices, runBuffs: restBuffs, encounter: null, encounterResult: null, combat: null, view: {}, fx: [] });
  };

  /** Apply an encounter's outcome to the party; the screen then shows `result` with a Continue button. */
  const resolveEncounter = (party: HeroRunState[], result: string) => {
    playSfx('levelup');
    set({ party, encounterResult: result });
  };
  const heroName = (id: string) => get().party.find((h) => h.id === id)?.name ?? 'The hero';

  const finishRoom = () => {
    const { combat, party, room } = get();
    if (!combat) return;
    if (get().devMode) {
      set({ screen: 'dev', combat: null, view: {}, fx: [] });
      return;
    }
    if (combat.phase === 'DEFEAT') {
      set({ screen: 'defeat' });
      return;
    }
    const synced = syncPartyFromCombat(party, combat);
    if (room >= FINAL_ROOM) {
      set({ party: synced, screen: 'victory' });
      return;
    }
    // A felled boss: full heal for everyone and a draft of rare techniques; its relic comes after the draft.
    const boss = combat.units.some((u) => u.boss);
    const recovered = boss ? bossRecovery(synced) : recoverParty(synced);
    const offers = withRng(get, set, (rng) => generateDraftOffers(recovered, rng, { rare: boss }));
    setMusicMood('calm');
    set({ party: recovered, draftOffers: offers, draftChoices: {}, screen: 'draft' });
  };

  const applyResult = (result: ActionResult, after?: () => void) => {
    if (!result.ok) return;
    const before = get().combat;
    const ghostBarrels = before
      ? Object.values(before.tiles)
          .filter((t) => t.terrain === 'barrel' && result.state.tiles[hexKey(t.hex)]?.terrain !== 'barrel')
          .map((t) => hexKey(t.hex))
      : [];
    set({ combat: result.state, isAnimating: true, ghostBarrels });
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
      set({
        view: viewFromCombat(combat, get().view),
        isAnimating: false,
        activeUnitId: activeUnit(combat)?.id ?? null,
        ghostBarrels: [],
        telegraphs: combat.telegraphs ?? [],
      });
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
    ghostBarrels: [],
    telegraphs: [],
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
    pathChoices: [],
    runBuffs: {},
    encounter: null,
    encounterResult: null,
    stats: { kills: 0, turns: 0, damageDealt: 0 },
    speed: loadSpeed(),
    cameraCue: null,
    devConfig: loadDevConfig(),
    devMode: false,
    devArm: null,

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
      set({ party, stats: { kills: 0, turns: 0, damageDealt: 0 }, pathChoices: [], runBuffs: {}, encounter: null, encounterResult: null, devMode: false, devArm: null });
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
        devMode: false,
        devArm: null,
        screen: run.screen,
        party: run.party,
        room: run.room,
        rng: run.rng,
        stats: run.stats,
        combat,
        log: run.log as LogEntry[],
        draftOffers: run.draftOffers,
        draftChoices: run.draftChoices,
        pathChoices: run.pathChoices,
        runBuffs: run.runBuffs,
        encounter: run.encounter,
        encounterResult: run.encounterResult,
        view: combat ? viewFromCombat(combat) : {},
        fx: [],
        ghostBarrels: [],
        telegraphs: combat?.telegraphs ?? [],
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
      set({ screen: 'select', combat: null, party: [], view: {}, fx: [], devMode: false, devArm: null });
    },

    openDev: () => {
      setMusicMood('calm');
      set({ screen: 'dev', combat: null, view: {}, fx: [], devMode: false, devArm: null });
    },

    setDevConfig: (config) => {
      saveDevConfig(config);
      set({ devConfig: config });
    },

    startDev: () => {
      unlockAudio();
      startMusic();
      const config = get().devConfig;
      if (config.heroes.length === 0) return;
      const seed = withRng(get, set, (rng) => Math.floor(random(rng) * 2 ** 31));
      const party = devParty(config, seed);
      const combat = createDevCombat(party, config, seed);
      playSfx('door');
      set({
        screen: 'combat',
        devMode: true,
        devArm: null,
        party,
        room: 1,
        combat,
        view: viewFromCombat(combat),
        fx: [],
        ghostBarrels: [],
        telegraphs: [],
        log: [{ id: nextLogId(), text: '— Dev Room —', tone: 'header' }],
        isAnimating: false,
        activeUnitId: null,
        selectedUnitId: controlledHero(combat),
        selectedAbility: null,
        hoverHex: null,
        inspectUnitId: null,
        banner: { text: 'Dev Room', sub: 'Sandbox: nothing here is saved', tone: 'room', tick: Date.now() },
      });
    },

    armDevSpawn: (arm) => set({ devArm: arm }),

    devRefill: () => {
      const { combat, isAnimating, view } = get();
      if (!combat || !get().devMode || isAnimating) return;
      const next = devRefill(combat);
      playSfx('heal');
      set({ combat: next, view: viewFromCombat(next, view) });
    },

    devRemove: (unitId) => {
      const { combat, isAnimating } = get();
      if (!combat || !get().devMode || isAnimating) return;
      applyResult(devRemove(combat, unitId));
      if (get().inspectUnitId === unitId) set({ inspectUnitId: null });
    },

    devToggle: (unitId, flag) => {
      const { combat, isAnimating, view } = get();
      if (!combat || !get().devMode || isAnimating) return;
      const next = devToggle(combat, unitId, flag);
      set({ combat: next, view: viewFromCombat(next, view) });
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
        set({ selectedAbility: null, devArm: null });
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
      const arm = get().devArm;
      if (arm && get().devMode && !get().isAnimating && get().combat) {
        const result = devSpawn(get().combat as CombatState, arm.enemyId, h, arm);
        if (!result.ok) {
          playSfx('error');
          return;
        }
        applyResult(result);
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

    guard: () => {
      const combat = get().combat;
      if (!combat || locked()) return;
      const result = guardHero(combat);
      if (!result.ok) {
        playSfx('error');
        return;
      }
      set({ selectedAbility: null });
      applyResult(result);
    },

    undoMove: () => {
      const combat = get().combat;
      if (locked() || !combat || combat.undo.length === 0) return;
      const result = undoMove(combat);
      if (!result.ok) return;
      playSfx('undo');
      set({
        combat: result.state,
        view: viewFromCombat(result.state, get().view),
        selectedAbility: null,
        log: [...get().log, { id: nextLogId(), text: 'Undone.', tone: 'info' as const }].slice(-150),
      });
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
      const { party, draftChoices } = get();
      const updated = party.map((h) => {
        const choice = draftChoices[h.id];
        return choice ? applyDraftChoice(h, choice) : h;
      });
      set({ party: updated, draftOffers: [], draftChoices: {} });
      // Elite guards and a phylactery broken in time leave something behind.
      const combat = get().combat;
      if (combat?.phase === 'VICTORY' && combat.units.some((u) => u.boss)) {
        const encounter = withRng(get, set, (rng) => bossRelics(rng));
        set({ screen: 'encounter', encounter, encounterResult: null, combat: null, view: {}, fx: [] });
        return;
      }
      if (combat?.phase === 'VICTORY' && combat.bonusTreasure) {
        const encounter = withRng(get, set, (rng) => bonusTreasure(rng));
        set({ screen: 'encounter', encounter, encounterResult: null, combat: null, view: {}, fx: [] });
        return;
      }
      goToPath();
    },

    choosePath: (index) => {
      const { pathChoices, room, party } = get();
      const door = pathChoices[index];
      if (!door) return;
      if (door.kind === 'combat') {
        set({ pathChoices: [] });
        startRoom(room + 1, { seed: door.seed, theme: door.theme });
        return;
      }
      // Some unknown doors hide an ambush (rolled with the door): a fight with the party surrounded.
      if (door.ambush) {
        set({ pathChoices: [] });
        startRoom(room + 1, { ambush: true, seed: door.seed });
        return;
      }
      const encounter = withRng(get, set, (rng) => generateEncounter(party, rng));
      playSfx('door');
      set({ screen: 'encounter', room: room + 1, pathChoices: [], encounter, encounterResult: null });
    },

    drinkSpring: () => {
      const { encounter, party, encounterResult } = get();
      if (encounter?.kind !== 'spring' || encounterResult) return;
      resolveEncounter(drinkSpring(party, encounter.healPct), `The party drinks deep. Everyone recovers ${Math.round(encounter.healPct * 100)}% of their health.`);
    },

    takeTreasure: (itemIndex, heroId, replaceIndex) => {
      const { encounter, party, encounterResult } = get();
      if (encounter?.kind !== 'treasure' || encounterResult) return;
      const item = encounter.items[itemIndex];
      const hero = party.find((h) => h.id === heroId);
      if (!item || !hero) return;
      const updated = equipItem(hero, item, replaceIndex);
      if (updated === hero) return;
      resolveEncounter(
        party.map((h) => (h.id === heroId ? updated : h)),
        `${hero.name} takes the ${getItemName(item.defId)}.`,
      );
    },

    takeBoon: (boonIndex, heroId) => {
      const { encounter, party, encounterResult } = get();
      if (encounter?.kind !== 'shrine' || encounterResult) return;
      const boon = encounter.boons[boonIndex];
      if (!boon) return;
      resolveEncounter(
        party.map((h) => (h.id === heroId ? applyBoon(h, boon) : h)),
        `${heroName(heroId)} kneels before the idol and rises changed: ${boonLabel(boon)}.`,
      );
    },

    corruptAt: (heroId, itemUid) => {
      const { encounter, party, encounterResult } = get();
      if (encounter?.kind !== 'altar' || encounterResult) return;
      const c = encounter.offers[itemUid];
      const hero = party.find((h) => h.id === heroId);
      const item = hero?.items.find((it) => it.uid === itemUid);
      if (!c || !hero || !item) return;
      resolveEncounter(
        party.map((h) => (h.id === heroId ? corruptItem(h, itemUid, c) : h)),
        `The altar drinks in ${hero.name}’s ${getItemName(item.defId)}: ${boonLabel(c.gain)}, ${boonLabel(c.loss)}.`,
      );
    },

    makePact: (pactIndex, heroId, choice) => {
      const { encounter, party, encounterResult } = get();
      if (encounter?.kind !== 'bloodShrine' || encounterResult) return;
      const pact = encounter.pacts[pactIndex];
      const hero = party.find((h) => h.id === heroId);
      if (!pact || !hero) return;
      const updated = makePact(hero, pact, choice);
      if (!updated) return;
      const reward =
        pact.reward.kind === 'item'
          ? `takes up the ${getItemName(pact.reward.item.defId)}`
          : `feels ${choice.upgrades?.length === 1 ? 'a technique' : 'their techniques'} sharpen`;
      const price = pact.cost.kind === 'blood' ? 'bleeds into the basin' : 'accepts the curse';
      resolveEncounter(
        party.map((h) => (h.id === heroId ? updated : h)),
        `${hero.name} ${price} and ${reward}.`,
      );
    },

    trainHero: (heroId, choice, cost) => {
      const { encounter, party, encounterResult } = get();
      if (encounter?.kind !== 'training' || encounterResult) return;
      const hero = party.find((h) => h.id === heroId);
      if (!hero) return;
      const updated = train(hero, choice, encounter.rares[heroId], cost, encounter.taxPct);
      if (!updated) return;
      const what = choice.kind === 'upgrade' ? 'hones a technique' : 'unlearns old habits for a rare technique';
      const price = cost === 'tax' ? 'drilling until they bleed' : 'skipping their next rest';
      resolveEncounter(
        party.map((h) => (h.id === heroId ? updated : h)),
        `${hero.name} ${what}, ${price}.`,
      );
    },

    campfire: (choice) => {
      const { encounter, party, encounterResult, runBuffs } = get();
      if (encounter?.kind !== 'campfire' || encounterResult) return;
      const title = CAMPFIRE_INFO[choice].title;
      if (choice === 'rest') {
        resolveEncounter(drinkSpring(party, encounter.restPct), `${title}: the party sleeps by the embers and recovers ${Math.round(encounter.restPct * 100)}% HP.`);
        return;
      }
      if (choice === 'sharpen') {
        set({ runBuffs: { ...runBuffs, sharpen: encounter.sharpen } });
        resolveEncounter(party, `${title}: blades are honed and arrows fletched. +${encounter.sharpen} damage per hit next fight.`);
        return;
      }
      set({ runBuffs: { ...runBuffs, scout: true } });
      resolveEncounter(party, `${title}: you creep ahead and map what waits beyond the next doors.`);
    },

    leaveEncounter: () => {
      if (get().screen !== 'encounter') return;
      goToPath();
    },
  };
});

useGame.subscribe(persistRun);
