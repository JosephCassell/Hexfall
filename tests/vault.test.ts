import { describe, expect, it } from 'vitest';
import { createCombat, createVaultCombat, endHeroTurn, moveUnit, previewAbility, switchHero, useAbility } from '../src/engine/combat';
import { VAULT_COIN_GOLD, VAULT_COIN_PILES, VAULT_SMASH_DAMAGE } from '../src/engine/data/constants';
import { hex, hexDistance, hexEquals, hexKey, hexNeighbors } from '../src/engine/hex';
import { combatGoldEarned, createParty, generatePath, syncPartyFromVault } from '../src/engine/run';
import { activeFeatureAt, isEscaped, isExitHex, isPit, unitAt } from '../src/engine/state';
import type { CombatState } from '../src/engine/types';
import { vaultEnemyCount, vaultRoundsFor } from '../src/engine/vault';
import { abilityAt, isValidTarget } from '../src/engine/targeting';
import { loadRun, saveRun } from '../src/store/persist';

/** Take the guards out of the picture so a test can script the heroes' moves. */
function clearGuards(c: CombatState): CombatState {
  for (const u of c.units) if (u.team === 'enemy') u.alive = false;
  return c;
}

describe('collapsing vault', () => {
  it('starts directly in COMBAT phase with no deployment phase and an isolated lever', () => {
    const party = createParty(['guardian', 'archer', 'cleric'], { rng: 11 });
    const c = createVaultCombat(party, 2, 101);
    expect(c.phase).toBe('COMBAT');
    expect(c.turn).toBe(1);
    expect(c.vault).toBeDefined();
    const guards = c.units.filter((u) => u.team === 'enemy');
    expect(c.vault!.maxRounds).toBe(vaultRoundsFor(guards.length));
    expect(c.vault!.exitHexes.length).toBeGreaterThan(0);
    expect(c.vault!.features.length).toBe(3);

    const lever = c.vault!.features.find((f) => f.kind === 'lever');
    expect(lever).toBeDefined();
    // Every neighbor of the lever is a bottomless pit.
    for (const n of hexNeighbors(lever!.pos)) {
      expect(isPit(c, n)).toBe(true);
    }
  });

  it('allows healing a reliquary cleanly and smashing deals recoil + curse', () => {
    const party = createParty(['guardian', 'cleric'], { rng: 5 });
    const c = clearGuards(createVaultCombat(party, 2, 42));
    const cleric = c.units.find((u) => u.defId === 'cleric')!;
    const guardian = c.units.find((u) => u.defId === 'guardian')!;
    cleric.zeal = 1;

    // Place a reliquary and a frozenChest adjacent to the heroes for deterministic testing.
    c.vault!.features = [
      { id: 'f1', kind: 'reliquary', pos: hex(cleric.pos.q, cleric.pos.r - 1), state: 'active', item: c.vault!.features[0].item },
      { id: 'f2', kind: 'frozenChest', pos: hex(guardian.pos.q, guardian.pos.r - 1), state: 'active', item: c.vault!.features[1].item },
    ];
    c.tiles[hexKey(c.vault!.features[0].pos)].terrain = 'floor';
    c.tiles[hexKey(c.vault!.features[1].pos)].terrain = 'floor';

    // Cleric Mend (index 0) claims the reliquary cleanly.
    const mend = abilityAt(cleric, 0)!;
    expect(mend.inst.id).toBe('c_mend');
    expect(isValidTarget(c, cleric, mend.def, c.vault!.features[0].pos)).toBe(true);
    const prevClean = previewAbility(c, cleric.id, 0, c.vault!.features[0].pos);
    expect(prevClean.vaultOutcomes?.[0]?.outcome).toBe('claimed');

    const res1 = useAbility(c, cleric.id, 0, c.vault!.features[0].pos);
    expect(res1.ok).toBe(true);
    expect(activeFeatureAt(res1.state, c.vault!.features[0].pos)).toBeUndefined();
    // Solving it raises a chest on its hex; nothing is looted until a hero walks there.
    expect(res1.state.vault!.collected).toHaveLength(0);
    expect(res1.state.vault!.chests).toHaveLength(1);
    expect(res1.state.vault!.chests[0].pos).toEqual(c.vault!.features[0].pos);
    expect(res1.state.vault!.chests[0].smashed).toBe(false);
    expect(res1.state.vault!.curses[cleric.id]).toBeUndefined();

    // Switch to guardian in the shared turn group, then Shield Bash smashes the frozen chest.
    const switched = switchHero(res1.state, guardian.id);
    expect(switched.ok).toBe(true);
    const bashPreview = previewAbility(switched.state, guardian.id, 0, c.vault!.features[1].pos);
    expect(bashPreview.vaultOutcomes?.[0]?.outcome).toBe('smashed');
    const gBefore = switched.state.units.find((u) => u.id === guardian.id)!;
    const res2 = useAbility(switched.state, guardian.id, 0, c.vault!.features[1].pos);
    expect(res2.ok).toBe(true);
    const gAfter = res2.state.units.find((u) => u.id === guardian.id)!;
    // Recoil lands on Shield first.
    expect(gAfter.hp).toBe(gBefore.hp - Math.max(0, VAULT_SMASH_DAMAGE - gBefore.shield));
    expect(res2.state.vault!.collected).toHaveLength(0);
    expect(res2.state.vault!.chests).toHaveLength(2);
    expect(res2.state.vault!.chests[1].smashed).toBe(true);
    expect(res2.state.vault!.curses[guardian.id]?.length).toBeGreaterThan(0);
  });

  it('allows shooting an isolated lever from range to claim its cache cleanly', () => {
    const party = createParty(['archer'], { rng: 7 });
    const c = clearGuards(createVaultCombat(party, 2, 77));
    const archer = c.units[0];
    const lever = c.vault!.features.find((f) => f.kind === 'lever')!;
    // Move archer within range 4 of the lever if needed.
    if (hexDistance(archer.pos, lever.pos) > 5) {
      archer.pos = hex(lever.pos.q, lever.pos.r + 2);
      c.tiles[hexKey(archer.pos)].terrain = 'floor';
    }
    const res = useAbility(c, archer.id, 0, lever.pos);
    expect(res.ok).toBe(true);
    expect(res.state.vault!.collected).toHaveLength(0);
    // The lever's island is ringed by pits, so its chest lands on reachable floor nearby.
    const chest = res.state.vault!.chests[0];
    expect(chest).toBeDefined();
    expect(chest.smashed).toBe(false);
    expect(isPit(res.state, chest.pos)).toBe(false);
    expect(hexEquals(chest.pos, lever.pos)).toBe(false);
    expect(res.state.vault!.curses[archer.id]).toBeUndefined();
  });

  it('extracts heroes on exit hexes and marks stranded heroes dead for the next combat', () => {
    const party = createParty(['archer', 'guardian'], { rng: 3 });
    let state = clearGuards(createVaultCombat(party, 2, 15));
    const exit = state.vault!.exitHexes[0];
    const archer = state.units.find((u) => u.defId === 'archer')!;
    const guardian = state.units.find((u) => u.defId === 'guardian')!;

    // Place archer 1 step from the exit so they escape cleanly.
    archer.pos = hex(exit.q, exit.r + 1);
    state.tiles[hexKey(archer.pos)].terrain = 'floor';
    const moveRes = moveUnit(state, archer.id, exit);
    expect(moveRes.ok).toBe(true);
    state = moveRes.state;
    expect(isEscaped(state, archer.id)).toBe(true);
    expect(isExitHex(state, exit)).toBe(true);
    // Escaped unit no longer blocks the exit hex for others.
    expect(unitAt(state, exit)).toBeUndefined();
    expect(state.phase).toBe('COMBAT');

    // Guardian slacks off until rounds run out.
    for (let r = 0; r < state.vault!.maxRounds; r++) {
      const end = endHeroTurn(state);
      expect(end.ok).toBe(true);
      state = end.state;
      if (state.phase === 'VICTORY') break;
    }
    expect(state.phase).toBe('VICTORY');
    expect(state.units.find((u) => u.id === guardian.id)!.alive).toBe(false);

    const synced = syncPartyFromVault(party, state);
    expect(synced.escapedIds).toEqual([archer.id]);
    expect(synced.lostIds).toEqual([guardian.id]);
    expect(synced.party.find((h) => h.id === archer.id)!.alive).toBe(true);
    expect(synced.party.find((h) => h.id === guardian.id)!.alive).toBe(false);

    // Next combat excludes the dead hero.
    const nextCombat = createCombat(synced.party, 3, 99);
    expect(nextCombat.units.filter((u) => u.team === 'hero').map((u) => u.id)).toEqual([archer.id]);
  });

  it('can roll a collapsing vault inside ? encounter doors', () => {
    let seenVault = false;
    for (let seed = 1; seed < 50; seed++) {
      if (generatePath(3, { rng: seed }).some((d) => d.kind === 'encounter' && d.vault)) {
        seenVault = true;
        break;
      }
    }
    expect(seenVault).toBe(true);
  });

  it('claims pushLock with push, frozenChest with fire, and wardedChest with magic', () => {
    const party = createParty(['guardian', 'mage'], { rng: 9 });
    let state = clearGuards(createVaultCombat(party, 2, 23));
    const guardian = state.units.find((u) => u.defId === 'guardian')!;
    const mage = state.units.find((u) => u.defId === 'mage')!;
    mage.mana = 3;

    const lockPos = hex(guardian.pos.q, guardian.pos.r - 1);
    const icePos = hex(mage.pos.q, mage.pos.r - 2);
    const wardPos = hex(mage.pos.q, mage.pos.r - 1);
    state.vault!.features = [
      { id: 'f-lock', kind: 'pushLock', pos: lockPos, state: 'active', item: state.vault!.features[0].item },
      { id: 'f-ice', kind: 'frozenChest', pos: icePos, state: 'active', item: state.vault!.features[1].item },
      { id: 'f-ward', kind: 'wardedChest', pos: wardPos, state: 'active', item: state.vault!.features[2].item },
    ];
    for (const p of [lockPos, icePos, wardPos]) state.tiles[hexKey(p)].terrain = 'floor';

    // Mage uses Entangle (0) on wardedChest -> claimed cleanly (Spell Focus uses remaining AP).
    const mRes1 = useAbility(state, mage.id, 0, wardPos);
    expect(mRes1.ok).toBe(true);
    state = mRes1.state;

    // Guardian uses Shield Bash (0) on pushLock -> claimed cleanly.
    const sw = switchHero(state, guardian.id);
    expect(sw.ok).toBe(true);
    const gRes = useAbility(sw.state, guardian.id, 0, lockPos);
    expect(gRes.ok).toBe(true);
    state = gRes.state;

    // Advance to the next round (both heroes finish their round 1 turns).
    const endGuardian = endHeroTurn(state);
    expect(endGuardian.ok).toBe(true);
    const endMage = endHeroTurn(endGuardian.state);
    expect(endMage.ok).toBe(true);
    state = endMage.state;
    const swMage = state.group[0] === mage.id ? { ok: true, state } : switchHero(state, mage.id);
    expect(swMage.ok).toBe(true);
    const mRes2 = useAbility(swMage.state, mage.id, 1, icePos);
    expect(mRes2.ok).toBe(true);
    expect(mRes2.state.vault!.chests).toHaveLength(3);
    expect(mRes2.state.vault!.chests.every((c) => !c.smashed)).toBe(true);
    expect(Object.keys(mRes2.state.vault!.curses)).toHaveLength(0);
  });

  it('gives the walking hero the item when they step onto a chest', () => {
    const party = createParty(['guardian', 'cleric'], { rng: 5 });
    const c = clearGuards(createVaultCombat(party, 2, 42));
    const guardian = c.units.find((u) => u.defId === 'guardian')!;
    const spot = hex(guardian.pos.q, guardian.pos.r - 1);
    c.tiles[hexKey(spot)].terrain = 'floor';
    c.vault!.coins = [];
    c.vault!.chests = [{ id: 'chest-x', featureId: 'x', pos: spot, item: c.vault!.features[0].item, smashed: false }];
    if (c.group[0] !== guardian.id) Object.assign(c, switchHero(c, guardian.id).state);
    const res = moveUnit(c, guardian.id, spot);
    expect(res.ok).toBe(true);
    expect(res.state.vault!.chests).toHaveLength(0);
    expect(res.state.vault!.collected).toEqual([{ heroId: guardian.id, item: c.vault!.features[0].item, smashed: false }]);
    expect(res.events.some((e) => e.type === 'VAULT_PICKUP' && e.item)).toBe(true);
  });

  it('scatters 3–5 gold piles worth 5–10 each, picked up by walking over them', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const c = createVaultCombat(createParty(['guardian', 'archer'], { rng: seed }), 3, seed * 7);
      expect(c.vault!.coins.length).toBeGreaterThanOrEqual(VAULT_COIN_PILES[0]);
      expect(c.vault!.coins.length).toBeLessThanOrEqual(VAULT_COIN_PILES[1]);
      for (const coin of c.vault!.coins) {
        expect(coin.gold).toBeGreaterThanOrEqual(VAULT_COIN_GOLD[0]);
        expect(coin.gold).toBeLessThanOrEqual(VAULT_COIN_GOLD[1]);
      }
    }
    const party = createParty(['guardian'], { rng: 4 });
    const c = clearGuards(createVaultCombat(party, 2, 9));
    const hero = c.units.find((u) => u.team === 'hero')!;
    const spot = hex(hero.pos.q, hero.pos.r - 1);
    c.tiles[hexKey(spot)].terrain = 'floor';
    c.vault!.coins = [{ id: 'coin-x', pos: spot, gold: 7 }];
    const res = moveUnit(c, hero.id, spot);
    expect(res.ok).toBe(true);
    expect(res.state.vault!.coins).toHaveLength(0);
    expect(res.state.vault!.gold).toBe(7);
    expect(combatGoldEarned(res.state)).toBeGreaterThanOrEqual(7);
  });

  it('fields Act-tiered unscaled guards (2–3 in Act I, 3–4 in Act II, 3–5 in Act III) with 3–5 rounds', () => {
    const bands: [number, number, number][] = [
      [1, 2, 3],
      [8, 2, 3],
      [11, 3, 4],
      [18, 3, 4],
      [21, 3, 5],
      [28, 3, 5],
    ];
    for (const [room, lo, hi] of bands) {
      for (let seed = 1; seed <= 30; seed++) {
        const n = vaultEnemyCount(room, { rng: seed });
        expect(n).toBeGreaterThanOrEqual(lo);
        expect(n).toBeLessThanOrEqual(hi);
      }
      const c = createVaultCombat(createParty(['guardian', 'archer', 'cleric'], { rng: room }), room, room * 13);
      const guards = c.units.filter((u) => u.team === 'enemy').length;
      expect(guards).toBeGreaterThanOrEqual(lo);
      expect(guards).toBeLessThanOrEqual(hi);
      expect(c.vault!.maxRounds).toBeGreaterThanOrEqual(3);
      expect(c.vault!.maxRounds).toBeLessThanOrEqual(5);
    }
    expect([1, 2, 3, 4, 5, 6, 7].map(vaultRoundsFor)).toEqual([3, 3, 4, 4, 5, 5, 5]);
  });

  it('loses chests and gold that sit on collapsing floor', () => {
    const party = createParty(['guardian'], { rng: 4 });
    const c = clearGuards(createVaultCombat(party, 2, 9));
    const doomed = c.vault!.collapseNext.find((h) => !unitAt(c, h))!;
    c.vault!.coins = [{ id: 'coin-x', pos: doomed, gold: 7 }];
    const res = endHeroTurn(c);
    expect(res.ok).toBe(true);
    expect(res.state.vault!.coins).toHaveLength(0);
    expect(res.state.vault!.gold).toBe(0);
  });

  it('persists vault combat and vault encounter summaries cleanly', () => {
    const map = new Map<string, string>();
    const store = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => void map.delete(k),
    };
    const party = createParty(['guardian', 'archer', 'cleric'], { rng: 12 });
    const combat = createVaultCombat(party, 3, 77);
    saveRun(
      {
        screen: 'combat',
        party,
        room: 3,
        combat,
        stats: { kills: 0, turns: 1, damageDealt: 0 },
        rng: 99,
        log: [],
        draftOffers: [],
        draftChoices: {},
        pathChoices: [{ kind: 'encounter', seed: 123, vault: true, tags: ['Unknown'] }],
        runBuffs: {},
        encounter: null,
        encounterResult: null,
      },
      store,
    );
    const loaded = loadRun(store);
    expect(loaded).not.toBeNull();
    expect(loaded!.combat?.vault?.features).toHaveLength(3);
  });
});
