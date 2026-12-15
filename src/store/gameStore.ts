import { create } from 'zustand';
import { playSfx, setMusicMood, startMusic, unlockAudio } from '../audio/audio';
import {
  canUseConsumable,
  consumableAbilityFor,
  createCombat,
  createVaultCombat,
  deployHero,
  endHeroTurn,
  guardHero,
  heroMoveOptions,
  manaSurgeHero,
  meditateHero,
  moveUnit,
  nextHoverPath,
  setFacing,
  shiftStanceHero,
  slipAwayHero,
  startBattle,
  switchHero,
  undoMove,
  useAbility,
  useConsumable,
} from '../engine/combat';
import { ACT_RARE_DRAFT_CHANCE, actOfRoom, FINAL_ROOM, MAX_ABILITIES, MAX_PARTY_SIZE, MERCHANT_REROLL_STEP } from '../engine/data/constants';
import { getAbility } from '../engine/data/abilities';
import { getHeroClass } from '../engine/data/heroes';
import { BOSSES, isBossRoom, rollRunBosses, THEME_INFO } from '../engine/data/rooms';
import { getEnemy } from '../engine/data/enemies';
import {
  applyBlessing,
  BLESSINGS,
  CURSED_ARSENAL_STATUSES,
  generateBlessingOffer,
  TRIAL_BY_FIRE_BONUS_GOLD,
  type BlessingResolutionPick,
} from '../engine/blessings';
import { hexEquals, hexKey, type Hex } from '../engine/hex';
import {
  applyBoon,
  bonusTreasure,
  boonLabel,
  bossRelicPicks,
  bossRelics,
  CAMPFIRE_INFO,
  claimBloodAbility,
  corruptItem,
  ENCOUNTER_INFO,
  drinkSpring,
  equipItem,
  generateCampfire,
  generateEncounter,
  generateMerchant,
  generateRecruit,
  sellHeroItem,
  train,
  upgradeAbilities,
  type CampfireChoice,
  type TrainingChoice,
} from '../engine/encounters';
import { random, type RngHolder } from '../engine/rng';
import {
  generateHexMap,
  isHexMapForRoom,
  moveHexMap,
  refreshHexMap,
  scoutHexOnMap,
} from '../engine/hexMap';
import {
  applyDraftChoice,
  applyLegendaryUpgrade,
  bossRecovery,
  combatGoldEarned,
  createParty,
  generateDraftOffers,
  recoverParty,
  reviveWithEmber,
  speedBonusGold,
  speedPar,
  syncPartyFromCombat,
  syncPartyFromVault,
  type DraftChoice,
  type DraftOffer,
} from '../engine/run';
import { getItem, ownedItemIds } from '../engine/data/items';
import { activeUnit, getUnit, isDeployHex, isEscaped, livingUnits, unitAt } from '../engine/state';
import { abilityAt, canCast, isValidTarget, targetIssue } from '../engine/targeting';
import type {
  ActionResult,
  BlessingId,
  BlessingState,
  ChosenBlessing,
  RoomRecord,
  CombatState,
  Door,
  Encounter,
  HeroClassId,
  HeroRunState,
  HexMapState,
  LogTone,
  ProjectileKind,
  RoomTheme,
  RunBuffs,
  RunModifiers,
  Telegraph,
  TrainingCost,
  StanceId,
  Unit,
  VaultChest,
  VaultCoin,
  VaultFeature,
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
  devAdjustResource,
  devSetStance,
  devApplyHero,
  devEditHero,
  type DevConfig,
  type DevHeroEdit,
  type DevResourceKind,
} from '../engine/dev';
import { discardItem, itemAt, moveItem, type ItemLoc } from '../engine/inventory';
import { bumpLogId, cancelPlayback, nextLogId, playEvents } from './playback';
import { createTutorialCombat, tutorialParty } from '../engine/tutorial';
import { TUTORIAL_STEPS, tutorialCastIssue, tutorialSlayer, type TutorialEvent } from '../tutorial/script';
import { clearRun, loadRun, saveRun, type RoomStart } from './persist';

export type Screen = 'select' | 'blessing' | 'combat' | 'draft' | 'path' | 'encounter' | 'victory' | 'defeat' | 'dev';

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
  projectileCast?: boolean;
  castAbilityId?: string;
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
  | {
      id: number;
      kind: 'hexFloat';
      at: Hex;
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
  /** Barrels already at a new hex in `combat` that are still sliding there during playback (hex keys). */
  hiddenBarrels: string[];
  /** Barrels currently sliding across hexes during playback. */
  movingBarrels: { id: string; from: Hex; pos: Hex; rotY: number; tick: number }[];
  /** Vault features resolved in `combat` that the board keeps drawing until their event plays. */
  ghostFeatures: VaultFeature[];
  /** Vault chests/gold already picked up (or lost) in `combat`, still drawn until their event plays. */
  ghostLoot: (VaultChest | VaultCoin)[];
  /** Vault chests already in `combat` but not yet revealed by the animation (ids). */
  hiddenLoot: string[];
  /** Boss wind-ups as the animation has reached them (the board marks these hexes). */
  telegraphs: Telegraph[];
  log: LogEntry[];
  isAnimating: boolean;
  activeUnitId: string | null;
  banner: Banner | null;
  shakeTick: number;
  selectedUnitId: string | null;
  selectedAbility: number | null;
  /** Item uid of an armed backpack consumable, or null. */
  selectedConsumable: string | null;
  /** Extra Zeal chosen for a `variableZeal` ability (e.g. Smite). */
  selectedZeal: number;
  /** Target stance chosen for a `variableStance` ability (e.g. Stalwart Strike). */
  selectedStance: StanceId | null;
  hoverHex: Hex | null;
  hoverPath: Hex[];
  inspectUnitId: string | null;
  inspectHex: Hex | null;
  draftOffers: DraftOffer[];
  draftChoices: Record<string, DraftChoice>;
  /** Boss drafts: the legendary technique each hero raises a level (ability id), on top of their draft pick. */
  legendaryChoices: Record<string, string>;
  /** Doors on offer for the next room (legacy path screen). */
  pathChoices: Door[];
  /** Current Act's hex-crawl map. */
  hexMap: HexMapState | null;
  /** Campfire effects waiting for the next room / path. */
  runBuffs: RunBuffs;
  /** Permanent run-wide modifiers from the starting Blessing. */
  runModifiers: RunModifiers;
  /** Starting Blessing choice / pick / summary state before Room 1. */
  blessingState: BlessingState | null;
  /** The starting Blessing this run took (null if skipped). */
  blessing: ChosenBlessing | null;
  /** Rooms visited so far, for the run-progress hover cards. */
  roomHistory: RoomRecord[];
  /** Every item id offered or owned this run: none of them is offered again. */
  seenItems: string[];
  /** Pre-rolled Act I (room 7) and Act II (room 15) boss ids for this run. */
  runBosses: Record<number, string>;
  /** The non-combat room being visited. */
  encounter: Encounter | null;
  /** What happened in the encounter, once resolved (null while the player is still choosing). */
  encounterResult: string | null;
  gold: number;
  stats: RunStats;
  /** Restart Level uses left this run. */
  restartsLeft: number;
  /** Snapshot of how the current room began (null outside a run's rooms). */
  roomStart: RoomStart | null;
  speed: PlaybackSpeed;
  cameraCue: CameraCue | null;
  /** Dev room: the sandbox setup, whether the current fight is a sandbox, and an armed enemy spawn. */
  devConfig: DevConfig;
  devMode: boolean;
  devArm: DevArm | null;
  /** The guided first fight, while it runs: the coach card showing, and the furthest step reached (Back re-reads earlier cards). */
  tutorial: TutorialProgress | null;

  setSpeed: (speed: PlaybackSpeed) => void;
  /** Step through 1× → 2× → 3× → 1×. */
  cycleSpeed: () => void;
  startRun: (classIds: HeroClassId[]) => void;
  /** Starting blessing: pick one of the 3 offered blessings. */
  pickBlessing: (id: BlessingId) => void;
  /** Interactive blessing: return to the 3 choices. */
  cancelBlessingPick: () => void;
  /** Interactive blessing: confirm the hero/ability/relic picks. */
  confirmBlessingPick: (pick: BlessingResolutionPick) => void;
  /** Proceed from the blessing summary into Room 1. */
  finishBlessing: () => void;
  /** Skip the starting blessing and enter Room 1 directly. */
  declineBlessing: () => void;
  /** Resume the run saved in localStorage (no-op if there is none). */
  continueRun: () => void;
  /** Delete the saved run. */
  discardRun: () => void;
  /** Replay the current room from the start (same layout, party as it entered). Once per run. */
  restartRoom: () => void;
  backToMenu: () => void;
  selectUnit: (id: string | null) => void;
  selectAbility: (index: number | null) => void;
  selectConsumable: (uid: string | null) => void;
  setSelectedZeal: (zeal: number) => void;
  setSelectedStance: (stance: StanceId | null) => void;
  setHover: (h: Hex | null) => void;
  clickHex: (h: Hex) => void;
  inspectTile: (h: Hex | null) => void;
  /** Ends the active hero's turn, or starts the battle during deployment. */
  endTurn: () => void;
  /** End the active hero's turn on guard (leftover AP become reaction attacks). */
  guard: () => void;
  /** End the active hero's turn by meditating (2 AP -> +1 mana, unavailable on turn 1). */
  meditate: () => void;
  /** Mage innate: spend 4 Mana to gain +1 AP, once per turn. */
  manaSurge: () => void;
  /** Rogue innate: spend 2 Malice (0 AP, once per turn) to reset Shadowstep's cooldown. */
  slipAway: () => void;
  /** Guardian innate: spend 1 AP (once per turn) to shift into another stance. */
  shiftStance: (stance: StanceId) => void;
  /** Revert the controlled hero's last move or missed attack (until an ability hits something). */
  undoMove: () => void;
  /** Turn the controlled hero to face a direction (0–5), when allowed. */
  faceDirection: (dir: number) => void;
  cycleHero: () => void;
  setDraftChoice: (heroId: string, choice: DraftChoice | undefined) => void;
  /** Boss drafts: pick (or clear) the legendary technique a hero upgrades. */
  setLegendaryChoice: (heroId: string, abilityId: string | undefined) => void;
  confirmDraft: () => void;
  /** Walk through one of the doors on the path screen. */
  choosePath: (index: number) => void;
  /** Step onto an adjacent reachable hex on the Act's hex-crawl map. */
  chooseHex: (key: string) => void;
  /** Use a Scout Flare (free charge or gold) to reveal a hex within range. */
  scoutHex: (key: string) => void;
  /** Encounter: drink from the healing spring. */
  drinkSpring: () => void;
  /** Encounter: give treasure item `itemIndex` to a hero (worn in a free slot, else into the backpack). */
  takeTreasure: (itemIndex: number, heroId: string) => void;
  /** Encounter: grant shrine boon `boonIndex` to a hero. */
  takeBoon: (boonIndex: number, heroId: string) => void;
  /** Encounter: corrupt one of a hero's items at the altar. */
  corruptAt: (heroId: string, itemUid: string) => void;
  /** Encounter: a hero sacrifices HP & max HP at the Blood Shrine to learn one offered Blood ability. */
  claimBloodAbility: (heroId: string, abilityId: string, replaceIndex?: number) => void;
  /** Encounter: a hero drills at the training grounds. */
  trainHero: (heroId: string, choice: TrainingChoice, cost: TrainingCost) => void;
  /** Encounter: pick one campfire benefit. */
  campfire: (choice: CampfireChoice, trainPicks?: Record<string, number>) => void;
  /** Merchant: buy item `offerIndex` for `heroId`. */
  buyMerchantItem: (offerIndex: number, heroId: string) => void;
  /** Merchant: sell an item from `heroId` for 50% value. */
  sellMerchantItem: (heroId: string, target: { kind: 'worn'; uid: string } | { kind: 'backpack'; index: number }) => void;
  /** Merchant: spend `rerollCost` to refresh shop stock. */
  rerollMerchant: () => void;
  /** Merchant: spend `healCost` to heal the party. */
  healMerchant: () => void;
  /** Post-boss recruitment: add one of the offered candidates to the party. */
  recruitHero: (candidateIndex: number) => void;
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
  /** Dev room: add or remove a hero's class resource (mana, malice, prep, zeal). */
  devAdjustResource: (unitId: string, resource: DevResourceKind, delta: number) => void;
  /** Dev room: switch a Guardian's stance. */
  devSetStance: (unitId: string, stance: StanceId) => void;
  /** Dev room: change a hero's abilities or gear mid-fight (the unit is rebuilt in place). */
  devEditHero: (heroId: string, edit: DevHeroEdit) => void;
  /** Gear: move an item between slots / backpacks (a filled target swaps). Outside combat only. */
  moveItem: (from: ItemLoc, to: ItemLoc) => void;
  /** Between rooms: spend an Ember of Return to raise a fallen hero now. */
  reviveHero: (heroId: string) => void;
  /** Gear: throw an item away. Outside combat only. */
  discardItem: (at: ItemLoc) => void;
  /** Start (or restart) the guided tutorial fight. It never touches the saved run. */
  startTutorial: () => void;
  /** Move the tutorial on to its next coach card. */
  nextTutorialStep: () => void;
  /** Re-read the previous coach card. */
  prevTutorialStep: () => void;
}

export interface TutorialProgress {
  /** The card on screen. */
  step: number;
  /** The step the fight has actually reached; cards before it are being re-read. */
  furthest: number;
  /**
   * Damage the Spellbane Slayer took, quoted by the coach cards: from the Mage's spell, from the Guardian's
   * blow, from the Uproot combo if that blow shoved it while Rooted, and from slamming into whatever stopped it.
   */
  notes?: { magic?: number; physical?: number; uproot?: number; bump?: number };
}

/** The furthest step is done: move it on, and bring the card along unless the player is re-reading an earlier one. */
export function advanceTutorial(t: TutorialProgress): TutorialProgress {
  const furthest = Math.min(TUTORIAL_STEPS.length, t.furthest + 1);
  return { ...t, furthest, step: t.step === t.furthest ? furthest : t.step };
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
  // Sandbox and tutorial fights never touch the saved run.
  if (s.devMode || s.tutorial || s.screen === 'dev') return;
  const changed =
    s.screen !== prev.screen ||
    s.combat !== prev.combat ||
    s.party !== prev.party ||
    s.room !== prev.room ||
    s.draftChoices !== prev.draftChoices ||
    s.legendaryChoices !== prev.legendaryChoices ||
    s.draftOffers !== prev.draftOffers ||
    s.pathChoices !== prev.pathChoices ||
    s.hexMap !== prev.hexMap ||
    s.runBuffs !== prev.runBuffs ||
    s.runModifiers !== prev.runModifiers ||
    s.blessingState !== prev.blessingState ||
    s.roomHistory !== prev.roomHistory ||
    s.seenItems !== prev.seenItems ||
    s.runBosses !== prev.runBosses ||
    s.encounter !== prev.encounter ||
    s.encounterResult !== prev.encounterResult ||
    s.gold !== prev.gold ||
    s.restartsLeft !== prev.restartsLeft ||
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
    legendaryChoices: s.legendaryChoices,
    pathChoices: s.pathChoices,
    hexMap: s.hexMap,
    runBuffs: s.runBuffs,
    runModifiers: s.runModifiers,
    blessingState: s.blessingState,
    encounter: s.encounter,
    encounterResult: s.encounterResult,
    gold: s.gold,
    restartsLeft: s.restartsLeft,
    roomStart: s.roomStart,
    roomHistory: s.roomHistory,
    blessing: s.blessing,
    seenItems: s.seenItems,
    runBosses: s.runBosses,
  });
}

export function viewFromCombat(combat: CombatState, prev: Record<string, UnitView> = {}): Record<string, UnitView> {
  const out: Record<string, UnitView> = {};
  for (const u of combat.units) {
    const p = prev[u.id];
    const escaped = isEscaped(combat, u.id);
    out[u.id] = {
      pos: u.pos,
      facing: u.facing,
      hp: u.hp,
      shield: u.shield,
      alive: u.alive && !escaped,
      // Only true while the death animation plays; afterwards the token is removed for good.
      dying: !u.alive && !escaped && (p?.dying ?? false),
      motion: p?.motion ?? 'walk',
      castTick: p?.castTick ?? 0,
      projectileCast: p?.projectileCast,
      castAbilityId: p?.castAbilityId,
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
  /** Remember how this room begins so Restart Level can replay it (sandbox fights never restart). */
  const snapshotRoom = (start: Pick<RoomStart, 'room' | 'kind' | 'seed' | 'ambush' | 'theme'>) => {
    if (get().devMode) return;
    const { party, runBuffs, runModifiers, gold, stats, seenItems, runBosses } = get();
    set({ roomStart: { ...start, party, runBuffs, runModifiers, gold, stats, seenItems, runBosses } });
  };
  /** Items that can't be offered again: everything seen this run plus everything the party carries. */
  const seenSet = () => new Set([...get().seenItems, ...ownedItemIds(get().party)]);
  /** Start (or, after a restart, replace) the history card for a room. */
  const recordRoom = (rec: RoomRecord) => {
    if (get().devMode) return;
    set({ roomHistory: [...get().roomHistory.filter((r) => r.room !== rec.room), rec].sort((a, b) => a.room - b.room) });
  };
  /** Add a line to the current room's history card. */
  const noteRoom = (line: string) => {
    const { room, roomHistory, devMode } = get();
    if (devMode || !roomHistory.some((r) => r.room === room)) return;
    set({ roomHistory: roomHistory.map((r) => (r.room === room ? { ...r, lines: [...r.lines, line] } : r)) });
  };
  /** "2× Ghoul, Skeleton Archer" for the foes a room opened with. */
  const roster = (combat: CombatState) => {
    const counts = new Map<string, number>();
    for (const u of combat.units) {
      if (u.team !== 'enemy' || u.summonerId || u.defId === 'phylactery') continue;
      const name = getEnemy(u.defId).name + (u.elite && !u.boss ? ' (Elite)' : '');
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts].map(([name, n]) => (n > 1 ? `${n}× ${name}` : name)).join(', ');
  };
  const fallenLine = (before: HeroRunState[], after: HeroRunState[]) => {
    const fell = after.filter((h) => !h.alive && before.find((b) => b.id === h.id)?.alive).map((h) => h.name);
    return fell.length > 0 ? `Fell: ${fell.join(', ')}` : null;
  };

  const startRoom = (room: number, opts: { ambush?: boolean; seed?: number; theme?: RoomTheme } = {}) => {
    const ambush = !!opts.ambush;
    const seed = opts.seed ?? withRng(get, set, (rng) => Math.floor(random(rng) * 2 ** 31));
    snapshotRoom({ room, kind: 'room', seed, ambush, theme: opts.theme });
    const { sharpen, ...restBuffs } = get().runBuffs;
    const mods = get().runModifiers;
    const isEliteOrBoss = isBossRoom(room) || opts.theme === 'elite';
    const combat = createCombat(get().party, room, seed, {
      ambush,
      theme: opts.theme,
      sharpen,
      enemyHpMult: mods.enemyHpMult,
      goldMult: mods.doubleRewards && isEliteOrBoss ? 2 : undefined,
      bonusGold: room === 1 && mods.trialByFire ? TRIAL_BY_FIRE_BONUS_GOLD : undefined,
      extraCurses: mods.cursedArsenalUntilRoom && room <= mods.cursedArsenalUntilRoom ? CURSED_ARSENAL_STATUSES : undefined,
      bossOverride: get().runBosses[room],
    });
    if (sharpen) set({ runBuffs: restBuffs });
    const bossUnit = combat.units.find((u) => u.boss);
    const theme = combat.theme ?? opts.theme ?? 'standard';
    recordRoom({
      room,
      kind: bossUnit ? 'boss' : ambush ? 'ambush' : theme === 'elite' ? 'elite' : 'combat',
      title: bossUnit ? `Boss: ${getEnemy(bossUnit.defId).name}` : ambush ? 'Ambush' : THEME_INFO[theme].title,
      lines: [`Foes: ${roster(combat)}`, ...(combat.objective ? ['Objective: shatter the phylactery'] : [])],
    });
    setMusicMood('calm');
    playSfx('door');
    set({
      screen: 'combat',
      room,
      combat,
      view: viewFromCombat(combat),
      fx: [],
      ghostBarrels: [], hiddenBarrels: [], movingBarrels: [],
      ghostFeatures: [], ghostLoot: [], hiddenLoot: [],
      telegraphs: [],
      log: [{ id: nextLogId(), text: ambush ? `— Room ${room}: Ambush! —` : `— Room ${room} —`, tone: 'header' }],
      isAnimating: false,
      activeUnitId: null,
      selectedUnitId: controlledHero(combat),
      selectedAbility: null,
      selectedConsumable: null,
      selectedZeal: 0,
    selectedStance: null,
      hoverHex: null,
      hoverPath: [],
      inspectUnitId: null,
      inspectHex: null,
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

  const startVault = (room: number, seed: number) => {
    snapshotRoom({ room, kind: 'vault', seed });
    const combat = createVaultCombat(get().party, room, seed, seenSet());
    recordRoom({ room, kind: 'vault', title: 'Collapsing Vault', lines: [`Guards: ${roster(combat) || 'none'}`, `${combat.vault?.maxRounds ?? 3} rounds to escape`] });
    setMusicMood('battle');
    playSfx('door');
    set({
      screen: 'combat',
      room,
      combat,
      view: viewFromCombat(combat),
      fx: [],
      ghostBarrels: [], hiddenBarrels: [], movingBarrels: [],
      ghostFeatures: [], ghostLoot: [], hiddenLoot: [],
      telegraphs: [],
      log: [
        { id: nextLogId(), text: `— Room ${room}: Collapsing Vault —`, tone: 'header' },
        { id: nextLogId(), text: `Solve the locks, loot the chests and reach the northern exit in ${combat.vault?.maxRounds ?? 3} rounds!`, tone: 'info' },
      ],
      isAnimating: false,
      activeUnitId: activeUnit(combat)?.id ?? null,
      selectedUnitId: controlledHero(combat),
      selectedAbility: null,
      selectedConsumable: null,
      selectedZeal: 0,
    selectedStance: null,
      hoverHex: null,
      hoverPath: [],
      inspectUnitId: null,
      inspectHex: null,
      banner: {
        text: 'Collapsing Vault',
        sub: `Raise chests with your skills and reach the exit in ${combat.vault?.maxRounds ?? 3} rounds`,
        tone: 'room',
        tick: Date.now(),
      },
    });
  };

  /** Open the Act's hex-crawl map for the next room. */
  const goToPath = () => {
    const currentRoom = get().room;
    const next = currentRoom + 1;
    const act = actOfRoom(next);
    const { scout: _discardedScout, ...restBuffs } = get().runBuffs;
    void _discardedScout;
    const existing = get().hexMap;
    const hexMap = isHexMapForRoom(existing, next)
      ? refreshHexMap(existing, currentRoom, get().runBosses)
      : withRng(get, set, (rng) => generateHexMap(act, rng, get().runBosses, currentRoom));
    setMusicMood('calm');
    set({
      screen: 'path',
      pathChoices: [],
      hexMap,
      runBuffs: restBuffs,
      encounter: null,
      encounterResult: null,
      combat: null,
      view: {},
      fx: [],
    });
  };

  /** Enter a chosen Door at `targetRoom`. */
  const enterDoor = (door: Door, targetRoom: number) => {
    const { party } = get();
    if (door.kind === 'combat') {
      set({ pathChoices: [] });
      startRoom(targetRoom, { seed: door.seed, theme: door.theme });
      return;
    }
    if (door.kind === 'campfire') {
      playSfx('door');
      set({ screen: 'encounter', room: targetRoom, pathChoices: [], encounter: generateCampfire(), encounterResult: null });
      recordRoom({ room: targetRoom, kind: 'campfire', title: 'Campfire', lines: [] });
      return;
    }
    if (door.kind === 'merchant') {
      const encounter = withRng(get, set, (rng) => generateMerchant(rng, get().party.map((h) => h.classId), seenSet()));
      playSfx('door');
      set({ screen: 'encounter', room: targetRoom, pathChoices: [], encounter, encounterResult: null });
      recordRoom({ room: targetRoom, kind: 'merchant', title: 'Wandering Merchant', lines: [] });
      return;
    }
    // Some unknown doors hide an ambush or a Collapsing Vault (rolled with the door).
    if (door.ambush) {
      set({ pathChoices: [] });
      startRoom(targetRoom, { ambush: true, seed: door.seed });
      return;
    }
    if (door.vault) {
      set({ pathChoices: [] });
      startVault(targetRoom, door.seed);
      return;
    }
    const encounter = withRng(get, set, (rng) => generateEncounter(party, rng, [], seenSet()));
    playSfx('door');
    set({ screen: 'encounter', room: targetRoom, pathChoices: [], encounter, encounterResult: null });
    recordRoom({ room: targetRoom, kind: 'encounter', title: ENCOUNTER_INFO[encounter.kind].title, lines: [] });
  };

  /** Apply an encounter's outcome to the party; the screen then shows `result` with a Continue button. */
  const resolveEncounter = (party: HeroRunState[], result: string) => {
    noteRoom(result);
    playSfx('levelup');
    set({ party, encounterResult: result });
  };
  const heroName = (id: string) => get().party.find((h) => h.id === id)?.name ?? 'The hero';

  const finishRoom = () => {
    const { combat, party, room } = get();
    // A delayed call can outlive its fight (left to the menu, a new fight begun): only a finished fight ends.
    if (!combat || (combat.phase !== 'VICTORY' && combat.phase !== 'DEFEAT')) return;
    if (get().devMode) {
      set({ screen: 'dev', combat: null, view: {}, fx: [] });
      return;
    }
    // The tutorial ends on the board: its coach card shows the outcome.
    if (get().tutorial) return;
    if (combat.phase === 'DEFEAT') {
      set({ screen: 'defeat' });
      return;
    }
    if (combat.vault) {
      const synced = syncPartyFromVault(party, combat);
      if (synced.party.every((h) => !h.alive)) {
        set({ party: synced.party, screen: 'defeat' });
        return;
      }
      const vaultGoldEarned = combatGoldEarned(combat);
      noteRoom(`Escaped: ${synced.escapedIds.length}/${synced.escapedIds.length + synced.lostIds.length}${vaultGoldEarned > 0 ? ` · +${vaultGoldEarned} gold` : ''}`);
      if (synced.collected.length > 0) noteRoom(`Looted: ${synced.collected.map((c) => getItem(c.item.defId).name).join(', ')}`);
      const lost = synced.lostIds.map((id) => party.find((h) => h.id === id)?.name ?? 'Hero');
      if (lost.length > 0) noteRoom(`Trapped: ${lost.join(', ')}`);
      setMusicMood('calm');
      set({
        party: synced.party,
        gold: get().gold + vaultGoldEarned,
        screen: 'encounter',
        encounter: {
          kind: 'vault',
          escapedIds: synced.escapedIds,
          lostIds: synced.lostIds,
          collected: synced.collected,
          cursedIds: synced.cursedIds,
          gold: vaultGoldEarned,
        },
        encounterResult: 'vault',
        combat: null,
        view: {},
        fx: [],
        ghostBarrels: [], hiddenBarrels: [], movingBarrels: [],
        ghostFeatures: [], ghostLoot: [], hiddenLoot: [],
      });
      return;
    }
    const goldEarned = combatGoldEarned(combat);
    const synced = syncPartyFromCombat(party, combat);
    const speed = speedBonusGold(combat);
    noteRoom(
      `Cleared in ${combat.turn} round${combat.turn === 1 ? '' : 's'} (par ${speedPar(combat)}) · +${goldEarned} gold${speed > 0 ? ` incl. +${speed} speed bonus` : ''}`,
    );
    const fell = fallenLine(party, synced);
    if (fell) noteRoom(fell);
    const nextGold = get().gold + goldEarned;
    if (room >= FINAL_ROOM) {
      set({ party: synced, gold: nextGold, screen: 'victory' });
      return;
    }
    // A felled boss: full heal for everyone and a draft of rare techniques; its relic comes after the draft.
    const boss = combat.units.some((u) => u.boss);
    const mods = get().runModifiers;
    const recovered = boss ? bossRecovery(synced) : recoverParty(synced, mods.postRoomHealMult ?? 1);
    const rareChance = ACT_RARE_DRAFT_CHANCE[actOfRoom(room)] * (mods.rareDraftMult ?? 1);
    const offers = withRng(get, set, (rng) => generateDraftOffers(recovered, rng, { rare: boss, rareChance, room }));
    setMusicMood('calm');
    // A hero with just one legendary to raise has it picked already (they can still clear it).
    const legendaryChoices: Record<string, string> = {};
    for (const o of offers) if (o.legendaryUpgrades?.length === 1) legendaryChoices[o.heroId] = o.legendaryUpgrades[0];
    set({ party: recovered, gold: nextGold, draftOffers: offers, draftChoices: {}, legendaryChoices, screen: 'draft' });
  };

  /** Tell the tutorial the player just did something; the step the fight has reached ends if it was waiting for that. */
  const tutorialEvent = (ev: TutorialEvent) => {
    const t = get().tutorial;
    if (t && TUTORIAL_STEPS[t.furthest]?.on?.includes(ev)) set({ tutorial: advanceTutorial(t) });
  };

  /** Tutorial: a hero's ability hit the Spellbane Slayer; note the damage for the coach cards and report it. */
  const tutorialSlayerHit = (caster: Unit, target: Hex, result: ActionResult) => {
    const t = get().tutorial;
    const before = tutorialSlayer(get().combat);
    // Aimed at the Slayer (hero attacks always connect in the tutorial; resisted hits may round down to 0).
    if (!t || !result.ok || !before || !hexEquals(target, before.pos)) return;
    // The blow itself only: knock-on damage (Uproot, bumps) would muddy the magical-vs-physical comparison.
    const hits = result.events.filter((e) => e.type === 'DAMAGE' && e.unitId === before.id && e.source === 'attack');
    const dealt = hits.reduce((sum, e) => (e.type === 'DAMAGE' ? sum + e.amount + e.absorbed : sum), 0);
    const kind = caster.defId === 'mage' ? 'magic' : caster.defId === 'guardian' ? 'physical' : null;
    if (!kind) return;
    // Uproot: the combo event, then its own hit on the Slayer.
    const comboAt = result.events.findIndex((e) => e.type === 'COMBO' && e.combo === 'uproot' && e.unitId === before.id);
    const uprootHit = comboAt < 0 ? undefined : result.events.slice(comboAt).find((e) => e.type === 'DAMAGE' && e.unitId === before.id);
    const uproot = uprootHit?.type === 'DAMAGE' ? uprootHit.amount + uprootHit.absorbed : undefined;
    // Bump: knock-on damage other than Uproot (shoved into a wall, a unit, or a pit edge it can't fall past).
    const knock = result.events.reduce(
      (sum, e) => (e.type === 'DAMAGE' && e.unitId === before.id && e.source === 'bump' ? sum + e.amount + e.absorbed : sum),
      0,
    );
    const bump = knock - (uproot ?? 0);
    const extra = { ...(uproot !== undefined ? { uproot } : {}), ...(bump > 0 ? { bump } : {}) };
    set({ tutorial: { ...t, notes: { ...t.notes, [kind]: dealt, ...extra } } });
    tutorialEvent(kind === 'magic' ? 'slayerMagic' : 'slayerPhysical');
  };

  const applyResult = (result: ActionResult, after?: () => void) => {
    if (!result.ok) return;
    if (get().tutorial) {
      if (result.events.some((e) => e.type === 'EXPLODE')) tutorialEvent('barrel');
      const fell = result.events.some(
        (e) => e.type === 'SKIP' && (e.reason === 'Into the pit!' || e.reason === 'Into the abyss!') && getUnit(result.state, e.unitId)?.team === 'enemy',
      );
      if (fell) tutorialEvent('pitKill');
    }
    const before = get().combat;
    const barrelPushHexes = new Set(
      result.events
        .filter((e): e is Extract<typeof e, { type: 'BARREL_PUSH' }> => e.type === 'BARREL_PUSH')
        .flatMap((e) => [hexKey(e.from), hexKey(e.to)]),
    );
    const ghostBarrels = before
      ? Object.values(before.tiles)
          .filter((t) => t.terrain === 'barrel' && result.state.tiles[hexKey(t.hex)]?.terrain !== 'barrel')
          .map((t) => hexKey(t.hex))
      : [];
    const hiddenBarrels = before
      ? Object.values(result.state.tiles)
          .filter(
            (t) =>
              t.terrain === 'barrel' &&
              (before.tiles[hexKey(t.hex)]?.terrain !== 'barrel' || barrelPushHexes.has(hexKey(t.hex))),
          )
          .map((t) => hexKey(t.hex))
      : [];
    const ghostFeatures = before?.vault
      ? before.vault.features.filter(
          (f) => f.state === 'active' && result.state.vault?.features.find((nf) => nf.id === f.id)?.state !== 'active',
        )
      : [];
    const lootOf = (c: CombatState | null | undefined): (VaultChest | VaultCoin)[] => (c?.vault ? [...c.vault.chests, ...c.vault.coins] : []);
    const lootBefore = lootOf(before);
    const lootAfter = lootOf(result.state);
    const ghostLoot = lootBefore.filter((l) => !lootAfter.some((a) => a.id === l.id));
    const hiddenLoot = lootAfter.filter((l) => !lootBefore.some((b) => b.id === l.id)).map((l) => l.id);
    set({ combat: result.state, isAnimating: true, hoverPath: [], ghostBarrels, hiddenBarrels, movingBarrels: [], ghostFeatures, ghostLoot, hiddenLoot });
    const kills = result.events.filter((e) => e.type === 'DEATH' && getUnit(result.state, e.unitId)?.team === 'enemy').length;
    const dealt = result.events.reduce(
      (sum, e) => (e.type === 'DAMAGE' && getUnit(result.state, e.unitId)?.team === 'enemy' ? sum + e.amount + e.absorbed : sum),
      0,
    );
    const rounds = result.events.filter((e) => e.type === 'ROUND' || (e.type === 'PHASE' && e.phase === 'COMBAT')).length;
    const stats = get().stats;
    set({ stats: { kills: stats.kills + kills, turns: stats.turns + rounds, damageDealt: stats.damageDealt + dealt } });

    playEvents(result.events, get, set).then((finished) => {
      // Cancelled: the player left this fight mid-animation, so its ending no longer applies.
      if (!finished) return;
      const combat = get().combat;
      if (!combat) return;
      set({
        view: viewFromCombat(combat, get().view),
        isAnimating: false,
        activeUnitId: activeUnit(combat)?.id ?? null,
        ghostBarrels: [], hiddenBarrels: [], movingBarrels: [],
        ghostFeatures: [], ghostLoot: [], hiddenLoot: [],
        telegraphs: combat.telegraphs ?? [],
      });
      after?.();
      if (combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') {
        window.setTimeout(finishRoom, 1300);
        return;
      }
      const hero = controlledHero(combat);
      if (hero !== get().selectedUnitId) set({ selectedUnitId: hero, selectedAbility: null, selectedConsumable: null, selectedZeal: 0 });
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
    hiddenBarrels: [],
    movingBarrels: [],
    ghostFeatures: [], ghostLoot: [], hiddenLoot: [],
    telegraphs: [],
    log: [],
    isAnimating: false,
    activeUnitId: null,
    banner: null,
    shakeTick: 0,
    selectedUnitId: null,
    selectedAbility: null,
    selectedConsumable: null,
    selectedZeal: 0,
    selectedStance: null,
    hoverHex: null,
    hoverPath: [],
    inspectUnitId: null,
    inspectHex: null,
    draftOffers: [],
    draftChoices: {},
    legendaryChoices: {},
    pathChoices: [],
    hexMap: null,
    runBuffs: {},
    runModifiers: {},
    blessingState: null,
    blessing: null,
    roomHistory: [],
    seenItems: [],
    runBosses: { ...BOSSES },
    encounter: null,
    encounterResult: null,
    gold: 0,
    stats: { kills: 0, turns: 0, damageDealt: 0 },
    restartsLeft: 1,
    roomStart: null,
    speed: loadSpeed(),
    cameraCue: null,
    devConfig: loadDevConfig(),
    devMode: false,
    devArm: null,
    tutorial: null,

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
      const runBosses = withRng(get, set, (rng) => rollRunBosses(rng));
      const blessingState = withRng(get, set, (rng) => generateBlessingOffer(party, rng));
      setMusicMood('calm');
      set({
        screen: 'blessing',
        room: 1,
        party,
        gold: 0,
        stats: { kills: 0, turns: 0, damageDealt: 0 },
        restartsLeft: 1,
        roomStart: null,
        pathChoices: [],
        hexMap: null,
        runBuffs: {},
        runModifiers: {},
        blessingState,
        blessing: null,
        roomHistory: [],
        seenItems: [],
        runBosses,
        encounter: null,
        encounterResult: null,
        devMode: false,
        devArm: null,
        tutorial: null,
      });
    },

    pickBlessing: (id) => {
      const { blessingState, party, gold, runModifiers } = get();
      if (!blessingState || blessingState.step !== 'choose') return;
      const offer = blessingState.choices.find((c) => c.id === id);
      if (!offer) return;
      const def = BLESSINGS[id];
      if (def.interactive) {
        playSfx('select');
        set({ blessingState: { ...blessingState, selectedId: id, step: 'pick' } });
        return;
      }
      const res = withRng(get, set, (rng) => applyBlessing(party, gold, runModifiers, offer, rng));
      if (!res) return;
      playSfx('levelup');
      set({
        party: res.party,
        gold: res.gold,
        runModifiers: res.runModifiers,
        blessingState: {
          ...blessingState,
          selectedId: id,
          step: 'summary',
          summaryText: res.summaryText,
        },
      });
    },

    cancelBlessingPick: () => {
      const blessingState = get().blessingState;
      if (!blessingState || blessingState.step !== 'pick') return;
      set({ blessingState: { ...blessingState, selectedId: null, step: 'choose' } });
    },

    confirmBlessingPick: (pick) => {
      const { blessingState, party, gold, runModifiers } = get();
      if (!blessingState || blessingState.step !== 'pick' || !blessingState.selectedId) return;
      const offer = blessingState.choices.find((c) => c.id === blessingState.selectedId);
      if (!offer) return;
      const res = withRng(get, set, (rng) => applyBlessing(party, gold, runModifiers, offer, rng, pick));
      if (!res) return;
      playSfx('levelup');
      set({
        party: res.party,
        gold: res.gold,
        runModifiers: res.runModifiers,
        blessingState: {
          ...blessingState,
          step: 'summary',
          summaryText: res.summaryText,
        },
      });
    },

    finishBlessing: () => {
      if (get().screen !== 'blessing') return;
      const trial = !!get().runModifiers.trialByFire;
      const bs = get().blessingState;
      set({ blessingState: null, blessing: bs?.selectedId ? { id: bs.selectedId, summary: bs.summaryText } : null });
      startRoom(1, trial ? { theme: 'elite' } : {});
    },

    declineBlessing: () => {
      if (get().screen !== 'blessing') return;
      set({ blessingState: null, runModifiers: {}, blessing: null });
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
        tutorial: null,
        screen: run.screen,
        party: run.party,
        room: run.room,
        rng: run.rng,
        gold: run.gold ?? 0,
        stats: run.stats,
        restartsLeft: run.restartsLeft ?? 1,
        // Saves from before Restart Level have no snapshot: rebuild one from the fight in progress (the party
        // isn't touched until the room ends; older fights without a seed restart on a fresh layout).
        roomStart:
          run.roomStart ??
          (run.screen === 'combat' && combat
            ? {
                room: run.room,
                kind: combat.vault ? 'vault' : 'room',
                seed: combat.seed ?? run.rng,
                ambush: combat.ambush,
                theme: combat.theme,
                party: run.party,
                runBuffs: run.runBuffs,
                runModifiers: run.runModifiers ?? {},
                gold: run.gold ?? 0,
                stats: run.stats,
              }
            : null),
        combat,
        log: run.log as LogEntry[],
        draftOffers: run.draftOffers,
        draftChoices: run.draftChoices,
        legendaryChoices: run.legendaryChoices ?? {},
        pathChoices: run.pathChoices,
        hexMap: run.hexMap ?? null,
        runBuffs: run.runBuffs,
        runModifiers: run.runModifiers ?? {},
        blessingState: run.blessingState ?? null,
        blessing: run.blessing ?? null,
        roomHistory: run.roomHistory ?? [],
        seenItems: run.seenItems ?? [],
        runBosses: run.runBosses ?? { ...BOSSES },
        encounter: run.encounter,
        encounterResult: run.encounterResult,
        view: combat ? viewFromCombat(combat) : {},
        fx: [],
        ghostBarrels: [], hiddenBarrels: [], movingBarrels: [],
        ghostFeatures: [], ghostLoot: [], hiddenLoot: [],
        telegraphs: combat?.telegraphs ?? [],
        isAnimating: false,
        activeUnitId: combat ? (activeUnit(combat)?.id ?? null) : null,
        selectedUnitId: combat ? controlledHero(combat) : null,
        selectedAbility: null,
        selectedConsumable: null,
        selectedZeal: 0,
    selectedStance: null,
        hoverHex: null,
        hoverPath: [],
        inspectUnitId: null,
        inspectHex: null,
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

    restartRoom: () => {
      const { restartsLeft, roomStart, devMode, screen, combat, isAnimating } = get();
      if (devMode || restartsLeft <= 0 || !roomStart) return;
      // From a fight (between actions, on the player's side) or straight from the defeat screen.
      if (screen === 'combat') {
        if (!combat || isAnimating || roomStart.room !== get().room) return;
        const deploying = combat.phase === 'DEPLOY';
        const heroTurn = combat.phase === 'COMBAT' && activeUnit(combat)?.team === 'hero';
        if (!deploying && !heroTurn) return;
      } else if (screen !== 'defeat') return;
      set({
        restartsLeft: restartsLeft - 1,
        party: roomStart.party,
        runBuffs: roomStart.runBuffs,
        runModifiers: roomStart.runModifiers ?? get().runModifiers,
        gold: roomStart.gold,
        stats: roomStart.stats,
        // The replay rolls the same prizes, so forget the ones the first attempt revealed.
        seenItems: roomStart.seenItems ?? get().seenItems,
        runBosses: roomStart.runBosses ?? get().runBosses,
        draftOffers: [],
        draftChoices: {},
        legendaryChoices: {},
        encounter: null,
        encounterResult: null,
      });
      if (roomStart.kind === 'vault') startVault(roomStart.room, roomStart.seed);
      else startRoom(roomStart.room, { seed: roomStart.seed, ambush: roomStart.ambush, theme: roomStart.theme });
      set({ log: [...get().log, { id: nextLogId(), text: 'The room resets — last chance!', tone: 'info' }] });
    },

    backToMenu: () => {
      cancelPlayback();
      setMusicMood('menu');
      set({ screen: 'select', combat: null, party: [], hexMap: null, pathChoices: [], view: {}, fx: [], isAnimating: false, ghostBarrels: [], hiddenBarrels: [], movingBarrels: [], ghostFeatures: [], ghostLoot: [], hiddenLoot: [], telegraphs: [], devMode: false, devArm: null, tutorial: null, blessingState: null, runModifiers: {}, blessing: null, roomHistory: [] });
    },

    openDev: () => {
      cancelPlayback();
      setMusicMood('calm');
      set({ screen: 'dev', combat: null, view: {}, fx: [], isAnimating: false, ghostBarrels: [], hiddenBarrels: [], movingBarrels: [], ghostFeatures: [], ghostLoot: [], hiddenLoot: [], telegraphs: [], devMode: false, devArm: null, tutorial: null, blessingState: null, runModifiers: {}, blessing: null, roomHistory: [] });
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
        ghostBarrels: [], hiddenBarrels: [], movingBarrels: [],
        ghostFeatures: [], ghostLoot: [], hiddenLoot: [],
        telegraphs: [],
        log: [{ id: nextLogId(), text: '— Dev Room —', tone: 'header' }],
        isAnimating: false,
        activeUnitId: null,
        selectedUnitId: controlledHero(combat),
        selectedAbility: null,
        selectedZeal: 0,
    selectedStance: null,
        hoverHex: null,
        hoverPath: [],
        inspectUnitId: null,
        inspectHex: null,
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

    devAdjustResource: (unitId, resource, delta) => {
      const { combat, isAnimating, view } = get();
      if (!combat || !get().devMode || isAnimating) return;
      const next = devAdjustResource(combat, unitId, resource, delta);
      set({ combat: next, view: viewFromCombat(next, view) });
    },

    devSetStance: (unitId, stance) => {
      const { combat, isAnimating, view } = get();
      if (!combat || !get().devMode || isAnimating) return;
      const next = devSetStance(combat, unitId, stance);
      set({ combat: next, view: viewFromCombat(next, view) });
    },

    devEditHero: (heroId, edit) => {
      const { combat, isAnimating, view, party, devMode } = get();
      if (!combat || !devMode || isAnimating) return;
      const hero = party.find((h) => h.id === heroId);
      if (!hero) return;
      const updated = devEditHero(hero, edit, `${heroId}-devedit${combat.nextId}-${Date.now()}`);
      if (updated === hero) return;
      const next = devApplyHero(combat, updated);
      set({ party: party.map((h) => (h.id === heroId ? updated : h)), combat: next, view: viewFromCombat(next, view) });
    },

    moveItem: (from, to) => {
      const { screen, party } = get();
      if (screen === 'combat') return;
      const next = moveItem(party, from, to);
      if (!next) return;
      // Handing an Ember of Return to a fallen hero raises them on the spot.
      const moved = itemAt(next, to);
      const receiver = next.find((h) => h.id === to.heroId);
      if (moved && getItem(moved.defId).revive && receiver && !receiver.alive) {
        const revived = reviveWithEmber(next, receiver.id);
        if (revived) {
          playSfx('heal');
          set({ party: revived });
          return;
        }
      }
      playSfx('select');
      set({ party: next });
    },

    reviveHero: (heroId) => {
      const { screen, party } = get();
      if (screen === 'combat') return;
      const next = reviveWithEmber(party, heroId);
      if (!next) return;
      playSfx('heal');
      set({ party: next });
    },

    discardItem: (at) => {
      const { screen, party } = get();
      if (screen === 'combat') return;
      const next = discardItem(party, at);
      if (next) set({ party: next });
    },

    startTutorial: () => {
      unlockAudio();
      startMusic();
      cancelPlayback();
      const party = tutorialParty();
      const combat = createTutorialCombat(party);
      setMusicMood('calm');
      playSfx('door');
      set({
        screen: 'combat',
        tutorial: { step: 0, furthest: 0 },
        devMode: false,
        devArm: null,
        party,
        room: 1,
        gold: 0,
        stats: { kills: 0, turns: 0, damageDealt: 0 },
        roomStart: null,
        hexMap: null,
        pathChoices: [],
        runBuffs: {},
        runModifiers: {},
        blessingState: null,
        blessing: null,
        roomHistory: [],
        combat,
        view: viewFromCombat(combat),
        fx: [],
        ghostBarrels: [], hiddenBarrels: [], movingBarrels: [],
        ghostFeatures: [], ghostLoot: [], hiddenLoot: [],
        telegraphs: [],
        log: [{ id: nextLogId(), text: '— Tutorial —', tone: 'header' }],
        isAnimating: false,
        activeUnitId: null,
        selectedUnitId: controlledHero(combat),
        selectedAbility: null,
        selectedZeal: 0,
    selectedStance: null,
        hoverHex: null,
        hoverPath: [],
        inspectUnitId: null,
        inspectHex: null,
        banner: { text: 'Tutorial', sub: 'Deploy your party in the bottom two rows', tone: 'room', tick: Date.now() },
      });
    },

    nextTutorialStep: () => {
      const t = get().tutorial;
      if (!t) return;
      // Re-reading: page forward. At the live step: only a card that waits on nothing (or a Skip) moves the fight's step on.
      if (t.step < t.furthest) set({ tutorial: { ...t, step: t.step + 1 } });
      else set({ tutorial: advanceTutorial(t) });
    },

    prevTutorialStep: () => {
      const t = get().tutorial;
      if (t && t.step > 0) set({ tutorial: { ...t, step: t.step - 1 } });
    },

    selectUnit: (id) => {
      const combat = get().combat;
      if (deploying()) {
        if (id) set({ selectedUnitId: id, inspectUnitId: id, inspectHex: null, hoverPath: [] });
        return;
      }
      if (!combat || id === null) {
        set({ selectedAbility: null, selectedConsumable: null, selectedZeal: 0, inspectUnitId: null, inspectHex: null, hoverPath: [] });
        return;
      }
      // Heroes sharing the current initiative slot can be swapped between; anyone else is just inspected.
      if (id === controlledHero(combat)) {
        set({ selectedUnitId: id, inspectUnitId: id, inspectHex: null, hoverPath: [] });
        return;
      }
      if (!locked() && combat.group.includes(id)) {
        const result = switchHero(combat, id);
        if (result.ok) {
          playSfx('select');
          set({ combat: result.state, selectedUnitId: id, selectedAbility: null, selectedConsumable: null, selectedZeal: 0, inspectUnitId: id, inspectHex: null, activeUnitId: id, hoverPath: [] });
          return;
        }
      }
      set({ inspectUnitId: id, inspectHex: null });
    },

    selectAbility: (index) => {
      if (locked()) return;
      const { combat, selectedUnitId, selectedAbility } = get();
      if (index === null || !combat || !selectedUnitId) {
        set({ selectedAbility: null, selectedConsumable: null, selectedZeal: 0, devArm: null });
        return;
      }
      const unit = getUnit(combat, selectedUnitId);
      if (!unit || !canCast(unit, index).ok) return;
      if (tutorialCastIssue(get().tutorial, combat, unit, index)) {
        playSfx('error');
        return;
      }
      if (selectedAbility === index) {
        set({ selectedAbility: null, selectedConsumable: null, selectedZeal: 0 });
        return;
      }
      const entry = abilityAt(unit, index);
      if (entry && entry.def.target === 'self') {
        const result = useAbility(combat, unit.id, index, unit.pos);
        applyResult(result);
        set({ selectedAbility: null, selectedConsumable: null, selectedZeal: 0 });
        if (result.ok) tutorialEvent('ability');
        return;
      }
      playSfx('select');
      set({ selectedAbility: index, selectedConsumable: null, selectedZeal: 0, selectedStance: null, hoverPath: [] });
    },

    selectConsumable: (uid) => {
      if (locked()) return;
      const { combat, selectedUnitId, selectedConsumable } = get();
      if (uid === null || !combat || !selectedUnitId) {
        set({ selectedConsumable: null, selectedAbility: null, selectedZeal: 0 });
        return;
      }
      const unit = getUnit(combat, selectedUnitId);
      if (!unit || !canUseConsumable(unit, uid).ok) return;
      if (selectedConsumable === uid) {
        set({ selectedConsumable: null });
        return;
      }
      const item = (unit.consumables ?? []).find((c) => c.uid === uid);
      const def = item ? consumableAbilityFor(unit, item.defId) : null;
      if (!def) return;
      if (def.target === 'self') {
        const result = useConsumable(combat, unit.id, uid, unit.pos);
        applyResult(result);
        set({ selectedConsumable: null, selectedAbility: null, selectedZeal: 0 });
        return;
      }
      playSfx('select');
      set({ selectedConsumable: uid, selectedAbility: null, selectedZeal: 0, hoverPath: [] });
    },

    setSelectedZeal: (zeal) => {
      const { combat, selectedUnitId } = get();
      const unit = combat && selectedUnitId ? getUnit(combat, selectedUnitId) : undefined;
      const max = unit?.zeal ?? 0;
      const clamped = Math.max(0, Math.min(max, Math.floor(zeal)));
      set({ selectedZeal: clamped });
    },

    setSelectedStance: (stance) => set({ selectedStance: stance }),

    setHover: (h) => {
      const prev = get().hoverHex;
      if ((h === null && prev === null) || (h && prev && hexEquals(h, prev))) return;
      const { combat, selectedUnitId, selectedAbility, selectedConsumable, hoverPath } = get();
      const canWalkPreview =
        h !== null &&
        !locked() &&
        !deploying() &&
        !!combat &&
        !!selectedUnitId &&
        selectedAbility === null &&
        selectedConsumable === null;
      const nextPath = canWalkPreview ? nextHoverPath(combat, selectedUnitId, hoverPath, h) : [];
      set({ hoverHex: h, hoverPath: nextPath });
    },

    clickHex: (h) => {
      if (deploying()) {
        const { combat, selectedUnitId, view } = get();
        if (!combat) return;
        const clicked = unitAt(combat, h);
        if (clicked && clicked.team === 'hero') {
          set({ selectedUnitId: clicked.id, inspectUnitId: clicked.id, inspectHex: null });
          return;
        }
        if (selectedUnitId && isDeployHex(combat, h)) {
          const result = deployHero(combat, selectedUnitId, h);
          if (!result.ok) playSfx('error');
          if (result.ok) {
            playSfx('place');
            set({ combat: result.state, view: viewFromCombat(result.state, view), inspectHex: null });
            tutorialEvent('deploy');
          }
          return;
        }
        set({ selectedUnitId: null, inspectUnitId: null, inspectHex: h, hoverPath: [] });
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
      const { combat, selectedUnitId, selectedAbility, selectedConsumable } = get();
      if (!combat) return;
      const clicked = unitAt(combat, h);
      const selected = selectedUnitId ? getUnit(combat, selectedUnitId) : undefined;

      if (selected && selectedConsumable !== null) {
        const item = (selected.consumables ?? []).find((c) => c.uid === selectedConsumable);
        const def = item ? consumableAbilityFor(selected, item.defId) : null;
        if (def && isValidTarget(combat, selected, def, h)) {
          const result = useConsumable(combat, selected.id, selectedConsumable, h);
          applyResult(result);
          set({ selectedConsumable: null, selectedAbility: null, selectedZeal: 0 });
          return;
        }
        const why = def ? targetIssue(combat, selected, def, h) : null;
        if (why && why !== 'Out of range' && why !== 'Off the board' && !hexEquals(h, selected.pos)) {
          playSfx('error');
          return;
        }
        set({ selectedConsumable: null });
        return;
      }

      if (selected && selectedAbility !== null) {
        const entry = abilityAt(selected, selectedAbility);
        // Tutorial: the Mage's spells only go at the barrel; any other click keeps the spell armed.
        if (entry && tutorialCastIssue(get().tutorial, combat, selected, selectedAbility, h)) {
          playSfx('error');
          return;
        }
        if (entry && isValidTarget(combat, selected, entry.def, h)) {
          const zealBoost = entry.def.variableZeal
            ? Math.max(0, Math.min(Math.max(0, (selected.zeal ?? 0) - (entry.def.zealCost ?? 0)), get().selectedZeal))
            : 0;
          const stanceChoice = entry.def.variableStance ? (get().selectedStance ?? undefined) : undefined;
          const result = useAbility(combat, selected.id, selectedAbility, h, zealBoost, stanceChoice);
          tutorialSlayerHit(selected, h, result);
          applyResult(result);
          set({ selectedAbility: null, selectedZeal: 0, selectedStance: null });
          if (result.ok) tutorialEvent('ability');
          return;
        }
        // A near miss (no line of sight, too close, wrong kind of target) keeps the ability armed;
        // clicking somewhere clearly out of range cancels it.
        const why = entry ? targetIssue(combat, selected, entry.def, h) : null;
        if (why && why !== 'Out of range' && why !== 'Off the board' && !hexEquals(h, selected.pos)) {
          playSfx('error');
          return;
        }
        set({ selectedAbility: null, selectedZeal: 0, selectedStance: null });
        return;
      }

      if (clicked) {
        get().selectUnit(clicked.id);
        return;
      }

      if (selected && selected.alive) {
        const { destinations } = heroMoveOptions(combat, selected.id);
        if (destinations.has(hexKey(h))) {
          const result = moveUnit(combat, selected.id, h, get().hoverPath);
          applyResult(result);
          if (result.ok) {
            set({ inspectHex: null });
            tutorialEvent('move');
          }
          return;
        }
      }
      set({ selectedUnitId: null, inspectUnitId: null, inspectHex: h, hoverPath: [] });
    },

    inspectTile: (h) => {
      set({ selectedUnitId: null, inspectUnitId: null, inspectHex: h, hoverPath: [] });
    },

    endTurn: () => {
      const combat = get().combat;
      if (!combat) return;
      if (deploying()) {
        set({ selectedAbility: null, selectedConsumable: null, selectedZeal: 0, selectedUnitId: null, inspectUnitId: null, inspectHex: null });
        applyResult(startBattle(combat));
        return;
      }
      if (locked()) return;
      set({ selectedAbility: null, selectedConsumable: null, selectedZeal: 0 });
      const result = endHeroTurn(combat);
      applyResult(result);
      if (result.ok) tutorialEvent('endTurn');
    },

    guard: () => {
      const combat = get().combat;
      if (!combat || locked()) return;
      const result = guardHero(combat);
      if (!result.ok) {
        playSfx('error');
        return;
      }
      set({ selectedAbility: null, selectedConsumable: null, selectedZeal: 0 });
      applyResult(result);
      tutorialEvent('guard');
    },

    meditate: () => {
      const combat = get().combat;
      if (!combat || locked()) return;
      const result = meditateHero(combat);
      if (!result.ok) {
        playSfx('error');
        return;
      }
      set({ selectedAbility: null, selectedZeal: 0 });
      applyResult(result);
    },

    manaSurge: () => {
      const combat = get().combat;
      if (!combat || locked()) return;
      const result = manaSurgeHero(combat);
      if (!result.ok) {
        playSfx('error');
        return;
      }
      applyResult(result);
    },

    slipAway: () => {
      const combat = get().combat;
      if (!combat || locked()) return;
      const result = slipAwayHero(combat);
      if (!result.ok) {
        playSfx('error');
        return;
      }
      applyResult(result);
    },

    shiftStance: (stance) => {
      const combat = get().combat;
      if (!combat || locked() || get().tutorial) return;
      const result = shiftStanceHero(combat, stance);
      if (!result.ok) {
        playSfx('error');
        return;
      }
      set({ selectedAbility: null, selectedConsumable: null, selectedZeal: 0 });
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
        selectedZeal: 0,
    selectedStance: null,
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
        tutorialEvent('facing');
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
      set({ selectedUnitId: heroes[(idx + 1) % heroes.length].id, selectedAbility: null, selectedZeal: 0 });
    },

    setDraftChoice: (heroId, choice) => {
      const next = { ...get().draftChoices };
      if (choice) next[heroId] = choice;
      else delete next[heroId];
      set({ draftChoices: next });
    },

    setLegendaryChoice: (heroId, abilityId) => {
      const offer = get().draftOffers.find((o) => o.heroId === heroId);
      if (abilityId && !offer?.legendaryUpgrades?.includes(abilityId)) return;
      const next = { ...get().legendaryChoices };
      if (abilityId) next[heroId] = abilityId;
      else delete next[heroId];
      set({ legendaryChoices: next });
    },

    confirmDraft: () => {
      playSfx('levelup');
      const { party, draftChoices, draftOffers, legendaryChoices, runModifiers } = get();
      const maxActives = runModifiers.maxAbilities ?? MAX_ABILITIES;
      const updated = party.map((h) => {
        // The legendary upgrade lands first, on a technique known before this draft (by id, so indices don't shift).
        const offer = draftOffers.find((o) => o.heroId === h.id);
        const legendary = legendaryChoices[h.id];
        const allowed = offer?.legendaryUpgrades ?? [];
        const raised = legendary && allowed.includes(legendary) ? applyLegendaryUpgrade(h, legendary) : h;
        const choice = draftChoices[h.id];
        // Regular fights can't raise a known technique (the UI hides it; this guards old saves too).
        if (choice?.kind === 'upgrade' && !offer?.allowUpgrades) return raised;
        if (choice?.kind === 'learn') {
          const offeredLvl = offer?.optionLevels?.[choice.abilityId] ?? 1;
          return applyDraftChoice(raised, { ...choice, level: offeredLvl }, maxActives);
        }
        return choice ? applyDraftChoice(raised, choice, maxActives) : raised;
      });
      set({ party: updated, draftOffers: [], draftChoices: {}, legendaryChoices: {} });
      // Elite guards and a phylactery broken in time leave something behind.
      const combat = get().combat;
      const picks = runModifiers.doubleRewards ? 2 : 1;
      if (combat?.phase === 'VICTORY' && combat.units.some((u) => u.boss)) {
        const bossPicks = bossRelicPicks(get().room, !!runModifiers.doubleRewards);
        const encounter = withRng(get, set, (rng) => bossRelics(rng, get().party.map((h) => h.classId), bossPicks, seenSet()));
        set({ screen: 'encounter', encounter, encounterResult: null, combat: null, view: {}, fx: [] });
        return;
      }
      if (combat?.phase === 'VICTORY' && combat.bonusTreasure) {
        const encounter = withRng(get, set, (rng) => bonusTreasure(rng, get().party.map((h) => h.classId), picks, seenSet()));
        set({ screen: 'encounter', encounter, encounterResult: null, combat: null, view: {}, fx: [] });
        return;
      }
      goToPath();
    },

    choosePath: (index) => {
      const { pathChoices, room } = get();
      const door = pathChoices[index];
      if (!door) return;
      enterDoor(door, room + 1);
    },

    chooseHex: (key) => {
      const { hexMap, room, runBosses } = get();
      if (!hexMap) return;
      const moved = moveHexMap(hexMap, key, room, runBosses);
      if (!moved || !moved.node.door) return;
      set({ hexMap: moved.map });
      enterDoor(moved.node.door, moved.targetRoom);
    },

    scoutHex: (key) => {
      const { hexMap, room, gold, runBosses, runModifiers } = get();
      if (!hexMap || runModifiers.blindDoors) return;
      const res = scoutHexOnMap(hexMap, key, room, gold, runBosses);
      if (!res) return;
      playSfx('select');
      set({ hexMap: res.map, gold: gold - res.goldCost });
    },

    drinkSpring: () => {
      const { encounter, party, encounterResult } = get();
      if (encounter?.kind !== 'spring' || encounterResult) return;
      resolveEncounter(drinkSpring(party, encounter.healPct), `The party drinks deep. Everyone recovers ${Math.round(encounter.healPct * 100)}% of their health.`);
    },

    takeTreasure: (itemIndex, heroId) => {
      const { encounter, party, encounterResult } = get();
      if (encounter?.kind !== 'treasure' || encounterResult) return;
      const item = encounter.items[itemIndex];
      const hero = party.find((h) => h.id === heroId);
      if (!item || !hero) return;
      const updated = equipItem(hero, item);
      if (updated === hero) return;
      const nextParty = party.map((h) => (h.id === heroId ? updated : h));
      const remaining = encounter.picks ?? 1;
      if (remaining > 1) {
        playSfx('levelup');
        set({
          party: nextParty,
          encounter: {
            ...encounter,
            items: encounter.items.filter((_, i) => i !== itemIndex),
            picks: remaining - 1,
          },
        });
        return;
      }
      resolveEncounter(nextParty, `${hero.name} takes the ${getItemName(item.defId)}.`);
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

    claimBloodAbility: (heroId, abilityId, replaceIndex) => {
      const { encounter, party, encounterResult } = get();
      if (encounter?.kind !== 'bloodShrine' || encounterResult) return;
      if (!encounter.abilities.includes(abilityId)) return;
      const hero = party.find((h) => h.id === heroId);
      if (!hero || !hero.alive) return;
      const updated = claimBloodAbility(hero, abilityId, encounter.hpPct, encounter.maxHpLoss, replaceIndex);
      if (!updated) return;
      playSfx('levelup');
      resolveEncounter(
        party.map((h) => (h.id === heroId ? updated : h)),
        `${hero.name} drinks from the crimson basin and learns ${getAbility(abilityId).name} (-${hero.hp - updated.hp} HP, -${hero.maxHp - updated.maxHp} max HP).`,
      );
    },

    trainHero: (heroId, choice, cost) => {
      const { encounter, party, encounterResult } = get();
      if (encounter?.kind !== 'training' || encounterResult) return;
      if (encounter.claimed?.includes(heroId)) return;
      const hero = party.find((h) => h.id === heroId);
      if (!hero || !hero.alive) return;
      const buff = choice.kind === 'item' ? encounter.itemBuffs[choice.uid] : undefined;
      const updated = train(hero, choice, encounter.rares[heroId], cost, encounter.taxPct, buff);
      if (!updated) return;
      const what =
        choice.kind === 'upgrade'
          ? 'hones a technique'
          : choice.kind === 'swap'
            ? 'unlearns old habits for a rare technique'
            : `tempers an item (${buff ? boonLabel(buff) : ''})`;
      const price = cost === 'tax' ? 'drilling until they bleed' : 'skipping their next rest';
      noteRoom(`${hero.name} ${what}, ${price}.`);
      playSfx('levelup');
      set({
        party: party.map((h) => (h.id === heroId ? updated : h)),
        encounter: { ...encounter, claimed: [...(encounter.claimed ?? []), heroId] },
      });
    },

    campfire: (choice, trainPicks) => {
      const { encounter, party, encounterResult, runBuffs } = get();
      if (encounter?.kind !== 'campfire' || encounterResult) return;
      const title = CAMPFIRE_INFO[choice].title;
      if (choice === 'rest') {
        const revived = party.filter((h) => !h.alive).map((h) => h.name);
        const raised = revived.length > 0 ? ` ${revived.join(', ')} ${revived.length === 1 ? 'rises' : 'rise'} again.` : '';
        resolveEncounter(drinkSpring(party, encounter.restPct, true), `${title}: the party sleeps by the embers and recovers ${Math.round(encounter.restPct * 100)}% HP.${raised}`);
        return;
      }
      if (choice === 'sharpen') {
        set({ runBuffs: { ...runBuffs, sharpen: encounter.sharpen } });
        resolveEncounter(party, `${title}: blades are honed and arrows fletched. +${encounter.sharpen} damage per hit next fight.`);
        return;
      }
      const nextParty = party.map((h) => {
        const idx = trainPicks?.[h.id];
        return idx !== undefined ? upgradeAbilities(h, [idx]) : h;
      });
      resolveEncounter(nextParty, `${title}: the party drills by the fire, sharpening their techniques.`);
    },

    buyMerchantItem: (offerIndex, heroId) => {
      const { encounter, party, gold } = get();
      if (encounter?.kind !== 'merchant') return;
      const offer = encounter.stock[offerIndex];
      const hero = party.find((h) => h.id === heroId);
      if (!offer || offer.sold || !hero || gold < offer.price) return;
      const updated = equipItem(hero, offer.item);
      if (updated === hero) return;
      noteRoom(`Bought ${getItem(offer.item.defId).name} for ${hero.name} (${offer.price}g)`);
      playSfx('levelup');
      set({
        gold: gold - offer.price,
        party: party.map((h) => (h.id === heroId ? updated : h)),
        encounter: {
          ...encounter,
          stock: encounter.stock.map((o, i) => (i === offerIndex ? { ...o, sold: true } : o)),
        },
      });
    },

    sellMerchantItem: (heroId, target) => {
      const { encounter, party, gold } = get();
      if (encounter?.kind !== 'merchant') return;
      const hero = party.find((h) => h.id === heroId);
      if (!hero) return;
      const res = sellHeroItem(hero, target);
      if (!res) return;
      playSfx('levelup');
      set({
        gold: gold + res.gold,
        party: party.map((h) => (h.id === heroId ? res.hero : h)),
      });
    },

    rerollMerchant: () => {
      const { encounter, gold } = get();
      if (encounter?.kind !== 'merchant' || gold < encounter.rerollCost) return;
      const exclude = new Set([...seenSet(), ...encounter.stock.map((o) => o.item.defId)]);
      const fresh = withRng(get, set, (rng) => generateMerchant(rng, get().party.map((h) => h.classId), exclude));
      playSfx('door');
      set({
        gold: gold - encounter.rerollCost,
        encounter: { ...fresh, rerollCost: encounter.rerollCost + MERCHANT_REROLL_STEP, healed: encounter.healed },
      });
    },

    healMerchant: () => {
      const { encounter, party, gold } = get();
      if (encounter?.kind !== 'merchant' || encounter.healed || gold < encounter.healCost) return;
      noteRoom(`Paid the healer (${encounter.healCost}g)`);
      playSfx('levelup');
      set({
        gold: gold - encounter.healCost,
        party: drinkSpring(party, encounter.healPct, true),
        encounter: { ...encounter, healed: true },
      });
    },

    recruitHero: (candidateIndex) => {
      const { encounter, party, encounterResult } = get();
      if (encounter?.kind !== 'recruit' || encounterResult || party.length >= MAX_PARTY_SIZE) return;
      const candidate = encounter.candidates[candidateIndex];
      if (!candidate) return;
      playSfx('levelup');
      const cls = getHeroClass(candidate.classId);
      resolveEncounter([...party, candidate], `${candidate.name} the ${cls.name} joins your company!`);
    },

    leaveEncounter: () => {
      const { screen, encounter, party, room } = get();
      if (screen !== 'encounter') return;
      // Post-boss recruitment: Floor 10 adds the 4th hero; Floor 20 offers a replacement if a hero permanently fell.
      if (encounter?.kind === 'treasure' && encounter.boss && party.length < MAX_PARTY_SIZE) {
        const targetAct = room >= 20 ? 3 : 2;
        const recruit = withRng(get, set, (rng) => generateRecruit(rng, party, seenSet(), targetAct));
        set({ encounter: recruit, encounterResult: null });
        return;
      }
      goToPath();
    },
  };
});

/** Item ids acquired/owned in this state (starter gear and consumables excluded). Unbought shop stock can return in later Acts. */
function visibleItemIds(s: GameState): string[] {
  const ids: string[] = ownedItemIds(s.party);
  const e = s.encounter;
  if (e?.kind === 'vault') ids.push(...e.collected.map((c) => c.item.defId));
  return ids.filter((id) => !getItem(id).starter && getItem(id).kind !== 'consumable');
}

/** Remember every item the player has been shown, so later rolls never repeat it. */
useGame.subscribe((s, prev) => {
  if (s.devMode || s.tutorial || s.screen === 'dev' || s.screen === 'select') return;
  if (s.party === prev.party && s.encounter === prev.encounter && s.combat === prev.combat && s.blessingState === prev.blessingState) return;
  const known = new Set(s.seenItems);
  const fresh = [...new Set(visibleItemIds(s))].filter((id) => !known.has(id));
  if (fresh.length > 0) useGame.setState({ seenItems: [...s.seenItems, ...fresh] });
});

useGame.subscribe(persistRun);

/** Tutorial steps that wait on the game (not a player action) end as soon as it gets there. */
useGame.subscribe((s) => {
  const t = s.tutorial;
  const step = t ? TUTORIAL_STEPS[t.furthest] : undefined;
  if (t && step?.until?.(s)) useGame.setState({ tutorial: advanceTutorial(t) });
});
