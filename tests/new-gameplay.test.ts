import { describe, expect, it } from 'vitest';
import {
  canUseConsumable,
  consumableAbilityFor,
  createCombat,
  endHeroTurn,
  heroMoveOptions,
  previewConsumable,
  useAbility,
  useConsumable,
} from '../src/engine/combat';
import { planTurn } from '../src/engine/ai';
import {
  BARREL_DAMAGE,
  CONDUIT_MULT,
  LEY_CONDUIT_RESOURCE,
  LEY_CONDUIT_SHIELD,
  LOOT_CARRIER_TURNS,
  STORM_PYLON_DAMAGE,
} from '../src/engine/data/constants';
import { getAbility } from '../src/engine/data/abilities';
import { CONSUMABLE_POOL, getItem, TREASURE_POOL } from '../src/engine/data/items';
import { ACT1_BOSSES, ACT2_BOSSES, ACT3_BOSSES, buildRoomSpec, rollRunBosses } from '../src/engine/data/rooms';
import { generateMerchant } from '../src/engine/encounters';
import { canReplacePrimaryWith, createParty, generatePath, speedPar, syncPartyFromCombat } from '../src/engine/run';
import { makeItem } from '../src/engine/stats';
import { getUnit, hasStatus, isEscaped } from '../src/engine/state';
import { isValidTarget, scaledAmount } from '../src/engine/targeting';
import { hexKey } from '../src/engine/hex';
import type { CombatEvent, CombatState } from '../src/engine/types';
import { combatState, hex, makeUnit, withAbilities } from './helpers';

const unit = (s: CombatState, id: string) => {
  const u = getUnit(s, id);
  if (!u) throw new Error(`no unit ${id}`);
  return u;
};

const damageTo = (events: CombatEvent[], id: string) =>
  events.reduce((sum, e) => (e.type === 'DAMAGE' && e.unitId === id ? sum + e.amount + e.absorbed : sum), 0);

const combos = (events: CombatEvent[]) => events.flatMap((e) => (e.type === 'COMBO' ? [e.combo] : []));

describe('Archer Fire Arrow', () => {
  it('replaces Quick Shot, deals identical base damage at all levels, applies Burn, and ignites barrels & bloaters', () => {
    const party = createParty(['archer'], { rng: 7 });
    expect(canReplacePrimaryWith(party[0], 'a_fire_arrow')).toBe(true);

    const qs = getAbility('a_quick_shot').effects.find((e) => e.type === 'damage');
    const fa = getAbility('a_fire_arrow').effects.find((e) => e.type === 'damage');
    expect(qs?.type === 'damage' && fa?.type === 'damage').toBe(true);
    if (qs?.type === 'damage' && fa?.type === 'damage') {
      for (const lvl of [1, 2, 3]) {
        expect(scaledAmount(fa.amount, fa.perLevel, lvl)).toBe(scaledAmount(qs.amount, qs.perLevel, lvl));
      }
    }

    // Ignites an oil barrel at range.
    const archer = withAbilities(makeUnit('a', 'archer', hex(0, 3), { ap: 2 }), 'a_fire_arrow');
    const foe = makeUnit('x', 'thrall', hex(1, 0), { hp: 30, maxHp: 30 });
    const sBarrel = combatState([archer, foe], { terrain: [[hex(0, 0), 'barrel']] });
    const rBarrel = useAbility({ ...sBarrel, sureHits: true }, 'a', 0, hex(0, 0));
    expect(rBarrel.ok).toBe(true);
    expect(rBarrel.events.some((e) => e.type === 'EXPLODE')).toBe(true);
    expect(damageTo(rBarrel.events, 'x')).toBe(BARREL_DAMAGE);

    // Detonates a Volatile bloater on hit.
    const bloater = makeUnit('b', 'bloater', hex(0, 0), { hp: 30, maxHp: 30 });
    const sVolatile = combatState([archer, bloater]);
    const rVolatile = useAbility({ ...sVolatile, sureHits: true }, 'a', 0, hex(0, 0));
    expect(rVolatile.ok).toBe(true);
    expect(combos(rVolatile.events)).toContain('detonate');
    expect(unit(rVolatile.state, 'b').alive).toBe(false);
  });
});

describe('Purge and Conduit elemental combos', () => {
  it('Purge: holy attack consumes Burn and deals remaining total burn damage immediately', () => {
    const cleric = withAbilities(makeUnit('c', 'cleric', hex(0, 1), { ap: 2 }), 'c_smite');
    const burning = makeUnit('x', 'thrall', hex(0, 0), {
      hp: 40,
      maxHp: 40,
      statuses: [{ id: 'burn', duration: 3, potency: 4 }],
    });
    const plain = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40 });
    const baseHit = damageTo(useAbility({ ...combatState([cleric, plain]), sureHits: true }, 'c', 0, hex(0, 0)).events, 'x');

    const r = useAbility({ ...combatState([cleric, burning]), sureHits: true }, 'c', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    expect(combos(r.events)).toContain('purge');
    expect(hasStatus(unit(r.state, 'x'), 'burn')).toBe(false);
    expect(damageTo(r.events, 'x')).toBe(baseHit + 3 * 4);
  });

  it('Conduit: lightning attack on a Chilled unit arcs 50% damage to adjacent foes without looping', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3), { ap: 2, mana: 5, maxMana: 5 }), 'm_chain_lightning');
    // Chain Lightning jumps twice to lowest-HP targets in range (j1, j2), leaving high-HP bystander untouched by the chain itself — only Conduit hits bystander!
    const primary = makeUnit('x1', 'ghoul', hex(0, 0), {
      hp: 40,
      maxHp: 40,
      statuses: [{ id: 'chill', duration: 2, potency: 1 }],
    });
    const jump1 = makeUnit('j1', 'ghoul', hex(1, 0), { hp: 10, maxHp: 40 });
    const jump2 = makeUnit('j2', 'ghoul', hex(2, 0), { hp: 10, maxHp: 40 });
    const bystander = makeUnit('x2', 'ghoul', hex(0, -1), {
      hp: 40,
      maxHp: 40,
      statuses: [{ id: 'chill', duration: 2, potency: 1 }],
    });
    const r = useAbility({ ...combatState([mage, primary, jump1, jump2, bystander]), sureHits: true }, 'm', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    expect(combos(r.events)).toContain('conduit');
    const directHit = damageTo(r.events, 'x1');
    expect(directHit).toBeGreaterThan(0);
    expect(damageTo(r.events, 'x2')).toBe(Math.max(1, Math.round(directHit * CONDUIT_MULT)));
  });
});

describe('Storm Pylons, Ley Conduits, Cursed Totems & Loot Carrier', () => {
  it('Storm Pylons block movement, discharge lightning in AoE, and chain across adjacent pylons once', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 3), { ap: 2, mana: 5, maxMana: 5 }), 'm_chain_lightning');
    const foe = makeUnit('x', 'thrall', hex(1, -1), { hp: 40, maxHp: 40 });
    const s = combatState([mage, foe], {
      terrain: [
        [hex(0, 1), 'storm_pylon'],
        [hex(0, 0), 'storm_pylon'],
      ],
    });
    expect(heroMoveOptions(s, 'm').destinations.has(hexKey(hex(0, 1)))).toBe(false);

    // Aim Chain Lightning directly at the first Storm Pylon at (0, 1): it chains to the second pylon at (0, 0), hitting x at (1, -1)!
    const r = useAbility({ ...s, sureHits: true }, 'm', 0, hex(0, 1));
    expect(r.ok).toBe(true);
    expect(damageTo(r.events, 'x')).toBeGreaterThanOrEqual(STORM_PYLON_DAMAGE);
    // Pylons remain standing for future turns.
    expect(r.state.tiles[hexKey(hex(0, 1))].terrain).toBe('storm_pylon');
  });

  it('Ley Conduits are walkable and grant Shield + resource at end of turn', () => {
    const mage = makeUnit('m', 'mage', hex(0, 1), { ap: 2, mana: 1, maxMana: 5 });
    const ally = makeUnit('g', 'guardian', hex(1, 2), { ap: 2 });
    const foe = makeUnit('x', 'thrall', hex(0, -3), { hp: 30, maxHp: 30, dormant: true });
    // Put ally in the same turn group so ending Mage's turn hands control to Guardian before Round 2 decays Shield!
    const base = combatState([mage, ally, foe], { terrain: [[hex(0, 1), 'ley_conduit']] });
    const s = { ...base, group: ['m', 'g'], groupEnd: 1 };
    const r = endHeroTurn(s);
    expect(r.ok).toBe(true);
    const after = unit(r.state, 'm');
    expect(after.shield).toBe(LEY_CONDUIT_SHIELD);
    expect(after.mana).toBe(1 + LEY_CONDUIT_RESOURCE);
  });

  it('Cursed Totems auto-crumble when the last real enemy falls and do not inflate speedPar', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1), { ap: 2 }), 'g_shield_bash');
    const foe = makeUnit('x', 'thrall', hex(0, 0), { hp: 3, maxHp: 10 });
    const totem = makeUnit('t', 'cursed_totem', hex(2, -2), { hp: 14, maxHp: 14 });
    const s = combatState([g, foe, totem]);
    expect(speedPar(s)).toBe(4);

    const r = useAbility({ ...s, sureHits: true }, 'g', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    expect(unit(r.state, 'x').alive).toBe(false);
    expect(unit(r.state, 't').alive).toBe(false);
    expect(r.state.phase).toBe('VICTORY');
  });

  it('Loot Carrier never shows on doors, flees from heroes, escapes after 3 turns, and awards bonus treasure if slain', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const spec = buildRoomSpec(3, { rng: seed }, 'standard');
      expect(spec.enemies).not.toContain('loot_carrier');
      const doors = generatePath(3, { rng: seed }, true);
      for (const d of doors) {
        expect(d.enemies ?? []).not.toContain('loot_carrier');
        expect(d.tags.join(' ')).not.toMatch(/loot carrier/i);
      }
    }

    const hero = withAbilities(makeUnit('h', 'archer', hex(0, 2), { ap: 2 }), 'a_quick_shot');
    const carrier = makeUnit('c', 'loot_carrier', hex(0, 0), { hp: 14, maxHp: 14, mp: 3, maxMp: 3, fleeTurns: LOOT_CARRIER_TURNS });
    const guard = makeUnit('x', 'thrall', hex(-2, -2), { hp: 30, maxHp: 30, dormant: true });
    let s = combatState([hero, carrier, guard]);

    // AI moves randomly to a reachable tile.
    const plan = planTurn(s, 'c');
    expect(plan.kind).toBe('move');
    expect(plan.path.length).toBeGreaterThan(0);
    expect(plan.path[plan.path.length - 1]).not.toEqual(carrier.pos);

    // After 3 enemy turns un-CC'd, the Loot Carrier escapes into a rift.
    for (let i = 0; i < LOOT_CARRIER_TURNS; i++) {
      s = endHeroTurn(s).state;
    }
    expect(isEscaped(s, 'c')).toBe(true);
    expect(s.bonusTreasure).toBeFalsy();

    // Slaying it grants bonusTreasure and drops a consumable into a survivor's backpack.
    const party = createParty(['archer'], { rng: 11 });
    const h2 = withAbilities({ ...makeUnit(party[0].id, 'archer', hex(0, 3), { ap: 2, prep: 1 }) }, 'a_headshot');
    const weakCarrier = makeUnit('c2', 'loot_carrier', hex(0, 0), { hp: 4, maxHp: 14, fleeTurns: 2 });
    const killRes = useAbility({ ...combatState([h2, weakCarrier]), sureHits: true }, party[0].id, 0, hex(0, 0));
    expect(killRes.ok).toBe(true);
    expect(killRes.state.bonusTreasure).toBe(true);
    const synced = syncPartyFromCombat(party, killRes.state);
    expect(synced[0].backpack.some((it) => !!it && CONSUMABLE_POOL.includes(it.defId))).toBe(true);
  });
});

describe('1-AP / 1-Prep backpack consumables', () => {
  it('keeps consumables out of TREASURE_POOL, stocks them at Merchants, uses 1 Prep for Archer & 1 AP for others, and syncs spent items', () => {
    expect(CONSUMABLE_POOL).toEqual(expect.arrayContaining(['fire_bomb', 'smoke_bomb', 'blink_shard', 'clarity_draught']));
    for (const id of CONSUMABLE_POOL) expect(TREASURE_POOL).not.toContain(id);

    const shop = generateMerchant({ rng: 42 }, ['archer', 'mage']);
    expect(shop.stock.filter((o) => o.tier === 'consumable')).toHaveLength(2);

    // Archer uses 1 Prep (0 AP) when Prep >= 1.
    const bomb = makeItem('fire_bomb', 'uid-bomb');
    const shard = makeItem('blink_shard', 'uid-blink');
    const clarity = makeItem('clarity_draught', 'uid-clarity');
    const archer = makeUnit('hero-0', 'archer', hex(0, 2), {
      ap: 2,
      maxAp: 2,
      prep: 1,
      maxPrep: 1,
      consumables: [bomb, clarity],
    });
    const mage = makeUnit('hero-1', 'mage', hex(1, 2), {
      ap: 2,
      maxAp: 2,
      mana: 0,
      maxMana: 6,
      consumables: [shard],
    });
    const foe = makeUnit('e1', 'thrall', hex(0, 0), { hp: 30, maxHp: 30 });
    const s = combatState([archer, mage, foe]);

    expect(consumableAbilityFor(archer, 'fire_bomb')?.apCost).toBe(0);
    expect(consumableAbilityFor(archer, 'fire_bomb')?.prepCost).toBe(1);
    expect(canUseConsumable(archer, 'uid-bomb').ok).toBe(true);
    expect(previewConsumable(s, 'hero-0', 'uid-bomb', hex(0, 0)).outcomes.e1.damage).toBe(8);

    const rBomb = useConsumable(s, 'hero-0', 'uid-bomb', hex(0, 0));
    expect(rBomb.ok).toBe(true);
    expect(unit(rBomb.state, 'hero-0').ap).toBe(2);
    expect(unit(rBomb.state, 'hero-0').prep).toBe(0);
    expect(hasStatus(unit(rBomb.state, 'e1'), 'burn')).toBe(true);

    // With 0 Prep left, Archer falls back to 1 AP and Clarity Draught grants +4 Prep!
    expect(consumableAbilityFor(unit(rBomb.state, 'hero-0'), 'clarity_draught')?.apCost).toBe(1);
    const rClarity = useConsumable(rBomb.state, 'hero-0', 'uid-clarity', hex(0, 2));
    expect(rClarity.ok).toBe(true);
    expect(unit(rClarity.state, 'hero-0').ap).toBe(1);
    expect(unit(rClarity.state, 'hero-0').prep).toBe(4);
    expect(unit(rClarity.state, 'hero-0').consumables).toHaveLength(0);

    // Blink Shard on Mage: range 4, costs 1 AP.
    const sMage = combatState([mage, foe]);
    expect(isValidTarget(sMage, mage, consumableAbilityFor(mage, 'blink_shard')!, hex(1, -2))).toBe(true);
    const rBlink = useConsumable(sMage, 'hero-1', 'uid-blink', hex(1, -2));
    expect(rBlink.ok).toBe(true);
    expect(unit(rBlink.state, 'hero-1').ap).toBe(1);
    expect(unit(rBlink.state, 'hero-1').pos).toEqual(hex(1, -2));

    // Syncing removes spent consumables while preserving Ember of Return.
    const baseParty = createParty(['archer'], { rng: 5 });
    const partyWithBomb = [
      {
        ...baseParty[0],
        id: 'hero-0',
        backpack: [baseParty[0].backpack[0], bomb, null, null],
      },
    ];
    const synced = syncPartyFromCombat(partyWithBomb, rClarity.state);
    expect(getItem(synced[0].backpack[0]!.defId).revive).toBe(true);
    expect(synced[0].backpack[1]).toBeNull();
  });
});

describe('Boss variety & 50% HP Bloodied phase transitions', () => {
  it('rolls Act I (10), Act II (20), and Act III (30) bosses from their pools and honors bossOverride in createCombat', () => {
    const seen1 = new Set<string>();
    const seen2 = new Set<string>();
    const seen3 = new Set<string>();
    for (let seed = 1; seed <= 50; seed++) {
      const rolled = rollRunBosses({ rng: seed * 7919 });
      expect(ACT1_BOSSES).toContain(rolled[10]);
      expect(ACT2_BOSSES).toContain(rolled[20]);
      expect(ACT3_BOSSES).toContain(rolled[30]);
      seen1.add(rolled[10]);
      seen2.add(rolled[20]);
      seen3.add(rolled[30]);
    }
    expect(seen1.size).toBe(3);
    expect(seen2.size).toBe(3);
    expect(seen3.size).toBe(3);

    const party = createParty(['guardian', 'mage', 'archer'], { rng: 9 });
    for (const bossId of [...ACT1_BOSSES, ...ACT2_BOSSES, ...ACT3_BOSSES]) {
      const room = (ACT1_BOSSES as readonly string[]).includes(bossId)
        ? 10
        : (ACT2_BOSSES as readonly string[]).includes(bossId)
          ? 20
          : 30;
      const combat = createCombat(party, room, 101, { bossOverride: bossId });
      expect(combat.units.find((u) => u.boss)?.defId).toBe(bossId);
    }
  });

  it.each([...ACT1_BOSSES, ...ACT2_BOSSES, ...ACT3_BOSSES])('triggers one-time Bloodied phase shift for %s', (bossId) => {
    const hero = withAbilities(
      makeUnit('h', 'archer', hex(0, 3), {
        ap: 4,
        maxAp: 4,
        steady: false,
        stats: { strength: 0, dexterity: 12, intellect: 0, armor: 0, dodge: 0 },
      }),
      'a_quick_shot',
    );
    const boss = makeUnit('b', bossId, hex(0, 0), { hp: 34, maxHp: 64, boss: true, stable: true });
    const s = combatState([hero, boss], { terrain: [[hex(2, 0), 'pillar']] });
    const r1 = useAbility({ ...s, sureHits: true }, 'h', 0, hex(0, 0));
    expect(r1.ok).toBe(true);
    const b1 = unit(r1.state, 'b');
    expect(b1.alive).toBe(true);
    expect(b1.hp).toBeLessThanOrEqual(32);
    expect(b1.bloodied).toBe(true);
    expect(b1.shield).toBeGreaterThan(0);

    // Hitting again does not re-trigger Bloodied.
    const shieldBefore = b1.shield;
    const r2 = useAbility({ ...r1.state, sureHits: true }, 'h', 0, hex(0, 0));
    expect(r2.ok).toBe(true);
    expect(unit(r2.state, 'b').shield).toBeLessThanOrEqual(shieldBefore);
  });
});
