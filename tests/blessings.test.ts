import { describe, expect, it } from 'vitest';
import {
  applyBlessing,
  BLESSINGS,
  CURSED_ARSENAL_STATUSES,
  CURSED_ARSENAL_UNTIL_ROOM,
  generateBlessingOffer,
  TRIAL_BY_FIRE_BONUS_GOLD,
} from '../src/engine/blessings';
import { createCombat } from '../src/engine/combat';
import { getAbility } from '../src/engine/data/abilities';
import { MAX_ABILITIES, POST_ROOM_HEAL_PCT } from '../src/engine/data/constants';
import { getHeroClass } from '../src/engine/data/heroes';
import { getItem, itemSuitsClasses } from '../src/engine/data/items';
import { bonusTreasure, bossRelics } from '../src/engine/encounters';
import { kitCount } from '../src/engine/kit';
import { applyDraftChoice, combatGoldEarned, createParty, isChoiceComplete, isKitFull, recoverParty, reviveItemIndex } from '../src/engine/run';
import { heroStats } from '../src/engine/stats';
import type { BlessingId, BlessingState } from '../src/engine/types';
import { clearRun, loadRun, saveRun, type SavedRun } from '../src/store/persist';

function allItems(h: ReturnType<typeof createParty>[number]) {
  return [...h.items, ...h.backpack.filter((x): x is NonNullable<typeof x> => !!x)];
}

function forceOffer(id: BlessingId, party: ReturnType<typeof createParty>) {
  for (let seed = 1; seed < 500; seed++) {
    const state = generateBlessingOffer(party, { rng: seed });
    const found = state.choices.find((c) => c.id === id);
    if (found) return found;
  }
  throw new Error(`Could not roll blessing ${id}`);
}

describe('generateBlessingOffer', () => {
  it('deterministically generates 3 distinct blessings: 1 clean boon and 2 pacts', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 10 });
    const offerA = generateBlessingOffer(party, { rng: 77 });
    const offerB = generateBlessingOffer(party, { rng: 77 });
    expect(offerA).toEqual(offerB);
    expect(offerA.choices).toHaveLength(3);
    expect(new Set(offerA.choices.map((c) => c.id)).size).toBe(3);
    const boons = offerA.choices.filter((c) => BLESSINGS[c.id].tier === 'boon');
    const pacts = offerA.choices.filter((c) => BLESSINGS[c.id].tier === 'pact');
    expect(boons).toHaveLength(1);
    expect(pacts).toHaveLength(2);
  });
});

describe('blessings', () => {
  it('1. Merchant’s Purse grants +100 Gold', () => {
    const party = createParty(['guardian', 'rogue', 'cleric'], { rng: 1 });
    const res = applyBlessing(party, 0, {}, { id: 'merchants_purse' }, { rng: 1 })!;
    expect(res.gold).toBe(100);
    expect(res.runModifiers.blessingId).toBe('merchants_purse');
  });

  it('2. Quartermaster’s Pack gives each hero a class-suited rare item', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 2 });
    const res = applyBlessing(party, 0, {}, { id: 'quartermasters_pack' }, { rng: 2 })!;
    res.party.forEach((h, i) => {
      const gained = allItems(h).filter((it) => !getItem(it.defId).starter);
      expect(gained).toHaveLength(1);
      expect(getItem(gained[0].defId).rare).toBe(true);
      expect(itemSuitsClasses(gained[0].defId, [party[i].classId])).toBe(true);
    });
  });

  it('3. Forged Starters raises primary stat of starting gear by +1', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 3 });
    const res = applyBlessing(party, 0, {}, { id: 'forged_starters' }, { rng: 3 })!;
    // Guardian starts with arming_sword (+2 STR) and kite_shield (+1 ARM)
    expect(heroStats(res.party[0]).strength).toBe(heroStats(party[0]).strength + 1);
    expect(heroStats(res.party[0]).armor).toBe(heroStats(party[0]).armor + 1);
    // Archer starts with hunting_bow (+2 DEX)
    expect(heroStats(res.party[1]).dexterity).toBe(heroStats(party[1]).dexterity + 1);
    // Mage starts with apprentice_staff (+2 INT)
    expect(heroStats(res.party[2]).intellect).toBe(heroStats(party[2]).intellect + 1);
  });

  it('6. Stout Hearts grants +8 Max HP and +8 current HP', () => {
    const party = createParty(['guardian', 'rogue', 'cleric'], { rng: 4 });
    const res = applyBlessing(party, 0, {}, { id: 'stout_hearts' }, { rng: 4 })!;
    res.party.forEach((h, i) => {
      expect(h.maxHp).toBe(party[i].maxHp + 8);
      expect(h.hp).toBe(party[i].hp + 8);
    });
  });

  it('10. Foresight lets one hero learn 1 of 3 common/rare techniques', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 5 });
    const offer = forceOffer('foresight', party);
    expect(Object.keys(offer.abilityOffers!)).toHaveLength(3);
    const chosenId = offer.abilityOffers![party[1].id][0];
    const res = applyBlessing(party, 0, {}, offer, { rng: 5 }, { kind: 'foresight', heroId: party[1].id, abilityId: chosenId })!;
    expect(res.party[1].abilities.some((a) => a.id === chosenId)).toBe(true);
    expect(res.party[0].abilities).toEqual(party[0].abilities);
  });

  it('11. Burn the Bridges grants 1 of 2 legendaries per hero and removes all Embers of Return', () => {
    const party = createParty(['guardian', 'rogue', 'cleric'], { rng: 6 });
    const offer = forceOffer('burn_the_bridges', party);
    const picks: Record<string, string> = {};
    for (const h of party) {
      expect(reviveItemIndex(h)).toBeGreaterThanOrEqual(0);
      expect(offer.abilityOffers![h.id]).toHaveLength(2);
      picks[h.id] = offer.abilityOffers![h.id][0];
    }
    const res = applyBlessing(party, 0, {}, offer, { rng: 6 }, { kind: 'perHeroAbility', picks })!;
    for (const h of res.party) {
      expect(reviveItemIndex(h)).toBe(-1);
      expect(h.abilities.some((a) => a.id === picks[h.id] && getAbility(a.id).rarity === 'legendary')).toBe(true);
    }
  });

  it('12. Blood-Bought Fortune grants +200 Gold and removes 15% Max HP permanently', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 7 });
    const res = applyBlessing(party, 0, {}, { id: 'blood_bought_fortune' }, { rng: 7 })!;
    expect(res.gold).toBe(200);
    res.party.forEach((h, i) => {
      const loss = Math.max(1, Math.round(party[i].maxHp * 0.15));
      expect(h.maxHp).toBe(party[i].maxHp - loss);
      expect(h.hp).toBe(h.maxHp);
    });
  });

  it('13. Relic of the Fallen strips all starting gear (keeping Embers) and grants 1 of 3 Boss Relics', () => {
    const party = createParty(['guardian', 'rogue', 'mage'], { rng: 8 });
    const offer = forceOffer('relic_of_the_fallen', party);
    expect(offer.relicOffers).toHaveLength(3);
    const chosenRelic = offer.relicOffers![0];
    const res = applyBlessing(
      party,
      0,
      {},
      offer,
      { rng: 8 },
      { kind: 'singleRelic', itemUid: chosenRelic.uid, heroId: party[0].id },
    )!;
    res.party.forEach((h, i) => {
      expect(reviveItemIndex(h)).toBeGreaterThanOrEqual(0);
      const nonReviveStarters = allItems(h).filter((it) => getItem(it.defId).starter && !getItem(it.defId).revive);
      expect(nonReviveStarters).toHaveLength(0);
      if (i === 0) expect(allItems(h).some((it) => it.uid === chosenRelic.uid)).toBe(true);
    });
  });

  it('14. Glass Cannon Covenant grants +2 scaling stat and halves post-room healing', () => {
    const party = createParty(['guardian', 'rogue', 'cleric'], { rng: 9 });
    const res = applyBlessing(party, 0, {}, { id: 'glass_cannon_covenant' }, { rng: 9 })!;
    expect(heroStats(res.party[0]).strength).toBe(heroStats(party[0]).strength + 2);
    expect(heroStats(res.party[1]).dexterity).toBe(heroStats(party[1]).dexterity + 2);
    expect(heroStats(res.party[2]).intellect).toBe(heroStats(party[2]).intellect + 2);
    expect(res.runModifiers.postRoomHealMult).toBe(0.5);

    const hurt = res.party.map((h) => ({ ...h, hp: 1 }));
    const [healed] = recoverParty(hurt, res.runModifiers.postRoomHealMult);
    expect(healed.hp).toBe(1 + Math.ceil(hurt[0].maxHp * POST_ROOM_HEAL_PCT * 0.5));
  });

  it('15. Mastery Through Scars upgrades starters to Lv 2, grants a Rare ability, and starts heroes at 30% HP', () => {
    const party = createParty(['guardian', 'archer', 'cleric'], { rng: 10 });
    const res = applyBlessing(party, 0, {}, { id: 'mastery_through_scars' }, { rng: 10 })!;
    res.party.forEach((h, i) => {
      for (const starterId of getHeroClass(h.classId).starting) {
        const ab = h.abilities.find((a) => a.id === starterId)!;
        expect(ab.level).toBe(2);
      }
      expect(h.abilities.some((a) => getAbility(a.id).rarity === 'rare')).toBe(true);
      expect(h.hp).toBe(Math.max(1, Math.ceil(party[i].maxHp * 0.3)));
    });
  });

  it('17. Blind Descent gives rare items, +100 Gold, and sets blindDoors', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 11 });
    const res = applyBlessing(party, 0, {}, { id: 'blind_descent' }, { rng: 11 })!;
    expect(res.gold).toBe(100);
    expect(res.runModifiers.blindDoors).toBe(true);
    for (const h of res.party) {
      expect(allItems(h).some((it) => getItem(it.defId).rare)).toBe(true);
    }
  });

  it('18. The Cramped Pack grants 1 of 3 Rare abilities per hero and caps active abilities at 4', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 12 });
    const offer = forceOffer('cramped_pack', party);
    const picks: Record<string, string> = {};
    for (const h of party) {
      expect(offer.abilityOffers![h.id]).toHaveLength(3);
      picks[h.id] = offer.abilityOffers![h.id][0];
    }
    const res = applyBlessing(party, 0, {}, offer, { rng: 12 }, { kind: 'perHeroAbility', picks })!;
    const maxActives = res.runModifiers.maxAbilities!;
    expect(maxActives).toBe(MAX_ABILITIES - 1);

    // Fill active slots up to 4 and verify kit is then considered full
    let g = res.party[0];
    for (const id of getHeroClass('guardian').pool) {
      if (kitCount(g.abilities, false) >= maxActives) break;
      if (!g.abilities.some((a) => a.id === id) && !getAbility(id).passive) {
        g = applyDraftChoice(g, { kind: 'learn', abilityId: id }, maxActives);
      }
    }
    expect(kitCount(g.abilities, false)).toBe(maxActives);
    expect(isKitFull(g, undefined, maxActives)).toBe(true);
    const extraActive = getHeroClass('guardian').pool.find((id) => !g.abilities.some((a) => a.id === id) && !getAbility(id).passive)!;
    expect(isChoiceComplete(g, { kind: 'learn', abilityId: extraActive }, maxActives)).toBe(false);
  });

  it('19. Marked by the Lich buffs enemy HP by 20% and doubles elite/boss rewards', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 13 });
    const res = applyBlessing(party, 0, {}, { id: 'marked_by_the_lich' }, { rng: 13 })!;
    expect(res.runModifiers.enemyHpMult).toBe(1.2);
    expect(res.runModifiers.rareDraftMult).toBe(2);
    expect(res.runModifiers.doubleRewards).toBe(true);

    const normal = createCombat(res.party, 2, 50);
    const boosted = createCombat(res.party, 2, 50, { enemyHpMult: 1.2, goldMult: 2 });
    const normalEnemies = normal.units.filter((u) => u.team === 'enemy');
    const boostedEnemies = boosted.units.filter((u) => u.team === 'enemy');
    expect(boostedEnemies[0].maxHp).toBe(Math.round(normalEnemies[0].maxHp * 1.2));

    // Gold multiplier doubles combat gold earned
    for (const u of normal.units) if (u.team === 'enemy') u.alive = false;
    for (const u of boosted.units) if (u.team === 'enemy') u.alive = false;
    expect(combatGoldEarned(boosted)).toBe(combatGoldEarned(normal) * 2);

    // Double relic picks on boss & bonus treasure
    const boss = bossRelics({ rng: 5 }, ['guardian', 'archer', 'mage'], 2);
    const bonus = bonusTreasure({ rng: 5 }, ['guardian', 'archer', 'mage'], 2);
    expect(boss.kind === 'treasure' && boss.picks).toBe(2);
    expect(boss.kind === 'treasure' && boss.items).toHaveLength(4);
    expect(bonus.kind === 'treasure' && bonus.picks).toBe(2);
    expect(bonus.kind === 'treasure' && bonus.items).toHaveLength(4);
  });

  it('20. Cursed Arsenal grants 2 Boss Relics and applies Weaken (3) and Burn 2 (2) in Rooms 1–6 only', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 14 });
    const offer = forceOffer('cursed_arsenal', party);
    expect(offer.relicOffers).toHaveLength(2);
    const heroByUid = {
      [offer.relicOffers![0].uid]: party[0].id,
      [offer.relicOffers![1].uid]: party[2].id,
    };
    const res = applyBlessing(party, 0, {}, offer, { rng: 14 }, { kind: 'multiRelic', heroByUid })!;
    expect(res.runModifiers.cursedArsenalUntilRoom).toBe(CURSED_ARSENAL_UNTIL_ROOM);
    expect(allItems(res.party[0]).some((it) => it.uid === offer.relicOffers![0].uid)).toBe(true);
    expect(allItems(res.party[2]).some((it) => it.uid === offer.relicOffers![1].uid)).toBe(true);

    const room6 = createCombat(res.party, 6, 88, { extraCurses: CURSED_ARSENAL_STATUSES });
    for (const h of room6.units.filter((u) => u.team === 'hero')) {
      expect(h.statuses.find((st) => st.id === 'weaken')).toMatchObject({ id: 'weaken', duration: 3 });
      expect(h.statuses.find((st) => st.id === 'burn')).toMatchObject({ id: 'burn', duration: 2, potency: 2 });
    }
    const room7 = createCombat(res.party, 7, 88);
    for (const h of room7.units.filter((u) => u.team === 'hero')) {
      expect(h.statuses).toHaveLength(0);
    }
  });

  it('23. Trial by Fire turns Room 1 into an Elite Guard fight with bonus treasure and +50 bonus gold', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 15 });
    const res = applyBlessing(party, 0, {}, { id: 'trial_by_fire' }, { rng: 15 })!;
    expect(res.runModifiers.trialByFire).toBe(true);

    const room1 = createCombat(res.party, 1, 99, { theme: 'elite', bonusGold: TRIAL_BY_FIRE_BONUS_GOLD });
    expect(room1.theme).toBe('elite');
    expect(room1.bonusTreasure).toBe(true);
    expect(room1.units.some((u) => u.elite)).toBe(true);
    room1.phase = 'VICTORY';
    for (const u of room1.units) if (u.team === 'enemy') u.alive = false;
    const baseGold = combatGoldEarned({ ...room1, bonusGold: 0 });
    expect(combatGoldEarned(room1)).toBe(baseGold + TRIAL_BY_FIRE_BONUS_GOLD);
  });
});

describe('blessing persistence', () => {
  it('saves and restores blessing screen and runModifiers', () => {
    const map = new Map<string, string>();
    const store = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => void map.delete(k),
    };
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 1 });
    const blessingState: BlessingState = generateBlessingOffer(party, { rng: 12 });
    const run: Omit<SavedRun, 'version' | 'savedAt'> = {
      screen: 'blessing',
      party,
      room: 1,
      combat: null,
      stats: { kills: 0, turns: 0, damageDealt: 0 },
      rng: 12,
      log: [],
      draftOffers: [],
      draftChoices: {},
      pathChoices: [],
      runBuffs: {},
      runModifiers: { maxAbilities: 4, blindDoors: true },
      blessingState,
      encounter: null,
      encounterResult: null,
    };
    saveRun(run, store);
    const loaded = loadRun(store);
    expect(loaded).not.toBeNull();
    expect(loaded!.screen).toBe('blessing');
    expect(loaded!.blessingState).toEqual(blessingState);
    expect(loaded!.runModifiers).toEqual({ maxAbilities: 4, blindDoors: true });
    clearRun(store);
  });
});
