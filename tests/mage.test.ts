import { describe, expect, it } from 'vitest';
import { createCombat, endHeroTurn, guardHero, useAbility } from '../src/engine/combat';
import { getAbility } from '../src/engine/data/abilities';
import { MAGE_BONUS_MAX_MANA, MAX_MANA } from '../src/engine/data/constants';
import { getHeroClass } from '../src/engine/data/heroes';
import { getItem } from '../src/engine/data/items';
import { describeAbility } from '../src/engine/describe';
import { hasNoSpellFocus } from '../src/engine/formulas';
import { hex } from '../src/engine/hex';
import { createParty } from '../src/engine/run';
import { passiveLabel } from '../src/engine/stats';
import { combatState, makeUnit, withAbilities } from './helpers';

describe('mage leyline AoE & unbound focus', () => {
  it('mage pool and legendary entries resolve with valid rarities', () => {
    const mage = getHeroClass('mage');
    for (const id of mage.pool) {
      const def = getAbility(id);
      expect(def.owner).toBe('mage');
      expect(def.rarity === 'common' || def.rarity === 'rare').toBe(true);
    }
    expect(mage.legendary).toEqual([
      'm_unbound_focus',
      'm_cataclysm',
      'm_arcane_tempest',
      'm_absolute_zero',
      'm_temporal_collapse',
      'm_shatterpoint',
    ]);
    for (const id of mage.legendary ?? []) {
      const def = getAbility(id);
      expect(def.owner).toBe('mage');
      expect(def.rarity).toBe('legendary');
    }
  });

  it('without Unbound Focus, Entangle, Fireball and Ignite spend all remaining AP', () => {
    for (const id of ['m_entangle', 'm_fireball', 'm_ignite'] as const) {
      const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3), { mana: 2 }), id);
      const foe = makeUnit('e', 'thrall', hex(0, 1), { hp: 30, maxHp: 30 });
      const res = useAbility(combatState([mage, foe]), 'm', 0, hex(0, 1));
      expect(res.state.units.find((u) => u.id === 'm')!.ap).toBe(0);
      expect(describeAbility(id).effects.some((e) => e.startsWith('Spell focus:'))).toBe(true);
    }
  });

  it('Unbound Focus removes Spell Focus so the mage can cast multiple spells per turn', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3)), 'm_ignite', 'm_unbound_focus');
    expect(hasNoSpellFocus(mage)).toBe(true);
    const foe = makeUnit('e', 'thrall', hex(0, 1), { hp: 40, maxHp: 40 });
    const s1 = useAbility(combatState([mage, foe]), 'm', 0, hex(0, 1)).state;
    const afterFirst = s1.units.find((u) => u.id === 'm')!;
    expect(afterFirst.ap).toBe(1);

    // Can cast a second spell in the same turn (no cooldown on Ignite)
    const s2 = useAbility(s1, 'm', 0, hex(0, 1)).state;
    expect(s2.units.find((u) => u.id === 'm')!.ap).toBe(0);
    expect(describeAbility('m_unbound_focus').effects[0]).toContain('Spell Focus');
  });

  it('Arcane Pulse and Ley Beam generate mana for each enemy hit in AoE', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3), { mana: 1 }), 'm_arcane_pulse', 'm_ley_beam');
    const e1 = makeUnit('e1', 'thrall', hex(0, 1), { hp: 20, maxHp: 20 });
    const e2 = makeUnit('e2', 'thrall', hex(1, 0), { hp: 20, maxHp: 20 });
    const e3 = makeUnit('e3', 'thrall', hex(0, 0), { hp: 20, maxHp: 20 });

    const pulseRes = useAbility(combatState([mage, e1, e2, e3]), 'm', 0, hex(0, 1));
    expect(pulseRes.state.units.find((u) => u.id === 'm')!.mana).toBe(3);

    const beamMage = withAbilities(makeUnit('m', 'mage', hex(0, 3), { mana: 0 }), 'm_ley_beam');
    const b1 = makeUnit('b1', 'thrall', hex(0, 2), { hp: 20, maxHp: 20 });
    const b2 = makeUnit('b2', 'thrall', hex(0, 1), { hp: 20, maxHp: 20 });
    const beamRes = useAbility(combatState([beamMage, b1, b2]), 'm', 0, hex(0, 2));
    expect(beamRes.state.units.find((u) => u.id === 'm')!.mana).toBe(2);
  });

  it('Mana Well grants mana and shield for 0 AP', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3), { mana: 0 }), 'm_mana_well');
    const foe = makeUnit('e', 'thrall', hex(0, -3));
    const res = useAbility(combatState([mage, foe]), 'm', 0, hex(0, 3));
    const after = res.state.units.find((u) => u.id === 'm')!;
    expect(after.ap).toBe(2);
    expect(after.mana).toBe(2);
    expect(after.shield).toBe(3);
  });

  it('Ley Conduit raises max mana and starts combat with extra mana', () => {
    const [base] = createParty(['mage'], { rng: 1 });
    const heroRun = {
      ...base,
      abilities: [
        ...base.abilities,
        { id: 'm_ley_conduit', level: 1, cooldown: 0 },
      ],
    };
    const state = createCombat([heroRun], 1, 4);
    const hero = state.units.find((u) => u.id === heroRun.id)!;
    expect(hero.maxMana).toBe(MAX_MANA + MAGE_BONUS_MAX_MANA + 1);
    expect(hero.mana).toBe(1);
  });

  it('Cataclysm spends all mana and scales AoE damage with mana spent', () => {
    const mageLow = withAbilities(makeUnit('m', 'mage', hex(0, 3), { mana: 2, maxMana: 4 }), 'm_cataclysm');
    const mageHigh = withAbilities(makeUnit('m', 'mage', hex(0, 3), { mana: 4, maxMana: 4 }), 'm_cataclysm');
    const eLow = makeUnit('e', 'thrall', hex(0, 0), { hp: 50, maxHp: 50 });
    const eHigh = makeUnit('e', 'thrall', hex(0, 0), { hp: 50, maxHp: 50 });

    const rLow = useAbility(combatState([mageLow, eLow]), 'm', 0, hex(0, 0));
    const rHigh = useAbility(combatState([mageHigh, eHigh]), 'm', 0, hex(0, 0));

    expect(rHigh.state.units.find((u) => u.id === 'm')!.mana).toBe(0);
    const dmgLow = 50 - rLow.state.units.find((u) => u.id === 'e')!.hp;
    const dmgHigh = 50 - rHigh.state.units.find((u) => u.id === 'e')!.hp;
    expect(dmgHigh - dmgLow).toBe(8); // 2 extra mana * 4 perManaSpent
  });

  it('Arcane Tempest pulls all units in the area (including allies), deals AoE damage, and weakens them', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3), { mana: 3 }), 'm_arcane_tempest');
    const ally = makeUnit('a', 'guardian', hex(0, 1), { hp: 40, maxHp: 40 });
    const foe = makeUnit('e', 'thrall', hex(0, -1), { hp: 30, maxHp: 30 });

    const res = useAbility(combatState([mage, ally, foe]), 'm', 0, hex(0, 0));
    const foeAfter = res.state.units.find((u) => u.id === 'e')!;
    const allyAfter = res.state.units.find((u) => u.id === 'a')!;
    expect(foeAfter.hp).toBeLessThan(30);
    expect(foeAfter.pos).toEqual(hex(0, 0));
    expect(foeAfter.statuses.some((st) => st.id === 'weaken')).toBe(true);
    expect(allyAfter.hp).toBeLessThan(40);
    expect(allyAfter.statuses.some((st) => st.id === 'weaken')).toBe(true);
  });

  it('AoE mage item passives boost area damage and restore mana on multi-hits', () => {
    expect(getItem('conflux_staff').passives).toEqual([{ kind: 'areaDamageBonus', amount: 2 }]);
    expect(getItem('crown_of_echoes').passives).toEqual([{ kind: 'manaOnMultiHit', minHits: 2, amount: 1 }]);
    expect(passiveLabel({ kind: 'areaDamageBonus', amount: 2 })).toContain('+2 damage to area attacks');
    expect(passiveLabel({ kind: 'manaOnMultiHit', minHits: 2, amount: 1 })).toContain('+1 Mana when an area attack hits 2+ foes');

    // areaDamageBonus adds flat damage to area attacks, not single-target attacks
    const plain = withAbilities(makeUnit('m', 'mage', hex(0, 3), { mana: 3 }), 'm_arcane_eruption', 'm_entangle');
    const boosted = withAbilities(
      makeUnit('m', 'mage', hex(0, 3), { mana: 3, passives: [{ kind: 'areaDamageBonus', amount: 3 }] }),
      'm_arcane_eruption',
      'm_entangle',
    );
    const e1 = makeUnit('e1', 'thrall', hex(0, 0), { hp: 40, maxHp: 40 });
    const e2 = makeUnit('e2', 'thrall', hex(1, 0), { hp: 40, maxHp: 40 });
    const dmgPlain = 40 - useAbility(combatState([plain, e1, e2]), 'm', 0, hex(0, 0)).state.units.find((u) => u.id === 'e1')!.hp;
    const dmgBoosted = 40 - useAbility(combatState([boosted, e1, e2]), 'm', 0, hex(0, 0)).state.units.find((u) => u.id === 'e1')!.hp;
    expect(dmgBoosted - dmgPlain).toBe(3);

    const singlePlain = 40 - useAbility(combatState([plain, e1]), 'm', 1, hex(0, 0)).state.units.find((u) => u.id === 'e1')!.hp;
    const singleBoosted = 40 - useAbility(combatState([boosted, e1]), 'm', 1, hex(0, 0)).state.units.find((u) => u.id === 'e1')!.hp;
    expect(singleBoosted).toBe(singlePlain);

    // manaOnMultiHit restores mana when an area attack hits 2+ foes, but not on 1 foe
    const echoMage = withAbilities(
      makeUnit('m', 'mage', hex(0, 3), { mana: 3, passives: [{ kind: 'manaOnMultiHit', minHits: 2, amount: 1 }] }),
      'm_arcane_eruption',
    );
    const oneFoe = useAbility(combatState([echoMage, e1]), 'm', 0, hex(0, 0));
    expect(oneFoe.state.units.find((u) => u.id === 'm')!.mana).toBe(0);
    const twoFoes = useAbility(combatState([echoMage, e1, e2]), 'm', 0, hex(0, 0));
    expect(twoFoes.state.units.find((u) => u.id === 'm')!.mana).toBe(1);
  });
});

describe('mage hexbinder CC & combo setup', () => {
  it('Glacial Prison freezes and applies Vulnerable so an ally triggers Shatter + Vulnerable', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3), { mana: 2 }), 'm_glacial_prison');
    const ally = withAbilities(makeUnit('a', 'guardian', hex(0, 1)), 'g_shield_bash');
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 50, maxHp: 50 });

    // Aim behind the foe at (0, -1) so radius 1 catches foe (0, 0) without freezing ally at (0, 1).
    const s1 = useAbility(combatState([mage, ally, foe]), 'm', 0, hex(0, -1)).state;
    const frozenFoe = s1.units.find((u) => u.id === 'e')!;
    expect(frozenFoe.statuses.some((st) => st.id === 'freeze')).toBe(true);
    expect(frozenFoe.statuses.some((st) => st.id === 'vulnerable')).toBe(true);

    // Ally follow-up gets both Shatter (x1.5) and Vulnerable (x1.5)
    const plainFoe = makeUnit('e', 'thrall', hex(0, 0), { hp: 50, maxHp: 50 });
    const plainFollowUp = 50 - useAbility(combatState([ally, plainFoe]), 'a', 0, hex(0, 0)).state.units.find((u) => u.id === 'e')!.hp;
    const allyTurn = { ...s1, activeUnitId: 'a', group: ['a'] };
    const comboFollowUp = frozenFoe.hp - useAbility(allyTurn, 'a', 0, hex(0, 0)).state.units.find((u) => u.id === 'e')!.hp;
    expect(comboFollowUp).toBeGreaterThan(plainFollowUp * 2);
  });

  it('Chilling Ray, Arcane Shackles, Thunderclap, and Rallying Spark apply expected CC and ally buffs', () => {
    const mage = withAbilities(
      makeUnit('m', 'mage', hex(0, 3), { mana: 5, ap: 4 }),
      'm_chilling_ray',
      'm_arcane_shackles',
      'm_thunderclap',
      'm_rallying_spark',
    );
    const ally = makeUnit('a', 'guardian', hex(0, 2));
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 40, maxHp: 40 });

    const s1 = useAbility({ ...combatState([mage, ally, foe]), rng: 7 }, 'm', 1, hex(0, 0)).state;
    const e1 = s1.units.find((u) => u.id === 'e')!;
    expect(e1.statuses.some((st) => st.id === 'root')).toBe(true);
    expect(e1.statuses.some((st) => st.id === 'weaken')).toBe(true);

    const s2 = useAbility(s1, 'm', 2, hex(0, 0)).state;
    expect(s2.units.find((u) => u.id === 'e')!.statuses.some((st) => st.id === 'stun')).toBe(true);

    const s3 = useAbility(s2, 'm', 3, hex(0, 2)).state;
    const a3 = s3.units.find((u) => u.id === 'a')!;
    expect(a3.statuses.some((st) => st.id === 'empower')).toBe(true);
    expect(a3.statuses.some((st) => st.id === 'haste')).toBe(true);

    const s4 = useAbility(s3, 'm', 0, hex(0, 0)).state;
    expect(s4.units.find((u) => u.id === 'e')!.statuses.some((st) => st.id === 'freeze')).toBe(true);
    expect(s4.units.find((u) => u.id === 'm')!.ap).toBe(0);
  });

  it('Hex Convergence, Stasis Field, Absolute Zero, and Temporal Collapse control crowds and empower allies', () => {
    const mage = withAbilities(
      makeUnit('m', 'mage', hex(0, 3), { mana: 5, maxMana: 5 }),
      'm_hex_convergence',
      'm_stasis_field',
      'm_absolute_zero',
      'm_temporal_collapse',
    );
    const ally = makeUnit('a', 'guardian', hex(1, 0), { hp: 40, maxHp: 40 });
    const foe = makeUnit('e', 'thrall', hex(0, -1), { hp: 50, maxHp: 50 });

    const conv = useAbility(combatState([mage, ally, foe]), 'm', 0, hex(0, 0)).state;
    const convFoe = conv.units.find((u) => u.id === 'e')!;
    expect(convFoe.pos).toEqual(hex(0, 0));
    expect(convFoe.statuses.some((st) => st.id === 'root')).toBe(true);
    expect(convFoe.statuses.some((st) => st.id === 'vulnerable')).toBe(true);

    const temp = useAbility(combatState([mage, ally, foe]), 'm', 3, hex(0, 0)).state;
    const tempFoe = temp.units.find((u) => u.id === 'e')!;
    const tempAlly = temp.units.find((u) => u.id === 'a')!;
    expect(tempFoe.statuses.some((st) => st.id === 'stun')).toBe(true);
    expect(tempFoe.statuses.some((st) => st.id === 'weaken')).toBe(true);
    expect(tempFoe.statuses.some((st) => st.id === 'vulnerable')).toBe(true);
    expect(tempAlly.statuses.some((st) => st.id === 'empower')).toBe(true);
  });

  it('Shatterpoint passive applies Vulnerable whenever the mage lands Freeze, Stun or Root', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3), { mana: 2 }), 'm_thunderclap', 'm_shatterpoint');
    const foe = makeUnit('e', 'thrall', hex(0, 1), { hp: 30, maxHp: 30 });
    const res = useAbility(combatState([mage, foe]), 'm', 0, hex(0, 1));
    const foeAfter = res.state.units.find((u) => u.id === 'e')!;
    expect(foeAfter.statuses.some((st) => st.id === 'stun')).toBe(true);
    expect(foeAfter.statuses.some((st) => st.id === 'vulnerable')).toBe(true);
  });

  it('Hexbinder item passives restore mana on CC and extend debuff durations', () => {
    expect(getItem('glacial_scepter').passives).toEqual([{ kind: 'manaOnCc', amount: 1 }]);
    expect(getItem('hexbinders_signet').passives).toEqual([{ kind: 'debuffDurationBonus', amount: 1 }]);
    expect(passiveLabel({ kind: 'manaOnCc', amount: 1 })).toContain('+1 Mana when you Freeze, Stun or Root a foe');
    expect(passiveLabel({ kind: 'debuffDurationBonus', amount: 1 })).toContain('+1 turn');

    const mage = withAbilities(
      makeUnit('m', 'mage', hex(0, 3), {
        mana: 2,
        passives: [{ kind: 'manaOnCc', amount: 1 }, { kind: 'debuffDurationBonus', amount: 1 }],
      }),
      'm_glacial_prison',
    );
    const e1 = makeUnit('e1', 'thrall', hex(0, 0), { hp: 30, maxHp: 30 });
    const e2 = makeUnit('e2', 'thrall', hex(1, 0), { hp: 30, maxHp: 30 });
    const res = useAbility(combatState([mage, e1, e2]), 'm', 0, hex(0, 0));

    // Spent 2 mana, froze 2 foes -> gained 2 mana back
    expect(res.state.units.find((u) => u.id === 'm')!.mana).toBe(2);
    // Vulnerable normally lasts 1 turn on Glacial Prison -> extended to 2 turns
    expect(res.state.units.find((u) => u.id === 'e1')!.statuses.find((st) => st.id === 'vulnerable')?.duration).toBe(2);
  });

  it('Entangle roots on normal cast but does not root on a Guard reaction', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3)), 'm_entangle');
    const foe = makeUnit('e', 'thrall', hex(0, 1), { hp: 40, maxHp: 40 });
    const direct = useAbility({ ...combatState([mage, foe]), rng: 2 }, 'm', 0, hex(0, 1));
    expect(direct.state.units.find((u) => u.id === 'e')!.hp).toBeLessThan(40);
    expect(direct.state.units.find((u) => u.id === 'e')!.statuses.some((st) => st.id === 'root')).toBe(true);

    // Guarding mage reacts to an enemy stepping into range (dist 4) without rooting it.
    const guardMage = withAbilities(makeUnit('m', 'mage', hex(0, 4)), 'm_entangle');
    const mover = makeUnit('e', 'thrall', hex(0, -1), { hp: 40, maxHp: 40 });
    const guarded = endHeroTurn(guardHero({ ...combatState([guardMage, mover]), rng: 2 }).state);
    expect(guarded.events.some((ev) => ev.type === 'REACTION' && ev.unitId === 'm' && ev.targetId === 'e')).toBe(true);
    const foeAfter = guarded.state.units.find((u) => u.id === 'e')!;
    expect(foeAfter.hp).toBeLessThan(40);
    expect(foeAfter.statuses.some((st) => st.id === 'root')).toBe(false);
    expect(describeAbility('m_entangle').effects.join(' ')).toContain('not on Guard reactions');
  });
});
