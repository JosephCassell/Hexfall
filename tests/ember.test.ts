import { describe, expect, it } from 'vitest';
import { REVIVE_HP_PCT } from '../src/engine/data/constants';
import { REVIVE_ITEM } from '../src/engine/data/items';
import { backpackOf, moveItem } from '../src/engine/inventory';
import { createParty, emberSourceFor, reviveItemIndex, reviveWithEmber } from '../src/engine/run';
import type { HeroRunState } from '../src/engine/types';

/** A party whose second hero has fallen and lost their own Ember. */
function partyWithFallen(): HeroRunState[] {
  const party = createParty(['guardian', 'archer'], { rng: 3 });
  const archer = party[1];
  const pack = backpackOf(archer).map((it) => (it?.defId === REVIVE_ITEM ? null : it));
  return [party[0], { ...archer, alive: false, hp: 0, backpack: pack }];
}

describe('Ember of Return between rooms', () => {
  it("revives a fallen hero with a companion's Ember, using it up", () => {
    const party = partyWithFallen();
    const [guardian, archer] = party;
    expect(emberSourceFor(party, archer.id)?.heroId).toBe(guardian.id);
    const next = reviveWithEmber(party, archer.id)!;
    expect(next).not.toBeNull();
    const raised = next.find((h) => h.id === archer.id)!;
    expect(raised.alive).toBe(true);
    expect(raised.hp).toBe(Math.ceil(raised.maxHp * REVIVE_HP_PCT));
    expect(reviveItemIndex(next.find((h) => h.id === guardian.id)!)).toBe(-1);
  });

  it('does nothing for living heroes or when no one carries an Ember', () => {
    const party = partyWithFallen();
    expect(reviveWithEmber(party, party[0].id)).toBeNull();
    const noEmbers = party.map((h) => ({ ...h, backpack: backpackOf(h).map((it) => (it?.defId === REVIVE_ITEM ? null : it)) }));
    expect(reviveWithEmber(noEmbers, party[1].id)).toBeNull();
  });

  it("can hand the Ember to the fallen hero's backpack first", () => {
    const party = partyWithFallen();
    const [guardian, archer] = party;
    const from = { heroId: guardian.id, pack: reviveItemIndex(guardian) };
    const to = { heroId: archer.id, pack: backpackOf(archer).indexOf(null) };
    const moved = moveItem(party, from, to)!;
    expect(emberSourceFor(moved, archer.id)?.heroId).toBe(archer.id);
    const next = reviveWithEmber(moved, archer.id)!;
    expect(next.find((h) => h.id === archer.id)!.alive).toBe(true);
    expect(reviveItemIndex(next.find((h) => h.id === archer.id)!)).toBe(-1);
  });
});
