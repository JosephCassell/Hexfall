import { describe, expect, it } from 'vitest';
import { endHeroTurn, startBattle, useAbility } from '../src/engine/combat';
import { createDevCombat, defaultDevConfig, devAdjustResource, devParty, devRefill, devRemove, devSetStance, devSpawn, devToggle, type DevConfig } from '../src/engine/dev';
import { getAbility } from '../src/engine/data/abilities';
import { HERO_CLASSES } from '../src/engine/data/heroes';
import { abilityDamageType } from '../src/engine/formulas';
import { canReplacePrimaryWith } from '../src/engine/run';
import { hex, hexKey } from '../src/engine/hex';
import { activeUnit, livingUnits } from '../src/engine/state';
import type { CombatState } from '../src/engine/types';
import { combatState, makeUnit, withAbilities } from './helpers';

const config = (over: Partial<DevConfig> = {}): DevConfig => ({ ...defaultDevConfig(), ...over });

describe('dev room', () => {
  it('builds the party and enemies exactly as configured', () => {
    const cfg = config({
      heroes: [{ classId: 'rogue', abilities: [{ id: 'm_meteor', level: 3 }, { id: 'e_vampire_bite', level: 1 }], items: ['kingsbane', 'colossus_heart'] }],
      enemies: [
        { enemyId: 'lich', immortal: true, dormant: true },
        { enemyId: 'zombie', immortal: false, dormant: false },
      ],
      radius: 6,
      terrain: 'empty',
      edges: 'chasm',
    });
    const party = devParty(cfg, 3);
    expect(party[0].abilities.map((a) => `${a.id}:${a.level}`)).toEqual(['m_meteor:3', 'e_vampire_bite:1']);
    expect(party[0].items.map((i) => i.defId)).toEqual(['kingsbane', 'colossus_heart']);
    const c = createDevCombat(party, cfg, 3);
    expect(c.radius).toBe(6);
    expect(c.dev).toBe(true);
    expect(Object.values(c.tiles).every((t) => t.terrain === 'floor')).toBe(true);
    expect(Object.values(c.edges ?? {}).every((e) => e === 'chasm')).toBe(true);
    const lich = c.units.find((u) => u.defId === 'lich');
    expect(lich?.immortal && lich.dormant).toBe(true);
    expect(c.units.find((u) => u.defId === 'zombie')?.immortal).toBeFalsy();
    expect(c.units.find((u) => u.team === 'hero')?.shield).toBe(8);
  });

  it('immortal units take hits without losing HP; dormant ones skip their turn', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const x = makeUnit('x', 'brute', hex(0, 0), { immortal: true, dormant: true });
    const s: CombatState = { ...combatState([g, x]), dev: true };
    const r = useAbility(s, 'g', 0, hex(0, 0));
    const hit = r.events.find((e) => e.type === 'DAMAGE' && e.unitId === 'x');
    if (hit && hit.type === 'DAMAGE') {
      expect(hit.amount).toBeGreaterThan(0);
      expect(hit.hp).toBe(x.maxHp);
    }
    const next = endHeroTurn(r.state);
    expect(next.events.some((e) => e.type === 'SKIP' && e.unitId === 'x' && e.reason === 'Dormant')).toBe(true);
    expect(next.events.some((e) => e.type === 'ABILITY' && e.unitId === 'x')).toBe(false);
  });

  it('clearing every enemy does not end a dev fight, and spawning works mid-fight', () => {
    const cfg = config({ heroes: [defaultDevConfig().heroes[0]], enemies: [{ enemyId: 'ghoul', immortal: false, dormant: true }] });
    const c = startBattle(createDevCombat(devParty(cfg), cfg, 7)).state;
    const ghoul = c.units.find((u) => u.team === 'enemy')!;
    const cleared = devRemove(c, ghoul.id).state;
    const after = endHeroTurn(cleared).state;
    expect(after.phase).toBe('COMBAT');
    expect(activeUnit(after)?.team).toBe('hero');
    const free = Object.values(after.tiles).find((t) => t.terrain === 'floor' && !after.units.some((u) => u.alive && hexKey(u.pos) === hexKey(t.hex)))!;
    const spawned = devSpawn(after, 'vampire', free.hex, { immortal: true });
    expect(spawned.ok).toBe(true);
    expect(livingUnits(spawned.state, 'enemy').map((u) => u.defId)).toEqual(['vampire']);
    expect(spawned.state.order).toContain(livingUnits(spawned.state, 'enemy')[0].id);
    expect(devSpawn(spawned.state, 'ghoul', free.hex).ok).toBe(false);
  });

  it('refill restores heroes and toggles flip flags', () => {
    const g = makeUnit('g', 'mage', hex(0, 2), { hp: 1, ap: 0, mana: 0, abilities: [{ id: 'm_meteor', level: 1, cooldown: 3 }] });
    const s = { ...combatState([g, makeUnit('x', 'ghoul', hex(0, -3))]), dev: true };
    const r = devRefill(s);
    const h = r.units[0];
    expect([h.hp, h.ap, h.mana, h.abilities[0].cooldown]).toEqual([h.maxHp, h.maxAp, h.maxMana, 0]);
    expect(devToggle(r, 'x', 'immortal').units[1].immortal).toBe(true);
  });

  it('adds and removes class resources and switches Guardian stance', () => {
    const rogue = makeUnit('r', 'rogue', hex(0, 1), { malice: 1, maxMalice: 4 });
    const guardian = makeUnit('g', 'guardian', hex(1, 0), { stance: 'sentinel' });
    const s = { ...combatState([rogue, guardian]), dev: true };

    const plus = devAdjustResource(s, 'r', 'malice', 2);
    expect(plus.units[0].malice).toBe(3);
    const over = devAdjustResource(plus, 'r', 'malice', 10);
    expect(over.units[0].malice).toBe(4);
    const minus = devAdjustResource(over, 'r', 'malice', -5);
    expect(minus.units[0].malice).toBe(0);

    const stance = devSetStance(s, 'g', 'vanguard');
    expect(stance.units[1].stance).toBe('vanguard');
  });

  it('gives Umbral Rogue Shadow Stab as a magical+physical Backstab replacement', () => {
    const backstab = getAbility('r_backstab');
    const shadowStab = getAbility('r_shadow_stab');
    expect(shadowStab.subclass).toBe('umbral');
    expect(shadowStab.replaces).toEqual(['r_backstab']);
    expect(shadowStab.apCost).toBe(backstab.apCost);
    expect(shadowStab.range).toEqual(backstab.range);
    expect(shadowStab.effects).toEqual(backstab.effects);
    expect(abilityDamageType(shadowStab)).toBe('both');
    expect(HERO_CLASSES.rogue.pool).toContain('r_shadow_stab');

    const [runRogue] = devParty(config({ heroes: [{ classId: 'rogue', abilities: [{ id: 'r_backstab', level: 1 }], items: [] }] }));
    expect(canReplacePrimaryWith(runRogue, 'r_shadow_stab')).toBe(true);
  });
});
