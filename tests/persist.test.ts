import { describe, expect, it } from 'vitest';
import { createCombat } from '../src/engine/combat';
import { generateHexMap } from '../src/engine/hexMap';
import { createParty } from '../src/engine/run';
import { clearRun, loadRun, RUN_KEY, saveRun, type SavedRun } from '../src/store/persist';

function memoryStore() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

function sampleRun(): Omit<SavedRun, 'version' | 'savedAt'> {
  const party = createParty(['guardian', 'archer', 'cleric'], { rng: 1 });
  return {
    screen: 'combat',
    party,
    room: 3,
    combat: createCombat(party, 3, 99),
    stats: { kills: 4, turns: 9, damageDealt: 120 },
    rng: 555,
    log: [{ id: 1, text: '— Room 3 —', tone: 'header' }],
    draftOffers: [],
    draftChoices: {},
    pathChoices: [],
    runBuffs: {},
    encounter: null,
    encounterResult: null,
  };
}

describe('run persistence', () => {
  it('round-trips a run', () => {
    const store = memoryStore();
    const run = sampleRun();
    saveRun(run, store);
    const loaded = loadRun(store);
    expect(loaded).not.toBeNull();
    expect(loaded!.room).toBe(3);
    expect(loaded!.party).toEqual(run.party);
    expect(loaded!.combat).toEqual(run.combat);
    expect(loaded!.rng).toBe(555);
    expect(loaded!.version).toBe(4);
  });

  it('keeps room history and the chosen blessing, defaulting them for older saves', () => {
    const store = memoryStore();
    const roomHistory = [{ room: 1, kind: 'combat' as const, title: 'Battle', lines: ['Foes: 3× Ghoul', 'Cleared in 4 rounds · +12 gold'] }];
    saveRun({ ...sampleRun(), roomHistory, blessing: { id: 'merchants_purse', summary: '+100 Gold.' } }, store);
    const loaded = loadRun(store)!;
    expect(loaded.roomHistory).toEqual(roomHistory);
    expect(loaded.blessing).toEqual({ id: 'merchants_purse', summary: '+100 Gold.' });

    const old = memoryStore();
    saveRun(sampleRun(), old);
    expect(loadRun(old)!.roomHistory).toEqual([]);
    expect(loadRun(old)!.blessing).toBeNull();
  });

  it('returns null when nothing is saved', () => {
    expect(loadRun(memoryStore())).toBeNull();
  });

  it('discards corrupt or outdated saves', () => {
    const store = memoryStore();
    store.setItem(RUN_KEY, '{not json');
    expect(loadRun(store)).toBeNull();
    expect(store.map.has(RUN_KEY)).toBe(false);

    const run = sampleRun();
    run.party[0].abilities.push({ id: 'removed_in_an_update', level: 1, cooldown: 0 });
    saveRun(run, store);
    expect(loadRun(store)).toBeNull();
    expect(store.map.has(RUN_KEY)).toBe(false);
  });

  it('clears on request', () => {
    const store = memoryStore();
    saveRun(sampleRun(), store);
    clearRun(store);
    expect(loadRun(store)).toBeNull();
  });

  it('round-trips hexMap and synthesizes one for legacy path saves', () => {
    const store = memoryStore();
    const hexMap = generateHexMap(1, { rng: 11 });
    saveRun({ ...sampleRun(), screen: 'path', room: 1, hexMap }, store);
    const loaded = loadRun(store)!;
    expect(loaded.hexMap).toEqual(hexMap);

    const legacy = memoryStore();
    saveRun({ ...sampleRun(), screen: 'path', room: 1 }, legacy);
    const upgraded = loadRun(legacy)!;
    expect(upgraded.hexMap).not.toBeNull();
    expect(upgraded.hexMap!.act).toBe(1);
  });
});
