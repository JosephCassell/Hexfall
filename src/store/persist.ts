/**
 * Save / resume a run in localStorage so a refresh or closed tab doesn't lose progress.
 * Only settled state is stored (the engine's CombatState is plain JSON); animation state is rebuilt.
 */

import { normalizeHero } from '../engine/inventory';
import { getAbility } from '../engine/data/abilities';
import { actOfRoom, MAX_ZEAL } from '../engine/data/constants';
import { getEnemy } from '../engine/data/enemies';
import { isHeroClassId } from '../engine/data/heroes';
import { getItem } from '../engine/data/items';
import { generateHexMap, isHexMapForRoom, refreshHexMap } from '../engine/hexMap';
import { orderStartingKit, type DraftChoice, type DraftOffer } from '../engine/run';
import type { BlessingState, ChosenBlessing, CombatState, Door, Encounter, HeroRunState, HexMapState, RoomRecord, RoomTheme, RunBuffs, RunModifiers } from '../engine/types';

export const RUN_KEY = 'hexfall.run.v4';
const VERSION = 4;

export interface SavedRun {
  version: typeof VERSION;
  savedAt: number;
  screen: SavedScreen;
  party: HeroRunState[];
  room: number;
  combat: CombatState | null;
  stats: { kills: number; turns: number; damageDealt: number };
  rng: number;
  log: { id: number; text: string; tone: string; color?: string }[];
  draftOffers: DraftOffer[];
  draftChoices: Record<string, DraftChoice>;
  /** Missing in saves from before legendary upgrades. */
  legendaryChoices?: Record<string, string>;
  /** Doors offered on the legacy path screen (kept for older saves). */
  pathChoices: Door[];
  /** Current Act's hex-crawl map (missing in older saves). */
  hexMap?: HexMapState | null;
  runBuffs: RunBuffs;
  runModifiers?: RunModifiers;
  blessingState?: BlessingState | null;
  encounter: Encounter | null;
  encounterResult: string | null;
  gold?: number;
  /** Restarts left this run (missing in older saves: a full allowance). */
  restartsLeft?: number;
  /** How the current room began, for Restart Level. */
  roomStart?: RoomStart | null;
  /** Rooms visited so far (missing in older saves). */
  roomHistory?: RoomRecord[];
  /** The starting Blessing taken, if any (missing in older saves). */
  blessing?: ChosenBlessing | null;
  /** Item ids offered or owned this run, never offered again (missing in older saves). */
  seenItems?: string[];
  /** Pre-rolled Act I (room 7) and Act II (room 15) boss ids for this run. */
  runBosses?: Record<number, string>;
}

/** Everything needed to replay the current room from its first moment (same layout, same party). */
export interface RoomStart {
  room: number;
  kind: 'room' | 'vault';
  seed: number;
  ambush?: boolean;
  theme?: RoomTheme;
  party: HeroRunState[];
  runBuffs: RunBuffs;
  runModifiers?: RunModifiers;
  gold: number;
  stats: { kills: number; turns: number; damageDealt: number };
  /** Items seen before the room began (a restart re-rolls the same prizes). */
  seenItems?: string[];
  runBosses?: Record<number, string>;
}

export type SavedScreen = 'blessing' | 'combat' | 'draft' | 'path' | 'encounter';
const SCREENS: SavedScreen[] = ['blessing', 'combat', 'draft', 'path', 'encounter'];

type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function storage(): KV | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function saveRun(run: Omit<SavedRun, 'version' | 'savedAt'>, store: KV | null = storage()): void {
  if (!store) return;
  try {
    store.setItem(RUN_KEY, JSON.stringify({ ...run, version: VERSION, savedAt: Date.now() }));
  } catch {
    /* quota or privacy mode: saving is best effort */
  }
}

export function clearRun(store: KV | null = storage()): void {
  try {
    store?.removeItem(RUN_KEY);
  } catch {
    /* ignore */
  }
}

/** Throws if anything in the save no longer matches the game's data (e.g. after an update). */
function validate(run: SavedRun): void {
  if (run.version !== VERSION) throw new Error('version');
  if (!SCREENS.includes(run.screen)) throw new Error('screen');
  if (!Array.isArray(run.party) || run.party.length === 0) throw new Error('party');
  if (typeof run.room !== 'number' || typeof run.rng !== 'number') throw new Error('room');
  for (const h of run.party) {
    if (!isHeroClassId(h.classId)) throw new Error('class');
    h.abilities.forEach((a) => getAbility(a.id));
    if (!h.baseStats || !Array.isArray(h.items)) throw new Error('stats');
    h.items.forEach((it) => getItem(it.defId));
  }
  if (run.screen === 'blessing' && !run.blessingState) throw new Error('blessing');
  if (run.blessingState) {
    for (const c of run.blessingState.choices ?? []) {
      if (c.abilityOffers) Object.values(c.abilityOffers).forEach((ids) => ids.forEach((id) => getAbility(id)));
      if (c.relicOffers) c.relicOffers.forEach((it) => getItem(it.defId));
    }
  }
  if (run.screen === 'encounter' && !run.encounter) throw new Error('encounter');
  if (run.encounter?.kind === 'treasure') run.encounter.items.forEach((it) => getItem(it.defId));
  if (run.encounter?.kind === 'bloodShrine') run.encounter.abilities.forEach((id) => getAbility(id));
  if (run.encounter?.kind === 'merchant') run.encounter.stock.forEach((o) => getItem(o.item.defId));
  if (run.encounter?.kind === 'training') Object.values(run.encounter.rares).forEach((id) => getAbility(id));
  if (run.encounter?.kind === 'recruit') {
    for (const c of run.encounter.candidates) {
      if (!isHeroClassId(c.classId)) throw new Error('class');
      c.abilities.forEach((a) => getAbility(a.id));
      c.items.forEach((it) => getItem(it.defId));
    }
  }
  if (run.encounter?.kind === 'vault') run.encounter.collected.forEach((c) => getItem(c.item.defId));
  for (const d of run.pathChoices ?? [])
    if (typeof d !== 'object' || (d.kind !== 'combat' && d.kind !== 'encounter' && d.kind !== 'campfire' && d.kind !== 'merchant'))
      throw new Error('door');
  if (run.hexMap) {
    if (typeof run.hexMap !== 'object' || !run.hexMap.nodes || typeof run.hexMap.nodes !== 'object') throw new Error('hexMap');
    for (const n of Object.values(run.hexMap.nodes)) {
      if (!n || typeof n !== 'object' || !n.hex) throw new Error('hexMapNode');
      if (n.door && n.door.kind !== 'combat' && n.door.kind !== 'encounter' && n.door.kind !== 'campfire' && n.door.kind !== 'merchant')
        throw new Error('hexMapDoor');
    }
  }
  if (run.screen === 'combat' && !run.combat) throw new Error('combat');
  for (const f of run.combat?.vault?.features ?? []) getItem(f.item.defId);
  for (const c of run.combat?.vault?.chests ?? []) getItem(c.item.defId);
  for (const u of run.combat?.units ?? []) {
    if (u.team === 'enemy') getEnemy(u.defId);
    u.abilities.forEach((a) => getAbility(a.id));
  }
  for (const offer of run.draftOffers ?? []) offer.options.forEach((id) => getAbility(id));
}

/** The saved run, or null if there is none or it can't be resumed (a broken save is discarded). */
export function loadRun(store: KV | null = storage()): SavedRun | null {
  if (!store) return null;
  let raw: string | null;
  try {
    raw = store.getItem(RUN_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const run = JSON.parse(raw) as SavedRun;
    validate(run);
    run.log ??= [];
    run.draftOffers ??= [];
    run.draftChoices ??= {};
    run.legendaryChoices ??= {};
    run.pathChoices ??= [];
    run.runBuffs ??= {};
    run.runModifiers ??= {};
    run.blessingState ??= null;
    run.encounter ??= null;
    run.encounterResult ??= null;
    run.gold ??= 0;
    run.roomHistory ??= [];
    run.seenItems = (run.seenItems ?? []).filter((id) => typeof id === 'string');
    run.blessing ??= null;
    if (run.runBosses && typeof run.runBosses === 'object') {
      for (const id of Object.values(run.runBosses)) getEnemy(id);
    } else {
      run.runBosses = { 10: 'colossus', 20: 'bone_monarch', 30: 'lich' };
    }
    if (run.combat?.vault) {
      // Saves from before vault chests and gold piles.
      run.combat.vault.chests ??= [];
      run.combat.vault.coins ??= [];
      run.combat.vault.gold ??= 0;
    }
    run.restartsLeft ??= 1;
    run.roomStart ??= null;
    if (run.roomStart) {
      try {
        for (const h of run.roomStart.party) {
          h.abilities.forEach((a) => getAbility(a.id));
          h.items.forEach((it) => getItem(it.defId));
        }
        run.roomStart.party = run.roomStart.party.map((h) => orderStartingKit(normalizeHero(h)));
      } catch {
        run.roomStart = null;
      }
    }
    // Saves from before equipment slots: wear what fits, stow the rest.
    run.party = run.party.map((h) => orderStartingKit(normalizeHero(h)));
    for (const u of run.combat?.units ?? []) {
      const immune = u.team === 'enemy' ? getEnemy(u.defId).immune : undefined;
      if (immune && !u.immune) u.immune = [...immune];
      if (u.team === 'hero' && u.defId === 'cleric' && u.maxZeal === undefined) {
        u.maxMana = 0;
        u.mana = 0;
        u.maxZeal = MAX_ZEAL;
        u.zeal = u.zeal ?? 0;
      }
    }
    // Legacy or missing hexMap on path screen: synthesize a hex-crawl map for the Act so the run is never stranded.
    run.hexMap ??= null;
    if (run.screen === 'path' && !isHexMapForRoom(run.hexMap, run.room + 1)) {
      run.hexMap = generateHexMap(actOfRoom(run.room + 1), { rng: run.rng }, run.runBosses, run.room);
    } else if (run.hexMap) {
      run.hexMap = refreshHexMap(run.hexMap, run.room, run.runBosses);
    }
    if (run.screen === 'path' && run.pathChoices.length === 0) run.pathChoices = [{ kind: 'combat', seed: run.rng, theme: 'standard', tags: [] }];
    return run;
  } catch {
    clearRun(store);
    return null;
  }
}
