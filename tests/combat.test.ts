import { describe, expect, it } from 'vitest';
import {
  endHeroTurn,
  moveUnit,
  previewAbility,
  startBattle,
  switchHero,
  undoMove,
  useAbility,
} from '../src/engine/combat';
import { BUMP_DAMAGE, LAVA_DAMAGE } from '../src/engine/data/constants';
import { hexEquals, type Hex } from '../src/engine/hex';
import { activeUnit, getUnit } from '../src/engine/state';
import type { CombatEvent, CombatState, Terrain, Unit } from '../src/engine/types';
import { combatState, deployState, hex, makeUnit, withAbilities } from './helpers';

const unit = (s: CombatState, id: string) => {
  const u = getUnit(s, id);
  if (!u) throw new Error(`no unit ${id}`);
  return u;
};
const damageTo = (events: CombatEvent[], id: string) =>
  events.reduce((sum, e) => (e.type === 'DAMAGE' && e.unitId === id ? sum + e.amount + e.absorbed : sum), 0);

/** Guardian at (0,1) bashes a sturdy thrall at (0,0), knocking it toward (0,-1). */
function bashSetup(terrain: [Hex, Terrain][] = [], target: Partial<Unit> = {}) {
  const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
  const x = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40, ...target });
  return combatState([g, x], { terrain });
}

describe('pushes and terrain', () => {
  it('knocks a unit back one hex', () => {
    const r = useAbility(bashSetup(), 'g', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    expect(unit(r.state, 'x').pos).toEqual(hex(0, -1));
    expect(unit(r.state, 'x').hp).toBe(33);
  });

  it('a push into a pit kills instantly', () => {
    const r = useAbility(bashSetup([[hex(0, -1), 'pit']]), 'g', 0, hex(0, 0));
    expect(unit(r.state, 'x').alive).toBe(false);
    expect(r.events.some((e) => e.type === 'DEATH' && e.unitId === 'x')).toBe(true);
    expect(r.state.phase).toBe('VICTORY');
  });

  it('big units hit the pit edge like a wall', () => {
    const r = useAbility(bashSetup([[hex(0, -1), 'pit']], { attributes: ['big'] }), 'g', 0, hex(0, 0));
    const x = unit(r.state, 'x');
    expect(x.alive).toBe(true);
    expect(x.pos).toEqual(hex(0, 0));
    expect(x.hp).toBe(40 - 7 - BUMP_DAMAGE);
  });

  it('flyers hover over pits unharmed', () => {
    const r = useAbility(bashSetup([[hex(0, -1), 'pit']], { attributes: ['flying'] }), 'g', 0, hex(0, 0));
    expect(unit(r.state, 'x').alive).toBe(true);
    expect(unit(r.state, 'x').pos).toEqual(hex(0, -1));
  });

  it('lava burns whoever is pushed in', () => {
    const r = useAbility(bashSetup([[hex(0, -1), 'lava']]), 'g', 0, hex(0, 0));
    const x = unit(r.state, 'x');
    expect(x.hp).toBe(40 - 7 - LAVA_DAMAGE);
    expect(x.statuses.some((s) => s.id === 'burn')).toBe(true);
  });

  it('slamming into a pillar deals bump damage', () => {
    const r = useAbility(bashSetup([[hex(0, -1), 'pillar']]), 'g', 0, hex(0, 0));
    expect(unit(r.state, 'x').pos).toEqual(hex(0, 0));
    expect(unit(r.state, 'x').hp).toBe(40 - 7 - BUMP_DAMAGE);
    expect(r.events.some((e) => e.type === 'BUMP')).toBe(true);
  });

  it('slamming into another unit hurts both', () => {
    const s = bashSetup();
    s.units.push(makeUnit('y', 'thrall', hex(0, -1), { hp: 20, maxHp: 20 }));
    s.order.push('y');
    const r = useAbility(s, 'g', 0, hex(0, 0));
    expect(unit(r.state, 'x').hp).toBe(40 - 7 - BUMP_DAMAGE);
    expect(unit(r.state, 'y').hp).toBe(20 - BUMP_DAMAGE);
  });

  it('stable units cannot be moved', () => {
    const r = useAbility(bashSetup([], { stable: true }), 'g', 0, hex(0, 0));
    expect(unit(r.state, 'x').pos).toEqual(hex(0, 0));
    expect(r.events.some((e) => e.type === 'SKIP' && e.reason === 'Stable')).toBe(true);
  });
});

describe('backstabs', () => {
  // The thrall at (0,0) faces SE (direction 5), so its back is toward (0,-1).
  const setup = (rogueAt: Hex) =>
    combatState([
      withAbilities(makeUnit('r', 'rogue', rogueAt), 'r_backstab'),
      makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40, facing: 5 }),
    ]);

  it('hits much harder from behind', () => {
    const r = useAbility(setup(hex(0, -1)), 'r', 0, hex(0, 0));
    const hit = r.events.find((e) => e.type === 'DAMAGE');
    expect(hit && hit.type === 'DAMAGE' && hit.backstab).toBe(true);
    expect(damageTo(r.events, 'x')).toBe(Math.round((5 + 6) * 1.5));
  });

  it('is a normal hit from the front', () => {
    const r = useAbility(setup(hex(0, 1)), 'r', 0, hex(0, 0));
    expect(damageTo(r.events, 'x')).toBe(5);
  });

  it('turns the attacker toward its target', () => {
    const r = useAbility(setup(hex(0, -1)), 'r', 0, hex(0, 0));
    expect(unit(r.state, 'r').facing).toBe(5);
  });

  it('does not backstab with area attacks even from behind', () => {
    const s = combatState([
      withAbilities(makeUnit('r', 'rogue', hex(0, -1), { malice: 1, maxMalice: 5 }), 'r_fan_of_knives'),
      makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40, facing: 5 }),
    ]);
    const r = useAbility(s, 'r', 0, hex(0, -1));
    const hit = r.events.find((e) => e.type === 'DAMAGE');
    expect(hit && hit.type === 'DAMAGE' && hit.backstab).toBe(false);
    expect(damageTo(r.events, 'x')).toBe(6);
    expect(unit(r.state, 'r').malice).toBe(1);
  });

  it('does not backstab structures such as the phylactery even from behind', () => {
    const s = combatState([
      withAbilities(makeUnit('r', 'rogue', hex(0, -1), { malice: 0, maxMalice: 5 }), 'r_backstab'),
      makeUnit('p', 'phylactery', hex(0, 0), { hp: 40, maxHp: 40, facing: 5 }),
    ]);
    const r = useAbility(s, 'r', 0, hex(0, 0));
    const hit = r.events.find((e) => e.type === 'DAMAGE');
    expect(hit && hit.type === 'DAMAGE' && hit.backstab).toBe(false);
    expect(damageTo(r.events, 'p')).toBe(5);
    expect(unit(r.state, 'r').malice).toBe(1);
  });
});

describe('empty-hex attacks', () => {
  it('can be fired at nothing and still spend AP', () => {
    const archer = withAbilities(makeUnit('a', 'archer', hex(0, 3)), 'a_quick_shot');
    const s = combatState([archer, makeUnit('x', 'thrall', hex(-3, 0))]);
    const r = useAbility(s, 'a', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    expect(unit(r.state, 'a').ap).toBe(archer.ap - 1);
    expect(r.events.some((e) => e.type === 'DAMAGE')).toBe(false);
  });
});

describe('initiative groups', () => {
  const rogue = () => withAbilities(makeUnit('r', 'rogue', hex(0, 0)), 'r_backstab');
  const archer = () => makeUnit('a', 'archer', hex(-2, 3));

  it('heroes adjacent in the order share a turn', () => {
    const s = deployState([rogue(), archer(), makeUnit('x', 'thrall', hex(3, -3))]);
    const r = startBattle(s);
    expect(r.state.group).toEqual(['r', 'a']);
    expect(activeUnit(r.state)?.id).toBe('r');
  });

  it('an enemy between two heroes splits them', () => {
    const s = deployState([rogue(), makeUnit('x', 'thrall', hex(1, 0), { hp: 1 }), archer()]);
    const r = startBattle(s);
    expect(r.state.group).toEqual(['r']);
  });

  it('killing the separating enemy merges the groups', () => {
    const s = deployState([
      rogue(),
      makeUnit('x', 'thrall', hex(1, 0), { hp: 1 }),
      archer(),
      makeUnit('y', 'thrall', hex(3, -3)),
    ]);
    const started = startBattle(s).state;
    const r = useAbility(started, 'r', 0, hex(1, 0));
    expect(unit(r.state, 'x').alive).toBe(false);
    expect(r.state.group).toEqual(['r', 'a']);
  });

  it('switching heroes rotates the group and ending a turn passes control', () => {
    const s = startBattle(deployState([rogue(), archer(), makeUnit('x', 'thrall', hex(3, -3))])).state;
    const switched = switchHero(s, 'a');
    expect(switched.state.group).toEqual(['a', 'r']);
    const ended = endHeroTurn(switched.state);
    expect(ended.state.group).toEqual(['r']);
    expect(activeUnit(ended.state)?.id).toBe('r');
  });

  it('enemies earlier in the order act automatically', () => {
    const s = deployState([makeUnit('x', 'thrall', hex(1, 0)), rogue()]);
    const r = startBattle(s);
    expect(damageTo(r.events, 'r')).toBeGreaterThan(0);
    expect(activeUnit(r.state)?.id).toBe('r');
  });
});

describe('undo', () => {
  it('reverts a move and restores AP', () => {
    const s = combatState([makeUnit('r', 'rogue', hex(0, 0)), makeUnit('x', 'thrall', hex(3, -3))]);
    const moved = moveUnit(s, 'r', hex(0, 2));
    expect(moved.ok).toBe(true);
    expect(unit(moved.state, 'r').pos).toEqual(hex(0, 2));
    expect(moved.state.undo).toHaveLength(1);
    const undone = undoMove(moved.state);
    expect(undone.ok).toBe(true);
    expect(unit(undone.state, 'r').pos).toEqual(hex(0, 0));
    expect(unit(undone.state, 'r').ap).toBe(unit(s, 'r').ap);
    expect(undone.state.undo).toHaveLength(0);
  });

  it('is cleared by using an ability', () => {
    const r0 = withAbilities(makeUnit('r', 'rogue', hex(0, 0)), 'r_backstab');
    const s = combatState([r0, makeUnit('x', 'thrall', hex(2, 1), { hp: 40 })]);
    const moved = moveUnit(s, 'r', hex(1, 1));
    const cast = useAbility(moved.state, 'r', 0, hex(2, 1));
    expect(cast.ok).toBe(true);
    expect(cast.state.undo).toHaveLength(0);
    expect(undoMove(cast.state).ok).toBe(false);
  });

  it('rejects unreachable moves', () => {
    const s = combatState([makeUnit('r', 'rogue', hex(0, 0)), makeUnit('x', 'thrall', hex(3, -3))], {
      terrain: [[hex(0, 1), 'pillar']],
    });
    expect(moveUnit(s, 'r', hex(0, 1)).ok).toBe(false);
  });
});

describe('previewAbility', () => {
  it('predicts the outcome without touching the real state', () => {
    const s = bashSetup([[hex(0, -1), 'pit']]);
    const before = JSON.stringify(s);
    const p = previewAbility(s, 'g', 0, hex(0, 0));
    expect(p.valid).toBe(true);
    expect(p.outcomes.x.killed).toBe(true);
    expect(hexEquals(p.outcomes.x.pushedTo!, hex(0, -1))).toBe(true);
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('undoing missed attacks', () => {
  const far = () => makeUnit('x', 'thrall', hex(-3, 0), { hp: 40, maxHp: 40 });

  it('restores AP, mana and cooldown after an attack into an empty hex', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3)), 'm_fireball');
    const s = combatState([mage, far()]);
    const cast = useAbility(s, 'm', 0, hex(2, 0));
    expect(cast.ok).toBe(true);
    expect(cast.state.undo).toHaveLength(1);
    const undone = undoMove(cast.state);
    expect(undone.ok).toBe(true);
    const m = unit(undone.state, 'm');
    expect(m.ap).toBe(mage.ap);
    expect(m.mana).toBe(mage.mana);
    expect(m.abilities[0].cooldown).toBe(0);
  });

  it('cannot undo an attack that hits a unit', () => {
    const archer = withAbilities(makeUnit('a', 'archer', hex(0, 3)), 'a_quick_shot');
    const s = combatState([archer, makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40 })]);
    const cast = useAbility(s, 'a', 0, hex(0, 0));
    expect(cast.state.undo).toHaveLength(0);
    expect(undoMove(cast.state).ok).toBe(false);
  });

  it('cannot undo placing a trap or blinking', () => {
    const archer = withAbilities(makeUnit('a', 'archer', hex(0, 3)), 'a_snare_trap');
    const trap = useAbility(combatState([archer, far()]), 'a', 0, hex(0, 1));
    expect(trap.ok).toBe(true);
    expect(trap.state.undo).toHaveLength(0);

    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3)), 'm_blink');
    const blink = useAbility(combatState([mage, far()]), 'm', 0, hex(0, 1));
    expect(blink.ok).toBe(true);
    expect(blink.state.undo).toHaveLength(0);
  });

  it('keeps an earlier move undoable after undoing a miss', () => {
    const archer = withAbilities(makeUnit('a', 'archer', hex(0, 3)), 'a_quick_shot');
    const moved = moveUnit(combatState([archer, far()]), 'a', hex(1, 2));
    const miss = useAbility(moved.state, 'a', 0, hex(1, -1));
    expect(miss.ok).toBe(true);
    expect(miss.state.undo).toHaveLength(2);
    const undoMiss = undoMove(miss.state);
    expect(unit(undoMiss.state, 'a').pos).toEqual(hex(1, 2));
    const undoMoveToo = undoMove(undoMiss.state);
    expect(unit(undoMoveToo.state, 'a').pos).toEqual(hex(0, 3));
    expect(unit(undoMoveToo.state, 'a').ap).toBe(archer.ap);
  });
});
