/**
 * Save / resume a run in localStorage so a refresh or closed tab doesn't lose progress.
 * Only settled state is stored (the engine's CombatState is plain JSON); animation state is rebuilt.
 */

import { getAbility } from '../engine/data/abilities';
import { getEnemy } from '../engine/data/enemies';
import { isHeroClassId } from '../engine/data/heroes';
import { getItem } from '../engine/data/items';
import type { DraftChoice, DraftOffer } from '../engine/run';
import type { CombatState, Door, Encounter, HeroRunState, RunBuffs } from '../engine/types';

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
  pathChoices: Door[];
  runBuffs: RunBuffs;
  encounter: Encounter | null;
  encounterResult: string | null;
}

export type SavedScreen = 'combat' | 'draft' | 'path' | 'encounter';
const SCREENS: SavedScreen[] = ['combat', 'draft', 'path', 'encounter'];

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
  if (run.screen === 'encounter' && !run.encounter) throw new Error('encounter');
  if (run.encounter?.kind === 'treasure') run.encounter.items.forEach((it) => getItem(it.defId));
  if (run.encounter?.kind === 'bloodShrine') run.encounter.pacts.forEach((p) => p.reward.kind === 'item' && getItem(p.reward.item.defId));
  if (run.encounter?.kind === 'training') Object.values(run.encounter.rares).forEach((id) => getAbility(id));
  for (const d of run.pathChoices ?? []) if (typeof d !== 'object' || (d.kind !== 'combat' && d.kind !== 'encounter')) throw new Error('door');
  if (run.screen === 'combat' && !run.combat) throw new Error('combat');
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
    run.pathChoices ??= [];
    run.runBuffs ??= {};
    run.encounter ??= null;
    run.encounterResult ??= null;
    // A path screen saved without doors (shouldn't happen) would strand the run.
    if (run.screen === 'path' && run.pathChoices.length === 0) run.pathChoices = [{ kind: 'combat', seed: run.rng, theme: 'standard', tags: [] }];
    return run;
  } catch {
    clearRun(store);
    return null;
  }
}
