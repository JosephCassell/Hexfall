import { describe, expect, it } from 'vitest';
import { createCombat, endHeroTurn, guardHero, meditateIssue, previewAbility, useAbility } from '../src/engine/combat';
import { getAbility } from '../src/engine/data/abilities';
import { MAX_ZEAL, ZEAL_CEILING } from '../src/engine/data/constants';
import { getHeroClass } from '../src/engine/data/heroes';
import { BOSS_RELIC_POOL, getItem, RARE_POOL, TREASURE_POOL } from '../src/engine/data/items';
import { describeAbility, describeAbilityCard } from '../src/engine/describe';
import { effectiveArmor, reactionAbilityIndex } from '../src/engine/formulas';
import { hex } from '../src/engine/hex';
import { applyDraftChoice, createParty, generateDraftOffers, orderStartingKit } from '../src/engine/run';
import { facingToward } from '../src/engine/state';
import { makeItem, passiveLabel } from '../src/engine/stats';
import { canCast } from '../src/engine/targeting';
import { combatState, makeUnit, withAbilities } from './helpers';

describe('cleric zeal & subclasses', () => {
  it('cleric pool and legendary entries resolve with 0 manaCost, valid rarities, subclasses, and descriptions', () => {
    const cleric = getHeroClass('cleric');
    for (const id of cleric.starting) {
      const def = getAbility(id);
      expect(def.owner).toBe('cleric');
      expect(def.manaCost).toBe(0);
      expect(describeAbility(id).effects.length).toBeGreaterThan(0);
    }
    expect(cleric.pool.length).toBeGreaterThanOrEqual(20);
    for (const id of cleric.pool) {
      const def = getAbility(id);
      expect(def.owner).toBe('cleric');
      expect(def.manaCost).toBe(0);
      expect(def.rarity === 'common' || def.rarity === 'rare').toBe(true);
      expect(def.subclass === 'luminary' || def.subclass === 'templar').toBe(true);
      expect(describeAbility(id).effects.length).toBeGreaterThan(0);
    }
    expect(cleric.legendary).toEqual([
      'c_divine_convergence',
      'c_dawns_judgement',
      'c_eternal_grace',
      'c_archons_verdict',
      'c_avatar_of_zeal',
      'c_zealous_might',
    ]);
    for (const id of cleric.legendary ?? []) {
      const def = getAbility(id);
      expect(def.owner).toBe('cleric');
      expect(def.manaCost).toBe(0);
      expect(def.rarity).toBe('legendary');
      expect(def.subclass === 'luminary' || def.subclass === 'templar').toBe(true);
      expect(describeAbility(id).effects.length).toBeGreaterThan(0);
    }
  });

  it('starts combat with Zeal pool (0/6), 0 Mana, cannot Meditate, and Zeal persists between turns', () => {
    const party = createParty(['cleric'], { rng: 1 });
    const combat = createCombat(party, 1, 1);
    const c = combat.units.find((u) => u.defId === 'cleric')!;
    expect(c.mana).toBe(0);
    expect(c.maxMana).toBe(0);
    expect(c.zeal).toBe(0);
    expect(c.maxZeal).toBe(MAX_ZEAL);
    // On turn 2+ (and active turn), Cleric still reports 'Does not use Mana'
    const turn2 = { ...combat, phase: 'COMBAT' as const, turn: 2, order: [c.id], activeIndex: 0, group: [c.id], groupEnd: 0 };
    expect(meditateIssue(turn2, c.id)).toBe('Does not use Mana');

    // End turn with 2 Zeal -> stays 2 Zeal next turn, Mana stays 0.
    const c2 = withAbilities(makeUnit('c', 'cleric', hex(0, 2), { zeal: 2 }), 'c_mend', 'c_smite');
    const e = makeUnit('e', 'thrall', hex(0, -3), { dormant: true });
    const ended = endHeroTurn(combatState([c2, e]));
    expect(ended.ok).toBe(true);
    const nextC = ended.state.units.find((u) => u.id === 'c')!;
    expect(nextC.zeal).toBe(2);
    expect(nextC.mana).toBe(0);
  });

  it('uninfused Smite generates Zeal, Mend spends 1+ Zeal to heal more with extra Zeal, and Zeal-spending casts do not refund Zeal', () => {
    const c = withAbilities(makeUnit('c', 'cleric', hex(0, 2), { zeal: 0 }), 'c_mend', 'c_smite', 'c_purify', 'c_sanctuary');
    const a1 = makeUnit('a1', 'guardian', hex(1, 2), { hp: 15, maxHp: 42 });
    const a2 = makeUnit('a2', 'mage', hex(-1, 2), { hp: 10, maxHp: 24 });
    const foe = makeUnit('e', 'ghoul', hex(0, 0), { hp: 80, maxHp: 80 });

    // Mend requires at least 1 Zeal
    expect(canCast(c, 0, 0).ok).toBe(false);
    expect(canCast(c, 0, 0).reason).toBe('Not enough zeal');

    // Uninfused Smite on enemy -> +1 Zeal
    const s1 = useAbility({ ...combatState([c, a1, a2, foe]), sureHits: true }, 'c', 1, hex(0, 0), 0);
    expect(s1.ok).toBe(true);
    expect(s1.state.units.find((u) => u.id === 'c')!.zeal).toBe(1);

    // Mend spending 1 Zeal -> heals 4 HP (15 -> 19) and spends 1 Zeal
    const m1 = useAbility({ ...s1.state, units: s1.state.units.map((u) => (u.id === 'c' ? { ...u, ap: 2 } : u)) }, 'c', 0, hex(1, 2), 0);
    expect(m1.ok).toBe(true);
    expect(m1.state.units.find((u) => u.id === 'a1')!.hp).toBe(19);
    expect(m1.state.units.find((u) => u.id === 'c')!.zeal).toBe(0);

    // Infusing +2 extra Zeal into Mend (total 3 Zeal) -> heals 2 + 3*2 = 8 HP (19 -> 27)
    const m3 = useAbility(
      { ...m1.state, units: m1.state.units.map((u) => (u.id === 'c' ? { ...u, ap: 2, zeal: 4 } : u)) },
      'c',
      0,
      hex(1, 2),
      2,
    );
    expect(m3.ok).toBe(true);
    expect(m3.state.units.find((u) => u.id === 'a1')!.hp).toBe(27);
    expect(m3.state.units.find((u) => u.id === 'c')!.zeal).toBe(1);
    // Cannot infuse more extra Zeal than remaining after base cost (1 Zeal left -> max extra is 0)
    expect(canCast(m3.state.units.find((u) => u.id === 'c')!, 0, 1).ok).toBe(false);

    // Infusing Zeal into Smite deals extra damage and does NOT refund Zeal
    const sInfuse = useAbility(
      { ...m3.state, sureHits: true, units: m3.state.units.map((u) => (u.id === 'c' ? { ...u, ap: 2, zeal: 3 } : u)) },
      'c',
      1,
      hex(0, 0),
      2,
    );
    expect(sInfuse.ok).toBe(true);
    expect(sInfuse.state.units.find((u) => u.id === 'c')!.zeal).toBe(1);

    // c_purify costs 1 Zeal and does not refund Zeal (1 -> 0)
    const rPurify = useAbility(
      { ...sInfuse.state, units: sInfuse.state.units.map((u) => (u.id === 'c' ? { ...u, ap: 2 } : u)) },
      'c',
      2,
      hex(-1, 2),
    );
    expect(rPurify.ok).toBe(true);
    expect(rPurify.state.units.find((u) => u.id === 'c')!.zeal).toBe(0);

    // c_sanctuary costs 2 Zeal and hits a1 & a2; must NOT refund Zeal.
    const rSanc = useAbility(
      { ...rPurify.state, units: rPurify.state.units.map((u) => (u.id === 'c' ? { ...u, ap: 2, zeal: 2 } : u)) },
      'c',
      3,
      hex(0, 2),
    );
    expect(rSanc.ok).toBe(true);
    expect(rSanc.state.units.find((u) => u.id === 'c')!.zeal).toBe(0);

    // Cap at maxZeal when Smiting
    const capped = withAbilities(makeUnit('c', 'cleric', hex(0, 2), { zeal: MAX_ZEAL }), 'c_smite');
    const rCap = useAbility({ ...combatState([capped, foe]), sureHits: true }, 'c', 0, hex(0, 0), 0);
    expect(rCap.ok).toBe(true);
    expect(rCap.state.units.find((u) => u.id === 'c')!.zeal).toBe(MAX_ZEAL);
  });

  it('c_smite supports choosing 0..zeal infusion, updates previewAbility, and Guard uses 0-Zeal Smite', () => {
    const c = withAbilities(makeUnit('c', 'cleric', hex(0, 2), { zeal: 3 }), 'c_smite');
    const foe = makeUnit('e', 'ghoul', hex(0, 0), { hp: 40, maxHp: 40 });
    const s = combatState([c, foe]);

    expect(canCast(c, 0, 0).ok).toBe(true);
    expect(canCast(c, 0, 3).ok).toBe(true);
    expect(canCast(c, 0, 4).ok).toBe(false);
    expect(canCast(c, 0, 4).reason).toBe('Not enough zeal');

    const p0 = previewAbility(s, 'c', 0, hex(0, 0), 0);
    const p3 = previewAbility(s, 'c', 0, hex(0, 0), 3);
    expect(p0.outcomes.e.damage).toBe(5);
    expect(p3.outcomes.e.damage).toBe(5 + 3 * 2);

    // Guard reaction with Smite triggers cleanly at 0 extra Zeal
    const g = withAbilities(makeUnit('c', 'cleric', hex(0, 2), { zeal: 2, facing: 2 }), 'c_smite');
    const ghoul = makeUnit('e', 'ghoul', hex(0, -3), { facing: 5 });
    const guarded = endHeroTurn(guardHero(combatState([g, ghoul])).state);
    expect(guarded.ok).toBe(true);
    expect(guarded.events.some((ev) => ev.type === 'REACTION' && ev.unitId === 'c')).toBe(true);
    // Reaction does not spend the cleric's Zeal (and uninfused Smite hit generates +1 Zeal)
    expect(guarded.state.units.find((u) => u.id === 'c')!.zeal).toBe(3);
  });

  it('Luminary abilities: dual AoE damages enemies and heals allies, Benediction boosts heals/shields, Eternal Grace heals on Zeal spend', () => {
    // c_holy_nova (2 Zeal): damages foes and heals allies in radius 2
    const c = withAbilities(
      makeUnit('c', 'cleric', hex(0, 0), { zeal: 4 }),
      'c_holy_nova',
      'c_benediction',
      'c_eternal_grace',
      'c_dawns_judgement',
    );
    const ally = makeUnit('a', 'guardian', hex(1, 0), { hp: 15, maxHp: 42 });
    const foe = makeUnit('e', 'ghoul', hex(-1, 0), { hp: 40, maxHp: 40 });
    const s = combatState([c, ally, foe]);

    const nova = useAbility(s, 'c', 0, hex(0, 0));
    expect(nova.ok).toBe(true);
    // Benediction (+2) + Eternal Grace (2 Zeal * 2 = +4) -> ally heals 5 + 2 = 7 from Nova + 4 from Eternal Grace = +11 HP (15 -> 26)
    expect(nova.state.units.find((u) => u.id === 'a')!.hp).toBe(26);
    // Enemy takes 7 damage (40 -> 33)
    expect(nova.state.units.find((u) => u.id === 'e')!.hp).toBe(33);
    expect(nova.state.units.find((u) => u.id === 'c')!.zeal).toBe(2);

    // Dawn's Judgement (range 1..4) targets enemy hex(-1, 0) and spends all remaining Zeal (2)
    const dj = useAbility({ ...nova.state, units: nova.state.units.map((u) => (u.id === 'c' ? { ...u, ap: 2 } : u)) }, 'c', 3, hex(-1, 0));
    expect(dj.ok).toBe(true);
    expect(dj.state.units.find((u) => u.id === 'c')!.zeal).toBe(0);
    // Base 7 + 2*3 = 13 damage to enemy (33 -> 20)
    expect(dj.state.units.find((u) => u.id === 'e')!.hp).toBe(20);
  });

  it('Templar abilities: melee/ranged hits generate Zeal, Templar Resolve grants armor & shield on Zeal gain, Relentless Zeal raises cap & damage', () => {
    const c = withAbilities(
      makeUnit('c', 'cleric', hex(0, 1), { zeal: 0, maxZeal: ZEAL_CEILING }),
      'c_consecrated_blow',
      'c_divine_reckoning',
      'c_templar_resolve',
      'c_zealous_might',
    );
    // Templar's Resolve grants +1 Armor
    expect(effectiveArmor(c)).toBe(1);

    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 60, maxHp: 60 });
    const s = combatState([c, foe]);

    // Consecrated Blow hits -> grants 3 Shield + +1 Zeal + Templar's Resolve +2 Shield on Zeal gain = 5 Shield
    const blow = useAbility(s, 'c', 0, hex(0, 0));
    expect(blow.ok).toBe(true);
    const afterBlow = blow.state.units.find((u) => u.id === 'c')!;
    expect(afterBlow.zeal).toBe(1);
    expect(afterBlow.shield).toBe(5);

    // With 3 unspent Zeal and Relentless Zeal (+1 dmg per Zeal at lvl 1), Consecrated Blow deals 7 + 3 = 10 damage
    const held = combatState([
      withAbilities(makeUnit('c', 'cleric', hex(0, 1), { zeal: 3, maxZeal: ZEAL_CEILING }), 'c_consecrated_blow', 'c_zealous_might'),
      makeUnit('e', 'ghoul', hex(0, 0), { hp: 60, maxHp: 60 }),
    ]);
    const empoweredHit = useAbility(held, 'c', 0, hex(0, 0));
    expect(empoweredHit.ok).toBe(true);
    expect(empoweredHit.state.units.find((u) => u.id === 'e')!.hp).toBe(50);

    // Divine Reckoning spends all 3 Zeal: 8 + 3*4 = 20 damage, and heals 50% (10)
    const ready = combatState([
      withAbilities(
        makeUnit('c', 'cleric', hex(0, 1), { zeal: 3, maxZeal: ZEAL_CEILING, hp: 10, maxHp: 32 }),
        'c_divine_reckoning',
        'c_zealous_might',
      ),
      makeUnit('e', 'ghoul', hex(0, 0), { hp: 60, maxHp: 60 }),
    ]);
    const reck = useAbility(ready, 'c', 0, hex(0, 0));
    expect(reck.ok).toBe(true);
    const cAfter = reck.state.units.find((u) => u.id === 'c')!;
    expect(cAfter.zeal).toBe(0);
    expect(cAfter.hp).toBe(20);
    expect(reck.state.units.find((u) => u.id === 'e')!.hp).toBe(40);
  });

  it('draft offers bias toward chosen cleric subclass (luminary vs templar)', () => {
    const [base] = createParty(['cleric'], { rng: 1 });
    const luminaryHero = {
      ...base,
      abilities: [...base.abilities, { id: 'c_sanctuary', level: 1, cooldown: 0 }, { id: 'c_purify', level: 1, cooldown: 0 }],
    };
    const templarHero = {
      ...base,
      abilities: [...base.abilities, { id: 'c_consecrated_blow', level: 1, cooldown: 0 }, { id: 'c_zealous_strike', level: 1, cooldown: 0 }],
    };

    let lumCount = 0;
    let temCount = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const [lOffer] = generateDraftOffers([luminaryHero], { rng: seed });
      for (const id of lOffer.options) if (getAbility(id).subclass === 'luminary') lumCount++;
      const [tOffer] = generateDraftOffers([templarHero], { rng: seed });
      for (const id of tOffer.options) if (getAbility(id).subclass === 'templar') temCount++;
    }
    expect(lumCount).toBeGreaterThan(70);
    expect(temCount).toBeGreaterThan(70);
  });

  it('cleric items and Zeal item passives work across pools and combat hooks', () => {
    const clericItemIds = [
      'prayer_beads',
      'gilded_censer',
      'templar_mace',
      'suncloth_vestments',
      'reliquary_signet',
      'pilgrim_greaves',
      'chalice_of_dawn',
      'votive_maul',
      'bell_of_radiance',
      'sanctified_plate',
      'judicators_hammer',
      'censer_of_vows',
      'vowkeeper_shield',
      'sunfire_chalice',
      'crown_of_first_dawn',
      'seraphs_morning_star',
      'thurible_of_grace',
    ];
    for (const id of clericItemIds) {
      const item = getItem(id);
      for (const p of item.passives ?? []) expect(passiveLabel(p).length).toBeGreaterThan(0);
      if (item.boss) expect(BOSS_RELIC_POOL).toContain(id);
      else if (item.rare) expect(RARE_POOL).toContain(id);
      else expect(TREASURE_POOL).toContain(id);
    }

    // startZeal + maxZeal from Crown of the First Dawn
    const [base] = createParty(['cleric'], { rng: 1 });
    const withCrown = { ...base, items: [...base.items, makeItem('crown_of_first_dawn', 'c1')] };
    const combat = createCombat([withCrown], 1, 1);
    const cleric = combat.units.find((u) => u.defId === 'cleric')!;
    expect(cleric.zeal).toBe(2);
    expect(cleric.maxZeal).toBe(ZEAL_CEILING);

    // healShieldBonus (Prayer Beads +1) + shieldOnZealSpend + smiteZealBonus (Sunfire Chalice)
    const c = withAbilities(
      makeUnit('c', 'cleric', hex(0, 2), {
        zeal: 3,
        passives: [
          { kind: 'healShieldBonus', amount: 1 },
          { kind: 'shieldOnZealSpend', amount: 2 },
          { kind: 'smiteZealBonus', amount: 1 },
        ],
      }),
      'c_mend',
      'c_smite',
    );
    const ally = makeUnit('a', 'guardian', hex(1, 2), { hp: 20, maxHp: 42 });
    const foe = makeUnit('e', 'ghoul', hex(0, 0), { hp: 40, maxHp: 40 });

    const healed = useAbility(combatState([c, ally, foe]), 'c', 0, hex(1, 2));
    expect(healed.ok).toBe(true);
    // c_mend spends 1 Zeal (3 -> 2), heals 4 + 1 (healShieldBonus) = 5 -> 25 HP, and grants +2 Shield from shieldOnZealSpend
    expect(healed.state.units.find((u) => u.id === 'a')!.hp).toBe(25);
    expect(healed.state.units.find((u) => u.id === 'c')!.zeal).toBe(2);
    expect(healed.state.units.find((u) => u.id === 'c')!.shield).toBe(2);

    // Smite infusing 2 Zeal: 5 base + 2*(2 + 1 smiteZealBonus) = 11 dmg, and +4 more Shield (6 total) from shieldOnZealSpend
    const smite = useAbility({ ...healed.state, rng: 7 }, 'c', 1, hex(0, 0), 2);
    expect(smite.ok).toBe(true);
    expect(smite.state.units.find((u) => u.id === 'e')!.hp).toBe(29);
    expect(smite.state.units.find((u) => u.id === 'c')!.shield).toBe(6);
    expect(smite.state.units.find((u) => u.id === 'c')!.zeal).toBe(0);

    // zealOnBlock (Vowkeeper Shield) grants +1 Zeal when blocking an enemy attack
    const blocker = makeUnit('c', 'cleric', hex(0, 1), {
      zeal: 0,
      facing: facingToward(hex(0, 1), hex(0, 0), 2),
      block: { front: 100, frontLeft: 100, frontRight: 100 },
      passives: [{ kind: 'zealOnBlock', amount: 1 }],
    });
    const attacker = withAbilities(makeUnit('e', 'thrall', hex(0, 0)), 'e_claw');
    const atk = endHeroTurn(combatState([blocker, attacker]));
    expect(atk.ok).toBe(true);
    const blocks = atk.events.filter((ev) => ev.type === 'AVOID' && ev.reason === 'block').length;
    expect(blocks).toBeGreaterThanOrEqual(1);
    expect(atk.state.units.find((u) => u.id === 'c')!.zeal).toBe(blocks);
  });

  it('c_zealous_strike can replace c_smite, deals both physical and magical damage, and supports Zeal infusion', () => {
    const def = getAbility('c_zealous_strike');
    expect(def.replaces).toContain('c_smite');
    expect(def.damageType).toBe('both');
    expect(def.variableZeal).toBe(true);

    const [cleric] = createParty(['cleric'], { rng: 1 });
    expect(cleric.abilities[1].id).toBe('c_smite');
    const replaced = applyDraftChoice(cleric, { kind: 'learn', abilityId: 'c_zealous_strike', replaceIndex: 1 });
    expect(replaced.abilities[1].id).toBe('c_zealous_strike');
    expect(replaced.abilities).toHaveLength(2);
    expect(orderStartingKit(replaced).abilities[1].id).toBe('c_zealous_strike');
    expect(reactionAbilityIndex({ abilities: replaced.abilities } as Parameters<typeof reactionAbilityIndex>[0])).toBe(1);

    const c = withAbilities(makeUnit('c', 'cleric', hex(0, 1), { zeal: 3 }), 'c_zealous_strike');
    const foeFacing = facingToward(hex(0, 0), hex(0, 1), 0);
    const physImmune = makeUnit('p', 'ghoul', hex(0, 0), { hp: 40, maxHp: 40, immune: ['physical'], facing: foeFacing });
    const magImmune = makeUnit('m', 'ghoul', hex(0, 0), { hp: 40, maxHp: 40, immune: ['magical'], facing: foeFacing });

    const p0 = previewAbility(combatState([c, physImmune]), 'c', 0, hex(0, 0), 0);
    const p2 = previewAbility(combatState([c, physImmune]), 'c', 0, hex(0, 0), 2);
    expect(p0.outcomes.p.damage).toBe(7);
    expect(p2.outcomes.p.damage).toBe(7 + 2 * 2);

    const m2 = previewAbility(combatState([c, magImmune]), 'c', 0, hex(0, 0), 2);
    expect(m2.outcomes.m.damage).toBe(7 + 2 * 2);

    // Casting with 2 Zeal infused: spends 2 Zeal, deals 11 dmg, heals caster 4, and gains +1 Zeal on hit -> 2 Zeal left
    const damaged = withAbilities(makeUnit('c', 'cleric', hex(0, 1), { zeal: 3, hp: 20, maxHp: 32 }), 'c_zealous_strike');
    const res = useAbility({ ...combatState([damaged, physImmune]), rng: 7 }, 'c', 0, hex(0, 0), 2);
    expect(res.ok).toBe(true);
    expect(res.state.units.find((u) => u.id === 'p')!.hp).toBe(29);
    expect(res.state.units.find((u) => u.id === 'c')!.hp).toBe(24);
    expect(res.state.units.find((u) => u.id === 'c')!.zeal).toBe(2);
  });

  it('1-hex AOE abilities like Smite omit "in the area" and "per hit" wording in descriptions', () => {
    const full = describeAbility('c_smite');
    const card = describeAbilityCard('c_smite');
    expect(card.area).toBe('1-hex burst');
    expect(full.effects[0]).not.toContain('in the area');
    expect(full.effects[0]).toContain('on a hit');
    expect(card.effects[0]).not.toContain('in the area');
    expect(card.effects[0]).toContain('on hit');
    expect(card.effects[0]).not.toContain('per hit');

    // Multi-hex AOEs still mention the area.
    expect(describeAbilityCard('c_sunburst').effects[0]).toContain('in the area');
  });

  it('Physical + Magical attacks (Zealous Strike) ignore single-sided magical or physical 50% resistance', () => {
    const c = withAbilities(makeUnit('c', 'cleric', hex(0, 1), { zeal: 0 }), 'c_zealous_strike');
    const hexCaster = makeUnit('hc', 'hex_caster', hex(0, 0), { hp: 30, maxHp: 30, facing: facingToward(hex(0, 0), hex(0, 1), 0) });
    const bloater = makeUnit('bl', 'bloater', hex(1, 1), { hp: 30, maxHp: 30, facing: facingToward(hex(1, 1), hex(0, 1), 0) });

    // Hex Caster has resist: ['magical'] + frail (1.5x melee): 7 * 1.5 rounds to 11 (ignores magical resist).
    const hcPrev = previewAbility(combatState([c, hexCaster]), 'c', 0, hex(0, 0), 0);
    expect(hcPrev.outcomes.hc.damage).toBe(Math.round(7 * 1.5));

    // Cinder Bloat has resist: ['physical']: takes full 7 damage (ignores physical resist).
    const blPrev = previewAbility(combatState([c, bloater]), 'c', 0, hex(1, 1), 0);
    expect(blPrev.outcomes.bl.damage).toBe(7);

    // Target resistant to BOTH physical and magical still resists 50% (7 * 0.5 rounds to 4).
    const bothRes = makeUnit('br', 'ghoul', hex(0, 0), { hp: 30, maxHp: 30, resist: ['physical', 'magical'], facing: facingToward(hex(0, 0), hex(0, 1), 0) });
    const brPrev = previewAbility(combatState([c, bothRes]), 'c', 0, hex(0, 0), 0);
    expect(brPrev.outcomes.br.damage).toBe(4);
  });
});
