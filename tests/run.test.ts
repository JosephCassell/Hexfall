import { describe, expect, it } from 'vitest';
import { getAbility } from '../src/engine/data/abilities';
import { BOSS_REVIVE_HP_PCT, DRAFT_CHOICES, MAX_ABILITIES, MAX_ABILITY_LEVEL, POST_ROOM_HEAL_PCT, REVIVE_HP_PCT } from '../src/engine/data/constants';
import { getHeroClass } from '../src/engine/data/heroes';
import {
  applyDraftChoice,
  createParty,
  generateDraftOffers,
  isChoiceComplete,
  isKitFull,
  orderStartingKit,
  bossRecovery,
  recoverParty,
  reviveItemIndex,
  syncPartyFromCombat,
} from '../src/engine/run';
import type { HeroRunState } from '../src/engine/types';
import { combatState, hex, makeUnit } from './helpers';

const party = () => createParty(['guardian', 'archer', 'mage'], { rng: 42 });

describe('createParty', () => {
  it('builds full-health heroes with their starting kits', () => {
    const p = party();
    expect(p.map((h) => h.classId)).toEqual(['guardian', 'archer', 'mage']);
    for (const h of p) {
      const cls = getHeroClass(h.classId);
      expect(h.hp).toBe(cls.maxHp);
      expect(h.abilities.map((a) => a.id)).toEqual(cls.starting);
      expect(cls.names).toContain(h.name);
    }
  });

  it('is deterministic for a seed', () => {
    expect(party()).toEqual(party());
  });
});

describe('recoverParty', () => {
  it('heals survivors a little and revives the fallen weakened', () => {
    const [a, b] = party();
    const hurt: HeroRunState = { ...a, hp: 5 };
    const dead: HeroRunState = { ...b, hp: 0, alive: false };
    const [ra, rb] = recoverParty([hurt, dead]);
    expect(ra.hp).toBe(Math.min(a.maxHp, 5 + Math.ceil(a.maxHp * POST_ROOM_HEAL_PCT)));
    expect(ra.fellLastRoom).toBe(false);
    expect(rb.alive).toBe(true);
    expect(rb.hp).toBe(Math.ceil(b.maxHp * REVIVE_HP_PCT));
    expect(rb.fellLastRoom).toBe(true);
  });

  it('never overheals', () => {
    const [a] = party();
    expect(recoverParty([a])[0].hp).toBe(a.maxHp);
  });

  it('burns the Ember of Return to revive; without one the hero stays dead', () => {
    const [, b] = party();
    expect(reviveItemIndex(b)).toBeGreaterThanOrEqual(0);
    const [once] = recoverParty([{ ...b, hp: 0, alive: false }]);
    expect(once.alive).toBe(true);
    expect(reviveItemIndex(once)).toBe(-1);
    const [twice] = recoverParty([{ ...once, hp: 0, alive: false }]);
    expect(twice.alive).toBe(false);
    expect(twice.hp).toBe(0);
    expect(twice.fellLastRoom).toBe(false);
  });

  it('boss recovery fully heals survivors and auto-revives the fallen at 50% HP without spending an Ember', () => {
    const [a, b] = party();
    const emberIdx = reviveItemIndex(b);
    expect(emberIdx).toBeGreaterThanOrEqual(0);
    const [ra, rb] = bossRecovery([{ ...a, hp: 3 }, { ...b, hp: 0, alive: false }]);
    expect(ra.hp).toBe(a.maxHp);
    expect(rb.alive).toBe(true);
    expect(rb.hp).toBe(Math.ceil(b.maxHp * BOSS_REVIVE_HP_PCT));
    expect(rb.fellLastRoom).toBe(false);
    expect(reviveItemIndex(rb)).toBe(emberIdx);

    // Even with no Ember of Return left, a fallen hero auto-revives after a boss and gets a draft offer.
    const noEmber = { ...rb, backpack: rb.backpack.map(() => null), hp: 0, alive: false };
    const [revived] = bossRecovery([noEmber]);
    expect(revived.alive).toBe(true);
    expect(revived.hp).toBe(Math.ceil(b.maxHp * BOSS_REVIVE_HP_PCT));
    expect(revived.fellLastRoom).toBe(false);
    const offers = generateDraftOffers([revived], { rng: 5 }, { rare: true });
    expect(offers).toHaveLength(1);
    expect(offers[0].options.some((id) => getAbility(id).rarity === 'legendary')).toBe(true);
  });
});

describe('syncPartyFromCombat', () => {
  it('copies HP and deaths back from the battle', () => {
    const p = party();
    const s = combatState([
      makeUnit(p[0].id, 'guardian', hex(0, 0), { hp: 7 }),
      makeUnit(p[1].id, 'archer', hex(1, 0), { alive: false, hp: 0 }),
    ]);
    const synced = syncPartyFromCombat(p, s);
    expect(synced[0].hp).toBe(7);
    expect(synced[1].alive).toBe(false);
    expect(synced[2]).toEqual(p[2]);
  });
});

describe('draft', () => {
  it('offers new abilities to heroes who stood through the room', () => {
    const p = party();
    p[1] = { ...p[1], fellLastRoom: true };
    const offers = generateDraftOffers(p, { rng: 7 });
    expect(offers.map((o) => o.heroId)).toEqual([p[0].id, p[2].id]);
    for (const o of offers) {
      const hero = p.find((h) => h.id === o.heroId)!;
      expect(o.options.length).toBeLessThanOrEqual(DRAFT_CHOICES);
      expect(o.options.length).toBeGreaterThan(0);
      expect(new Set(o.options).size).toBe(o.options.length);
      for (const id of o.options) expect(hero.abilities.some((a) => a.id === id)).toBe(false);
    }
    expect(generateDraftOffers(p, { rng: 7 })).toEqual(offers);
  });

  it('learns, upgrades, replaces and skips', () => {
    const [hero] = party();
    const learn = getHeroClass('guardian').pool[0];
    const learned = applyDraftChoice(hero, { kind: 'learn', abilityId: learn });
    expect(learned.abilities.at(-1)).toEqual({ id: learn, level: 1, cooldown: 0 });

    const upgraded = applyDraftChoice(hero, { kind: 'upgrade', abilityIndex: 0 });
    expect(upgraded.abilities[0].level).toBe(2);
    expect(applyDraftChoice(hero, { kind: 'skip' })).toBe(hero);

    let maxed = hero;
    for (let i = 0; i < MAX_ABILITY_LEVEL + 2; i++) maxed = applyDraftChoice(maxed, { kind: 'upgrade', abilityIndex: 0 });
    expect(maxed.abilities[0].level).toBe(MAX_ABILITY_LEVEL);
  });

  it('needs a slot to replace once the kit is full', () => {
    const [base] = party();
    const pool = getHeroClass('guardian').pool;
    let hero = base;
    for (const id of pool) {
      if (isKitFull(hero)) break;
      hero = applyDraftChoice(hero, { kind: 'learn', abilityId: id });
    }
    expect(hero.abilities).toHaveLength(MAX_ABILITIES);
    const extra = pool.find((id) => !hero.abilities.some((a) => a.id === id))!;
    expect(isChoiceComplete(hero, { kind: 'learn', abilityId: extra })).toBe(false);
    expect(applyDraftChoice(hero, { kind: 'learn', abilityId: extra })).toBe(hero);
    const replaced = applyDraftChoice(hero, { kind: 'learn', abilityId: extra, replaceIndex: 1 });
    expect(replaced.abilities[1].id).toBe(extra);
    expect(replaced.abilities).toHaveLength(MAX_ABILITIES);
    expect(isChoiceComplete(hero, { kind: 'learn', abilityId: extra, replaceIndex: 1 })).toBe(true);
    expect(isChoiceComplete(hero, undefined)).toBe(false);
  });

  it('lets Rogue replace Backstab with Serrated Blade, Expose Artery, or Twin Fangs (directly or from a full kit) and uses it on Guard', async () => {
    const { reactionAbilityIndex } = await import('../src/engine/formulas');
    const [rogue] = createParty(['rogue'], { rng: 1 });
    expect(rogue.abilities[0].id).toBe('r_backstab');

    // Direct replacement in slot 0 even before kit is full
    const direct = applyDraftChoice(rogue, { kind: 'learn', abilityId: 'r_serrated_blade', replaceIndex: 0 });
    expect(direct.abilities[0].id).toBe('r_serrated_blade');
    expect(direct.abilities).toHaveLength(2);
    expect(orderStartingKit(direct).abilities[0].id).toBe('r_serrated_blade');

    // Put Serrated Blade in its own slot, fill kit to 5, then replace Backstab with Serrated Blade and learn a new ability
    let full = applyDraftChoice(rogue, { kind: 'learn', abilityId: 'r_serrated_blade' });
    full = applyDraftChoice(full, { kind: 'learn', abilityId: 'r_fan_of_knives' });
    full = applyDraftChoice(full, { kind: 'learn', abilityId: 'r_bloodletting' });
    expect(full.abilities).toHaveLength(MAX_ABILITIES);
    const serratedIdx = full.abilities.findIndex((a) => a.id === 'r_serrated_blade');
    expect(serratedIdx).toBeGreaterThan(0);

    const promoted = applyDraftChoice(full, { kind: 'learn', abilityId: 'r_eviscerate', promoteIndex: serratedIdx });
    expect(promoted.abilities).toHaveLength(MAX_ABILITIES);
    expect(promoted.abilities[0].id).toBe('r_serrated_blade');
    expect(promoted.abilities.some((a) => a.id === 'r_backstab')).toBe(false);
    expect(promoted.abilities.some((a) => a.id === 'r_eviscerate')).toBe(true);
    expect(reactionAbilityIndex({ abilities: promoted.abilities } as Parameters<typeof reactionAbilityIndex>[0])).toBe(0);
  });

  it('lets Cleric replace Smite with Zealous Strike in a full kit when learning a new ability', async () => {
    const { reactionAbilityIndex } = await import('../src/engine/formulas');
    const [cleric] = createParty(['cleric'], { rng: 1 });
    expect(cleric.abilities.map((a) => a.id)).toEqual(['c_mend', 'c_smite']);

    let full = applyDraftChoice(cleric, { kind: 'learn', abilityId: 'c_zealous_strike' });
    full = applyDraftChoice(full, { kind: 'learn', abilityId: 'c_wrathful_smite' });
    full = applyDraftChoice(full, { kind: 'learn', abilityId: 'c_martyrs_mend' });
    expect(full.abilities).toHaveLength(MAX_ABILITIES);

    const zealousIdx = full.abilities.findIndex((a) => a.id === 'c_zealous_strike');
    expect(zealousIdx).toBeGreaterThan(1);
    expect(isChoiceComplete(full, { kind: 'learn', abilityId: 'c_purify', promoteIndex: zealousIdx })).toBe(true);

    const promoted = applyDraftChoice(full, { kind: 'learn', abilityId: 'c_purify', promoteIndex: zealousIdx });
    expect(promoted.abilities).toHaveLength(MAX_ABILITIES);
    expect(promoted.abilities[0].id).toBe('c_mend');
    expect(promoted.abilities[1].id).toBe('c_zealous_strike');
    expect(promoted.abilities.some((a) => a.id === 'c_smite')).toBe(false);
    expect(promoted.abilities.some((a) => a.id === 'c_purify')).toBe(true);
    expect(reactionAbilityIndex({ abilities: promoted.abilities } as Parameters<typeof reactionAbilityIndex>[0])).toBe(1);
  });

  it('biases draft offers toward subclasses already in the hero kit', () => {
    const [rogue] = createParty(['rogue'], { rng: 1 });
    const umbralRogue = applyDraftChoice(
      applyDraftChoice(rogue, { kind: 'learn', abilityId: 'r_umbral_pulse' }),
      { kind: 'learn', abilityId: 'r_shadow_veil' },
    );
    const assassinRogue = applyDraftChoice(
      applyDraftChoice(rogue, { kind: 'learn', abilityId: 'r_serrated_blade' }),
      { kind: 'learn', abilityId: 'r_fan_of_knives' },
    );

    let umbralHitsForUmbral = 0;
    let umbralHitsForAssassin = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const [uOffer] = generateDraftOffers([umbralRogue], { rng: seed });
      const [aOffer] = generateDraftOffers([assassinRogue], { rng: seed });
      umbralHitsForUmbral += uOffer.options.filter((id) => getAbility(id).subclass === 'umbral').length;
      umbralHitsForAssassin += aOffer.options.filter((id) => getAbility(id).subclass === 'umbral').length;
    }
    expect(umbralHitsForUmbral).toBeGreaterThan(umbralHitsForAssassin);
  });
});
