import { describe, expect, it } from 'vitest';
import { getAbility } from '../src/engine/data/abilities';
import { ACT2_BUMP_DAMAGE, ACT3_BUMP_DAMAGE, BACKPACK_SIZE, BUMP_DAMAGE, bumpDamageForRoom, FINAL_ROOM, PATH_CHOICES } from '../src/engine/data/constants';
import { ENEMIES, getEnemy } from '../src/engine/data/enemies';
import { getHeroClass } from '../src/engine/data/heroes';
import { REVIVE_ITEM, STARTING_ITEMS } from '../src/engine/data/items';
import { isBossRoom, roomScaling } from '../src/engine/data/rooms';
import { applyBoon, corruptItem, drinkSpring, equipItem, generateEncounter, generateRecruit } from '../src/engine/encounters';
import { blockChance, computeDamage, damageBase, hitChance, reactionAbilityIndex } from '../src/engine/formulas';
import { directionBetween, HEX_DIRECTIONS, hexDistance, ORIGIN } from '../src/engine/hex';
import { isDeployHex } from '../src/engine/state';
import { createCombat, endHeroTurn, guardHero, guardIssue, previewAbility, useAbility } from '../src/engine/combat';
import { applyDraftChoice, createParty, generateDraftOffers, generatePath } from '../src/engine/run';
import { heroStats, makeItem } from '../src/engine/stats';
import type { Effect } from '../src/engine/types';
import { combatState, hex, makeUnit, withAbilities } from './helpers';

const party = () => createParty(['guardian', 'archer', 'mage', 'rogue', 'cleric'], { rng: 3 });

describe('starting gear', () => {
  it('equips each class with its starting items and their stats', () => {
    const [guardian, archer, mage, rogue, cleric] = party();
    // Worn starting gear; the Ember of Return rides in the backpack.
    expect(guardian.items.map((i) => i.defId)).toEqual(STARTING_ITEMS.guardian.filter((id) => id !== REVIVE_ITEM));
    for (const h of [guardian, archer, mage, rogue, cleric]) {
      expect(h.backpack.filter((it) => it?.defId === REVIVE_ITEM)).toHaveLength(1);
    }
    expect(heroStats(guardian).strength).toBeGreaterThan(0);
    expect(heroStats(guardian).armor).toBeGreaterThan(0);
    expect(heroStats(archer).dexterity).toBeGreaterThan(0);
    expect(heroStats(mage).intellect).toBeGreaterThan(0);
    expect(rogue.items).toHaveLength(2);
    expect(heroStats(rogue).dexterity).toBe(2);
    expect(heroStats(rogue).dodge).toBe(20);
    expect(heroStats(guardian).dodge).toBe(0);
    expect(heroStats(cleric).intellect).toBeGreaterThan(0);
    expect(heroStats(cleric).armor).toBeGreaterThan(0);
  });

  it('mobility is the hero’s movement points in combat', () => {
    const p = party();
    const boosted = p.map((h, i) => (i === 0 ? applyBoon(h, { stat: 'mobility', amount: 1 }) : h));
    const combat = createCombat(boosted, 1, 5);
    const g = combat.units.find((u) => u.id === p[0].id)!;
    expect(g.maxMp).toBe(getHeroClass('guardian').mp + 1);
    expect(g.stats.strength).toBe(heroStats(p[0]).strength);
  });
});

describe('stat scaling', () => {
  const dmg: Extract<Effect, { type: 'damage' }> = { type: 'damage', amount: 10 };

  it('class abilities scale with their weapon stat', () => {
    expect(getAbility('g_shield_bash').scaling).toBe('strength');
    expect(getAbility('r_backstab').scaling).toBe('dexterity');
    expect(getAbility('a_quick_shot').scaling).toBe('dexterity');
    expect(getAbility('m_fireball').scaling).toBe('intellect');
    expect(getAbility('c_smite').scaling).toBe('intellect');
    expect(getAbility('e_claw').scaling).toBeUndefined();
  });

  it('each point of the matching stat adds +1 damage, other stats add nothing', () => {
    const g = makeUnit('g', 'guardian', hex(0, 0), { stats: { strength: 3, dexterity: 0, intellect: 0, armor: 0, dodge: 0 } });
    const e = makeUnit('e', 'ghoul', hex(1, 0));
    const s = combatState([g, e]);
    expect(damageBase(s, dmg, 1, g, e, getAbility('g_shield_bash'))).toBe(13);
    expect(damageBase(s, dmg, 1, g, e, getAbility('m_fireball'))).toBe(10);
  });

  it('each point of armor removes 1 damage from attacks (min 1), not from hazards', () => {
    const e = makeUnit('e', 'ghoul', hex(1, 0));
    const g = makeUnit('g', 'guardian', hex(0, 0), { stats: { strength: 0, dexterity: 0, intellect: 0, armor: 3, dodge: 0 } });
    expect(computeDamage(e, g, 10, 'attack')).toBe(7);
    expect(computeDamage(e, g, 2, 'attack')).toBe(1);
    expect(computeDamage(null, g, 10, 'hazard')).toBe(10);
  });
});

describe('path', () => {
  it('spans 30 floors with forced fights on Floor 1 and Boss Floors 10, 20, and 30', () => {
    expect(FINAL_ROOM).toBe(30);
    expect([10, 20, 30].every(isBossRoom)).toBe(true);
    expect(isBossRoom(7)).toBe(false);
    expect(isBossRoom(15)).toBe(false);
    const kinds = (doors: { kind: string }[]) => doors.map((d) => d.kind);
    expect(kinds(generatePath(1, { rng: 1 }))).toEqual(['combat']);
    expect(generatePath(1, { rng: 1 })[0].theme).toBe('standard');
    for (let r = 2; r <= FINAL_ROOM; r++) if (isBossRoom(r)) expect(kinds(generatePath(r, { rng: r }))).toEqual(['combat']);
    // Floors 11 and 21 stay normal 3-door forks.
    expect(generatePath(11, { rng: 5 })).toHaveLength(PATH_CHOICES);
    expect(generatePath(21, { rng: 5 })).toHaveLength(PATH_CHOICES);
  });

  it('guarantees both a campfire and a merchant on pre-boss floors (9, 19, 29)', () => {
    for (const floor of [9, 19, 29]) {
      for (let seed = 1; seed <= 20; seed++) {
        const doors = generatePath(floor, { rng: seed }).map((d) => d.kind);
        expect(doors).toHaveLength(PATH_CHOICES);
        expect(doors).toContain('campfire');
        expect(doors).toContain('merchant');
        expect(doors).toContain('combat');
      }
    }
  });

  it('other forks always offer both a fight and an encounter', () => {
    for (let seed = 1; seed < 40; seed++) {
      const doors = generatePath(3, { rng: seed }).map((d) => d.kind);
      expect(doors).toHaveLength(PATH_CHOICES);
      expect(doors).toContain('combat');
      expect(doors).toContain('encounter');
    }
  });

  it('uses zero per-floor stat scaling and steps collision damage across Acts I, II, and III', () => {
    for (let r = 1; r <= FINAL_ROOM; r++) {
      expect(roomScaling(r)).toEqual({ hp: 1, dmg: 1 });
    }
    expect(bumpDamageForRoom(1)).toBe(BUMP_DAMAGE);
    expect(bumpDamageForRoom(10)).toBe(BUMP_DAMAGE);
    expect(bumpDamageForRoom(11)).toBe(ACT2_BUMP_DAMAGE);
    expect(bumpDamageForRoom(20)).toBe(ACT2_BUMP_DAMAGE);
    expect(bumpDamageForRoom(21)).toBe(ACT3_BUMP_DAMAGE);
    expect(bumpDamageForRoom(30)).toBe(ACT3_BUMP_DAMAGE);

    // Act III push into a wall deals ACT3_BUMP_DAMAGE.
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const foe = makeUnit('e', 'ghoul', hex(0, 0), { hp: 40, maxHp: 40 });
    const s = { ...combatState([g, foe], { terrain: [[hex(0, -1), 'pillar']] }), room: 25, sureHits: true };
    const r = useAbility(s, 'g', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    expect(40 - r.state.units.find((u) => u.id === 'e')!.hp).toBe(7 + ACT3_BUMP_DAMAGE);
  });

  it('rolls pre-upgraded Level 2 draft options in Acts II and III and teaches them at Level 2', () => {
    const trio = createParty(['guardian', 'archer', 'mage'], { rng: 9 });
    let sawUpgraded = false;
    for (let seed = 1; seed <= 30; seed++) {
      const offers = generateDraftOffers(trio, { rng: seed * 97 }, { room: 24 });
      for (const o of offers) {
        for (const [id, lvl] of Object.entries(o.optionLevels ?? {})) {
          if (lvl === 2) {
            sawUpgraded = true;
            const hero = trio.find((h) => h.id === o.heroId)!;
            const learned = applyDraftChoice(hero, { kind: 'learn', abilityId: id, level: lvl });
            expect(learned.abilities.find((a) => a.id === id)?.level).toBe(2);
          }
        }
      }
    }
    expect(sawUpgraded).toBe(true);
  });
});

describe('encounters', () => {
  it('generates every kind over enough rolls', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed < 160; seed++) kinds.add(generateEncounter(party(), { rng: seed }).kind);
    expect([...kinds].sort()).toEqual(['altar', 'bloodShrine', 'shrine', 'spring', 'training', 'treasure']);
  });

  it('the spring heals the living but leaves the fallen dead', () => {
    const p = party().map((h, i) => (i === 0 ? { ...h, hp: 0, alive: false } : { ...h, hp: 1 }));
    const [fallen, ...rest] = drinkSpring(p, 0.5);
    expect(fallen.alive).toBe(false);
    expect(fallen.hp).toBe(0);
    for (const h of rest) {
      expect(h.hp).toBeGreaterThan(1);
      expect(h.hp).toBeLessThanOrEqual(h.maxHp);
    }
  });

  it('a reviving heal (campfire rest, merchant) brings the fallen back too', () => {
    const p = party().map((h, i) => (i === 0 ? { ...h, hp: 0, alive: false } : { ...h, hp: 1 }));
    for (const h of drinkSpring(p, 0.5, true)) {
      expect(h.alive).toBe(true);
      expect(h.hp).toBeGreaterThan(1);
      expect(h.hp).toBeLessThanOrEqual(h.maxHp);
    }
  });

  it('treasure is worn in a free slot that fits, else stowed in the backpack, else refused', () => {
    const [g] = party();
    const amulet = makeItem('heart_amulet', 'x1');
    const withAmulet = equipItem(g, amulet);
    expect(withAmulet.items).toHaveLength(g.items.length + 1);
    expect(withAmulet.items.find((it) => it.uid === 'x1')?.slot).toBe('neck');
    expect(withAmulet.maxHp).toBe(g.maxHp + 10);
    expect(withAmulet.hp).toBe(g.hp + 10);

    // The neck is taken: a second amulet goes into the backpack and gives nothing.
    const second = equipItem(withAmulet, makeItem('heart_amulet', 'x2'));
    expect(second.items).toHaveLength(withAmulet.items.length);
    expect(second.backpack.filter(Boolean)).toHaveLength(withAmulet.backpack.filter(Boolean).length + 1);
    expect(second.maxHp).toBe(withAmulet.maxHp);

    let full = second;
    for (let i = 0; i < BACKPACK_SIZE; i++) full = equipItem(full, makeItem('heart_amulet', `f${i}`));
    expect(full.backpack.every(Boolean)).toBe(true);
    const extra = makeItem('heart_amulet', 'extra');
    expect(equipItem(full, extra)).toBe(full);
  });

  it('shrine boons are permanent stat increases', () => {
    const [g] = party();
    const boosted = applyBoon(g, { stat: 'strength', amount: 4 });
    expect(heroStats(boosted).strength).toBe(heroStats(g).strength + 4);
  });

  it('corruption raises one stat and lowers another on the item', () => {
    const [g] = party();
    const sword = g.items.find((i) => i.defId === 'arming_sword')!;
    const c = { gain: { stat: 'strength' as const, amount: 5 }, loss: { stat: 'maxHp' as const, amount: -5 } };
    const after = corruptItem(g, sword.uid, c);
    const item = after.items.find((i) => i.uid === sword.uid)!;
    expect(item.corrupted).toBe(1);
    expect(item.stats.strength).toBe((sword.stats.strength ?? 0) + 5);
    expect(item.stats.maxHp).toBe(-5);
    expect(heroStats(after).strength).toBe(heroStats(g).strength + 5);
    expect(after.maxHp).toBe(g.maxHp - 5);
    expect(after.hp).toBeLessThanOrEqual(after.maxHp);
  });

  it('altar offers a corruption for every carried item', () => {
    for (let seed = 1; seed < 80; seed++) {
      const p = party();
      const enc = generateEncounter(p, { rng: seed });
      if (enc.kind !== 'altar') continue;
      for (const it of p.flatMap((h) => h.items)) {
        const c = enc.offers[it.uid];
        expect(c).toBeDefined();
        expect(c.gain.amount).toBeGreaterThan(0);
        expect(c.loss.amount).toBeLessThan(0);
        expect(c.gain.stat).not.toBe(c.loss.stat);
      }
      return;
    }
    throw new Error('no altar rolled');
  });
});

describe('hit chance', () => {
  const shieldGuard = () =>
    makeUnit('g', 'guardian', hex(0, 0), { facing: 0, block: { front: 40, frontLeft: 40, frontRight: 20 } });

  it('blocks by side: shield on the front and front-left, sword on the front-right, nothing behind', () => {
    const g = shieldGuard();
    // Directions run counter-clockwise: facing + 1 is front-left, facing − 1 front-right.
    expect(blockChance(g, HEX_DIRECTIONS[0])).toBeCloseTo(0.4);
    expect(blockChance(g, HEX_DIRECTIONS[1])).toBeCloseTo(0.4);
    expect(blockChance(g, HEX_DIRECTIONS[5])).toBeCloseTo(0.2);
    expect(blockChance(g, HEX_DIRECTIONS[3])).toBe(0);
    expect(blockChance(g, HEX_DIRECTIONS[2])).toBe(0);
    // Ranged attacks are judged by the side they come from.
    expect(blockChance(g, hex(3, 0))).toBeCloseTo(0.4);
  });

  it('projectiles hit 80% of the time; dodge and block stack on top', () => {
    const target = makeUnit('t', 'ghoul', hex(3, 0));
    expect(hitChance(getAbility('e_claw'), hex(2, 0), target).chance).toBe(1);
    expect(hitChance(getAbility('a_quick_shot'), hex(0, 0), target).chance).toBeCloseTo(0.8);
    const rogue = makeUnit('r', 'rogue', hex(3, 0), { stats: { strength: 0, dexterity: 0, intellect: 0, armor: 0, dodge: 20 } });
    expect(hitChance(getAbility('e_claw'), hex(2, 0), rogue).chance).toBeCloseTo(0.8);
    expect(hitChance(getAbility('e_bone_arrow'), hex(0, 0), rogue).chance).toBeCloseTo(0.64);
    const g = shieldGuard();
    expect(hitChance(getAbility('e_claw'), hex(1, 0), g).chance).toBeCloseTo(0.6);
    expect(hitChance(getAbility('e_claw'), hex(-1, 0), g).chance).toBe(1);
  });

  it('a dodged attack does nothing to its target, and previews show the odds', () => {
    let avoided = 0;
    let hit = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const g = makeUnit('g', 'guardian', hex(0, 0), { facing: 0 });
      const e = makeUnit('e', 'ghoul', hex(1, 0), { stats: { strength: 0, dexterity: 0, intellect: 0, armor: 0, dodge: 50 } });
      const s = { ...combatState([g, e]), rng: seed * 7919 };
      const idx = g.abilities.findIndex((a) => a.id === 'g_shield_bash');
      const r = useAbility(s, 'g', idx, hex(1, 0));
      expect(r.ok).toBe(true);
      const after = r.state.units.find((u) => u.id === 'e')!;
      if (r.events.some((ev) => ev.type === 'AVOID')) {
        avoided++;
        expect(after.hp).toBe(e.hp);
        expect(r.events.some((ev) => ev.type === 'DAMAGE' && ev.unitId === 'e')).toBe(false);
      } else {
        hit++;
        expect(after.hp).toBeLessThan(e.hp);
      }
      if (seed === 1) {
        const p = previewAbility(s, 'g', idx, hex(1, 0));
        expect(p.outcomes.e.damage).toBeGreaterThan(0);
        expect(p.outcomes.e.hitChance).toBeCloseTo(0.5);
      }
    }
    expect(avoided).toBeGreaterThan(5);
    expect(hit).toBeGreaterThan(5);
  });

  it('starting gear gives guardians and clerics a front block, and rogues dodge', () => {
    const c = createCombat(party(), 1, 11);
    const unit = (cls: string) => c.units.find((u) => u.defId === cls)!;
    expect(unit('guardian').block).toEqual({ front: 40, frontLeft: 40, frontRight: 20 });
    expect(unit('cleric').block).toEqual({ front: 20, frontLeft: 20, frontRight: 20 });
    expect(unit('rogue').stats.dodge).toBe(20);
    expect(unit('archer').block).toEqual({ front: 0, frontLeft: 0, frontRight: 0 });
    expect(unit('mage').stats.dodge).toBe(0);
  });
});

describe('guard', () => {
  it('saves leftover AP as reaction attacks against enemies that move into range', () => {
    const g = makeUnit('g', 'guardian', hex(0, 1), { facing: 2 });
    const e = makeUnit('e', 'ghoul', hex(0, -3), { facing: 5 });
    const s = combatState([g, e]);
    expect(guardIssue(s, 'g')).toBeNull();
    const g1 = guardHero(s);
    expect(g1.ok).toBe(true);
    expect(g1.state.units.find((u) => u.id === 'g')?.ap).toBe(1);
    expect(g1.state.units.find((u) => u.id === 'g')?.statuses.find((st) => st.id === 'guard')?.potency).toBe(1);
    const g2 = guardHero(g1.state);
    expect(g2.ok).toBe(true);
    expect(g2.state.units.find((u) => u.id === 'g')?.ap).toBe(0);
    expect(g2.state.units.find((u) => u.id === 'g')?.statuses.find((st) => st.id === 'guard')?.potency).toBe(2);
    const r = endHeroTurn(g2.state);
    expect(r.ok).toBe(true);
    const reaction = r.events.findIndex((ev) => ev.type === 'REACTION' && ev.unitId === 'g' && ev.targetId === 'e');
    expect(reaction).toBeGreaterThanOrEqual(0);
    // The reaction lands right after the ghoul steps next to the guardian.
    const steps = r.events.slice(0, reaction).filter((ev) => ev.type === 'MOVE_STEP' && ev.unitId === 'e');
    expect(steps.length).toBeGreaterThan(0);
    const last = steps[steps.length - 1];
    expect(last.type === 'MOVE_STEP' && hexDistance(last.to, g.pos)).toBe(1);
    expect(r.events.slice(reaction).some((ev) => ev.type === 'ABILITY' && ev.unitId === 'g' && ev.abilityId === 'g_shield_bash')).toBe(true);
  });

  it('needs AP and an attack to react with', () => {
    const g = makeUnit('g', 'guardian', hex(0, 1), { ap: 0 });
    const e = makeUnit('e', 'ghoul', hex(0, -3));
    expect(guardIssue(combatState([g, e]), 'g')).toBe('No AP left');
    expect(guardHero(combatState([g, e])).ok).toBe(false);
    const healer = withAbilities(makeUnit('c', 'cleric', hex(0, 1)), 'c_mend');
    expect(guardIssue(combatState([healer, e]), 'c')).toBe('No single-target attack');
  });

  it('reacts with ranged attacks too, at their range', () => {
    const a = makeUnit('a', 'archer', hex(0, 3), { facing: 2 });
    expect(reactionAbilityIndex(a)).toBe(a.abilities.findIndex((x) => x.id === 'a_quick_shot'));
    const m = makeUnit('m', 'mage', hex(0, 3));
    expect(m.abilities[reactionAbilityIndex(m)].id).toBe('m_entangle');
  });
});

describe('ambush', () => {
  it('deploys the party in the centre seven hexes with enemies all around', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const c = createCombat(party(), 3, seed, { ambush: true });
      expect(c.ambush).toBe(true);
      for (const h of c.units.filter((u) => u.team === 'hero')) expect(hexDistance(h.pos, ORIGIN)).toBeLessThanOrEqual(1);
      const enemies = c.units.filter((u) => u.team === 'enemy');
      expect(enemies.length).toBeGreaterThan(0);
      for (const e of enemies) expect(hexDistance(e.pos, ORIGIN)).toBeGreaterThanOrEqual(3);
      // Enemies come from more than one side.
      expect(new Set(enemies.map((e) => directionBetween(ORIGIN, e.pos))).size).toBeGreaterThan(1);
      expect(isDeployHex(c, ORIGIN)).toBe(true);
      expect(isDeployHex(c, hex(0, 3))).toBe(false);
    }
  });

  it('normal rooms keep the bottom-rows deployment', () => {
    const c = createCombat(party(), 3, 1);
    expect(c.ambush).toBeUndefined();
    expect(isDeployHex(c, ORIGIN)).toBe(false);
  });

  it('generateRecruit offers the unused classes with catch-up abilities and gear', () => {
    const trio = createParty(['guardian', 'archer', 'mage'], { rng: 7 });
    const enc = generateRecruit({ rng: 11 }, trio);
    expect(enc.kind).toBe('recruit');
    expect(enc.candidates.map((c) => c.classId).sort()).toEqual(['cleric', 'rogue']);
    for (const c of enc.candidates) {
      expect(c.id).toBe('hero-3');
      expect(c.hp).toBe(c.maxHp);
      expect(c.abilities.length).toBeGreaterThanOrEqual(4);
      expect(c.abilities.some((a) => a.level === 2)).toBe(true);
      expect(c.items.length + c.backpack.filter(Boolean).length).toBeGreaterThan(STARTING_ITEMS[c.classId].length);
    }
  });
});

describe('boss and elite balance', () => {
  it('gives all 9 Bosses and 3 Solo Elites 3 AP while keeping Act III Final Bosses at 1.5x HP', () => {
    const bosses = Object.values(ENEMIES).filter((e) => e.boss);
    expect(bosses).toHaveLength(9);
    for (const b of bosses) {
      expect(b.ap).toBe(3);
    }
    for (const soloId of ['ossuary_butcher', 'obsidian_sentinel', 'void_dreadnought']) {
      expect(getEnemy(soloId).ap).toBe(3);
    }
    // Spawned Boss units in combat receive 3 AP / 3 maxAp.
    const bossCombat = createCombat(party(), 30, 17);
    const spawnedBoss = bossCombat.units.find((u) => u.boss)!;
    expect(spawnedBoss.ap).toBe(3);
    expect(spawnedBoss.maxAp).toBe(3);

    // Act III Final Bosses stay scaled for 3-hero/4-hero endgame pressure.
    expect(getEnemy('lich').maxHp).toBe(490);
    expect(getEnemy('architect_of_ruin').maxHp).toBe(540);
    expect(getEnemy('abyssal_maw').maxHp).toBe(575);
  });

  it('caps Taunt at 1 turn with 1-turn cooldown immunity on Bosses & Elites, halves Weaken, and enforces Heavy 1-hex push resistance', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_provoke', 'g_shield_bash', 'g_battering_ram');
    const c = makeUnit('c', 'colossus', hex(0, 0), {
      hp: 245,
      maxHp: 245,
      boss: true,
      attributes: ['big', 'heavy'],
      abilities: [{ id: 'e_crush', level: 1, cooldown: 0 }],
    });
    const tg = { id: 'w1', unitId: 'c', abilityId: 'e_seismic_slam', target: hex(0, 3), hexes: [hex(0, 3)], from: hex(0, 0), breakHp: 80 };
    const baseState = { ...combatState([g, c]), sureHits: true, telegraphs: [tg] };

    // 1-hex push (g_shield_bash) does NOT displace Heavy Colossus or break its telegraph
    const bash = useAbility(baseState, 'g', 1, hex(0, 0));
    expect(bash.ok).toBe(true);
    expect(bash.state.units.find((u) => u.id === 'c')!.pos).toEqual(hex(0, 0));
    expect(bash.state.telegraphs).toHaveLength(1);

    // 2-hex push (g_battering_ram) DOES shove Heavy Colossus and interrupt its telegraph
    const ram = useAbility(baseState, 'g', 2, hex(0, 0));
    expect(ram.ok).toBe(true);
    expect(ram.state.units.find((u) => u.id === 'c')!.pos).not.toEqual(hex(0, 0));
    expect(ram.state.telegraphs).toHaveLength(0);

    // Taunt + Weaken on Colossus: Taunt lasts 1 turn; Weaken reduces attack by half (0.8x instead of 0.6x)
    const provoke = useAbility(combatState([g, c]), 'g', 0, hex(0, 0));
    expect(provoke.ok).toBe(true);
    const bossAfter = provoke.state.units.find((u) => u.id === 'c')!;
    expect(bossAfter.statuses.find((st) => st.id === 'taunt')?.duration).toBe(1);
    expect(computeDamage(bossAfter, g, 10, 'attack')).toBe(8);
    const afterBossTurn = endHeroTurn(provoke.state);
    const bossRound2 = afterBossTurn.state.units.find((u) => u.id === 'c')!;
    expect(bossRound2.statuses.some((st) => st.id === 'taunt')).toBe(false);
    expect(bossRound2.tauntImmuneTurns).toBe(1);

    // Cannot immediately re-Taunt during immunity turn (even if cooldown is cleared)
    const readyState = {
      ...afterBossTurn.state,
      units: afterBossTurn.state.units.map((u) =>
        u.id === 'g' ? { ...u, abilities: u.abilities.map((a) => ({ ...a, cooldown: 0 })) } : u,
      ),
    };
    const retry = useAbility(readyState, 'g', 0, bossRound2.pos);
    expect(retry.ok).toBe(true);
    expect(retry.state.units.find((u) => u.id === 'c')!.statuses.some((st) => st.id === 'taunt')).toBe(false);
  });

  it('converts Freeze into Chill on Bosses and Elites while resisting Root and Stun', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 0)), 'm_frost_nova', 'm_entangle');
    const boss = makeUnit('b', 'colossus', hex(1, 0));
    const elite = makeUnit('el', 'dread_centurion', hex(0, 1));
    const regular = makeUnit('z', 'zombie', hex(-1, 0), { hp: 30, maxHp: 30 });
    const s = { ...combatState([mage, boss, elite, regular]), sureHits: true };

    const nova = useAbility(s, 'm', 0, hex(0, 0));
    expect(nova.ok).toBe(true);
    const afterBoss = nova.state.units.find((u) => u.id === 'b')!;
    const afterElite = nova.state.units.find((u) => u.id === 'el')!;
    const afterRegular = nova.state.units.find((u) => u.id === 'z')!;
    expect(afterBoss.statuses.some((st) => st.id === 'freeze')).toBe(false);
    expect(afterBoss.statuses.some((st) => st.id === 'chill')).toBe(true);
    expect(afterElite.statuses.some((st) => st.id === 'freeze')).toBe(false);
    expect(afterElite.statuses.some((st) => st.id === 'chill')).toBe(true);
    expect(afterRegular.statuses.some((st) => st.id === 'freeze')).toBe(true);

    // Root is still resisted outright on Bosses/Elites.
    const rootRes = useAbility(s, 'm', 1, hex(1, 0));
    expect(rootRes.ok).toBe(true);
    expect(rootRes.state.units.find((u) => u.id === 'b')!.statuses.some((st) => st.id === 'root')).toBe(false);
  });
});
