/**
 * Non-combat rooms on the path: healing springs, treasure, stat shrines, corrupting altars, blood shrines,
 * training grounds and campfires.
 * Every roll happens when the encounter is generated, so the player sees exactly what's on offer.
 */

import { canLevelUp, getAbility, maxLevelOf, UNIVERSAL_POOL } from './data/abilities';
import {
  BLOOD_PACT_PCT,
  CAMPFIRE_REST_PCT,
  CAMPFIRE_SHARPEN,
  MERCHANT_HEAL_COST,
  MERCHANT_HEAL_PCT,
  MERCHANT_REROLL_COST,
  MERCHANT_SELL_RATIO,
  SPRING_HEAL_PCT,
  TRAINING_TAX_PCT,
} from './data/constants';
import { getHeroClass, HERO_CLASSES } from './data/heroes';
import { BOSS_RELIC_POOL, CONSUMABLE_POOL, getItem, ownedItemIds, poolForClasses, RARE_POOL, STAT_INFO, STAT_ORDER, STAT_STEP, TREASURE_POOL } from './data/items';

/** Pick one id from `pool` and mark it taken so the same roll can't offer it again. */
function takeOne(rng: RngHolder, pool: string[], taken: Set<string>): string {
  const id = pick(rng, pool);
  taken.add(id);
  return id;
}
import { getStatus } from './data/statuses';
import { canReceive, freeSlotFor, giveItem } from './inventory';
import { isPassiveAbility, sortKit } from './kit';
import { createHeroRunState } from './run';
import { pick, random, randInt, shuffle, weightedPick, type RngHolder } from './rng';
import { addMods, formatMod, makeItem, refreshHero } from './stats';
import type {
  BloodPact,
  Boon,
  Corruption,
  Encounter,
  HeroClassId,
  HeroRunState,
  ItemInstance,
  MerchantOffer,
  MerchantTier,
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
    text: 'A strongbox of rare relics, its lock long rusted through. Take one before moving on.',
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
    text: 'A basin of dark stone, stained to the brim. Each hero is offered a pact — take it or pass it by.',
  },
  training: {
    title: 'Training Grounds',
    text: 'Battered dummies and a grindstone. Each hero can hone a technique or temper a worn item — at a cost.',
  },
  campfire: {
    title: 'Campfire',
    text: 'Embers still glow in a ring of stones. There is time for one thing before you press on.',
  },
  merchant: {
    title: 'Wandering Merchant',
    text: 'A hooded peddler with a mule-pack of steel, rare relics, and bitter draughts.',
  },
  recruit: {
    title: 'Reinforcements',
    text: 'A seasoned wanderer steps out from the shadows of the vault, ready to bolster your company for the depths ahead.',
  },
  vault: {
    title: 'Vault Escaped',
    text: 'The chamber collapses behind you in a roar of falling stone.',
  },
};

type MysteryEncounterKind = Exclude<EncounterKind, 'vault' | 'campfire' | 'merchant' | 'recruit'>;
const ENCOUNTER_WEIGHTS: { item: MysteryEncounterKind; weight: number }[] = [
  { item: 'spring', weight: 1 },
  { item: 'treasure', weight: 1 },
  { item: 'shrine', weight: 0.35 },
  { item: 'altar', weight: 1 },
  { item: 'bloodShrine', weight: 1 },
  { item: 'training', weight: 1 },
];
/** Debuffs a curse-pact inflicts on the next fight. */
const PACT_CURSE: StatusApplication[] = [
  { status: 'weaken', duration: 2 },
  { status: 'vulnerable', duration: 2 },
];
const PACT_UPGRADES = 2;
const TREASURE_CHOICES = 3;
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

/** Step size and normalized score for Training Grounds item honing: +10% dodge equals +1 flat stat. */
function trainingStatUnit(stat: StatId): number {
  if (stat === 'dodge') return 10;
  if (stat === 'maxHp') return 6;
  return 1;
}

/**
 * Pick the highest positive bonus on `item` (with percentages normalized by 10 so 10% dodge === +1 dex).
 * Ties are broken randomly up front so the player sees the exact buff before choosing.
 */
export function rollItemTraining(item: ItemInstance, rng: RngHolder): Boon | null {
  let bestScore = 0;
  let tied: { stat: StatId; amount: number }[] = [];
  for (const stat of STAT_ORDER) {
    const val = item.stats[stat] ?? 0;
    if (val <= 0) continue;
    const unit = trainingStatUnit(stat);
    const score = val / unit;
    if (score > bestScore + 1e-9) {
      bestScore = score;
      tied = [{ stat, amount: unit }];
    } else if (Math.abs(score - bestScore) <= 1e-9) {
      tied.push({ stat, amount: unit });
    }
  }
  if (tied.length === 0) return null;
  return pick(rng, tied);
}

export function generateEncounter(party: HeroRunState[], rng: RngHolder, exclude: EncounterKind[] = [], seen?: ReadonlySet<string>): Encounter {
  const items = party.flatMap((h) => h.items);
  const classes = party.map((h) => h.classId);
  // Items offered here can't repeat each other or anything seen earlier in the run.
  const taken = new Set<string>([...(seen ?? []), ...ownedItemIds(party)]);
  const rarePool = poolForClasses(RARE_POOL, classes, taken);
  const pool = ENCOUNTER_WEIGHTS.filter((w) => (w.item !== 'altar' || items.length > 0) && !exclude.includes(w.item));
  const kind = weightedPick(rng, pool);
  switch (kind) {
    case 'bloodShrine': {
      const offers: Record<string, BloodPact> = {};
      for (const h of party) {
        const cost: PactCost =
          random(rng) < 0.5 ? { kind: 'blood', pct: BLOOD_PACT_PCT } : { kind: 'curse', statuses: PACT_CURSE };
        const canUpgrade = upgradeRoom(h) > 0;
        const reward =
          canUpgrade && random(rng) < 0.45
            ? ({ kind: 'upgrades', count: PACT_UPGRADES } as const)
            : ({ kind: 'item', item: makeItem(takeOne(rng, poolForClasses(RARE_POOL, [h.classId], taken), taken), newUid(rng)) } as const);
        offers[h.id] = { cost, reward };
      }
      return { kind, offers, claimed: [] };
    }
    case 'training': {
      const rares: Record<string, string> = {};
      const itemBuffs: Record<string, Boon> = {};
      for (const h of party) {
        const r = rareFor(h, rng);
        if (r) rares[h.id] = r;
        for (const it of h.items) {
          const buff = rollItemTraining(it, rng);
          if (buff) itemBuffs[it.uid] = buff;
        }
      }
      return { kind, rares, itemBuffs, taxPct: TRAINING_TAX_PCT, claimed: [] };
    }
    case 'spring':
      return { kind, healPct: SPRING_HEAL_PCT };
    case 'treasure':
      return { kind, items: shuffle(rng, rarePool).slice(0, TREASURE_CHOICES).map((id) => makeItem(id, newUid(rng))) };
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

export function generateCampfire(): Extract<Encounter, { kind: 'campfire' }> {
  return { kind: 'campfire', restPct: CAMPFIRE_REST_PCT, sharpen: CAMPFIRE_SHARPEN };
}

export function itemBuyPrice(defId: string): number {
  const def = getItem(defId);
  if (def.price !== undefined) return def.price;
  if (def.boss) return 160;
  if (def.rare) return 85;
  if (def.starter) return 20;
  return 40;
}

/** Revive items (Ember of Return) can't be turned into gold. */
export function canSellItem(defId: string): boolean {
  return !getItem(defId).revive;
}

export function itemSellPrice(defId: string): number {
  return Math.floor(itemBuyPrice(defId) * MERCHANT_SELL_RATIO);
}

export function generateMerchant(rng: RngHolder, classes?: readonly HeroClassId[], seen?: ReadonlySet<string>): Extract<Encounter, { kind: 'merchant' }> {
  const regCount = randInt(rng, 4, 5);
  const rareCount = randInt(rng, 2, 3);
  const legCount = randInt(rng, 1, 2);
  const consCount = 2;
  const pickOffers = (pool: string[], count: number, tier: MerchantTier): MerchantOffer[] =>
    shuffle(rng, pool)
      .slice(0, count)
      .map((id) => ({
        item: makeItem(id, newUid(rng)),
        price: itemBuyPrice(id),
        tier,
      }));
  const stock: MerchantOffer[] = [
    ...pickOffers(poolForClasses(TREASURE_POOL, classes, seen), regCount, 'regular'),
    ...pickOffers(poolForClasses(RARE_POOL, classes, seen), rareCount, 'rare'),
    ...pickOffers(poolForClasses(BOSS_RELIC_POOL, classes, seen), legCount, 'legendary'),
    ...pickOffers(poolForClasses(CONSUMABLE_POOL, classes, seen), consCount, 'consumable'),
  ];
  return {
    kind: 'merchant',
    stock,
    rerollCost: MERCHANT_REROLL_COST,
    healCost: MERCHANT_HEAL_COST,
    healPct: MERCHANT_HEAL_PCT,
    healed: false,
  };
}

export function sellHeroItem(
  hero: HeroRunState,
  target: { kind: 'worn'; uid: string } | { kind: 'backpack'; index: number },
): { hero: HeroRunState; gold: number } | null {
  const defId = target.kind === 'worn' ? hero.items.find((it) => it.uid === target.uid)?.defId : hero.backpack[target.index]?.defId;
  if (defId && !canSellItem(defId)) return null;
  if (target.kind === 'worn') {
    const item = hero.items.find((it) => it.uid === target.uid);
    if (!item) return null;
    const next = refreshHero({ ...hero, items: hero.items.filter((it) => it.uid !== target.uid) });
    return { hero: { ...next, hp: Math.min(next.hp, next.maxHp) }, gold: itemSellPrice(item.defId) };
  }
  const item = hero.backpack[target.index];
  if (!item) return null;
  const backpack = hero.backpack.map((slot, i) => (i === target.index ? null : slot));
  return { hero: { ...hero, backpack }, gold: itemSellPrice(item.defId) };
}

/** Spoils of an elite room or a broken phylactery: a rare relic and a regular find to choose from. */
export function bonusTreasure(rng: RngHolder, classes?: readonly HeroClassId[], picks = 1, seen?: ReadonlySet<string>): Encounter {
  const rares = shuffle(rng, poolForClasses(RARE_POOL, classes, seen));
  const regs = shuffle(rng, poolForClasses(TREASURE_POOL, classes, seen));
  const items =
    picks > 1
      ? [...rares.slice(0, 2), ...regs.slice(0, 2)].map((id) => makeItem(id, newUid(rng)))
      : [makeItem(rares[0] ?? pick(rng, RARE_POOL), newUid(rng)), makeItem(regs[0] ?? pick(rng, TREASURE_POOL), newUid(rng))];
  return { kind: 'treasure', items, bonus: true, ...(picks > 1 ? { picks } : {}) };
}

export const BOSS_RELIC_CHOICES = 3;

/** Number of boss relics a player may claim after defeating the boss on `room`. */
export function bossRelicPicks(room: number, doubleRewards = false): number {
  const base = room >= 20 ? 2 : 1;
  return doubleRewards ? base + 1 : base;
}

/** A boss's hoard: pick `picks` from `BOSS_RELIC_CHOICES + picks - 1` boss relics (1 of 3 in Act I, 2 of 4 in Act II). */
export function bossRelics(rng: RngHolder, classes?: readonly HeroClassId[], picks = 1, seen?: ReadonlySet<string>): Encounter {
  const count = picks > 1 ? BOSS_RELIC_CHOICES + picks - 1 : BOSS_RELIC_CHOICES;
  const items = shuffle(rng, poolForClasses(BOSS_RELIC_POOL, classes, seen)).slice(0, count).map((id) => makeItem(id, newUid(rng)));
  return { kind: 'treasure', items, bonus: true, boss: true, ...(picks > 1 ? { picks } : {}) };
}

/**
 * Post-boss recruitment: offer the unused hero classes with a mid-run catch-up kit
 * (scaled for Act II after Floor 10, or Act III if replacing a fallen hero after Floor 20).
 */
export function generateRecruit(
  rng: RngHolder,
  party: readonly HeroRunState[],
  seen?: ReadonlySet<string>,
  targetAct: 2 | 3 = 2,
): Extract<Encounter, { kind: 'recruit' }> {
  const taken = new Set<string>([...(seen ?? []), ...ownedItemIds(party)]);
  const takenClasses = new Set(party.map((h) => h.classId));
  const allClasses = Object.keys(HERO_CLASSES) as HeroClassId[];
  const unused = allClasses.filter((c) => !takenClasses.has(c));
  const classChoices = unused.length > 0 ? unused : shuffle(rng, allClasses).slice(0, 2);

  const usedIds = new Set(party.map((h) => h.id));
  let idx = party.length;
  while (usedIds.has(`hero-${idx}`)) idx++;
  const newId = `hero-${idx}`;

  const starterTargetLevel = targetAct >= 3 ? 3 : 2;
  const extraActiveCount = targetAct >= 3 ? 3 : 2;
  const extraRareCount = targetAct >= 3 ? 2 : 1;
  const extraPassiveCount = targetAct >= 3 ? 2 : 1;
  const extraSkillLevel = targetAct >= 3 ? 2 : 1;

  const candidates = classChoices.map((classId) => {
    const cls = getHeroClass(classId);
    let hero = createHeroRunState(classId, newId, rng);

    // Upgrade starting abilities for Act II / Act III readiness.
    const abilities = hero.abilities.map((a) => ({ ...a, level: Math.min(starterTargetLevel, maxLevelOf(a.id)) }));

    // Add extra active and passive abilities from the class pool.
    const known = new Set(abilities.map((a) => a.id));
    const poolActives = cls.pool.filter((id) => !known.has(id) && !isPassiveAbility(id));
    const rareActives = shuffle(
      rng,
      poolActives.filter((id) => getAbility(id).rarity === 'rare'),
    );
    const otherActives = shuffle(
      rng,
      poolActives.filter((id) => getAbility(id).rarity !== 'rare'),
    );
    const pickedActives = [...rareActives.slice(0, extraRareCount), ...otherActives].slice(0, extraActiveCount);
    for (const id of pickedActives) {
      abilities.push({ id, level: Math.min(extraSkillLevel, maxLevelOf(id)), cooldown: 0 });
      known.add(id);
    }

    const poolPassives = shuffle(
      rng,
      cls.pool.filter((id) => !known.has(id) && isPassiveAbility(id)),
    );
    for (const id of poolPassives.slice(0, extraPassiveCount)) {
      abilities.push({ id, level: Math.min(extraSkillLevel, maxLevelOf(id)), cooldown: 0 });
    }
    hero = { ...hero, abilities: sortKit(abilities) };

    // Grant bonus gear (1 Treasure in Act II; 1 Rare + 1 Treasure in Act III).
    if (targetAct >= 3) {
      const rareGear = shuffle(rng, poolForClasses(RARE_POOL, [classId], taken));
      const rareFit = rareGear.find((id) => freeSlotFor(hero, id) !== null) ?? rareGear[0];
      if (rareFit) {
        taken.add(rareFit);
        hero = giveItem(hero, makeItem(rareFit, newUid(rng)));
      }
    }
    const gearPool = shuffle(rng, poolForClasses(TREASURE_POOL, [classId], taken));
    const fitting = gearPool.find((id) => freeSlotFor(hero, id) !== null) ?? gearPool[0];
    if (fitting) {
      taken.add(fitting);
      hero = giveItem(hero, makeItem(fitting, newUid(rng)));
    }

    const refreshed = refreshHero(hero);
    return { ...refreshed, hp: refreshed.maxHp };
  });

  return { kind: 'recruit', candidates };
}

/**
 * Heal every living hero by a share of max HP. `revive` (campfire rest, the merchant's healer — the only
 * revives besides a hero's own Ember of Return) also brings the fallen back with that share.
 */
export function drinkSpring(party: HeroRunState[], healPct: number, revive = false): HeroRunState[] {
  return party.map((h) => {
    if (!h.alive && !revive) return h;
    const heal = Math.ceil(h.maxHp * healPct);
    return { ...h, alive: true, hp: Math.min(h.maxHp, (h.alive ? h.hp : 0) + heal) };
  });
}

/** The hero has room for this item: a free slot it fits, or backpack space. */
export function canEquip(hero: HeroRunState, item: ItemInstance): boolean {
  return canReceive(hero, item.defId);
}

/** Give a hero an item: worn in a free slot it fits, else stowed in the backpack. Unchanged if there's no room. */
export function equipItem(hero: HeroRunState, item: ItemInstance): HeroRunState {
  return giveItem(hero, item);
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

/** Levels the hero's techniques can still gain from pacts and training (legendaries only rise after a boss). */
export function upgradeRoom(hero: HeroRunState): number {
  return hero.abilities.reduce((n, a) => n + (canLevelUp(a) ? maxLevelOf(a.id) - a.level : 0), 0);
}

/** Apply one upgrade per entry in `indices` (the same ability may appear twice). */
export function upgradeAbilities(hero: HeroRunState, indices: number[]): HeroRunState {
  const abilities = hero.abilities.map((a) => ({ ...a }));
  for (const i of indices) {
    const a = abilities[i];
    if (a && canLevelUp(a)) a.level += 1;
  }
  return { ...hero, abilities };
}

/** Make a blood pact: pay the cost, then take the relic (it needs a free slot or backpack space) or the upgrades. */
export function makePact(hero: HeroRunState, pact: BloodPact, choice: { upgrades?: number[] }): HeroRunState | null {
  if (pact.reward.kind === 'item') {
    const paid = payPactCost(hero, pact.cost);
    const equipped = equipItem(paid, pact.reward.item);
    return equipped === paid ? null : equipped;
  }
  const ups = choice.upgrades ?? [];
  if (ups.length === 0 || ups.length > pact.reward.count) return null;
  return upgradeAbilities(payPactCost(hero, pact.cost), ups);
}

// ------------------------------------------------------------------ training grounds

export type TrainingChoice =
  | { kind: 'upgrade'; index: number }
  | { kind: 'swap'; index: number }
  | { kind: 'item'; uid: string };

export function trainingCostLabel(cost: TrainingCost, taxPct: number): string {
  return cost === 'tax' ? `Lose ${Math.round(taxPct * 100)}% of max HP` : 'No healing after the next fight';
}

/** Starter techniques can be swapped for a rare one. */
export function isStarterAbility(id: string): boolean {
  return getAbility(id).rarity === 'starter';
}

export function train(
  hero: HeroRunState,
  choice: TrainingChoice,
  rareId: string | undefined,
  cost: TrainingCost,
  taxPct: number,
  itemBuff?: Boon,
): HeroRunState | null {
  let next: HeroRunState;
  if (choice.kind === 'upgrade') {
    const a = hero.abilities[choice.index];
    if (!a || a.level >= maxLevelOf(a.id)) return null;
    next = {
      ...hero,
      abilities: hero.abilities.map((x, i) => (i === choice.index ? { ...x, level: x.level + 1 } : x)),
    };
  } else if (choice.kind === 'swap') {
    const a = hero.abilities[choice.index];
    if (!a || !rareId || !isStarterAbility(a.id)) return null;
    next = { ...hero, abilities: hero.abilities.map((x, i) => (i === choice.index ? { id: rareId, level: 1, cooldown: 0 } : x)) };
  } else {
    if (!itemBuff) return null;
    const exists = hero.items.some((it) => it.uid === choice.uid);
    if (!exists) return null;
    const items = hero.items.map((it) => {
      if (it.uid !== choice.uid) return it;
      const stats: StatMods = { ...it.stats, [itemBuff.stat]: (it.stats[itemBuff.stat] ?? 0) + itemBuff.amount };
      return { ...it, stats };
    });
    next = refreshHero({ ...hero, items });
  }
  if (cost === 'tax') return { ...next, hp: Math.max(1, next.hp - Math.ceil(next.maxHp * taxPct)) };
  return { ...next, skipNextHeal: true };
}

// ------------------------------------------------------------------ campfire

export type CampfireChoice = 'rest' | 'sharpen' | 'train';

export const CAMPFIRE_INFO: Record<CampfireChoice, { title: string; text: (restPct: number, sharpen: number) => string }> = {
  rest: { title: 'Rest', text: (restPct) => `Everyone recovers ${Math.round(restPct * 100)}% of their max HP. Fallen heroes are revived.` },
  sharpen: { title: 'Sharpen', text: (_p, n) => `Whetstones and oil: the whole party is Empowered (+${n} damage per hit) for the next fight.` },
  train: { title: 'Train', text: () => 'Drill by the fire: each hero chooses one ability to upgrade by +1 level.' },
};
