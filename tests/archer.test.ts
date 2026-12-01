import { describe, expect, it } from 'vitest';
import { affectedHexes, endHeroTurn, isValidTarget, moveUnit, previewAbility, undoMove, useAbility } from '../src/engine/combat';
import { getAbility } from '../src/engine/data/abilities';
import { STEADY_CRIT_BONUS } from '../src/engine/data/constants';
import { getHeroClass } from '../src/engine/data/heroes';
import { getItem } from '../src/engine/data/items';
import { describeAbility } from '../src/engine/describe';
import { critChance, critMult } from '../src/engine/formulas';
import { hex } from '../src/engine/hex';
import { passiveLabel } from '../src/engine/stats';
import { combatState, makeUnit, withAbilities } from './helpers';

describe('archer marksman crit, CC & multi-shot', () => {
  it('archer pool and legendary entries resolve with valid rarities and descriptions', () => {
    const archer = getHeroClass('archer');
    expect(archer.pool.length).toBeGreaterThanOrEqual(15);
    for (const id of archer.pool) {
      const def = getAbility(id);
      expect(def.owner).toBe('archer');
      expect(def.rarity === 'common' || def.rarity === 'rare').toBe(true);
      expect(describeAbility(id).effects.length).toBeGreaterThan(0);
    }
    expect(archer.legendary).toEqual([
      'a_hair_trigger',
      'a_vantage',
      'a_pinpoint',
      'a_heartseeker',
      'a_barrage',
      'a_lockdown',
      'a_skyfall',
      'a_vortex_snare',
      'a_shrapnel_burst',
    ]);
    for (const id of archer.legendary ?? []) {
      const def = getAbility(id);
      expect(def.owner).toBe('archer');
      expect(def.rarity).toBe('legendary');
      expect(describeAbility(id).effects.length).toBeGreaterThan(0);
    }
  });

  it('Take Aim grants Focused for a guaranteed crit on the next attack and is consumed afterward', () => {
    const archer = withAbilities(makeUnit('a', 'archer', hex(0, 3)), 'a_take_aim', 'a_quick_shot');
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 40, maxHp: 40 });
    const aimed = useAbility(combatState([archer, foe]), 'a', 0, hex(0, 3));
    expect(aimed.ok).toBe(true);
    const a1 = aimed.state.units.find((u) => u.id === 'a')!;
    expect(a1.statuses.some((st) => st.id === 'focus')).toBe(true);
    expect(a1.ap).toBe(2);
    expect(a1.prep).toBe(0);

    // Preview shows guaranteed crit damage
    const prev = previewAbility(aimed.state, 'a', 1, hex(0, 0));
    expect(prev.valid).toBe(true);
    expect(prev.outcomes.e.crit).toBe(true);
    expect(prev.outcomes.e.damage).toBe(Math.round((5 + 2) * 1.5));

    // Executing consumes focus and deals crit damage
    const shot = useAbility({ ...aimed.state, rng: 7 }, 'a', 1, hex(0, 0));
    expect(shot.ok).toBe(true);
    const dmgEv = shot.events.find((e) => e.type === 'DAMAGE');
    expect(dmgEv && dmgEv.type === 'DAMAGE' && dmgEv.crit).toBe(true);
    const a2 = shot.state.units.find((u) => u.id === 'a')!;
    expect(a2.statuses.some((st) => st.id === 'focus')).toBe(false);
  });

  it('Deadeye and Steady boost crit chance and crit damage multiplier', () => {
    const archer = withAbilities(makeUnit('a', 'archer', hex(0, 3)), 'a_quick_shot', 'a_deadeye');
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 40, maxHp: 40 });
    const def = getAbility('a_quick_shot');
    const eff = def.effects[0];
    if (eff.type !== 'damage') throw new Error('expected damage');

    // 20% Deadeye + 20% Steady = 40%; moving drops Steady bonus back to 20%.
    expect(critChance(archer, foe, def, eff)).toBeCloseTo(0.2 + STEADY_CRIT_BONUS / 100);
    expect(critChance({ ...archer, steady: false }, foe, def, eff)).toBeCloseTo(0.2);
    expect(critMult(archer)).toBeCloseTo(1.75);

    // Preview exposes critChance chip when 0 < crit < 1
    const prev = previewAbility(combatState([archer, foe]), 'a', 0, hex(0, 0));
    expect(prev.outcomes.e.crit).toBe(false);
    expect(prev.outcomes.e.critChance).toBeCloseTo(0.2 + STEADY_CRIT_BONUS / 100);
  });

  it('Moving breaks Steady: reduces max range by 1 and shrinks Bombardier AoE size', () => {
    const archer = withAbilities(
      makeUnit('a', 'archer', hex(0, 2)),
      'a_quick_shot',
      'a_volley',
      'a_skyfall',
      'a_piercing_arrow',
    );
    const s = combatState([archer, makeUnit('e', 'thrall', hex(0, -3))]);

    // While Steady: Quick Shot reaches dist 5; Volley hits 7 hexes (radius 1); Skyfall hits radius 2.
    expect(isValidTarget(s, archer, getAbility('a_quick_shot'), hex(0, -3))).toBe(true);
    expect(affectedHexes(s, archer, getAbility('a_volley'), hex(0, -1))).toHaveLength(7);
    expect(affectedHexes(s, archer, getAbility('a_skyfall'), hex(0, -1))).toHaveLength(19);
    expect(affectedHexes(s, archer, getAbility('a_piercing_arrow'), hex(0, 1))).toHaveLength(5);

    // Move sideways (0,2) -> (1,1): still dist 5 from (1,1) to (0,-3)? Wait: dist((1,1),(0,-3)) = 4. Check (0,-4) = dist 5!
    const moved = moveUnit(s, 'a', hex(1, 2)); // dist to (0,-3) is 5
    expect(moved.ok).toBe(true);
    const movedArcher = moved.state.units.find((u) => u.id === 'a')!;
    expect(movedArcher.steady).toBe(false);
    // Max range dropped 5 -> 4, so dist 5 (0,-3) is out of range while dist 4 (1,-2) is in range.
    expect(isValidTarget(moved.state, movedArcher, getAbility('a_quick_shot'), hex(0, -3))).toBe(false);
    expect(isValidTarget(moved.state, movedArcher, getAbility('a_quick_shot'), hex(1, -2))).toBe(true);
    // AoE sizes shrink by 1 step: Volley radius 1 -> 0 (1 hex), Skyfall radius 2 -> 1 (7 hexes), Piercing Arrow 5 -> 4.
    expect(affectedHexes(moved.state, movedArcher, getAbility('a_volley'), hex(0, -1))).toHaveLength(1);
    expect(affectedHexes(moved.state, movedArcher, getAbility('a_skyfall'), hex(0, -1))).toHaveLength(7);
    expect(affectedHexes(moved.state, movedArcher, getAbility('a_piercing_arrow'), hex(1, 1))).toHaveLength(4);
  });

  it('Pinning Shot roots targets and Crippling Shot + Pinpoint combo off Root', () => {
    const archer = withAbilities(
      makeUnit('a', 'archer', hex(0, 3)),
      'a_pinning_shot',
      'a_crippling_shot',
      'a_pinpoint',
    );
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 50, maxHp: 50 });
    const pinned = useAbility({ ...combatState([archer, foe]), rng: 7 }, 'a', 0, hex(0, 0));
    expect(pinned.ok).toBe(true);
    const e1 = pinned.state.units.find((u) => u.id === 'e')!;
    expect(e1.statuses.some((st) => st.id === 'root')).toBe(true);

    // With Pinpoint (+50% vs CC) + Crippling Shot (+50% vs root), crit chance is 100%
    const crippled = useAbility({ ...pinned.state, rng: 7 }, 'a', 1, hex(0, 0));
    expect(crippled.ok).toBe(true);
    const dmg = crippled.events.find((e) => e.type === 'DAMAGE');
    expect(dmg && dmg.type === 'DAMAGE' && dmg.crit).toBe(true);
    // Base 7 + 4 (bonusVsStatus root) = 11, * 1.5 crit = 17
    expect(dmg && dmg.type === 'DAMAGE' && dmg.amount).toBe(17);
  });

  it('Hair Trigger refunds 1 AP on the first crit each turn, enabling 3+ shots', () => {
    const archer = withAbilities(
      makeUnit('a', 'archer', hex(0, 3), { prep: 2, maxPrep: 2 }),
      'a_heartseeker',
      'a_snap_shot',
      'a_twin_shot',
      'a_hair_trigger',
    );
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 80, maxHp: 80 });
    // Heartseeker costs 2 AP + 1 Prep, guaranteed crit -> Hair Trigger refunds 1 AP
    const s1 = useAbility({ ...combatState([archer, foe]), rng: 7 }, 'a', 0, hex(0, 0));
    expect(s1.ok).toBe(true);
    expect(s1.state.units.find((u) => u.id === 'a')!.ap).toBe(1);
    expect(s1.state.units.find((u) => u.id === 'a')!.prep).toBe(1);

    // Snap Shot costs 0 AP + 1 Prep (2nd attack this turn)
    const s2 = useAbility({ ...s1.state, rng: 7 }, 'a', 1, hex(0, 0));
    expect(s2.ok).toBe(true);
    expect(s2.state.units.find((u) => u.id === 'a')!.ap).toBe(1);
    expect(s2.state.units.find((u) => u.id === 'a')!.prep).toBe(0);

    // Quick Shot costs 1 AP + 0 Prep (3rd attack this turn)
    const archer2 = withAbilities(s2.state.units.find((u) => u.id === 'a')!, 'a_heartseeker', 'a_snap_shot', 'a_quick_shot', 'a_hair_trigger');
    const s3 = useAbility({ ...s2.state, units: s2.state.units.map((u) => (u.id === 'a' ? archer2 : u)), rng: 7 }, 'a', 2, hex(0, 0));
    expect(s3.ok).toBe(true);
    expect(s3.state.units.find((u) => u.id === 'a')!.ap).toBe(0);
  });

  it('Vantage scales crit chance and damage with distance beyond range 2', () => {
    const archer = withAbilities(makeUnit('a', 'archer', hex(0, 3)), 'a_quick_shot', 'a_vantage');
    const foe = makeUnit('e', 'thrall', hex(0, -2), { hp: 40, maxHp: 40 }); // dist = 5 -> +3 hexes beyond 2
    const def = getAbility('a_quick_shot');
    const eff = def.effects[0];
    if (eff.type !== 'damage') throw new Error('expected damage');

    expect(critChance(archer, foe, def, eff)).toBeCloseTo(0.3 + STEADY_CRIT_BONUS / 100);
    expect(critChance({ ...archer, steady: false }, foe, def, eff)).toBeCloseTo(0.3);
    const prev = previewAbility(combatState([archer, foe]), 'a', 0, hex(0, -2));
    expect(prev.outcomes.e.damage).toBe(8); // 5 base + 3 vantage
  });

  it('crit items grant crit chance, crit damage, armor pierce, bleed and Prep on crit', () => {
    const itemIds = [
      'fletched_quiver',
      'yew_longbow',
      'hawkseye_hood',
      'barbed_quiver',
      'bodkin_bow',
      'snareweaver_gloves',
      'windrunner_bow',
      'deadeye_monocle',
    ];
    for (const id of itemIds) {
      const item = getItem(id);
      for (const p of item.passives ?? []) expect(passiveLabel(p).length).toBeGreaterThan(0);
    }

    const archer = withAbilities(
      makeUnit('a', 'archer', hex(0, 3), {
        passives: [
          ...(getItem('windrunner_bow').passives ?? []),
          ...(getItem('hawkseye_hood').passives ?? []),
          ...(getItem('barbed_quiver').passives ?? []),
          ...(getItem('bodkin_bow').passives ?? []),
        ],
      }),
      'a_heartseeker',
    );
    const armoredFoe = makeUnit('e', 'thrall', hex(0, 0), {
      hp: 60,
      maxHp: 60,
      stats: { strength: 0, dexterity: 0, intellect: 0, armor: 5, dodge: 0 },
    });

    const def = getAbility('a_quick_shot');
    const eff = def.effects[0];
    if (eff.type !== 'damage') throw new Error('expected damage');
    // Windrunner (20%) + Hawkseye Hood (15%) + Steady (20%) = 55%
    expect(critChance(archer, armoredFoe, def, eff)).toBeCloseTo(0.55);
    // Base 1.5 + Windrunner 0.25 = 1.75
    expect(critMult(archer)).toBeCloseTo(1.75);

    // Heartseeker (1 Prep) spends Prep to 0, guaranteed crit:
    // - ignores 5 armor (Bodkin Bow) -> round(13 * 1.75) = 23
    // - applies Bleed 2 (Barbed Quiver)
    // - restores 1 Prep (Hawkseye Hood)
    const res = useAbility({ ...combatState([archer, armoredFoe]), rng: 7 }, 'a', 0, hex(0, 0));
    expect(res.ok).toBe(true);
    const dmg = res.events.find((e) => e.type === 'DAMAGE');
    expect(dmg && dmg.type === 'DAMAGE' && dmg.amount).toBe(23);
    const eAfter = res.state.units.find((u) => u.id === 'e')!;
    expect(eAfter.statuses.some((st) => st.id === 'bleed' && st.potency === 2)).toBe(true);
    const aAfter = res.state.units.find((u) => u.id === 'a')!;
    expect(aAfter.prep).toBe(1);
  });

  it('Tether Arrow pulls enemies onto Shrapnel Trap, triggering AoE trap damage & bleed', () => {
    const archer = withAbilities(
      makeUnit('a', 'archer', hex(0, 3), { prep: 2, maxPrep: 1 }),
      'a_shrapnel_trap',
      'a_tether_arrow',
    );
    const e1 = makeUnit('e1', 'thrall', hex(1, 0), { hp: 30, maxHp: 30 });
    const e2 = makeUnit('e2', 'thrall', hex(0, -1), { hp: 30, maxHp: 30 });
    const trapped = useAbility(combatState([archer, e1, e2]), 'a', 0, hex(0, 0));
    expect(trapped.ok).toBe(true);
    expect(trapped.state.traps).toHaveLength(1);

    // Tether Arrow centered at (0,0) pulls e1 from (1,0) onto (0,0), springing Shrapnel Trap in radius 1 (hitting both e1 and e2!)
    const tethered = useAbility(trapped.state, 'a', 1, hex(0, 0));
    expect(tethered.ok).toBe(true);
    expect(tethered.events.some((e) => e.type === 'TRAP_TRIGGERED')).toBe(true);
    const trapHits = tethered.events.filter((e) => e.type === 'DAMAGE' && e.source === 'trap');
    expect(trapHits).toHaveLength(2);
    expect(tethered.state.units.find((u) => u.id === 'e2')!.statuses.some((st) => st.id === 'bleed')).toBe(true);
  });

  it('Splintering Tips, Crowd Fuel & Shrapnel combo on AoE kills', () => {
    const archer = withAbilities(
      makeUnit('a', 'archer', hex(0, 3)),
      'a_caltrop_volley',
      'a_splintering_tips',
      'a_crowd_fuel',
      'a_shrapnel_burst',
    );
    const e1 = makeUnit('e1', 'thrall', hex(0, 0), { hp: 3, maxHp: 3 });
    const e2 = makeUnit('e2', 'thrall', hex(1, 0), { hp: 30, maxHp: 30 });
    const res = useAbility(combatState([archer, e1, e2]), 'a', 0, hex(0, 0));
    expect(res.ok).toBe(true);
    // e1 dies -> Shrapnel bursts e2; Crowd Fuel restores 1 Prep for hitting 2+ foes (1 - 1 + 1 = 1)
    expect(res.state.units.find((u) => u.id === 'e1')!.alive).toBe(false);
    expect(res.state.units.find((u) => u.id === 'a')!.prep).toBe(1);
    const e2After = res.state.units.find((u) => u.id === 'e2')!;
    expect(e2After.hp).toBeLessThan(30);
    expect(e2After.statuses.some((st) => st.id === 'bleed')).toBe(true);
    expect(e2After.statuses.some((st) => st.id === 'vulnerable')).toBe(true);

    for (const id of ['weighted_quiver', 'recurved_warbow', 'trappers_satchel', 'stormbow']) {
      for (const p of getItem(id).passives ?? []) expect(passiveLabel(p, 'archer').length).toBeGreaterThan(0);
    }
  });

  it('passiveLabel is class-aware across Prep, Malice, Zeal and Mana', () => {
    expect(passiveLabel({ kind: 'critMana', amount: 1 }, 'archer')).toBe('+1 Prep on your first critical hit each turn');
    expect(passiveLabel({ kind: 'manaOnCc', amount: 1 }, 'archer')).toBe('+1 Prep when you Freeze, Stun or Root a foe');
    expect(passiveLabel({ kind: 'manaOnMultiHit', minHits: 2, amount: 1 }, 'archer')).toBe('+1 Prep when an area attack hits 2+ foes');
    expect(passiveLabel({ kind: 'backstabMana', amount: 1 }, 'rogue')).toBe('+1 Malice on your first backstab each turn');
    expect(passiveLabel({ kind: 'startMana', amount: 1 }, 'rogue')).toBe('Start each fight with +1 Malice');
    expect(passiveLabel({ kind: 'manaOnKill', amount: 1 }, 'cleric')).toBe('+1 Zeal when you kill a foe');
    expect(passiveLabel({ kind: 'manaOnKill', amount: 1 }, 'mage')).toBe('+1 Mana when you kill a foe');
    expect(passiveLabel({ kind: 'steadyMove' })).toBe('Your first move each turn does not break Steady');
  });

  it('steadyMove (Recurved Warbow / Trapper’s Satchel) keeps Steady on the first move each turn, then breaks on a second move', () => {
    const archer = withAbilities(
      makeUnit('a', 'archer', hex(0, 2), {
        passives: [...(getItem('recurved_warbow').passives ?? [])],
      }),
      'a_quick_shot',
      'a_volley',
    );
    expect(getItem('trappers_satchel').passives).toContainEqual({ kind: 'steadyMove' });

    const foe = makeUnit('e', 'thrall', hex(1, -3), { hp: 30, maxHp: 30 });
    const state = combatState([archer, foe]);

    // First move uses Prep and preserves Steady (full range 5 and radius-1 Volley)
    const m1 = moveUnit(state, 'a', hex(1, 2));
    expect(m1.ok).toBe(true);
    const a1 = m1.state.units.find((u) => u.id === 'a')!;
    expect(a1.prep).toBe(0);
    expect(a1.steady).toBe(true);
    expect(a1.steadyMoveUsed).toBe(true);
    expect(isValidTarget(m1.state, a1, getAbility('a_quick_shot'), hex(1, -3))).toBe(true);
    expect(affectedHexes(m1.state, a1, getAbility('a_volley'), hex(1, -3))).toHaveLength(7);

    // Undoing the first move restores steadyMoveUsed so the next move still stays Steady
    const undone = undoMove(m1.state);
    expect(undone.ok).toBe(true);
    expect(undone.state.units.find((u) => u.id === 'a')!.steadyMoveUsed).toBeFalsy();
    const m1Again = moveUnit(undone.state, 'a', hex(1, 2));
    expect(m1Again.state.units.find((u) => u.id === 'a')!.steady).toBe(true);

    // Second move in the same turn (using AP) breaks Steady
    const m2 = moveUnit(m1Again.state, 'a', hex(2, 1));
    expect(m2.ok).toBe(true);
    const a2 = m2.state.units.find((u) => u.id === 'a')!;
    expect(a2.steady).toBe(false);
    expect(affectedHexes(m2.state, a2, getAbility('a_volley'), hex(1, -3))).toHaveLength(1);

    // Next turn resets both steady and steadyMoveUsed
    const nextRound = endHeroTurn(m2.state);
    const aNext = nextRound.state.units.find((u) => u.id === 'a')!;
    expect(aNext.steady).toBe(true);
    expect(aNext.steadyMoveUsed).toBe(false);
  });
});
