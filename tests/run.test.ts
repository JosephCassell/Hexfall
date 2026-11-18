import { describe, expect, it } from 'vitest';
import { DRAFT_CHOICES, MAX_ABILITIES, MAX_ABILITY_LEVEL, POST_ROOM_HEAL_PCT, REVIVE_HP_PCT } from '../src/engine/data/constants';
import { getHeroClass } from '../src/engine/data/heroes';
import {
  applyDraftChoice,
  createParty,
  generateDraftOffers,
  isChoiceComplete,
  isKitFull,
  recoverParty,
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
});
