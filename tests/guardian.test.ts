import { describe, expect, it } from 'vitest';
import {
  createCombat,
  endHeroTurn,
  guardHero,
  heroMoveOptions,
  moveUnit,
  previewAbility,
  shiftStanceHero,
  shiftStanceIssue,
  undoMove,
  useAbility,
} from '../src/engine/combat';
import { getAbility } from '../src/engine/data/abilities';
import { BOSS_RELIC_POOL, getItem } from '../src/engine/data/items';
import {
  BASTION_ARMOR,
  BASTION_END_SHIELD,
  BASTION_EXIT_DAMAGE_MULT,
  BASTION_EXIT_PUSH_BONUS,
  BUMP_DAMAGE,
  GUARDIAN_GUARD_SHIELD,
  GUARDIAN_PUSH_SHIELD,
  SENTINEL_END_GUARD,
  SENTINEL_EXIT_MP,
  VANGUARD_EXIT_HEAL,
} from '../src/engine/data/constants';
import { getHeroClass } from '../src/engine/data/heroes';
import { describeAbility, describeAbilityCard } from '../src/engine/describe';
import { effectiveArmor } from '../src/engine/formulas';
import { hex } from '../src/engine/hex';
import { slotsFor } from '../src/engine/inventory';
import { createParty, generateDraftOffers } from '../src/engine/run';
import { makeItem, passiveLabel } from '../src/engine/stats';
import { canCast } from '../src/engine/targeting';
import { combatState, makeUnit, withAbilities } from './helpers';

describe('guardian stances & subclasses', () => {
  it('guardian pool and legendary entries resolve with 0 manaCost, valid rarities, subclasses, and descriptions', () => {
    const guardian = getHeroClass('guardian');
    for (const id of guardian.starting) {
      const def = getAbility(id);
      expect(def.owner).toBe('guardian');
      expect(def.manaCost).toBe(0);
      expect(describeAbility(id).effects.length).toBeGreaterThan(0);
    }
    expect(guardian.pool.length).toBeGreaterThanOrEqual(18);
    for (const id of guardian.pool) {
      const def = getAbility(id);
      expect(def.owner).toBe('guardian');
      expect(def.manaCost).toBe(0);
      expect(def.rarity === 'common' || def.rarity === 'rare').toBe(true);
      expect(def.subclass === 'juggernaut' || def.subclass === 'warden').toBe(true);
      expect(describeAbility(id).effects.length).toBeGreaterThan(0);
    }
    expect(guardian.legendary).toEqual([
      'g_titanic_force',
      'g_colossus_slam',
      'g_tempest_smash',
      'g_undying_sentinel',
      'g_aegis_dominion',
      'g_stance_flow',
    ]);
    for (const id of guardian.legendary ?? []) {
      const def = getAbility(id);
      expect(def.owner).toBe('guardian');
      expect(def.manaCost).toBe(0);
      expect(def.rarity).toBe('legendary');
      expect(def.subclass === 'juggernaut' || def.subclass === 'warden').toBe(true);
      expect(describeAbility(id).effects.length).toBeGreaterThan(0);
    }
  });

  it('starts combat with 0 mana, Sentinel stance, and 0 pushesThisTurn', () => {
    const party = createParty(['guardian'], { rng: 1 });
    const combat = createCombat(party, 1, 1);
    const g = combat.units.find((u) => u.defId === 'guardian')!;
    expect(g.mana).toBe(0);
    expect(g.maxMana).toBe(0);
    expect(g.stance).toBe('sentinel');
    expect(g.pushesThisTurn).toBe(0);
  });

  it('Sentinel automatically grants Guard at turn end and stacks with explicit Guard (G)', () => {
    const g1 = makeUnit('g1', 'guardian', hex(0, 2));
    const h1 = makeUnit('h1', 'cleric', hex(1, 2));
    const e1 = makeUnit('e1', 'thrall', hex(0, -3), { dormant: true });
    // End g1's turn while h1 keeps the turn active so g1's Guard isn't expired by its own next turn yet.
    const ended = endHeroTurn(combatState([g1, e1, h1], { controlled: 'g1' }));
    const afterEnd = ended.state.units.find((u) => u.id === 'g1')!;
    const guardSt = afterEnd.statuses.find((st) => st.id === 'guard');
    expect(guardSt?.potency).toBe(SENTINEL_END_GUARD);
    expect(afterEnd.shield).toBe(0);

    // Explicit Guard with 2 AP left adds +2 Guard + Sentinel +1 = 3 and grants GUARDIAN_GUARD_SHIELD
    const g2 = makeUnit('g2', 'guardian', hex(0, 2));
    const h2 = makeUnit('h2', 'cleric', hex(1, 2));
    const e2 = makeUnit('e2', 'thrall', hex(0, -3), { dormant: true });
    const guarded = endHeroTurn(guardHero(guardHero(combatState([g2, e2, h2], { controlled: 'g2' })).state).state);
    const afterGuard = guarded.state.units.find((u) => u.id === 'g2')!;
    expect(afterGuard.statuses.find((st) => st.id === 'guard')?.potency).toBe(2 + SENTINEL_END_GUARD);
    expect(afterGuard.shield).toBe(GUARDIAN_GUARD_SHIELD);
  });

  it('Bastion grants Armor and turn-end Shield, and leaving Bastion grants +20% attack damage and +1 push/pull this turn', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 2)), 'g_shield_bash', 'g_bulwark', 'g_ground_slam', 'g_chain_hook');
    const h = makeUnit('h', 'cleric', hex(1, 2));
    const e = makeUnit('e', 'thrall', hex(0, 0), { hp: 50, maxHp: 50, dormant: true });

    // Enter Bastion with Bulwark (1 AP -> 1 AP left, +6 Shield)
    const r1 = useAbility(combatState([g, e, h], { controlled: 'g' }), 'g', 1, hex(0, 2));
    expect(r1.ok).toBe(true);
    let g1 = r1.state.units.find((u) => u.id === 'g')!;
    expect(g1.stance).toBe('bastion');
    expect(g1.shield).toBe(6);
    expect(effectiveArmor(g1)).toBe(BASTION_ARMOR);
    expect(r1.events.some((ev) => ev.type === 'STANCE' && ev.from === 'sentinel' && ev.to === 'bastion')).toBe(true);

    // Re-entering Bastion emits no STANCE event and grants no exit bonus
    const rAgain = useAbility(
      combatState([{ ...g1, ap: 2, abilities: g1.abilities.map((a) => ({ ...a, cooldown: 0 })) }, e], { controlled: 'g' }),
      'g',
      1,
      hex(0, 2),
    );
    expect(rAgain.events.some((ev) => ev.type === 'STANCE')).toBe(false);
    expect(rAgain.state.units.find((u) => u.id === 'g')!.ap).toBe(1);
    expect(rAgain.state.units.find((u) => u.id === 'g')!.bastionExitBoost).toBe(false);

    // Ending turn in Bastion grants BASTION_END_SHIELD (and no Sentinel guard); h holds the turn so g1 keeps end-of-turn shield
    const rEnd = endHeroTurn(r1.state);
    g1 = rEnd.state.units.find((u) => u.id === 'g')!;
    expect(g1.shield).toBe(6 + BASTION_END_SHIELD);
    expect(g1.statuses.some((st) => st.id === 'guard')).toBe(false);

    // Next turn, leaving Bastion via Ground Slam (costs 1 AP) grants no AP/MP refund, but grants bastionExitBoost this turn
    const afterH = endHeroTurn(rEnd.state);
    const gTurn2 = afterH.state.units.find((u) => u.id === 'g')!;
    const startAp = gTurn2.ap;
    const startMp = gTurn2.mp;
    const rLeave = useAbility(afterH.state, 'g', 2, hex(0, 2));
    expect(rLeave.ok).toBe(true);
    const g2 = rLeave.state.units.find((u) => u.id === 'g')!;
    expect(g2.stance).toBe('sentinel');
    expect(g2.ap).toBe(startAp - 1);
    expect(g2.mp).toBe(startMp);
    expect(g2.bastionExitBoost).toBe(true);

    // Follow-up Shield Bash gets +20% damage (round(7 * 1.2) = 8) and pushes +1 extra hex (1 + 1 = 2)
    const bashAdj = makeUnit('adj', 'thrall', hex(0, 1), { hp: 40, maxHp: 40, dormant: true });
    const boostedBash = useAbility(
      combatState([{ ...g2, ap: 2 }, bashAdj, h], { controlled: 'g' }),
      'g',
      0,
      hex(0, 1),
    );
    expect(40 - boostedBash.state.units.find((u) => u.id === 'adj')!.hp).toBe(Math.round(7 * BASTION_EXIT_DAMAGE_MULT));
    expect(boostedBash.state.units.find((u) => u.id === 'adj')!.pos).toEqual(hex(0, 1 - (1 + BASTION_EXIT_PUSH_BONUS)));

    // Follow-up Chain Hook also gets +20% damage (round(6 * 1.2) = 7) and pulls in range
    const hookTarget = makeUnit('far', 'thrall', hex(0, -2), { hp: 40, maxHp: 40, dormant: true });
    const boostedHook = useAbility(
      { ...combatState([{ ...g2, ap: 2 }, hookTarget], { controlled: 'g' }), sureHits: true },
      'g',
      3,
      hex(0, -2),
    );
    expect(boostedHook.ok).toBe(true);
    expect(40 - boostedHook.state.units.find((u) => u.id === 'far')!.hp).toBe(Math.round(6 * BASTION_EXIT_DAMAGE_MULT));
    expect(boostedHook.state.units.find((u) => u.id === 'far')!.pos).toEqual(hex(0, 1));

    // Unused boost expires at end of turn
    const rBoostEnd = endHeroTurn(rLeave.state);
    expect(rBoostEnd.state.units.find((u) => u.id === 'g')!.bastionExitBoost).toBe(false);

    // Leaving Bastion via Charge applies the exit boost to Charge itself alongside Vanguard (+50% * +20% dmg, +1 + +1 push)
    const gCharge = withAbilities(makeUnit('gc', 'guardian', hex(0, 3), { stance: 'bastion' }), 'g_charge');
    const cFoe = makeUnit('cf', 'thrall', hex(0, 1), { hp: 50, maxHp: 50, dormant: true });
    const charged = useAbility(combatState([gCharge, cFoe], { controlled: 'gc' }), 'gc', 0, hex(0, 1));
    expect(charged.ok).toBe(true);
    expect(50 - charged.state.units.find((u) => u.id === 'cf')!.hp).toBe(Math.round(7 * 1.5 * BASTION_EXIT_DAMAGE_MULT));
    expect(charged.state.units.find((u) => u.id === 'cf')!.pos).toEqual(hex(0, -3));
  });

  it('Bastion reduces attack damage dealt by 25%', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 2), { stance: 'bastion' }), 'g_shield_bash');
    const e1 = makeUnit('e1', 'thrall', hex(0, 1), { hp: 60, maxHp: 60 });

    const prev = previewAbility(combatState([g, e1]), 'g', 0, hex(0, 1));
    expect(prev.outcomes.e1.damage).toBe(Math.round(7 * 0.75));

    const bash = useAbility(combatState([g, e1]), 'g', 0, hex(0, 1));
    expect(60 - bash.state.units.find((u) => u.id === 'e1')!.hp).toBe(Math.round(7 * 0.75));
  });

  it('Vanguard boosts damage and non-pull push distance by +1, halves Shield gained, and increases damage taken', () => {
    const g = withAbilities(
      makeUnit('g', 'guardian', hex(0, 2), { stance: 'vanguard' }),
      'g_shield_bash',
      'g_bulwark',
      'g_earthshaker',
      'g_chain_hook',
    );
    const e1 = makeUnit('e1', 'thrall', hex(0, 1), { hp: 60, maxHp: 60 });
    const e2 = makeUnit('e2', 'thrall', hex(0, -2), { hp: 60, maxHp: 60 });

    // Preview Shield Bash in Vanguard: base 7 * 1.5 = 10.5 -> 11, push 1 + 1 = 2 hexes
    const prev = previewAbility(combatState([g, e1]), 'g', 0, hex(0, 1));
    expect(prev.outcomes.e1.damage).toBe(Math.round(7 * 1.5));

    const bash = useAbility(combatState([g, e1]), 'g', 0, hex(0, 1));
    expect(bash.state.units.find((u) => u.id === 'e1')!.pos).toEqual(hex(0, -1)); // pushed 2 hexes
    // Push shield is halved in Vanguard: floor(3 / 2) = 1
    expect(bash.state.units.find((u) => u.id === 'g')!.shield).toBe(Math.floor(GUARDIAN_PUSH_SHIELD / 2));

    // Pull in Vanguard does NOT get +1 distance (Chain Hook pull 3 from dist 4 -> stops at dist 1)
    const hook = useAbility({ ...combatState([g, e2]), rng: 7 }, 'g', 3, hex(0, -2));
    expect(hook.events.some((ev) => ev.type === 'AVOID')).toBe(false);
    expect(hook.state.units.find((u) => u.id === 'e2')!.pos).toEqual(hex(0, 1));

    // Incoming enemy attack deals 1.5x damage while Guardian is in Vanguard
    const attacker = makeUnit('atk', 'thrall', hex(0, 1), { abilities: [{ id: 'e_claw', level: 1, cooldown: 0 }] });
    const gDef = makeUnit('gd', 'guardian', hex(0, 2), { stance: 'vanguard', hp: 40, maxHp: 40 });
    const clawPrev = previewAbility(combatState([attacker, gDef], { controlled: 'atk' }), 'atk', 0, hex(0, 2));
    // e_claw is 4 dmg * 1.5 = 6
    expect(clawPrev.outcomes.gd.damage).toBe(Math.round(4 * 1.5));
    const enemyTurn = endHeroTurn(combatState([gDef, attacker]));
    const dmgEv = enemyTurn.events.find((ev) => ev.type === 'DAMAGE' && ev.unitId === 'gd');
    expect(dmgEv && dmgEv.type === 'DAMAGE' && dmgEv.amount).toBe(Math.round(4 * 1.5));

    // Earthshaker gets +5 bonus in Vanguard (9 + 5 = 14, * 1.5 = 21) and shifts to Sentinel
    const es = useAbility(combatState([g, e1]), 'g', 2, hex(0, 1));
    expect(60 - es.state.units.find((u) => u.id === 'e1')!.hp).toBe(Math.round((9 + 5) * 1.5));
    expect(es.state.units.find((u) => u.id === 'g')!.stance).toBe('sentinel');
  });

  it('Juggernaut: Momentum, Reeling Hook, Avalanche, Crushing Impact, and Titanic Force synergize on pushes and pulls', () => {
    const g = withAbilities(
      makeUnit('g', 'guardian', hex(0, 2)),
      'g_reeling_hook',
      'g_seismic_pull',
      'g_momentum',
      'g_crushing_impact',
      'g_titanic_force',
    );
    const e1 = makeUnit('e1', 'thrall', hex(0, 0), { hp: 50, maxHp: 50, dormant: true });
    const e2 = makeUnit('e2', 'thrall', hex(1, -1), { hp: 50, maxHp: 50, dormant: true });

    const s0 = combatState([g, e1, e2]);
    const r1 = useAbility(s0, 'g', 0, hex(0, -1));
    expect(r1.ok).toBe(true);
    const g1 = r1.state.units.find((u) => u.id === 'g')!;
    expect(g1.pushesThisTurn).toBe(2);
    // 5 Reeling Hook + 4 Titanic Force + (2 + 4 Crushing Impact) bump = 15 damage
    expect(r1.state.units.find((u) => u.id === 'e1')!.hp).toBe(50 - 5 - 4 - (BUMP_DAMAGE + 4));
    expect(r1.state.units.find((u) => u.id === 'e2')!.hp).toBe(50 - 5 - 4 - (BUMP_DAMAGE + 4));

    // Now cast Avalanche (g_seismic_pull: base 7 + 4 per push + 4 Momentum per push = 23, plus +4 Titanic Force from push = 27)
    const e1Pos = r1.state.units.find((u) => u.id === 'e1')!.pos;
    // e1 moved to (0, -1), dist 3 from (0, 2); move g closer or check preview from range 2
    const rClose = combatState(
      r1.state.units.map((u) => (u.id === 'g' ? { ...u, pos: hex(0, 1) } : u)),
      { controlled: 'g' },
    );
    const prev = previewAbility(rClose, 'g', 1, e1Pos);
    expect(prev.outcomes.e1.damage).toBe(7 + 2 * 4 + 2 * 4 + 4);

    // Crushing Impact increases bump damage when slamming an enemy into a pillar
    const jugg = withAbilities(makeUnit('j', 'guardian', hex(0, 2)), 'g_shield_bash', 'g_crushing_impact');
    const foe = makeUnit('f', 'thrall', hex(0, 1), { hp: 40, maxHp: 40 });
    const slam = useAbility(combatState([jugg, foe], { terrain: [[hex(0, 0), 'pillar']] }), 'j', 0, hex(0, 1));
    // 7 bash + (BUMP_DAMAGE + 4) bump = 13
    expect(40 - slam.state.units.find((u) => u.id === 'f')!.hp).toBe(7 + BUMP_DAMAGE + 4);

    // pushesThisTurn resets on next turn
    const nextRound = endHeroTurn(r1.state);
    expect(nextRound.state.units.find((u) => u.id === 'g')!.pushesThisTurn).toBe(0);
  });

  it('Juggernaut legendaries: Colossus Slam and Tempest Smash shift stances and displace enemies', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 3)), 'g_colossus_slam', 'g_tempest_smash');
    const e1 = makeUnit('e1', 'thrall', hex(0, 1), { hp: 50, maxHp: 50, dormant: true });
    const e2 = makeUnit('e2', 'thrall', hex(1, 0), { hp: 50, maxHp: 50, dormant: true });

    const r1 = useAbility(combatState([g, e1, e2]), 'g', 0, hex(0, 1));
    expect(r1.ok).toBe(true);
    const g1 = r1.state.units.find((u) => u.id === 'g')!;
    expect(g1.pos).toEqual(hex(0, 2)); // dashed next to target
    expect(g1.stance).toBe('vanguard');
    const e1After = r1.state.units.find((u) => u.id === 'e1')!;
    expect(e1After.statuses.some((st) => st.id === 'stun')).toBe(true);
    expect(e1After.pos).toEqual(hex(0, -3)); // 3 + 1 vanguard push = 4 hexes from (0,1) -> (0,-3)

    // Tempest Smash pushes radius 2 and returns to Sentinel
    const gReset = { ...g1, ap: 2, abilities: g1.abilities.map((a) => ({ ...a, cooldown: 0 })) };
    const r2 = useAbility(combatState([gReset, e2]), 'g', 1, hex(0, 2));
    expect(r2.ok).toBe(true);
    expect(r2.state.units.find((u) => u.id === 'g')!.stance).toBe('sentinel');
    expect(r2.state.units.find((u) => u.id === 'e2')!.pos).not.toEqual(hex(1, 0));
  });

  it('Warden: Provoke, Living Bastion, Fortified, Shield Riposte, Undying Sentinel, and Stance Flow', () => {
    const g = withAbilities(
      makeUnit('g', 'guardian', hex(0, 1), { hp: 20, maxHp: 40, shield: 10 }),
      'g_provoke',
      'g_second_breath',
      'g_shield_riposte',
      'g_living_bastion',
      'g_fortified',
      'g_undying_sentinel',
    );
    const e = makeUnit('e', 'thrall', hex(0, 0), { hp: 50, maxHp: 50, dormant: true });

    // Provoke (1 AP) taunts enemy and Living Bastion grants +4 Shield
    const pRes = useAbility(combatState([g, e]), 'g', 0, hex(0, 0));
    expect(pRes.ok).toBe(true);
    const g1 = pRes.state.units.find((u) => u.id === 'g')!;
    expect(g1.ap).toBe(1);
    expect(g1.shield).toBe(10 + 5 + 4); // 10 start + 5 provoke + 4 wardenAura shieldOnTaunt
    expect(pRes.state.units.find((u) => u.id === 'e')!.statuses.some((st) => st.id === 'taunt')).toBe(true);

    // Shield Riposte deals 7 + 50% of 19 shield = 17 dmg (in Sentinel)
    const rip = useAbility(pRes.state, 'g', 2, hex(0, 0));
    expect(rip.ok).toBe(true);
    expect(50 - rip.state.units.find((u) => u.id === 'e')!.hp).toBe(7 + Math.round(19 * 0.5));

    // Second Breath enters Bastion, heals 6, and cleanses Bleed; Fortified + Undying Sentinel stack Armor + heal at turn end
    const h = makeUnit('h', 'cleric', hex(1, 2));
    const bleeding = { ...g, hp: 20, maxHp: 40, statuses: [{ id: 'bleed' as const, duration: 2, potency: 3 }] };
    const sb = useAbility(combatState([bleeding, e, h], { controlled: 'g' }), 'g', 1, hex(0, 1));
    const gBastion = sb.state.units.find((u) => u.id === 'g')!;
    expect(gBastion.stance).toBe('bastion');
    expect(gBastion.statuses.some((st) => st.id === 'bleed')).toBe(false);
    expect(gBastion.hp).toBe(26);
    // Armor = 1 (Bastion) + 1 (Fortified) + 2 (Undying Sentinel) = 4
    expect(effectiveArmor(gBastion)).toBe(4);

    const ended = endHeroTurn(sb.state);
    const gEnd = ended.state.units.find((u) => u.id === 'g')!;
    expect(gEnd.hp).toBe(26 + 4); // Undying Sentinel heals 4 at end of turn in Bastion
    expect(gEnd.shield).toBe(10 + BASTION_END_SHIELD);

    // Stance Flow grants Shield on shift and heals on leaving Bastion
    const flowG = withAbilities(makeUnit('gf', 'guardian', hex(0, 2), { hp: 25, maxHp: 40, stance: 'bastion' }), 'g_stance_flow', 'g_charge');
    const flowRes = useAbility(combatState([flowG, e]), 'gf', 1, hex(0, 0));
    const flowAfter = flowRes.state.units.find((u) => u.id === 'gf')!;
    expect(flowAfter.stance).toBe('vanguard');
    expect(flowAfter.hp).toBe(29); // +4 heal on leaving Bastion
    // +4 shield on shift (halved in Vanguard -> 2) + GUARDIAN_PUSH_SHIELD 3 (halved -> 1) = 3
    expect(flowAfter.shield).toBe(Math.floor(4 / 2) + Math.floor(GUARDIAN_PUSH_SHIELD / 2));
  });

  it('subclass draft bias prefers Juggernaut or Warden abilities when already in kit', () => {
    const [base] = createParty(['guardian'], { rng: 5 });
    const juggHero = {
      ...base,
      abilities: [
        ...base.abilities,
        { id: 'g_reeling_hook', level: 1, cooldown: 0 },
        { id: 'g_momentum', level: 1, cooldown: 0 },
        { id: 'g_reckless_swing', level: 1, cooldown: 0 },
      ],
    };
    const wardenHero = {
      ...base,
      abilities: [
        ...base.abilities,
        { id: 'g_provoke', level: 1, cooldown: 0 },
        { id: 'g_aegis_ward', level: 1, cooldown: 0 },
        { id: 'g_vigil', level: 1, cooldown: 0 },
      ],
    };
    let juggWhenJugg = 0;
    let juggWhenWarden = 0;
    let wardenWhenWarden = 0;
    let wardenWhenJugg = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const [jo] = generateDraftOffers([juggHero], { rng: seed });
      const [wo] = generateDraftOffers([wardenHero], { rng: seed });
      juggWhenJugg += jo.options.filter((id) => getAbility(id).subclass === 'juggernaut').length;
      wardenWhenJugg += jo.options.filter((id) => getAbility(id).subclass === 'warden').length;
      wardenWhenWarden += wo.options.filter((id) => getAbility(id).subclass === 'warden').length;
      juggWhenWarden += wo.options.filter((id) => getAbility(id).subclass === 'juggernaut').length;
    }
    expect(juggWhenJugg).toBeGreaterThan(juggWhenWarden);
    expect(wardenWhenWarden).toBeGreaterThan(wardenWhenJugg);
  });

  it('cannot undo a stance-shifting ability as a whiff, unless stance did not change and nothing was hit', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 2), { ap: 3, maxAp: 3 }), 'g_bulwark', 'g_ground_slam');
    const e = makeUnit('e', 'thrall', hex(0, -3), { dormant: true });
    // Bulwark shifts Sentinel -> Bastion: emits STANCE, so NOT a whiff
    const rShift = useAbility(combatState([g, e]), 'g', 0, hex(0, 2));
    expect(rShift.state.undo.length).toBe(0);
    expect(undoMove(rShift.state).ok).toBe(false);

    // Ground Slam in Sentinel hitting empty air: no STANCE event, no hits -> IS a whiff -> undoable!
    const rWhiff = useAbility(combatState([g, e]), 'g', 1, hex(0, 2));
    expect(rWhiff.ok).toBe(true);
    expect(rWhiff.state.undo.length).toBe(1);
    const undone = undoMove(rWhiff.state);
    expect(undone.ok).toBe(true);
    expect(undone.state.units.find((u) => u.id === 'g')!.ap).toBe(3);
  });

  it('new guardian items have valid slots, passive labels, and combat effects', () => {
    const itemIds = [
      'vanguard_greaves',
      'siegebreaker_helm',
      'sentinels_cloak',
      'ironroot_cloak',
      'pendulum_ring',
      'stonewall_visor',
      'craghammer',
      'shatterspike_shield',
      'momentum_band',
      'vigilant_blade',
      'oathkeeper_amulet',
      'battering_maul',
      'aegis_of_eternity',
      'stancebreaker_signet',
    ];
    for (const id of itemIds) {
      const def = getItem(id);
      expect(slotsFor(id).length).toBeGreaterThan(0);
      for (const p of def.passives ?? []) {
        expect(passiveLabel(p).length).toBeGreaterThan(5);
      }
    }

    // Ironroot Cloak starts Guardian in Bastion; Stonewall Visor adds +2 Armor in Bastion
    const [base] = createParty(['guardian'], { rng: 1 });
    const withBastionGear = {
      ...base,
      items: [
        { ...makeItem('ironroot_cloak', 'i1'), slot: 'cloak' as const },
        { ...makeItem('stonewall_visor', 'i2'), slot: 'head' as const },
      ],
    };
    const cBastion = createCombat([withBastionGear], 1, 1);
    const gStart = cBastion.units.find((u) => u.defId === 'guardian')!;
    expect(gStart.stance).toBe('bastion');
    // 1 (Bastion) + 1 (ironroot_cloak) + 1 (stonewall_visor) + 2 (bastionArmorBonus) = 5
    expect(effectiveArmor(gStart)).toBe(5);

    // Pendulum Ring + Stancebreaker Signet: +3 +4 = +7 Shield & +1 MP on stance shift (plus Bastion exit boost)
    const dancer = withAbilities(
      makeUnit('gd', 'guardian', hex(0, 2), {
        stance: 'bastion',
        passives: [...(getItem('pendulum_ring').passives ?? []), ...(getItem('stancebreaker_signet').passives ?? [])],
      }),
      'g_ground_slam',
    );
    const dummy = makeUnit('d', 'thrall', hex(0, -3), { dormant: true });
    const dRes = useAbility(combatState([dancer, dummy]), 'gd', 0, hex(0, 2));
    const gdAfter = dRes.state.units.find((u) => u.id === 'gd')!;
    expect(gdAfter.stance).toBe('sentinel');
    expect(gdAfter.shield).toBe(7);
    expect(gdAfter.mp).toBe(dancer.mp + 1);
    expect(gdAfter.bastionExitBoost).toBe(true);

    // Battering Maul (+1 push/pull distance & +4 bump), Shatterspike Shield (Vulnerable on push), Momentum Band (+1 dmg/push)
    const jugg = withAbilities(
      makeUnit('jg', 'guardian', hex(0, 3), {
        passives: [
          ...(getItem('battering_maul').passives ?? []),
          ...(getItem('shatterspike_shield').passives ?? []),
          ...(getItem('momentum_band').passives ?? []),
        ],
      }),
      'g_chain_hook',
      'g_shield_bash',
    );
    // Pull foe from (0, -1) to (0, 2) via Chain Hook (dist 4), applying Vulnerable and +1 pushesThisTurn
    const pullFoe = makeUnit('pf', 'thrall', hex(0, -1), { hp: 50, maxHp: 50, dormant: true });
    const pillarFoe = makeUnit('bf', 'thrall', hex(1, 2), { hp: 50, maxHp: 50, dormant: true });
    const hookRes = useAbility({ ...combatState([jugg, pullFoe, pillarFoe]), rng: 7 }, 'jg', 0, hex(0, -1));
    expect(hookRes.ok).toBe(true);
    const pulled = hookRes.state.units.find((u) => u.id === 'pf')!;
    expect(pulled.pos).toEqual(hex(0, 2));
    expect(pulled.statuses.some((st) => st.id === 'vulnerable')).toBe(true);

    // Shield Bash pillarFoe at (1, 2) toward pillar at (3, 0) (2 hexes away: needs Battering Maul +1 push to reach the pillar!):
    // Momentum Band adds +1 dmg (7 + 1 = 8), bump adds +4 (2 + 4 = 6), Vulnerable 1.5x -> 9
    const bashRes = useAbility(
      combatState(hookRes.state.units, { terrain: [[hex(3, 0), 'pillar']], controlled: 'jg' }),
      'jg',
      1,
      hex(1, 2),
    );
    const bashed = bashRes.state.units.find((u) => u.id === 'bf')!;
    expect(bashed.pos).toEqual(hex(2, 1));
    expect(50 - bashed.hp).toBe(8 + Math.round((BUMP_DAMAGE + 4) * 1.5));

    // Vigilant Blade (+1 Guard reaction & +3 Guard reaction damage) + Oathkeeper Amulet (+3 Shield on Taunt & +2 Heal) + Aegis of Eternity (50% Shield retained)
    const warden = withAbilities(
      makeUnit('wd', 'guardian', hex(0, 2), {
        hp: 20,
        maxHp: 40,
        shield: 10,
        passives: [
          ...(getItem('vigilant_blade').passives ?? []),
          ...(getItem('oathkeeper_amulet').passives ?? []),
          ...(getItem('aegis_of_eternity').passives ?? []),
        ],
      }),
      'g_shield_bash',
      'g_provoke',
      'g_second_breath',
    );
    const h2 = makeUnit('h2', 'cleric', hex(1, 3));
    const mover = makeUnit('mv', 'thrall', hex(0, -1), { hp: 40, maxHp: 40, abilities: [{ id: 'e_claw', level: 1, cooldown: 0 }] });

    // Provoke taunts mover -> +5 (Provoke) +3 (Oathkeeper) = +8 Shield; Second Breath heals 6 + 2 = 8 HP
    const pr = useAbility(combatState([warden, mover, h2], { controlled: 'wd' }), 'wd', 1, hex(0, -1));
    expect(pr.state.units.find((u) => u.id === 'wd')!.shield).toBe(10 + 5 + 3);
    const sb = useAbility(pr.state, 'wd', 2, hex(0, 2)); // enters Bastion, heals 8
    expect(sb.state.units.find((u) => u.id === 'wd')!.hp).toBe(28);

    // End in Sentinel with Vigilant Blade + Aegis of Eternity -> Sentinel (1) + Vigilant (1) + Aegis (1) = 3 Guard reactions
    const wSentinel = makeUnit('ws', 'guardian', hex(0, 2), {
      shield: 10,
      passives: [
        ...(getItem('vigilant_blade').passives ?? []),
        ...(getItem('aegis_of_eternity').passives ?? []),
      ],
    });
    const rGuard = endHeroTurn(combatState([wSentinel, h2, mover], { controlled: 'ws' }));
    expect(rGuard.state.units.find((u) => u.id === 'ws')!.statuses.find((st) => st.id === 'guard')?.potency).toBe(
      SENTINEL_END_GUARD + 2,
    );

    // End h2's turn -> mover steps into range of ws -> ws reacts with Shield Bash (7 + 3 Vigilant Blade = 10 dmg)!
    const rReact = endHeroTurn(rGuard.state);
    const reactDmg = rReact.events.find((ev) => ev.type === 'DAMAGE' && ev.unitId === 'mv');
    expect(reactDmg && reactDmg.type === 'DAMAGE' && reactDmg.amount).toBe(7 + 3);
    // Mover isn't pushed away, so it hits ws for 4 (10 -> 6 shield); on turn 2 start Aegis retains 50% of 6 = 3
    expect(rReact.state.units.find((u) => u.id === 'ws')!.shield).toBe(Math.floor((10 - 4) * 0.5));
  });

  it("Shield Bash shoves on Guard reactions only in Sentinel stance with Sentinel's Crest, while active casts still shove in any stance", () => {
    const crest = getItem('sentinels_crest');
    expect(BOSS_RELIC_POOL).toContain('sentinels_crest');
    expect(slotsFor('sentinels_crest')).toEqual(['head']);
    expect(passiveLabel(crest.passives![0], 'guardian')).toContain('Sentinel');

    // Without Sentinel's Crest, Guard reaction Shield Bash deals damage in Sentinel stance without pushing
    const moverNoCrest = makeUnit('mv', 'thrall', hex(0, -1), { hp: 40, maxHp: 40, abilities: [{ id: 'e_claw', level: 1, cooldown: 0 }] });
    const gNoCrest = makeUnit('g', 'guardian', hex(0, 2), { stance: 'sentinel' });
    const rNoCrest = endHeroTurn(guardHero(combatState([gNoCrest, moverNoCrest], { controlled: 'g' })).state);
    expect(rNoCrest.events.some((ev) => ev.type === 'REACTION' && ev.unitId === 'g')).toBe(true);
    expect(rNoCrest.events.some((ev) => ev.type === 'DAMAGE' && ev.unitId === 'mv')).toBe(true);
    expect(rNoCrest.events.some((ev) => ev.type === 'PUSH' && ev.unitId === 'mv')).toBe(false);

    // With Sentinel's Crest, Guard reaction Shield Bash pushes in Sentinel stance
    const moverSentinel = makeUnit('mv', 'thrall', hex(0, -1), { hp: 40, maxHp: 40, abilities: [{ id: 'e_claw', level: 1, cooldown: 0 }] });
    const gSentinel = makeUnit('g', 'guardian', hex(0, 2), { stance: 'sentinel', passives: [...(crest.passives ?? [])] });
    const rSentinel = endHeroTurn(guardHero(combatState([gSentinel, moverSentinel], { controlled: 'g' })).state);
    expect(rSentinel.events.some((ev) => ev.type === 'REACTION' && ev.unitId === 'g')).toBe(true);
    expect(rSentinel.events.some((ev) => ev.type === 'PUSH' && ev.unitId === 'mv')).toBe(true);

    // Sentinel's Crest still does not push on Guard reactions in Bastion stance
    const moverBastion = makeUnit('mv', 'thrall', hex(0, -1), { hp: 40, maxHp: 40, abilities: [{ id: 'e_claw', level: 1, cooldown: 0 }] });
    const gBastion = makeUnit('g', 'guardian', hex(0, 2), { stance: 'bastion', passives: [...(crest.passives ?? [])] });
    const rBastion = endHeroTurn(guardHero(combatState([gBastion, moverBastion], { controlled: 'g' })).state);
    expect(rBastion.events.some((ev) => ev.type === 'REACTION' && ev.unitId === 'g')).toBe(true);
    expect(rBastion.events.some((ev) => ev.type === 'DAMAGE' && ev.unitId === 'mv')).toBe(true);
    expect(rBastion.events.some((ev) => ev.type === 'PUSH' && ev.unitId === 'mv')).toBe(false);

    const moverActive = makeUnit('mv', 'thrall', hex(0, 1), { hp: 40, maxHp: 40 });
    const gActive = makeUnit('g', 'guardian', hex(0, 2), { stance: 'bastion' });
    const rActive = useAbility(combatState([gActive, moverActive], { controlled: 'g' }), 'g', 0, hex(0, 1));
    expect(rActive.events.some((ev) => ev.type === 'PUSH' && ev.unitId === 'mv')).toBe(true);
  });

  it('leaving Sentinel grants 1 free (0 AP) move and +2 MP this turn, enabling Bastion -> Sentinel -> Vanguard stance combos', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 2), { stance: 'bastion', ap: 2, mp: 3 }), 'g_shield_bash', 'g_ground_slam', 'g_charge');
    const e = makeUnit('e', 'thrall', hex(0, -3), { hp: 50, maxHp: 50, dormant: true });

    // Leave Bastion -> Sentinel (1 AP spent => 1 AP left, 3 MP, bastionExitBoost active)
    const r1 = useAbility(combatState([g, e], { controlled: 'g' }), 'g', 1, hex(0, 2));
    expect(r1.ok).toBe(true);
    const g1 = r1.state.units.find((u) => u.id === 'g')!;
    expect(g1.stance).toBe('sentinel');
    expect(g1.ap).toBe(1);
    expect(g1.mp).toBe(3);
    expect(g1.bastionExitBoost).toBe(true);

    // Start in Sentinel, shift to Bastion via Bulwark (1 AP -> 1 AP left, +1 freeMove, +2 MP)
    const gSen = withAbilities(makeUnit('gs', 'guardian', hex(0, 2), { stance: 'sentinel', ap: 2, mp: 3 }), 'g_shield_bash', 'g_bulwark');
    const rLeaveSen = useAbility(combatState([gSen, e], { controlled: 'gs' }), 'gs', 1, hex(0, 2));
    expect(rLeaveSen.ok).toBe(true);
    const gs1 = rLeaveSen.state.units.find((u) => u.id === 'gs')!;
    expect(gs1.stance).toBe('bastion');
    expect(gs1.ap).toBe(1);
    expect(gs1.freeMoves).toBe(1);
    expect(gs1.mp).toBe(3 + SENTINEL_EXIT_MP);

    // Move consumes the free move instead of AP and can use the bonus MP (4 hexes away), leaving 1 AP to still attack
    expect(heroMoveOptions(rLeaveSen.state, 'gs').destinations.has('0,-2')).toBe(true);
    const rMoved = moveUnit(rLeaveSen.state, 'gs', hex(0, -2));
    expect(rMoved.ok).toBe(true);
    const gs2 = rMoved.state.units.find((u) => u.id === 'gs')!;
    expect(gs2.ap).toBe(1);
    expect(gs2.freeMoves).toBe(0);

    // Undo restores freeMoves and bonus MP
    const rUndo = undoMove(rMoved.state);
    expect(rUndo.state.units.find((u) => u.id === 'gs')!.freeMoves).toBe(1);
    expect(rUndo.state.units.find((u) => u.id === 'gs')!.mp).toBe(3 + SENTINEL_EXIT_MP);

    // Unused free move clears when the turn ends
    const rEnd = endHeroTurn(rLeaveSen.state);
    expect(rEnd.state.units.find((u) => u.id === 'gs')!.freeMoves).toBe(0);
  });

  it('leaving Vanguard heals 6 HP and Taunts adjacent enemies for 1 turn', () => {
    const g = withAbilities(
      makeUnit('g', 'guardian', hex(0, 2), { stance: 'vanguard', hp: 20, maxHp: 40 }),
      'g_shield_bash',
      'g_bulwark',
    );
    const adj = makeUnit('adj', 'thrall', hex(0, 1), { hp: 30, maxHp: 30, dormant: true });
    const far = makeUnit('far', 'thrall', hex(0, -1), { hp: 30, maxHp: 30, dormant: true });

    const r = useAbility(combatState([g, adj, far], { controlled: 'g' }), 'g', 1, hex(0, 2));
    expect(r.ok).toBe(true);
    const gAfter = r.state.units.find((u) => u.id === 'g')!;
    const adjAfter = r.state.units.find((u) => u.id === 'adj')!;
    const farAfter = r.state.units.find((u) => u.id === 'far')!;
    expect(gAfter.stance).toBe('bastion');
    expect(gAfter.hp).toBe(20 + VANGUARD_EXIT_HEAL);
    expect(adjAfter.statuses.find((st) => st.id === 'taunt')).toMatchObject({ id: 'taunt', duration: 1, sourceId: 'g' });
    expect(farAfter.statuses.some((st) => st.id === 'taunt')).toBe(false);
  });

  it('allows Guardian to manually shift to any other stance once per turn for 1 AP while keeping Guard available', () => {
    const g = makeUnit('g', 'guardian', hex(0, 2), { ap: 2, mp: 3, hp: 25, maxHp: 42 });
    const h = makeUnit('h', 'cleric', hex(1, 2));
    const e = makeUnit('e', 'thrall', hex(0, 1), { hp: 30, maxHp: 30, dormant: true });

    // Move first so undo stack has an entry, then manually shift Sentinel -> Vanguard (1 AP).
    const moved = moveUnit(combatState([g, e, h], { controlled: 'g' }), 'g', hex(0, 3));
    expect(moved.state.undo.length).toBe(1);

    expect(shiftStanceIssue(moved.state, 'g', 'sentinel')).toBe('Already in this stance');
    expect(shiftStanceIssue(combatState([h, g, e], { controlled: 'h' }), 'h', 'vanguard')).toBe('Guardian only');

    const toVan = shiftStanceHero(moved.state, 'vanguard');
    expect(toVan.ok).toBe(true);
    const gVan = toVan.state.units.find((u) => u.id === 'g')!;
    expect(gVan.stance).toBe('vanguard');
    expect(gVan.ap).toBe(0); // 2 - 1 (move) - 1 (shift)
    expect(gVan.freeMoves).toBe(1); // leaving Sentinel granted +1 free move
    expect(gVan.mp).toBe(3 + SENTINEL_EXIT_MP); // leaving Sentinel granted +2 MP
    expect(gVan.stanceShiftUsed).toBe(true);
    expect(toVan.state.undo.length).toBe(0);
    expect(undoMove(toVan.state).ok).toBe(false);

    // Cannot shift again on the same turn even if AP is available.
    const refilled = {
      ...toVan.state,
      units: toVan.state.units.map((u) => (u.id === 'g' ? { ...u, ap: 2 } : u)),
    };
    expect(shiftStanceIssue(refilled, 'g', 'bastion')).toBe('Already shifted this turn');
    expect(shiftStanceHero(refilled, 'bastion').ok).toBe(false);

    // Turn 1: shift Sentinel -> Vanguard (1 AP left), then Guard with remaining 1 AP.
    const fresh = combatState([g, e, h], { controlled: 'g' });
    const shiftTurn1 = shiftStanceHero(fresh, 'vanguard');
    expect(shiftTurn1.ok).toBe(true);
    expect(shiftTurn1.state.units.find((u) => u.id === 'g')!.ap).toBe(1);
    const guarded = guardHero(shiftTurn1.state);
    expect(guarded.ok).toBe(true);
    expect(guarded.state.units.find((u) => u.id === 'g')!.statuses.some((st) => st.id === 'guard')).toBe(true);

    // Next turn resets stanceShiftUsed; shifting Vanguard -> Bastion heals VANGUARD_EXIT_HEAL,
    // and on the following turn shifting Bastion -> Sentinel activates bastionExitBoost.
    const gTurn2State = endHeroTurn(endHeroTurn(guarded.state).state).state;
    const gTurn2 = gTurn2State.units.find((u) => u.id === 'g')!;
    expect(gTurn2.stanceShiftUsed).toBe(false);

    const toBas = shiftStanceHero(gTurn2State, 'bastion');
    expect(toBas.ok).toBe(true);
    const gBas = toBas.state.units.find((u) => u.id === 'g')!;
    expect(gBas.stance).toBe('bastion');
    expect(gBas.hp).toBe(25 + VANGUARD_EXIT_HEAL);

    const gTurn3State = endHeroTurn(endHeroTurn(toBas.state).state).state;
    const gTurn3 = gTurn3State.units.find((u) => u.id === 'g')!;
    const toSen = shiftStanceHero(gTurn3State, 'sentinel');
    expect(toSen.ok).toBe(true);
    const gSen = toSen.state.units.find((u) => u.id === 'g')!;
    expect(gSen.stance).toBe('sentinel');
    expect(gSen.ap).toBe(gTurn3.ap - 1);
    expect(gSen.mp).toBe(gTurn3.mp);
    expect(gSen.bastionExitBoost).toBe(true);

    // 0 AP blocks manual shift.
    expect(shiftStanceIssue(combatState([{ ...g, ap: 0 }, e, h], { controlled: 'g' }), 'g', 'bastion')).toBe('No AP left');
  });

  it('Stalwart Strike lets the Guardian choose any other stance on cast, rejects current stance, and keeps Guard reactions neutral', () => {
    expect(describeAbility('g_stalwart_blow').effects.some((line) => line.includes('choice'))).toBe(true);
    expect(describeAbilityCard('g_stalwart_blow').effects).toContain('Shift to chosen stance.');

    const gSen = withAbilities(makeUnit('g', 'guardian', hex(0, 1), { stance: 'sentinel', hp: 20, maxHp: 42 }), 'g_stalwart_blow');
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 50, maxHp: 50, dormant: true });

    // Rejects choosing the stance already active.
    expect(canCast(gSen, 0, 0, 'sentinel')).toEqual({ ok: false, reason: 'Choose a different stance' });
    expect(useAbility(combatState([gSen, foe]), 'g', 0, hex(0, 0), 0, 'sentinel').ok).toBe(false);

    // Sentinel -> Vanguard: deals 7, heals 3, shifts to Vanguard (+1 free move, +2 MP).
    const toVan = useAbility(combatState([gSen, foe]), 'g', 0, hex(0, 0), 0, 'vanguard');
    expect(toVan.ok).toBe(true);
    const gVan = toVan.state.units.find((u) => u.id === 'g')!;
    expect(gVan.stance).toBe('vanguard');
    expect(gVan.hp).toBe(23);
    expect(gVan.freeMoves).toBe(1);
    expect(gVan.mp).toBe(3 + SENTINEL_EXIT_MP);
    expect(toVan.state.units.find((u) => u.id === 'e')!.hp).toBe(43);

    // Vanguard -> Bastion: deals 11 (7 * 1.5), heals 3 + 6 (Vanguard exit) = 9, shifts to Bastion and Taunts adjacent foe.
    const readyVan = combatState([{ ...gVan, ap: 2 }, toVan.state.units.find((u) => u.id === 'e')!], { controlled: 'g' });
    const prevBas = previewAbility(readyVan, 'g', 0, hex(0, 0), 0, 'bastion');
    expect(prevBas.outcomes.e.damage).toBe(Math.round(7 * 1.5));
    const toBas = useAbility(readyVan, 'g', 0, hex(0, 0), 0, 'bastion');
    expect(toBas.ok).toBe(true);
    const gBas = toBas.state.units.find((u) => u.id === 'g')!;
    expect(gBas.stance).toBe('bastion');
    expect(gBas.hp).toBe(23 + 3 + VANGUARD_EXIT_HEAL);
    expect(toBas.state.units.find((u) => u.id === 'e')!.statuses.some((st) => st.id === 'taunt')).toBe(true);

    // Bastion -> Sentinel: deals round(7 * 0.75) = 5, shifts to Sentinel (activates bastionExitBoost).
    const readyBas = combatState([{ ...gBas, ap: 2, mp: 3 }, foe], { controlled: 'g' });
    const toSen = useAbility(readyBas, 'g', 0, hex(0, 0), 0, 'sentinel');
    expect(toSen.ok).toBe(true);
    const gBack = toSen.state.units.find((u) => u.id === 'g')!;
    expect(gBack.stance).toBe('sentinel');
    expect(gBack.ap).toBe(2 - 1);
    expect(gBack.mp).toBe(3);
    expect(gBack.bastionExitBoost).toBe(true);

    // Guard reaction with Stalwart Strike deals damage and heals without unexpectedly changing stance.
    const mover = makeUnit('mv', 'thrall', hex(0, -1), { hp: 40, maxHp: 40, abilities: [{ id: 'e_claw', level: 1, cooldown: 0 }] });
    const gReact = withAbilities(makeUnit('gr', 'guardian', hex(0, 2), { stance: 'bastion', hp: 20, maxHp: 42 }), 'g_stalwart_blow');
    const rGuard = endHeroTurn(guardHero(combatState([gReact, mover], { controlled: 'gr' })).state);
    expect(rGuard.events.some((ev) => ev.type === 'REACTION' && ev.unitId === 'gr')).toBe(true);
    expect(rGuard.state.units.find((u) => u.id === 'gr')!.stance).toBe('bastion');
  });
});
