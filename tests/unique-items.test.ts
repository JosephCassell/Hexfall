import { describe, expect, it } from 'vitest';
import { createVaultCombat } from '../src/engine/combat';
import { BOSS_RELIC_POOL, ownedItemIds, poolForClasses, RARE_POOL, TREASURE_POOL } from '../src/engine/data/items';
import { bonusTreasure, bossRelics, generateEncounter, generateMerchant, generateRecruit } from '../src/engine/encounters';
import { createParty } from '../src/engine/run';
import { giveItem } from '../src/engine/inventory';
import { makeItem } from '../src/engine/stats';

const ids = (items: { defId: string }[]) => items.map((i) => i.defId);

describe('items never repeat within a run', () => {
  it('keeps seen items out of every pool, and only repeats once a pool is exhausted', () => {
    const seen = new Set(RARE_POOL.slice(0, 5));
    expect(poolForClasses(RARE_POOL, undefined, seen).some((id) => seen.has(id))).toBe(false);
    expect(poolForClasses(RARE_POOL, ['mage'], seen).some((id) => seen.has(id))).toBe(false);
    // Everything seen: fall back rather than offer nothing.
    expect(poolForClasses(RARE_POOL, ['mage'], new Set(RARE_POOL)).length).toBeGreaterThan(0);
  });

  it("never stocks the merchant with something the party owns or has seen", () => {
    const party = createParty(['mage', 'cleric'], { rng: 2 });
    const owned = BOSS_RELIC_POOL.find((id) => poolForClasses(BOSS_RELIC_POOL, ['mage']).includes(id))!;
    party[0] = giveItem(party[0], makeItem(owned, 'owned-1'));
    const seenRare = RARE_POOL.slice(0, 10);
    const seen = new Set([...seenRare, ...ownedItemIds(party)]);
    for (let seed = 1; seed <= 40; seed++) {
      const m = generateMerchant({ rng: seed }, ['mage', 'cleric'], seen);
      const stock = m.stock.map((o) => o.item.defId);
      expect(stock).not.toContain(owned);
      for (const id of seenRare) expect(stock).not.toContain(id);
      expect(new Set(stock).size).toBe(stock.length);
    }
  });

  it('keeps treasure, boss relics and recruits clear of seen items and of each other', () => {
    const party = createParty(['guardian', 'archer', 'rogue'], { rng: 4 });
    const classes = party.map((h) => h.classId);
    const seen = new Set([...TREASURE_POOL.slice(0, 15), ...RARE_POOL.slice(0, 8), ...BOSS_RELIC_POOL.slice(0, 4)]);
    for (let seed = 1; seed <= 30; seed++) {
      for (const enc of [bonusTreasure({ rng: seed }, classes, 2, seen), bossRelics({ rng: seed }, classes, 1, seen)]) {
        if (enc.kind !== 'treasure') throw new Error('expected treasure');
        const got = ids(enc.items);
        for (const id of got) expect(seen.has(id)).toBe(false);
        expect(new Set(got).size).toBe(got.length);
      }
      const recruit = generateRecruit({ rng: seed }, party, seen);
      const gear = recruit.candidates.flatMap((c) => ownedItemIds([c]));
      for (const id of gear) expect(seen.has(id)).toBe(false);
      expect(new Set(gear).size).toBe(gear.length);
      const enc = generateEncounter(party, { rng: seed }, [], seen);
      if (enc.kind === 'treasure') for (const id of ids(enc.items)) expect(seen.has(id)).toBe(false);
      if (enc.kind === 'bloodShrine') {
        const rewards = Object.values(enc.offers).flatMap((p) => (p.reward.kind === 'item' ? [p.reward.item.defId] : []));
        for (const id of rewards) expect(seen.has(id)).toBe(false);
        expect(new Set(rewards).size).toBe(rewards.length);
      }
    }
  });

  it('fills a vault with three different, unseen prizes', () => {
    const party = createParty(['guardian', 'mage'], { rng: 6 });
    const seen = new Set([...TREASURE_POOL.slice(0, 20), ...RARE_POOL.slice(0, 6)]);
    for (let seed = 1; seed <= 30; seed++) {
      const c = createVaultCombat(party, 4, seed * 11, seen);
      const prizes = c.vault!.features.map((f) => f.item.defId);
      expect(new Set(prizes).size).toBe(prizes.length);
      for (const id of prizes) expect(seen.has(id)).toBe(false);
    }
  });
});
