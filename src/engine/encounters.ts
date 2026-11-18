/**
 * Non-combat rooms on the path: healing springs, treasure, stat shrines, corrupting altars, blood shrines,
 * training grounds and campfires.
 * Every roll happens when the encounter is generated, so the player sees exactly what's on offer.
 */

import { getAbility, UNIVERSAL_POOL } from './data/abilities';
import {
  BLOOD_PACT_PCT,
  CAMPFIRE_REST_PCT,
  CAMPFIRE_SHARPEN,
  MAX_ABILITY_LEVEL,
  MAX_ITEMS,
  SPRING_HEAL_PCT,
  TRAINING_TAX_PCT,
} from './data/constants';
import { getHeroClass } from './data/heroes';
import { BOSS_RELIC_POOL, getItem, RARE_POOL, STAT_INFO, STAT_ORDER, STAT_STEP, TREASURE_POOL } from './data/items';
import { getStatus } from './data/statuses';
import { pick, random, randInt, shuffle, type RngHolder } from './rng';
import { addMods, formatMod, makeItem, refreshHero } from './stats';
import type {
  BloodPact,
  Boon,
  Corruption,
  Encounter,
  HeroRunState,
  ItemInstance,
  PactCost,
  StatId,
  StatMods,
  StatusApplication,
  TrainingCost,
} from './types';

export type EncounterKind = Encounter['kind'];

export const ENCOUNTER_INFO: Record<EncounterKind, { title: string; text: string }> = {
  spring: {
    title: 'Healing Spring',
    text: 'Clear water wells up between the flagstones. It tastes of moss and starlight.',
  },
  treasure: {
    title: 'Forgotten Cache',
    text: 'A strongbox, its lock long rusted through. Something inside still gleams.',
  },
  shrine: {
    title: 'Shrine of Trials',
    text: 'A weathered idol offers a single gift to whoever kneels before it.',
  },
  altar: {
    title: 'Corrupted Altar',
    text: 'Black stone, warm to the touch. It will empower any item laid upon it — at a price.',
  },
  bloodShrine: {
    title: 'Blood Shrine',
    text: 'A basin of dark stone, stained to the brim. It gives generously — to those who give first.',
  },
  training: {
    title: 'Training Grounds',
    text: 'Battered dummies and a weapon rack. One hero can drill here — but drilling has a cost.',
  },
  campfire: {
    title: 'Campfire',
    text: 'Embers still glow in a ring of stones. There is time for one thing before you press on.',
  },
};

const ENCOUNTER_KINDS: EncounterKind[] = ['spring', 'treasure', 'shrine', 'altar', 'bloodShrine', 'training', 'campfire'];
/** Debuffs a curse-pact inflicts on the next fight. */
const PACT_CURSE: StatusApplication[] = [
  { status: 'weaken', duration: 2 },
  { status: 'vulnerable', duration: 2 },
];
const PACT_UPGRADES = 2;
const TREASURE_CHOICES = 2;
const SHRINE_BOONS = 3;

function newUid(rng: RngHolder): string {
  return `item-${Math.floor(random(rng) * 2 ** 31).toString(36)}`;
}

function boonAmount(stat: StatId, rng: RngHolder, scale = 1): number {
  const step = STAT_STEP[stat];
  if (step <= 1) return Math.max(1, Math.round(scale));
  // Percentages (dodge) come in steps of 5.
  if (step >= 10) return Math.max(5, 5 * Math.round((step * scale) / 5) + 5 * randInt(rng, -1, 1));
  return Math.max(1, Math.round(step * scale) + randInt(rng, -1, 1));
}

function rollCorruption(item: ItemInstance, rng: RngHolder): Corruption {
  // Usually deepen what the item already does; sometimes twist it toward something new.
  const own = STAT_ORDER.filter((k) => (item.stats[k] ?? 0) > 0);
  const gainStat = own.length > 0 && random(rng) < 0.6 ? pick(rng, own) : pick(rng, STAT_ORDER);
  const lossStat = pick(
    rng,
    STAT_ORDER.filter((k) => k !== gainStat),
  );
  return {
    gain: { stat: gainStat, amount: boonAmount(gainStat, rng, 1.3) },
    loss: { stat: lossStat, amount: -boonAmount(lossStat, rng, 1) },
  };
}

/** A rare technique `hero` could learn: their class's rare pool or a universal rare, not already known. */
export function rareFor(hero: HeroRunState, rng: RngHolder): string | null {
  const owned = new Set(hero.abilities.map((a) => a.id));
  const pool = [...getHeroClass(hero.classId).pool, ...UNIVERSAL_POOL].filter((id) => !owned.has(id) && getAbility(id).rarity === 'rare');
  return pool.length > 0 ? pick(rng, pool) : null;
}

export function generateEncounter(party: HeroRunState[], rng: RngHolder, exclude: EncounterKind[] = []): Encounter {
  const items = party.flatMap((h) => h.items);
  const kinds = ENCOUNTER_KINDS.filter((k) => (k !== 'altar' || items.length > 0) && !exclude.includes(k));
  const kind = pick(rng, kinds);
  switch (kind) {
    case 'bloodShrine': {
      const costs: PactCost[] = shuffle(rng, [
        { kind: 'blood', pct: BLOOD_PACT_PCT },
        { kind: 'curse', statuses: PACT_CURSE },
      ]);
      const pacts: BloodPact[] = [
        { cost: costs[0], reward: { kind: 'item', item: makeItem(pick(rng, RARE_POOL), newUid(rng)) } },
        { cost: costs[1], reward: { kind: 'upgrades', count: PACT_UPGRADES } },
      ];
      return { kind, pacts };
    }
    case 'training': {
      const rares: Record<string, string> = {};
      for (const h of party) {
        const r = rareFor(h, rng);
        if (r) rares[h.id] = r;
      }
      return { kind, rares, taxPct: TRAINING_TAX_PCT };
    }
    case 'campfire':
      return { kind, restPct: CAMPFIRE_REST_PCT, sharpen: CAMPFIRE_SHARPEN };
    case 'spring':
      return { kind, healPct: SPRING_HEAL_PCT };
    case 'treasure':
      return { kind, items: shuffle(rng, TREASURE_POOL).slice(0, TREASURE_CHOICES).map((id) => makeItem(id, newUid(rng))) };
    case 'shrine': {
      const stats = shuffle(rng, STAT_ORDER).slice(0, SHRINE_BOONS);
      return { kind, boons: stats.map((stat) => ({ stat, amount: boonAmount(stat, rng) })) };
    }
    case 'altar': {
      const offers: Record<string, Corruption> = {};
      for (const item of items) offers[item.uid] = rollCorruption(item, rng);
      return { kind, offers };
    }
  }
}

/** Spoils of an elite room or a broken phylactery: a rare relic and a regular find to choose from. */
export function bonusTreasure(rng: RngHolder): Encounter {
  const items = [makeItem(pick(rng, RARE_POOL), newUid(rng)), makeItem(pick(rng, TREASURE_POOL), newUid(rng))];
  return { kind: 'treasure', items, bonus: true };
}

export const BOSS_RELIC_CHOICES = 3;

/** A boss's hoard: pick one of three boss relics. */
export function bossRelics(rng: RngHolder): Encounter {
  const items = shuffle(rng, BOSS_RELIC_POOL).slice(0, BOSS_RELIC_CHOICES).map((id) => makeItem(id, newUid(rng)));
  return { kind: 'treasure', items, bonus: true, boss: true };
}

/** Heal every hero by a share of max HP; anyone down is brought back. */
export function drinkSpring(party: HeroRunState[], healPct: number): HeroRunState[] {
  return party.map((h) => {
    const heal = Math.ceil(h.maxHp * healPct);
    return { ...h, alive: true, hp: Math.min(h.maxHp, (h.alive ? h.hp : 0) + heal) };
  });
}

export function canEquip(hero: HeroRunState): boolean {
  return hero.items.length < MAX_ITEMS;
}

/** Give a hero an item; with a full pack, `replaceIndex` says which item is dropped for it. */
export function equipItem(hero: HeroRunState, item: ItemInstance, replaceIndex?: number): HeroRunState {
  if (canEquip(hero)) return refreshHero({ ...hero, items: [...hero.items, item] });
  if (replaceIndex === undefined || !hero.items[replaceIndex]) return hero;
  return refreshHero({ ...hero, items: hero.items.map((it, i) => (i === replaceIndex ? item : it)) });
}

export function applyBoon(hero: HeroRunState, boon: Boon): HeroRunState {
  return refreshHero({ ...hero, baseStats: addMods(hero.baseStats, { [boon.stat]: boon.amount }) });
}

export function corruptItem(hero: HeroRunState, uid: string, c: Corruption): HeroRunState {
  const items = hero.items.map((it) => {
    if (it.uid !== uid) return it;
    const stats: StatMods = { ...it.stats };
    for (const b of [c.gain, c.loss]) {
      const next = (stats[b.stat] ?? 0) + b.amount;
      if (next === 0) delete stats[b.stat];
      else stats[b.stat] = next;
    }
    return { ...it, stats, corrupted: it.corrupted + 1 };
  });
  return refreshHero({ ...hero, items });
}

export function itemName(item: ItemInstance): string {
  const base = getItem(item.defId).name;
  return item.corrupted > 0 ? `Corrupted ${base}` : base;
}

export function boonLabel(b: Boon): string {
  return `${formatMod(b.amount)}${STAT_INFO[b.stat].suffix ?? ''} ${STAT_INFO[b.stat].name}`;
}

/** "+5 Strength, −1 Mobility" */
export function modsLabel(mods: StatMods): string {
  return STAT_ORDER.filter((k) => mods[k])
    .map((k) => boonLabel({ stat: k, amount: mods[k] ?? 0 }))
    .join(', ');
}

// ------------------------------------------------------------------ blood shrine

export function pactCostLabel(cost: PactCost): string {
  if (cost.kind === 'blood') return `Lose ${Math.round(cost.pct * 100)}% of max HP now`;
  return `Start the next fight ${cost.statuses.map((st) => `${getStatus(st.status).name} (${st.duration})`).join(' and ')}`;
}

/** Pay a pact's price. Blood never kills: the hero keeps at least 1 HP. */
export function payPactCost(hero: HeroRunState, cost: PactCost): HeroRunState {
  if (cost.kind === 'blood') return { ...hero, hp: Math.max(1, hero.hp - Math.ceil(hero.maxHp * cost.pct)) };
  return { ...hero, curse: [...(hero.curse ?? []), ...cost.statuses] };
}

/** Levels an ability can still gain. */
export function upgradeRoom(hero: HeroRunState): number {
  return hero.abilities.reduce((n, a) => n + Math.max(0, MAX_ABILITY_LEVEL - a.level), 0);
}

/** Apply one upgrade per entry in `indices` (the same ability may appear twice). */
export function upgradeAbilities(hero: HeroRunState, indices: number[]): HeroRunState {
  const abilities = hero.abilities.map((a) => ({ ...a }));
  for (const i of indices) {
    const a = abilities[i];
    if (a && a.level < MAX_ABILITY_LEVEL) a.level += 1;
  }
  return { ...hero, abilities };
}

/** Make a blood pact: pay the cost, then take the relic (dropping `replaceIndex` if the pack is full) or the upgrades. */
export function makePact(hero: HeroRunState, pact: BloodPact, choice: { upgrades?: number[]; replaceIndex?: number }): HeroRunState | null {
  if (pact.reward.kind === 'item') {
    const paid = payPactCost(hero, pact.cost);
    const equipped = equipItem(paid, pact.reward.item, choice.replaceIndex);
    return equipped === paid ? null : equipped;
  }
  const ups = choice.upgrades ?? [];
  if (ups.length === 0 || ups.length > pact.reward.count) return null;
  return upgradeAbilities(payPactCost(hero, pact.cost), ups);
}

// ------------------------------------------------------------------ training grounds

export type TrainingChoice = { kind: 'upgrade'; index: number } | { kind: 'swap'; index: number };

export function trainingCostLabel(cost: TrainingCost, taxPct: number): string {
  return cost === 'tax' ? `Lose ${Math.round(taxPct * 100)}% of max HP` : 'No healing after the next fight';
}

/** Starter techniques can be swapped for a rare one. */
export function isStarterAbility(id: string): boolean {
  return getAbility(id).rarity === 'starter';
}

export function train(hero: HeroRunState, choice: TrainingChoice, rareId: string | undefined, cost: TrainingCost, taxPct: number): HeroRunState | null {
  let next: HeroRunState;
  if (choice.kind === 'upgrade') {
    const a = hero.abilities[choice.index];
    if (!a || a.level >= MAX_ABILITY_LEVEL) return null;
    next = upgradeAbilities(hero, [choice.index]);
  } else {
    const a = hero.abilities[choice.index];
    if (!a || !rareId || !isStarterAbility(a.id)) return null;
    next = { ...hero, abilities: hero.abilities.map((x, i) => (i === choice.index ? { id: rareId, level: 1, cooldown: 0 } : x)) };
  }
  if (cost === 'tax') return { ...next, hp: Math.max(1, next.hp - Math.ceil(next.maxHp * taxPct)) };
  return { ...next, skipNextHeal: true };
}

// ------------------------------------------------------------------ campfire

export type CampfireChoice = 'rest' | 'sharpen' | 'scout';

export const CAMPFIRE_INFO: Record<CampfireChoice, { title: string; text: (restPct: number, sharpen: number) => string }> = {
  rest: { title: 'Rest', text: (pct) => `Everyone recovers ${Math.round(pct * 100)}% of their max HP.` },
  sharpen: { title: 'Sharpen', text: (_p, n) => `Whetstones and oil: the whole party is Empowered (+${n} damage per hit) for the next fight.` },
  scout: { title: 'Scout', text: () => 'Creep ahead: the next doors show exactly which enemies wait behind them, and none of them hide an ambush.' },
};
