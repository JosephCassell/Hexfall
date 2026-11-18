/** Terrain hazards, new enemy traits, elemental combos, boss wind-ups, objectives, doors and the new encounters. */

import { describe, expect, it } from 'vitest';
import { createCombat, endHeroTurn, heroMoveOptions, moveUnit, previewAbility, useAbility } from '../src/engine/combat';
import { planTurn } from '../src/engine/ai';
import { BARREL_DAMAGE, LAVA_DAMAGE, SPIKE_DAMAGE } from '../src/engine/data/constants';
import { ENEMIES } from '../src/engine/data/enemies';
import { bossRelics, makePact, train, generateEncounter, payPactCost } from '../src/engine/encounters';
import { getAbility } from '../src/engine/data/abilities';
import { getItem } from '../src/engine/data/items';
import { roomRadius } from '../src/engine/data/rooms';
import { makeItem } from '../src/engine/stats';
import { hexEquals, hexKey, type Hex } from '../src/engine/hex';
import { bossRecovery, createParty, generateDraftOffers, generatePath, recoverParty } from '../src/engine/run';
import { getUnit, hasStatus } from '../src/engine/state';
import type { CombatEvent, CombatState, Telegraph, Terrain } from '../src/engine/types';
import { combatState, hex, makeUnit, withAbilities } from './helpers';

const unit = (s: CombatState, id: string) => {
  const u = getUnit(s, id);
  if (!u) throw new Error(`no unit ${id}`);
  return u;
};
const damageTo = (events: CombatEvent[], id: string) =>
  events.reduce((sum, e) => (e.type === 'DAMAGE' && e.unitId === id ? sum + e.amount + e.absorbed : sum), 0);
const combos = (events: CombatEvent[]) => events.flatMap((e) => (e.type === 'COMBO' ? [e.combo] : []));

describe('terrain', () => {
  it('rubble costs an extra MP to enter', () => {
    const h = makeUnit('h', 'guardian', hex(0, 2), { mp: 2, maxMp: 2 });
    const s = combatState([h, makeUnit('x', 'thrall', hex(0, -4))], { terrain: [[hex(0, 1), 'rubble']] });
    const { destinations, reach } = heroMoveOptions(s, 'h');
    expect(reach.get(hexKey(hex(0, 1)))?.steps).toBe(2);
    expect(destinations.has(hexKey(hex(0, 1)))).toBe(true);
    // (0,0) lies straight past the rubble: 3 MP, out of reach with 2.
    expect(destinations.has(hexKey(hex(0, 0)))).toBe(false);
    const s3 = combatState([{ ...h, mp: 3, maxMp: 3 }, makeUnit('x', 'thrall', hex(0, -4))], { terrain: [[hex(0, 1), 'rubble']] });
    expect(heroMoveOptions(s3, 'h').destinations.has(hexKey(hex(0, 0)))).toBe(true);
  });

  it('spikes hurt whoever steps on them', () => {
    const h = makeUnit('h', 'guardian', hex(0, 2));
    const s = combatState([h, makeUnit('x', 'thrall', hex(0, -4))], { terrain: [[hex(0, 1), 'spikes']] });
    const r = moveUnit(s, 'h', hex(0, 1));
    expect(damageTo(r.events, 'h')).toBe(SPIKE_DAMAGE);
  });

  it('lava deals heavy damage and burns', () => {
    expect(LAVA_DAMAGE).toBe(10);
    const h = makeUnit('h', 'guardian', hex(0, 2), { hp: 40, maxHp: 40 });
    const s = combatState([h, makeUnit('x', 'thrall', hex(0, -4))], { terrain: [[hex(0, 1), 'lava']] });
    const r = moveUnit(s, 'h', hex(0, 1));
    expect(damageTo(r.events, 'h')).toBe(LAVA_DAMAGE);
    expect(hasStatus(unit(r.state, 'h'), 'burn')).toBe(true);
  });

  it('fire makes an oil barrel explode, hurting and burning its neighbours, and the barrel is gone', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 3)), 'm_fireball');
    const x = makeUnit('x', 'thrall', hex(1, 0), { hp: 30, maxHp: 30 });
    const s = combatState([m, x], { terrain: [[hex(0, 0), 'barrel']] });
    const r = useAbility(s, 'm', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    expect(r.events.some((e) => e.type === 'EXPLODE')).toBe(true);
    expect(r.state.tiles[hexKey(hex(0, 0))].terrain).toBe('floor');
    expect(damageTo(r.events, 'x')).toBe(BARREL_DAMAGE);
    expect(hasStatus(unit(r.state, 'x'), 'burn')).toBe(true);
  });

  it('barrels set each other off', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 3)), 'm_fireball');
    const s = combatState([m, makeUnit('x', 'thrall', hex(3, -4))], {
      terrain: [
        [hex(0, 0), 'barrel'],
        [hex(0, -1), 'barrel'],
      ],
    });
    const r = useAbility(s, 'm', 0, hex(0, 0));
    expect(r.events.filter((e) => e.type === 'EXPLODE')).toHaveLength(2);
    expect(r.state.tiles[hexKey(hex(0, -1))].terrain).toBe('floor');
  });

  it('barrels block movement', () => {
    const h = makeUnit('h', 'guardian', hex(0, 2));
    const s = combatState([h, makeUnit('x', 'thrall', hex(0, -4))], { terrain: [[hex(0, 1), 'barrel']] });
    expect(heroMoveOptions(s, 'h').destinations.has(hexKey(hex(0, 1)))).toBe(false);
  });
});

describe('enemy traits', () => {
  it('the vampire heals for the damage it deals', () => {
    const h = makeUnit('h', 'guardian', hex(0, 1), { hp: 40, maxHp: 40 });
    const v = makeUnit('v', 'vampire', hex(0, 0), { hp: 5 });
    const s = combatState([h, v]);
    const r = endHeroTurn(s);
    const dealt = damageTo(r.events, 'h');
    expect(dealt).toBeGreaterThan(0);
    expect(unit(r.state, 'v').hp).toBe(Math.min(unit(r.state, 'v').maxHp, 5 + dealt));
  });

  it('a volatile unit bursts when burned, hurting its own allies', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 3)), 'm_fireball');
    const b = makeUnit('b', 'bloater', hex(0, 0));
    const g = makeUnit('g', 'ghoul', hex(1, 0), { hp: 40, maxHp: 40 });
    // Assume the hit (previews never roll) to see the detonation deterministically.
    const p = previewAbility(combatState([m, b, g]), 'm', 0, hex(0, 0));
    expect(p.outcomes.b?.killed).toBe(true);
    expect(p.outcomes.g?.damage).toBeGreaterThan(0);
  });

  it('mindless zombies walk straight through hazards toward a hero', () => {
    const h = makeUnit('h', 'guardian', hex(0, 3));
    const z = makeUnit('z', 'zombie', hex(0, 0));
    const lava = [hex(-1, 2), hex(0, 2), hex(1, 2), hex(0, 1), hex(-1, 1), hex(1, 1)].map((x): [Hex, Terrain] => [x, 'lava']);
    const s = combatState([h, z], { terrain: [...lava] });
    const plan = planTurn(s, 'z');
    expect(plan.path.some((p) => lava.some(([l]) => hexEquals(l, p)))).toBe(true);
    // A ghoul in the same spot refuses to enter the lava.
    const s2 = combatState([h, makeUnit('z', 'ghoul', hex(0, 0))], { terrain: [...lava] });
    expect(planTurn(s2, 'z').path.some((p) => lava.some(([l]) => hexEquals(l, p)))).toBe(false);
  });

  it('a mindless zombie blunders into a pit', () => {
    const h = makeUnit('h', 'guardian', hex(0, 2));
    const z = makeUnit('z', 'zombie', hex(0, -1));
    const s = combatState([h, z], { terrain: [[hex(0, 0), 'pit'], [hex(1, 0), 'pit'], [hex(-1, 0), 'pit'], [hex(1, -1), 'pit'], [hex(-1, 1), 'pit']] });
    const r = endHeroTurn(s);
    expect(unit(r.state, 'z').alive).toBe(false);
  });

  it('shieldbearers carry a guardian-style block', () => {
    expect(ENEMIES.shieldbearer.block).toEqual({ front: 30, frontLeft: 30, frontRight: 10 });
    const party = createParty(['guardian'], { rng: 1 });
    for (let seed = 1; seed < 200; seed++) {
      const c = createCombat(party, 5, seed, { theme: 'elite' });
      const sb = c.units.find((u) => u.defId === 'shieldbearer');
      if (!sb) continue;
      expect(sb.block).toEqual({ front: 30, frontLeft: 30, frontRight: 10 });
      return;
    }
    throw new Error('no shieldbearer spawned');
  });

  it('the acolyte heals a wounded ally instead of attacking', () => {
    const h = makeUnit('h', 'guardian', hex(0, 3));
    const a = makeUnit('a', 'acolyte', hex(0, -2));
    const g = makeUnit('g', 'ghoul', hex(0, -1), { hp: 3 });
    const plan = planTurn(combatState([h, a, g]), 'a');
    expect(plan.kind).toBe('attack');
    expect(plan.abilityId).toBe('e_dark_mend');
  });
});

describe('combos', () => {
  it('shatter: hitting a frozen unit deals more damage and thaws it', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const base = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40 });
    const plain = previewAbility(combatState([g, base]), 'g', 0, hex(0, 0)).outcomes.x.damage;
    const frozen = { ...base, statuses: [{ id: 'freeze' as const, duration: 1, potency: 0 }] };
    const r = useAbility(combatState([g, frozen]), 'g', 0, hex(0, 0));
    expect(damageTo(r.events, 'x')).toBe(Math.round(plain * 1.5));
    expect(combos(r.events)).toContain('shatter');
    expect(hasStatus(unit(r.state, 'x'), 'freeze')).toBe(false);
  });

  it('extinguish: freezing a burning unit puts out the fire', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 2)), 'm_frost_bolt');
    const x = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40, statuses: [{ id: 'burn', duration: 2, potency: 3 }] });
    const p = previewAbility(combatState([m, x]), 'm', 0, hex(0, 0));
    expect(p.outcomes.x.statuses).toContain('freeze');
    const r = useAbility(combatState([m, x]), 'm', 0, hex(0, 0));
    if (r.events.some((e) => e.type === 'AVOID')) return; // a rolled miss: nothing to check
    expect(hasStatus(unit(r.state, 'x'), 'burn')).toBe(false);
    expect(combos(r.events)).toContain('extinguish');
  });

  it('rupture: slamming a bleeding unit into a wall tears its wounds', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const x = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40, statuses: [{ id: 'bleed', duration: 2, potency: 3 }] });
    const r = useAbility(combatState([g, x], { terrain: [[hex(0, -1), 'pillar']] }), 'g', 0, hex(0, 0));
    expect(combos(r.events)).toContain('rupture');
  });
});

describe('boss wind-ups', () => {
  it('the colossus marks hexes, then lands the blow at the start of its next turn', () => {
    const h = makeUnit('h', 'guardian', hex(0, 3), { hp: 60, maxHp: 60 });
    const c = withAbilities(makeUnit('c', 'colossus', hex(0, -1), { mp: 0, maxMp: 0 }), 'e_seismic_slam');
    const s1 = endHeroTurn(combatState([h, c]));
    expect(s1.state.telegraphs).toHaveLength(1);
    expect(damageTo(s1.events, 'h')).toBe(0);
    const marked = s1.state.telegraphs![0].hexes;
    expect(marked.some((x) => hexEquals(x, hex(0, 3)))).toBe(true);
    const s2 = endHeroTurn(s1.state);
    expect(s2.events.some((e) => e.type === 'TELEGRAPH_END' && e.reason === 'resolved')).toBe(true);
    expect(damageTo(s2.events, 'h')).toBeGreaterThan(0);
  });

  it('knocking the caster off its hex interrupts the wind-up', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const c = makeUnit('c', 'colossus', hex(0, 0), { hp: 70, maxHp: 70 });
    const tg: Telegraph = { id: 'w1', unitId: 'c', abilityId: 'e_seismic_slam', target: hex(0, 3), hexes: [hex(0, 3)], from: hex(0, 0), breakHp: 99 };
    const s = { ...combatState([g, c]), telegraphs: [tg] };
    const r = useAbility(s, 'g', 0, hex(0, 0));
    if (r.events.some((e) => e.type === 'AVOID')) return;
    expect(r.state.telegraphs).toHaveLength(0);
    expect(r.events.some((e) => e.type === 'TELEGRAPH_END' && e.reason === 'interrupted')).toBe(true);
  });

  it('enough damage breaks the wind-up of a stable boss', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const l = makeUnit('l', 'lich', hex(0, 0), { hp: 110, maxHp: 110 });
    const tg: Telegraph = { id: 'w1', unitId: 'l', abilityId: 'e_death_knell', target: hex(0, 3), hexes: [hex(0, 3)], from: hex(0, 0), breakHp: 2 };
    const r = useAbility({ ...combatState([g, l]), telegraphs: [tg] }, 'g', 0, hex(0, 0));
    if (r.events.some((e) => e.type === 'AVOID')) return;
    expect(r.state.telegraphs).toHaveLength(0);
  });
});

describe('objectives', () => {
  it('ritual rooms have a phylactery; breaking it crumbles its thralls and completes the objective in time', () => {
    const party = createParty(['guardian', 'mage'], { rng: 3 });
    const c = createCombat(party, 4, 77, { theme: 'ritual' });
    const jar = c.units.find((u) => u.defId === 'phylactery');
    expect(jar).toBeDefined();
    expect(c.objective?.status).toBe('active');

    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const p = makeUnit('p', 'phylactery', hex(0, 0), { hp: 1 });
    const t = makeUnit('t', 'thrall', hex(3, -3), { summonerId: 'p' });
    const other = makeUnit('o', 'ghoul', hex(-3, 0));
    const s: CombatState = { ...combatState([g, p, t, other]), objective: { kind: 'phylactery', unitId: 'p', deadline: 4, status: 'active' } };
    const r = useAbility(s, 'g', 0, hex(0, 0));
    if (r.events.some((e) => e.type === 'AVOID')) return;
    expect(unit(r.state, 'p').alive).toBe(false);
    expect(unit(r.state, 't').alive).toBe(false);
    expect(unit(r.state, 'o').alive).toBe(true);
    expect(r.state.objective?.status).toBe('done');
    expect(r.state.bonusTreasure).toBe(true);
  });
});

describe('doors', () => {
  it('scouted combat doors list exactly the enemies the room spawns', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 9 });
    for (let seed = 1; seed < 20; seed++) {
      for (const door of generatePath(4, { rng: seed }, true)) {
        if (door.kind === 'encounter') {
          expect(door.ambush).toBe(false);
          continue;
        }
        const c = createCombat(party, 4, door.seed, { theme: door.theme });
        const spawned = c.units.filter((u) => u.team === 'enemy').map((u) => u.defId).sort();
        expect([...(door.enemies ?? [])].sort()).toEqual(spawned);
        expect(door.tags.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('new encounters', () => {
  const party = () => createParty(['guardian', 'mage'], { rng: 5 });

  it('a blood pact costs HP (never lethal) or curses the next fight', () => {
    const [g] = party();
    const bled = payPactCost({ ...g, hp: 3 }, { kind: 'blood', pct: 0.4 });
    expect(bled.hp).toBe(1);
    const cursed = payPactCost(g, { kind: 'curse', statuses: [{ status: 'weaken', duration: 2 }] });
    const c = createCombat([cursed], 2, 1);
    expect(hasStatus(unit(c, cursed.id), 'weaken')).toBe(true);
  });

  it('upgrade pacts raise ability levels', () => {
    const [g] = party();
    const after = makePact(g, { cost: { kind: 'blood', pct: 0.4 }, reward: { kind: 'upgrades', count: 2 } }, { upgrades: [0, 0] });
    expect(after?.abilities[0].level).toBe(3);
  });

  it('training swaps a starter for a rare, and skipping the rest really skips it', () => {
    const [, m] = party();
    const trained = train(m, { kind: 'swap', index: 0 }, 'm_meteor', 'noHeal', 0.15);
    expect(trained?.abilities[0].id).toBe('m_meteor');
    const hurt = { ...trained!, hp: 5 };
    expect(recoverParty([hurt])[0].hp).toBe(5);
    expect(recoverParty(recoverParty([hurt]))[0].hp).toBeGreaterThan(5);
  });

  it('training grounds offer each hero a rare technique', () => {
    for (let seed = 1; seed < 400; seed++) {
      const e = generateEncounter(party(), { rng: seed });
      if (e.kind !== 'training') continue;
      expect(Object.keys(e.rares)).toHaveLength(2);
      return;
    }
    throw new Error('no training grounds rolled');
  });
});

describe('item passives', () => {
  it('start shield lasts through the first round, mana on kill refunds mana', () => {
    const party = createParty(['guardian', 'mage'], { rng: 2 });
    const g = { ...party[0], items: [...party[0].items, makeItem('aegis_of_dawn', 'x1')] };
    const c = createCombat([g, party[1]], 2, 3);
    expect(unit(c, g.id).shield).toBe(4);

    // Frost Bolt costs 1 mana: spend the only point, get it back from the kill.
    const m = makeUnit('m', 'mage', hex(0, 1), { mana: 1, passives: [{ kind: 'manaOnKill', amount: 1 }] });
    const x = makeUnit('x', 'thrall', hex(0, 0), { hp: 1 });
    const r = useAbility(combatState([withAbilities(m, 'm_frost_bolt'), x]), 'm', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    if (r.events.some((e) => e.type === 'AVOID')) return;
    expect(unit(r.state, 'x').alive).toBe(false);
    expect(unit(r.state, 'm').mana).toBe(1);
  });

  it('melee push knocks a struck foe back; thorns hurt melee attackers; lifesteal heals', () => {
    const g = withAbilities(makeUnit('g', 'rogue', hex(0, 1), { hp: 10, passives: [{ kind: 'meleePush', amount: 1 }, { kind: 'lifesteal', pct: 1 }] }), 'r_backstab');
    const x = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40, passives: [{ kind: 'thorns', amount: 3 }] });
    const p = previewAbility(combatState([g, x]), 'g', 0, hex(0, 0));
    expect(p.outcomes.x.pushedTo).toEqual(hex(0, -1));
    expect(p.outcomes.g.damage).toBe(3);
    expect(p.outcomes.g.heal).toBeGreaterThan(0);
  });

  it('spell burn sets spell targets alight', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 2), { passives: [{ kind: 'spellBurn', potency: 2 }] }), 'm_frost_bolt');
    const x = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40 });
    const p = previewAbility(combatState([m, x]), 'm', 0, hex(0, 0));
    // Burn lands, then the frost bolt's freeze puts it out again (Extinguish): both statuses were applied.
    expect(p.outcomes.x.statuses).toContain('burn');
  });
});

describe('map edges', () => {
  it('pushing a unit over a chasm edge kills it; a wall edge is a bump', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, -3)), 'g_shield_bash');
    const x = makeUnit('x', 'thrall', hex(0, -4), { hp: 40, maxHp: 40 });
    const base = combatState([g, x]);
    const chasm = { ...base, edges: { [hexKey(hex(0, -5))]: 'chasm' as const } };
    const fall = previewAbility(chasm, 'g', 0, hex(0, -4));
    expect(fall.outcomes.x.killed).toBe(true);
    const wall = previewAbility(base, 'g', 0, hex(0, -4));
    expect(wall.outcomes.x.killed).toBe(false);
    expect(wall.outcomes.x.bumped).toBe(true);
  });

  it('big units bounce off a chasm edge', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, -3)), 'g_shield_bash');
    const c = makeUnit('c', 'colossus', hex(0, -4));
    const s = { ...combatState([g, c]), edges: { [hexKey(hex(0, -5))]: 'chasm' as const } };
    expect(previewAbility(s, 'g', 0, hex(0, -4)).outcomes.c.killed).toBe(false);
  });

  it('every board has a full ring of edges, and room 1 is walled in', () => {
    const party = createParty(['guardian'], { rng: 1 });
    const c1 = createCombat(party, 1, 5);
    expect(Object.values(c1.edges ?? {}).every((e) => e === 'wall')).toBe(true);
    expect(Object.keys(c1.edges ?? {})).toHaveLength(6 * (c1.radius + 1));
  });
});

describe('map size', () => {
  it('grows with the fight but not strictly room by room', () => {
    const party = createParty(['guardian', 'mage', 'rogue'], { rng: 1 });
    const avg = (room: number) => {
      let sum = 0;
      for (let seed = 1; seed <= 40; seed++) sum += createCombat(party, room, seed * 31).radius;
      return sum / 40;
    };
    expect(avg(1)).toBe(4);
    expect(avg(9)).toBeGreaterThan(avg(2));
    expect(roomRadius(['zombie', 'zombie'], null)).toBe(4);
    expect(roomRadius(['brute', 'brute', 'shieldbearer', 'vampire', 'brute'], null)).toBe(6);
  });

  it('heroes deploy on the bottom rows of a bigger board', () => {
    const party = createParty(['guardian', 'mage', 'rogue'], { rng: 1 });
    for (let seed = 1; seed < 100; seed++) {
      const c = createCombat(party, 9, seed);
      if (c.radius < 6) continue;
      for (const u of c.units.filter((x) => x.team === 'hero')) expect(u.pos.r).toBeGreaterThanOrEqual(c.radius - 1);
      return;
    }
    throw new Error('no radius-6 room');
  });
});

describe('boss rewards', () => {
  it('the boss draft offers rare techniques and the hoard holds boss relics', () => {
    const party = createParty(['guardian', 'mage'], { rng: 4 });
    const offers = generateDraftOffers(party, { rng: 8 }, { rare: true });
    for (const o of offers) expect(getAbility(o.options[0]).rarity).toBe('rare');
    const hoard = bossRelics({ rng: 3 });
    expect(hoard.kind === 'treasure' && hoard.items.every((it) => getItem(it.defId).boss)).toBe(true);
    const healed = bossRecovery([{ ...party[0], hp: 0, alive: false }]);
    expect(healed[0].hp).toBe(healed[0].maxHp);
    expect(healed[0].fellLastRoom).toBe(false);
  });
});
