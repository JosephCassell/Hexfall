import { describe, expect, it } from 'vitest';
import {
  createCombat,
  endHeroTurn,
  guardHero,
  manaSurgeHero,
  meditateHero,
  meditateIssue,
  moveUnit,
  setFacing,
  slipAwayHero,
  slipAwayIssue,
  startBattle,
  undoMove,
  useAbility,
} from '../src/engine/combat';
import {
  GUARDIAN_GUARD_SHIELD,
  GUARDIAN_PUSH_SHIELD,
  GUARDIAN_START_SHIELD,
  MAGE_BONUS_MAX_MANA,
  MAGE_MANA_TO_AP_COST,
  MALICE_CEILING,
  MAX_MALICE,
  MAX_MANA,
  MEDITATE_MANA_GAIN,
} from '../src/engine/data/constants';
import { BOSS_RELIC_POOL, getItem, RARE_POOL, TREASURE_POOL } from '../src/engine/data/items';
import { devApplyHero, devEditHero } from '../src/engine/dev';
import { dodgeOf } from '../src/engine/formulas';
import { hex } from '../src/engine/hex';
import { createParty } from '../src/engine/run';
import { facingToward, getUnit, hasStatus } from '../src/engine/state';
import { makeItem, passiveLabel } from '../src/engine/stats';
import type { CombatState } from '../src/engine/types';
import { combatState, makeUnit, withAbilities } from './helpers';

const unit = (s: CombatState, id: string) => {
  const u = getUnit(s, id);
  if (!u) throw new Error(`missing unit ${id}`);
  return u;
};

describe('innate class passives', () => {
  it('Archer: Prep is spent on Take Aim/Snap Shot or moving (0 AP, breaks Steady), and Undo restores Steady', () => {
    const a = withAbilities(makeUnit('a', 'archer', hex(0, 2)), 'a_take_aim', 'a_snap_shot', 'a_quick_shot');
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 30, maxHp: 30 });
    const s = combatState([a, foe]);

    const r1 = useAbility(s, 'a', 0, hex(0, 2));
    expect(r1.ok).toBe(true);
    expect(unit(r1.state, 'a').ap).toBe(2);
    expect(unit(r1.state, 'a').mana).toBe(0);
    expect(unit(r1.state, 'a').prep).toBe(0);

    // Second Prep skill in the same turn is blocked.
    const r2 = useAbility(r1.state, 'a', 1, hex(0, 0));
    expect(r2.ok).toBe(false);

    // Moving spends Prep (0 AP) and breaks Steady; Undo restores both.
    const moved = moveUnit(s, 'a', hex(0, 3));
    expect(moved.ok).toBe(true);
    expect(unit(moved.state, 'a').ap).toBe(2);
    expect(unit(moved.state, 'a').prep).toBe(0);
    expect(unit(moved.state, 'a').steady).toBe(false);

    const undone = undoMove(moved.state);
    expect(undone.ok).toBe(true);
    expect(unit(undone.state, 'a').prep).toBe(1);
    expect(unit(undone.state, 'a').steady).toBe(true);
  });

  it('Rogue: gains +1 Malice on hit, +2 on backstab, and does not inflict Vulnerable', () => {
    // Target faces +q (facing 0): hex(1, 0) is in front, hex(-1, 0) is directly behind.
    const rFront = withAbilities(makeUnit('r', 'rogue', hex(1, 0), { malice: 0 }), 'r_backstab');
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 40, maxHp: 40, facing: 0 });
    const frontHit = useAbility(combatState([rFront, foe]), 'r', 0, hex(0, 0));
    expect(frontHit.ok).toBe(true);
    expect(unit(frontHit.state, 'r').malice).toBe(1);

    const rBack = withAbilities(makeUnit('r', 'rogue', hex(-1, 0), { malice: 0 }), 'r_backstab');
    const backHit = useAbility(combatState([rBack, foe]), 'r', 0, hex(0, 0));
    expect(backHit.ok).toBe(true);
    const dmg = backHit.events.find((e) => e.type === 'DAMAGE');
    expect(dmg?.type === 'DAMAGE' && dmg.backstab).toBe(true);
    expect(unit(backHit.state, 'r').malice).toBe(2);
    expect(hasStatus(unit(backHit.state, 'e'), 'vulnerable')).toBe(false);
  });

  it('Rogue: Umbral Dusk Shroud grants dodge per Malice, and Eviscerate spends all Malice', () => {
    const r = withAbilities(
      makeUnit('r', 'rogue', hex(-1, 0), { malice: 0, maxMalice: 3, stats: { strength: 0, dexterity: 0, intellect: 0, armor: 0, dodge: 20 } }),
      'r_backstab',
      'r_eviscerate',
      'r_dusk_shroud',
    );
    expect(dodgeOf(r)).toBe(20);
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 50, maxHp: 50, facing: 0 });
    const back = useAbility(combatState([r, foe]), 'r', 0, hex(0, 0));
    expect(back.ok).toBe(true);
    expect(unit(back.state, 'r').malice).toBe(2);
    expect(dodgeOf(unit(back.state, 'r'))).toBe(30); // 20 base + 2 * 5% Dusk Shroud

    // Eviscerate spends all Malice (2) and deals 6 + 4 backstabBonus + 2*4 = 18 base, *1.5 backstab = 27, then backstab hit grants +2 Malice.
    const evis = useAbility(back.state, 'r', 1, hex(0, 0));
    expect(evis.ok).toBe(true);
    expect(unit(evis.state, 'r').malice).toBe(2);
    expect(dodgeOf(unit(evis.state, 'r'))).toBe(30);
    const dmg = evis.events.find((e) => e.type === 'DAMAGE');
    expect(dmg?.type === 'DAMAGE' ? dmg.amount : 0).toBe(27);
  });

  it('Rogue: starts combat with 0 Malice and does not gain Malice passively per turn; Void Conduit raises cap and start', () => {
    const party = createParty(['rogue'], { rng: 1 });
    const c = createCombat(party, 1, 1);
    const rogue = unit(c, party[0].id);
    expect(rogue.mana).toBe(0);
    expect(rogue.maxMana).toBe(0);
    expect(rogue.malice).toBe(0);
    expect(rogue.maxMalice).toBe(MAX_MALICE);

    const withConduit = [{ ...party[0], abilities: [...party[0].abilities, { id: 'r_void_conduit', level: 2, cooldown: 0 }] }];
    const c2 = createCombat(withConduit, 1, 1);
    expect(unit(c2, party[0].id).malice).toBe(2);
    expect(unit(c2, party[0].id).maxMalice).toBe(MAX_MALICE + 1);
  });

  it('Mage: starts with +1 max mana and can spend 4 Mana for +1 AP once per turn', () => {
    const party = createParty(['mage'], { rng: 1 });
    const c = createCombat(party, 1, 1);
    const m = unit(c, party[0].id);
    expect(m.maxMana).toBe(MAX_MANA + MAGE_BONUS_MAX_MANA);

    const ready = combatState([makeUnit('m', 'mage', hex(0, 2), { mana: 4, maxMana: 4, ap: 0 }), makeUnit('e', 'thrall', hex(0, -2))]);
    const surge = manaSurgeHero(ready);
    expect(surge.ok).toBe(true);
    expect(unit(surge.state, 'm').mana).toBe(4 - MAGE_MANA_TO_AP_COST);
    expect(unit(surge.state, 'm').ap).toBe(1);

    // Cannot surge twice in the same turn even if mana is refilled.
    const again = manaSurgeHero({
      ...surge.state,
      units: surge.state.units.map((u) => (u.id === 'm' ? { ...u, mana: 4 } : u)),
    });
    expect(again.ok).toBe(false);
  });

  it('Guardian: starts combat with Shield, gains Shield on Guard, and gains Shield on Push', () => {
    const party = createParty(['guardian'], { rng: 1 });
    const c = createCombat(party, 1, 1);
    expect(unit(c, party[0].id).shield).toBe(GUARDIAN_START_SHIELD);

    // Push grants Shield (with a second hero in the group so Guard doesn't immediately cycle back to Guardian's next turn).
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const ally = makeUnit('a', 'cleric', hex(1, 2));
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 30, maxHp: 30 });
    const pushed = useAbility(combatState([g, ally, foe]), 'g', 0, hex(0, 0));
    expect(pushed.ok).toBe(true);
    expect(unit(pushed.state, 'g').shield).toBe(GUARDIAN_PUSH_SHIELD);

    // Guard grants Shield.
    const guarded = guardHero(pushed.state);
    expect(guarded.ok).toBe(true);
    expect(unit(guarded.state, 'g').shield).toBe(GUARDIAN_PUSH_SHIELD + GUARDIAN_GUARD_SHIELD);
  });

  it('Cleric: uninfused Smite generates Zeal, Mend spends 1+ Zeal to heal, and Smite can infuse Zeal for +2 damage each', () => {
    const c = withAbilities(makeUnit('c', 'cleric', hex(0, 2), { zeal: 0 }), 'c_mend', 'c_smite');
    const ally = makeUnit('a', 'guardian', hex(1, 2), { hp: 20, maxHp: 42 });
    const foe = makeUnit('e', 'ghoul', hex(0, 0), { hp: 40, maxHp: 40 });
    const s = combatState([c, ally, foe]);

    // Uninfused Smite generates +1 Zeal.
    const smiteGain = useAbility({ ...s, sureHits: true }, 'c', 1, hex(0, 0), 0);
    expect(smiteGain.ok).toBe(true);
    expect(unit(smiteGain.state, 'c').zeal).toBe(1);

    // Mend spends 1 Zeal to heal 4 HP (20 -> 24).
    const healed = useAbility({ ...smiteGain.state, units: smiteGain.state.units.map((u) => (u.id === 'c' ? { ...u, ap: 2 } : u)) }, 'c', 0, hex(1, 2), 0);
    expect(healed.ok).toBe(true);
    expect(unit(healed.state, 'c').zeal).toBe(0);
    expect(unit(healed.state, 'a').hp).toBe(24);

    // Cast Smite infusing 1 Zeal -> 5 base + 2 = 7 damage, and spends 1 Zeal without refunding.
    const smite = useAbility(
      { ...healed.state, rng: 7, units: healed.state.units.map((u) => (u.id === 'c' ? { ...u, ap: 2, zeal: 1 } : u)) },
      'c',
      1,
      hex(0, 0),
      1,
    );
    expect(smite.ok).toBe(true);
    expect(unit(smite.state, 'c').zeal).toBe(0);
    const dmg = smite.events.find((e) => e.type === 'DAMAGE');
    expect(dmg?.type === 'DAMAGE' ? dmg.amount : 0).toBe(7);
  });
});

describe('Meditate', () => {
  it('cannot be used on turn 1, and on turn 2+ spends 2 AP for +1 Mana and ends turn', () => {
    const party = createParty(['mage', 'guardian'], { rng: 1 });
    const started = startBattle(createCombat(party, 1, 1));
    expect(started.ok).toBe(true);
    const heroId = started.state.group[0];
    expect(started.state.turn).toBe(1);
    expect(meditateIssue(started.state, heroId)).toBe('Cannot meditate on turn 1');

    // Simulate turn 2 with 2 AP and 0 Mana.
    const turn2 = {
      ...started.state,
      turn: 2,
      units: started.state.units.map((u) => (u.id === heroId ? { ...u, ap: 2, mana: 0 } : u)),
    };
    const med = meditateHero(turn2);
    expect(med.ok).toBe(true);
    expect(unit(med.state, heroId).ap).toBe(0);
    expect(unit(med.state, heroId).mana).toBe(MEDITATE_MANA_GAIN);
  });
});

describe('Rogue Malice items & passives', () => {
  it('Rogue Malice items sit in the expected pools and explicitly describe Malice without needing classId', () => {
    const rogueItemIds = [
      'bandits_ring',
      'nightsilk_jerkin',
      'obsidian_charm',
      'shadowstitch_gloves',
      'censer_of_night',
      'shroud_of_the_hollow',
      'duskmantle_cowl',
      'grim_talisman',
      'flurry_wristwraps',
      'heart_of_malice',
      'cloak_of_endless_dusk',
    ];
    for (const id of rogueItemIds) {
      const def = getItem(id);
      expect(def.passives?.length).toBeGreaterThan(0);
      for (const p of def.passives ?? []) {
        expect(passiveLabel(p).length).toBeGreaterThan(0);
        if (p.kind !== 'areaDamageBonus') expect(passiveLabel(p)).toContain('Malice');
      }
      if (def.boss) expect(BOSS_RELIC_POOL).toContain(id);
      else if (def.rare) expect(RARE_POOL).toContain(id);
      else expect(TREASURE_POOL).toContain(id);
    }
  });

  it('startMalice, maxMalice, and devApplyHero update Malice cap and starting pool', () => {
    const [base] = createParty(['rogue'], { rng: 1 });
    const equipped = {
      ...base,
      items: [...base.items, makeItem('heart_of_malice', 'r1'), makeItem('duskmantle_cowl', 'r2')],
    };
    const combat = createCombat([equipped], 1, 1);
    const r = unit(combat, equipped.id);
    expect(r.maxMalice).toBe(Math.min(MALICE_CEILING, MAX_MALICE + 2));
    expect(r.malice).toBe(1);

    // Mid-fight dev edit equipping Heart of Malice updates maxMalice cleanly.
    const plainCombat = createCombat([base], 1, 1);
    expect(unit(plainCombat, base.id).maxMalice).toBe(MAX_MALICE);
    const edited = devEditHero(base, { kind: 'equip', defId: 'heart_of_malice' }, 'dev-1');
    const applied = devApplyHero(plainCombat, edited);
    expect(unit(applied, base.id).maxMalice).toBe(MAX_MALICE + 1);
  });

  it('backstabMalice, maliceOnFreeCast, maliceOnKill, maliceOnMultiHit, maliceWhenMissed, shieldOnMaliceSpend & maliceSpendDamageBonus work', () => {
    // Backstab with Bandit's Ring (backstabMalice: 1) on a Malice spender (r_assassinate) refunds +1 Malice,
    // plus shadowstitch_gloves (+1 dmg/Malice spent) + grim_talisman (+3 Shield/Malice spent).
    const r = withAbilities(
      makeUnit('r', 'rogue', hex(-1, 0), {
        malice: 2,
        maxMalice: 4,
        passives: [
          { kind: 'backstabMalice', amount: 1 },
          { kind: 'maliceSpendDamageBonus', amount: 1 },
          { kind: 'shieldOnMaliceSpend', amount: 3 },
          { kind: 'maliceOnFreeCast', amount: 1 },
          { kind: 'maliceOnKill', amount: 1 },
        ],
      }),
      'r_assassinate',
      'r_shadowstep',
    );
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 50, maxHp: 50, facing: 0 });
    const ass = useAbility(combatState([r, foe]), 'r', 0, hex(0, 0));
    expect(ass.ok).toBe(true);
    // 10 base + 6 backstabBonus + 2*1 maliceSpendDamageBonus = 18, *1.5 backstab = 27
    const dmg = ass.events.find((e) => e.type === 'DAMAGE');
    expect(dmg?.type === 'DAMAGE' ? dmg.amount : 0).toBe(27);
    // Spent 2 Malice -> +6 Shield; backstab hit (+2) + backstabMalice (+1) -> 3 Malice left
    expect(unit(ass.state, 'r').shield).toBe(6);
    expect(unit(ass.state, 'r').malice).toBe(3);

    // 0 AP Shadowstep triggers Censer of Night (+1 Malice -> 4 Malice)
    const step = useAbility(ass.state, 'r', 1, hex(-1, 1));
    expect(step.ok).toBe(true);
    expect(unit(step.state, 'r').malice).toBe(4);

    // Killing blow triggers backstab (+2), innate kill (+1), and maliceOnKill (+1) = 4
    const killer = withAbilities(
      makeUnit('r', 'rogue', hex(-1, 0), {
        malice: 2,
        maxMalice: 4,
        passives: [{ kind: 'maliceOnKill', amount: 1 }],
      }),
      'r_assassinate',
    );
    const weakFoe = makeUnit('e', 'thrall', hex(0, 0), { hp: 1, maxHp: 10, facing: 0 });
    const kill = useAbility(combatState([killer, weakFoe]), 'r', 0, hex(0, 0));
    expect(kill.ok).toBe(true);
    expect(unit(kill.state, 'r').malice).toBe(4);

    // Multi-hit AoE triggers per-enemy hit Malice + Flurry Wristwraps (maliceOnMultiHit)
    const aoeRogue = withAbilities(
      makeUnit('r', 'rogue', hex(0, 0), {
        malice: 1,
        maxMalice: 4,
        passives: [{ kind: 'maliceOnMultiHit', minHits: 2, amount: 1 }],
      }),
      'r_fan_of_knives',
    );
    const f1 = makeUnit('e1', 'thrall', hex(1, 0), { hp: 20, maxHp: 20 });
    const f2 = makeUnit('e2', 'thrall', hex(-1, 0), { hp: 20, maxHp: 20 });
    const fan = useAbility(combatState([aoeRogue, f1, f2]), 'r', 0, hex(0, 0));
    expect(fan.ok).toBe(true);
    // Spent 1 Malice -> 0, then hit 2 foes (+2) + maliceOnMultiHit (+1) = 3
    expect(unit(fan.state, 'r').malice).toBe(3);

    // Dodging an enemy attack triggers Duskmantle Cowl / Cloak of Endless Dusk (maliceWhenMissed)
    const dodger = makeUnit('r', 'rogue', hex(0, 1), {
      hp: 5,
      maxHp: 30,
      malice: 0,
      maxMalice: 4,
      statuses: [{ id: 'elusive', duration: 2, potency: 1 }],
      passives: [{ kind: 'maliceWhenMissed', amount: 1 }],
    });
    const attacker = withAbilities(makeUnit('e', 'thrall', hex(0, 0), { facing: facingToward(hex(0, 0), hex(0, 1), 0) }), 'e_claw');
    const dodged = endHeroTurn(combatState([dodger, attacker]));
    expect(dodged.ok).toBe(true);
    expect(dodged.events.some((ev) => ev.type === 'AVOID' && ev.reason === 'dodge')).toBe(true);
    expect(unit(dodged.state, 'r').malice).toBe(1);
  });

  it('Rogue: Twin Fangs grants +2 Malice (1 per hit) and Umbral Pulse / Fan of Knives grant +1 Malice per enemy hit', () => {
    const r = withAbilities(makeUnit('r', 'rogue', hex(1, 0), { malice: 0, maxMalice: 5 }), 'r_twin_fangs');
    const foe = makeUnit('e', 'thrall', hex(0, 0), { hp: 50, maxHp: 50, facing: 0 });
    const twin = useAbility(combatState([r, foe]), 'r', 0, hex(0, 0));
    expect(twin.ok).toBe(true);
    expect(unit(twin.state, 'r').malice).toBe(2);

    const aoe = withAbilities(makeUnit('r', 'rogue', hex(0, 0), { malice: 1, maxMalice: 5 }), 'r_umbral_pulse', 'r_fan_of_knives');
    const f1 = makeUnit('e1', 'thrall', hex(1, 0), { hp: 30, maxHp: 30, facing: 3 });
    const f2 = makeUnit('e2', 'thrall', hex(-1, 0), { hp: 30, maxHp: 30, facing: 0 });
    const pulse = useAbility(combatState([aoe, f1, f2]), 'r', 0, hex(0, 0));
    expect(pulse.ok).toBe(true);
    expect(unit(pulse.state, 'r').malice).toBe(3); // 1 + 2 front hits

    const fan = useAbility(pulse.state, 'r', 1, hex(0, 0));
    expect(fan.ok).toBe(true);
    expect(unit(fan.state, 'r').malice).toBe(4); // 3 - 1 cost + 2 front hits
  });

  it('Rogue: Malice scales damage by target missing HP, grants +1 on kill, decays if unengaged, and Slip Away resets Shadowstep', () => {
    // 1) Missing HP execute scaling: 2 Malice * 20% * 50% missing HP = +20% damage (5 * 1.2 = 6)
    const r = withAbilities(
      makeUnit('r', 'rogue', hex(1, 0), { malice: 2, maxMalice: 3, stats: { strength: 0, dexterity: 0, intellect: 0, armor: 0, dodge: 0 } }),
      'r_backstab',
      'r_shadowstep',
    );
    const wounded = makeUnit('e', 'thrall', hex(0, 0), { hp: 25, maxHp: 50, facing: 0 });
    const execHit = useAbility(combatState([r, wounded]), 'r', 0, hex(0, 0));
    const execDmg = execHit.events.find((e) => e.type === 'DAMAGE');
    expect(execDmg?.type === 'DAMAGE' ? execDmg.amount : 0).toBe(6);

    // 2) Killing an enemy grants +1 Malice (+2 backstab hit + 1 kill = +3 total)
    const killer = withAbilities(makeUnit('r', 'rogue', hex(1, 0), { malice: 0, maxMalice: 3 }), 'r_backstab');
    const weak = makeUnit('e', 'thrall', hex(0, 0), { hp: 2, maxHp: 20, facing: 3 });
    const kill = useAbility(combatState([killer, weak]), 'r', 0, hex(0, 0));
    expect(unit(kill.state, 'r').malice).toBe(3);

    // 3) Slip Away spends 2 Malice (0 AP) to reset Shadowstep's cooldown
    const step = useAbility(
      combatState([withAbilities(makeUnit('r', 'rogue', hex(0, 0), { malice: 2, maxMalice: 3 }), 'r_backstab', 'r_shadowstep'), makeUnit('e', 'thrall', hex(3, 0))]),
      'r',
      1,
      hex(1, 0),
    );
    expect(step.state.units[0].abilities[1].cooldown).toBeGreaterThan(0);
    expect(unit(step.state, 'r').canTurn).toBe(true);
    const turned = setFacing(step.state, 'r', 3);
    expect(turned.ok).toBe(true);
    expect(unit(turned.state, 'r').facing).toBe(3);
    const slipped = slipAwayHero(step.state);
    expect(slipped.ok).toBe(true);
    expect(unit(slipped.state, 'r').malice).toBe(0);
    expect(unit(slipped.state, 'r').abilities[1].cooldown).toBe(0);
    expect(slipAwayIssue(slipped.state, 'r')).toBe('Already used this turn');

    // 4) Decay: ending turn without attacking or being attacked loses 1 Malice on next turn start;
    //    attacking an enemy (even if dodged) counts as engaged and preserves Malice.
    const idleRogue = makeUnit('r', 'rogue', hex(0, 0), { malice: 2, maxMalice: 3, maliceTurnStarted: true, maliceEngaged: false });
    const farEnemy = makeUnit('e', 'thrall', hex(3, 0), { hp: 20, maxHp: 20, mp: 1, maxMp: 1 });
    const afterIdle = endHeroTurn(combatState([idleRogue, farEnemy]));
    expect(unit(afterIdle.state, 'r').malice).toBe(1);

    const engagedRogue = withAbilities(
      makeUnit('r', 'rogue', hex(0, 1), { malice: 2, maxMalice: 3, maliceTurnStarted: true, maliceEngaged: false }),
      'r_backstab',
    );
    const elusiveEnemy = makeUnit('e', 'thrall', hex(0, 0), {
      hp: 20,
      maxHp: 20,
      mp: 1,
      maxMp: 1,
      statuses: [{ id: 'elusive', duration: 2, potency: 1 }],
    });
    const whiffed = useAbility(combatState([engagedRogue, elusiveEnemy]), 'r', 0, hex(0, 0));
    expect(whiffed.events.some((ev) => ev.type === 'AVOID' && ev.reason === 'dodge')).toBe(true);
    expect(unit(whiffed.state, 'r').maliceEngaged).toBe(true);
    const afterWhiff = endHeroTurn(whiffed.state);
    expect(unit(afterWhiff.state, 'r').malice).toBe(2);
  });
});
