import { describe, expect, it } from 'vitest';
import { useAbility } from '../src/engine/combat';
import { abilityForClass, getAbility, UNIVERSAL_GUARDIAN_STANCE, UNIVERSAL_POOL, universalCostNote } from '../src/engine/data/abilities';
import { describeAbilityCard } from '../src/engine/describe';
import { canCast } from '../src/engine/targeting';
import { combatState, hex, makeUnit, withAbilities } from './helpers';

const SECOND_WIND = 'u_second_wind'; // 2 Mana as written
const caster = (classId: string, over = {}) => withAbilities(makeUnit('h', classId, hex(0, 2), over), SECOND_WIND);

describe('universal techniques use class resources', () => {
  it('converts the Mana cost into each class resource', () => {
    const def = getAbility(SECOND_WIND);
    expect(abilityForClass(def, 'mage').manaCost).toBe(2);
    expect(abilityForClass(def, 'rogue')).toMatchObject({ manaCost: 0, maliceCost: 2 });
    expect(abilityForClass(def, 'cleric')).toMatchObject({ manaCost: 0, zealCost: 2 });
    expect(abilityForClass(def, 'archer')).toMatchObject({ manaCost: 0, prepCost: 1 });
    expect(abilityForClass(def, 'guardian')).toMatchObject({ manaCost: 0, requiresStance: UNIVERSAL_GUARDIAN_STANCE });
    // Class techniques and enemies are untouched.
    expect(abilityForClass(getAbility('m_fireball'), 'rogue')).toBe(getAbility('m_fireball'));
    expect(abilityForClass(def, 'ghoul')).toBe(def);
    for (const id of UNIVERSAL_POOL) expect(abilityForClass(getAbility(id), 'guardian').requiresStance).toBe('sentinel');
  });

  it('spends Malice, Zeal and Prep instead of Mana', () => {
    const cases: [string, keyof ReturnType<typeof makeUnit>, number][] = [
      ['rogue', 'malice', 2],
      ['cleric', 'zeal', 2],
      ['archer', 'prep', 1],
      ['mage', 'mana', 2],
    ];
    for (const [cls, key, spent] of cases) {
      const u = caster(cls, { hp: 5 });
      const before = u[key] as number;
      const res = useAbility(combatState([u]), 'h', 0, u.pos);
      expect(res.ok, cls).toBe(true);
      const after = res.state.units[0];
      expect(after[key], cls).toBe(before - spent);
      if (cls !== 'mage') expect(after.mana).toBe(u.mana);
    }
  });

  it('blocks casting without enough of the class resource', () => {
    expect(canCast(caster('rogue', { malice: 1 }), 0)).toEqual({ ok: false, reason: 'Not enough malice' });
    expect(canCast(caster('cleric', { zeal: 0 }), 0)).toEqual({ ok: false, reason: 'Not enough zeal' });
    expect(canCast(caster('archer', { prep: 0 }), 0)).toEqual({ ok: false, reason: 'Not enough prep' });
  });

  it('lets Guardians cast for free, but only in Sentinel stance', () => {
    expect(canCast(caster('guardian', { stance: 'sentinel' }), 0).ok).toBe(true);
    expect(canCast(caster('guardian', { stance: 'bastion' }), 0)).toEqual({ ok: false, reason: 'Needs Sentinel stance' });
    expect(canCast(caster('guardian', { stance: 'vanguard' }), 0).ok).toBe(false);
    const res = useAbility(combatState([caster('guardian', { stance: 'sentinel', hp: 5 })]), 'h', 0, hex(0, 2));
    expect(res.ok).toBe(true);
    expect(res.state.units[0].hp).toBeGreaterThan(5);
  });

  it('uses concise universal note and compact card descriptions', () => {
    expect(universalCostNote('rogue')).toBe('Uses class resource to pay ability cost.');
    expect(universalCostNote()).toBe('Uses class resource to pay ability cost.');

    const entangle = describeAbilityCard('m_entangle');
    expect(entangle.effects).toEqual(['Deal 8 damage.', 'Apply Rooted (1 turn, not on Guard).']);
    expect(entangle.tags).toEqual(['spellFocus']);
  });
});
