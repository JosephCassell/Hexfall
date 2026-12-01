/**
 * Starting Blessings (Neow-style): 3 random choices offered before Room 1.
 * Includes clean upsides ("boon") and high-risk/high-reward pacts ("pact").
 * Pure, deterministic functions — all offers are rolled up front from the run's RNG.
 */

import { getAbility, maxLevelOf, UNIVERSAL_POOL } from './data/abilities';
import { MAX_ABILITIES } from './data/constants';
import { getHeroClass } from './data/heroes';
import { BOSS_RELIC_POOL, getItem, poolForClasses, RARE_POOL } from './data/items';
import { backpackOf, giveItem } from './inventory';
import { applyBoon } from './encounters';
import { sortKit } from './kit';
import { pick, random, shuffle, type RngHolder } from './rng';
import { makeItem, refreshHero } from './stats';
import type {
  BlessingChoiceOffer,
  BlessingId,
  BlessingState,
  BlessingTier,
  DamageStat,
  HeroClassId,
  HeroRunState,
  IconId,
  RunModifiers,
  StatId,
  StatMods,
  StatusApplication,
} from './types';

export interface BlessingDef {
  id: BlessingId;
  name: string;
  tier: BlessingTier;
  icon: IconId;
  gain: string;
  cost?: string;
  interactive?: boolean;
}

export const BLESSING_OFFER_COUNT = 3;
export const CURSED_ARSENAL_UNTIL_ROOM = 6;
export const CURSED_ARSENAL_STATUSES: StatusApplication[] = [
  { status: 'weaken', duration: 3 },
  { status: 'burn', duration: 2, potency: 2 },
];
export const TRIAL_BY_FIRE_BONUS_GOLD = 50;

export const BLESSINGS: Record<BlessingId, BlessingDef> = {
  // ---------------------------------------------------------------- clean boons
  merchants_purse: {
    id: 'merchants_purse',
    name: 'Merchant\u2019s Purse',
    tier: 'boon',
    icon: 'gem',
    gain: 'Gain +100 Gold.',
  },
  quartermasters_pack: {
    id: 'quartermasters_pack',
    name: 'Quartermaster\u2019s Pack',
    tier: 'boon',
    icon: 'shield',
    gain: 'Each hero starts with a random Rare item suited to their class.',
  },
  forged_starters: {
    id: 'forged_starters',
    name: 'Forged Starters',
    tier: 'boon',
    icon: 'hammer',
    gain: 'Each hero\u2019s starting gear gains +1 to its primary stat.',
  },
  stout_hearts: {
    id: 'stout_hearts',
    name: 'Stout Hearts',
    tier: 'boon',
    icon: 'heal',
    gain: 'Every hero gains +8 Max HP.',
  },
  foresight: {
    id: 'foresight',
    name: 'Foresight',
    tier: 'boon',
    icon: 'eye',
    gain: 'Choose one hero to learn 1 of 3 Common or Rare techniques now.',
    interactive: true,
  },

  // ---------------------------------------------------------------- risk/reward pacts
  burn_the_bridges: {
    id: 'burn_the_bridges',
    name: 'Burn the Bridges',
    tier: 'pact',
    icon: 'fire',
    gain: 'Each hero chooses 1 of 2 Legendary abilities for their class.',
    cost: 'All Embers of Return are removed from the party.',
    interactive: true,
  },
  blood_bought_fortune: {
    id: 'blood_bought_fortune',
    name: 'Blood-Bought Fortune',
    tier: 'pact',
    icon: 'blood',
    gain: 'Gain +200 Gold.',
    cost: 'Each hero permanently loses 15% Max HP.',
  },
  relic_of_the_fallen: {
    id: 'relic_of_the_fallen',
    name: 'Relic of the Fallen',
    tier: 'pact',
    icon: 'skull',
    gain: 'Choose 1 of 3 Boss Relics for the party.',
    cost: 'All starting gear is removed from every hero.',
    interactive: true,
  },
  glass_cannon_covenant: {
    id: 'glass_cannon_covenant',
    name: 'Glass Cannon Covenant',
    tier: 'pact',
    icon: 'bolt',
    gain: 'Every hero gains +2 to their primary scaling stat (STR, DEX, or INT).',
    cost: 'Post-combat healing is halved (10% instead of 20%).',
  },
  mastery_through_scars: {
    id: 'mastery_through_scars',
    name: 'Mastery Through Scars',
    tier: 'pact',
    icon: 'sword',
    gain: 'All starting abilities begin at Level 2, and each hero learns a random Rare ability.',
    cost: 'Every hero begins the run at 30% HP.',
  },
  blind_descent: {
    id: 'blind_descent',
    name: 'Blind Descent',
    tier: 'pact',
    icon: 'smoke',
    gain: 'Each hero receives a random Rare item suited to their class, and gain +100 Gold.',
    cost: 'All non-boss doors are shrouded: hints, themes, and tags are hidden all run.',
  },
  cramped_pack: {
    id: 'cramped_pack',
    name: 'The Cramped Pack',
    tier: 'pact',
    icon: 'trap',
    gain: 'Each hero chooses 1 of 3 Rare abilities now.',
    cost: '\u22121 Max Active Ability slot (4 instead of 5) for the run.',
    interactive: true,
  },
  marked_by_the_lich: {
    id: 'marked_by_the_lich',
    name: 'Marked by the Lich',
    tier: 'pact',
    icon: 'nova',
    gain: 'Bosses and Elites drop double rewards, and Rare draft chance is doubled (50%).',
    cost: 'Every enemy gains +20% Max HP.',
  },
  cursed_arsenal: {
    id: 'cursed_arsenal',
    name: 'Cursed Arsenal',
    tier: 'pact',
    icon: 'weak',
    gain: 'Gain 2 Boss Relics for the party.',
    cost: 'Every hero starts combats in Rooms 1\u20136 with Weakened (3 turns) and Burn 2 (2 turns).',
    interactive: true,
  },
  trial_by_fire: {
    id: 'trial_by_fire',
    name: 'Trial by Fire',
    tier: 'pact',
    icon: 'roar',
    gain: 'Room 1 becomes an Elite Guard fight with bonus Rare treasure and +50 extra Gold.',
    cost: 'Face an Elite Guard and its warband right out of the gate.',
  },
};

export const BOON_IDS: BlessingId[] = (Object.values(BLESSINGS) as BlessingDef[])
  .filter((b) => b.tier === 'boon')
  .map((b) => b.id);

export const PACT_IDS: BlessingId[] = (Object.values(BLESSINGS) as BlessingDef[])
  .filter((b) => b.tier === 'pact')
  .map((b) => b.id);

function newBlessingUid(rng: RngHolder): string {
  return `bless-${Math.floor(random(rng) * 2 ** 31).toString(36)}`;
}

const PRIMARY_SCALING: Record<HeroClassId, DamageStat> = {
  guardian: 'strength',
  archer: 'dexterity',
  rogue: 'dexterity',
  mage: 'intellect',
  cleric: 'intellect',
};

const FORGE_STAT_PRIORITY: StatId[] = ['strength', 'dexterity', 'intellect', 'armor', 'mobility', 'dodge', 'maxHp'];

function primaryItemStat(stats: StatMods): StatId | null {
  let best: StatId | null = null;
  let bestVal = 0;
  for (const stat of FORGE_STAT_PRIORITY) {
    const v = stats[stat] ?? 0;
    if (v > bestVal) {
      bestVal = v;
      best = stat;
    }
  }
  return best;
}

function unlearnedRaresFor(hero: HeroRunState): string[] {
  const owned = new Set(hero.abilities.map((a) => a.id));
  const classRares = getHeroClass(hero.classId).pool.filter((id) => !owned.has(id) && getAbility(id).rarity === 'rare');
  const universalRares = UNIVERSAL_POOL.filter((id) => !owned.has(id) && getAbility(id).rarity === 'rare');
  return [...classRares, ...universalRares];
}

function unlearnedCommonsFor(hero: HeroRunState): string[] {
  const owned = new Set(hero.abilities.map((a) => a.id));
  return [...getHeroClass(hero.classId).pool, ...UNIVERSAL_POOL].filter(
    (id) => !owned.has(id) && getAbility(id).rarity === 'common',
  );
}

function unlearnedLegendariesFor(hero: HeroRunState): string[] {
  const owned = new Set(hero.abilities.map((a) => a.id));
  return (getHeroClass(hero.classId).legendary ?? []).filter((id) => !owned.has(id));
}

function buildChoiceOffer(id: BlessingId, party: HeroRunState[], rng: RngHolder, taken?: Set<string>): BlessingChoiceOffer {
  const classes = party.map((h) => h.classId);
  switch (id) {
    case 'foresight': {
      const abilityOffers: Record<string, string[]> = {};
      for (const h of party) {
        const rares = shuffle(rng, unlearnedRaresFor(h));
        const commons = shuffle(rng, unlearnedCommonsFor(h));
        // Guarantee 1 rare + 2 commons when available.
        const picked = [...rares.slice(0, 1), ...commons.slice(0, 2)];
        if (picked.length < 3) {
          const rest = [...rares.slice(1), ...commons.slice(2)].filter((x) => !picked.includes(x));
          picked.push(...rest.slice(0, 3 - picked.length));
        }
        abilityOffers[h.id] = picked;
      }
      return { id, abilityOffers };
    }
    case 'burn_the_bridges': {
      const abilityOffers: Record<string, string[]> = {};
      for (const h of party) {
        abilityOffers[h.id] = shuffle(rng, unlearnedLegendariesFor(h)).slice(0, 2);
      }
      return { id, abilityOffers };
    }
    case 'cramped_pack': {
      const abilityOffers: Record<string, string[]> = {};
      for (const h of party) {
        const owned = new Set(h.abilities.map((a) => a.id));
        const classRares = shuffle(
          rng,
          getHeroClass(h.classId).pool.filter((a) => !owned.has(a) && getAbility(a).rarity === 'rare'),
        );
        const univRares = shuffle(
          rng,
          UNIVERSAL_POOL.filter((a) => !owned.has(a) && getAbility(a).rarity === 'rare'),
        );
        abilityOffers[h.id] = [...classRares, ...univRares].slice(0, 3);
      }
      return { id, abilityOffers };
    }
    case 'relic_of_the_fallen': {
      const pool = shuffle(rng, poolForClasses(BOSS_RELIC_POOL, classes, taken));
      const relicOffers = pool.slice(0, 3).map((defId) => makeItem(defId, newBlessingUid(rng)));
      for (const it of relicOffers) taken?.add(it.defId);
      return { id, relicOffers };
    }
    case 'cursed_arsenal': {
      const pool = shuffle(rng, poolForClasses(BOSS_RELIC_POOL, classes, taken));
      const relicOffers = pool.slice(0, 2).map((defId) => makeItem(defId, newBlessingUid(rng)));
      for (const it of relicOffers) taken?.add(it.defId);
      return { id, relicOffers };
    }
    default:
      return { id };
  }
}

/** Generate 3 random starting blessings (1 clean boon + 2 risk/reward pacts, shuffled). */
export function generateBlessingOffer(party: HeroRunState[], rng: RngHolder): BlessingState {
  const boon = pick(rng, BOON_IDS);
  const pacts = shuffle(rng, PACT_IDS).slice(0, BLESSING_OFFER_COUNT - 1);
  const ids = shuffle(rng, [boon, ...pacts]);
  // Two relic blessings in one offer never show the same relic.
  const taken = new Set<string>();
  return {
    choices: ids.map((id) => buildChoiceOffer(id, party, rng, taken)),
    selectedId: null,
    step: 'choose',
    summaryText: null,
  };
}

/** Remove every Ember of Return (revive item) from the party. */
export function stripEmbers(party: HeroRunState[]): HeroRunState[] {
  return party.map((h) => ({
    ...h,
    items: h.items.filter((it) => !getItem(it.defId).revive),
    backpack: backpackOf(h).map((it) => (it && getItem(it.defId).revive ? null : it)),
  }));
}

/** Remove all non-revive starting gear from the party (keeping Embers of Return). */
export function stripStartingGear(party: HeroRunState[]): HeroRunState[] {
  return party.map((h) =>
    refreshHero({
      ...h,
      items: h.items.filter((it) => !getItem(it.defId).starter || !!getItem(it.defId).revive),
      backpack: backpackOf(h).map((it) => (it && getItem(it.defId).starter && !getItem(it.defId).revive ? null : it)),
    }),
  );
}

function giveRandomRaresToParty(party: HeroRunState[], rng: RngHolder): { party: HeroRunState[]; grants: string[] } {
  const used = new Set<string>();
  const grants: string[] = [];
  const nextParty = party.map((h) => {
    const suited = poolForClasses(RARE_POOL, [h.classId]);
    const fresh = suited.filter((id) => !used.has(id));
    const chosenId = pick(rng, fresh.length > 0 ? fresh : suited);
    used.add(chosenId);
    grants.push(`${h.name}: ${getItem(chosenId).name}`);
    return giveItem(h, makeItem(chosenId, newBlessingUid(rng)));
  });
  return { party: nextParty, grants };
}

export type BlessingResolutionPick =
  | { kind: 'foresight'; heroId: string; abilityId: string }
  | { kind: 'perHeroAbility'; picks: Record<string, string> }
  | { kind: 'singleRelic'; itemUid: string; heroId: string }
  | { kind: 'multiRelic'; heroByUid: Record<string, string> };

export interface BlessingApplyResult {
  party: HeroRunState[];
  gold: number;
  runModifiers: RunModifiers;
  summaryText: string;
}

export function applyBlessing(
  party: HeroRunState[],
  gold: number,
  runModifiers: RunModifiers,
  offer: BlessingChoiceOffer,
  rng: RngHolder,
  pickChoice?: BlessingResolutionPick,
): BlessingApplyResult | null {
  const id = offer.id;
  const nextMods: RunModifiers = { ...runModifiers, blessingId: id };

  switch (id) {
    case 'merchants_purse':
      return {
        party,
        gold: gold + 100,
        runModifiers: nextMods,
        summaryText: 'Your coin purse swells with +100 Gold.',
      };

    case 'quartermasters_pack': {
      const { party: nextParty, grants } = giveRandomRaresToParty(party, rng);
      return {
        party: nextParty,
        gold,
        runModifiers: nextMods,
        summaryText: `Each hero receives a Rare relic — ${grants.join(' · ')}.`,
      };
    }

    case 'forged_starters': {
      const notes: string[] = [];
      const nextParty = party.map((h) => {
        const items = h.items.map((it) => {
          if (getItem(it.defId).revive) return it;
          const primary = primaryItemStat(it.stats);
          if (!primary) return it;
          const delta = primary === 'dodge' ? 5 : primary === 'maxHp' ? 4 : 1;
          notes.push(`${h.name}\u2019s ${getItem(it.defId).name}`);
          return { ...it, stats: { ...it.stats, [primary]: (it.stats[primary] ?? 0) + delta } };
        });
        return refreshHero({ ...h, items });
      });
      return {
        party: nextParty,
        gold,
        runModifiers: nextMods,
        summaryText: `Starting gear tempered (+1 primary stat): ${notes.join(', ')}.`,
      };
    }

    case 'stout_hearts':
      return {
        party: party.map((h) => applyBoon(h, { stat: 'maxHp', amount: 8 })),
        gold,
        runModifiers: nextMods,
        summaryText: 'Every hero gains +8 Max HP.',
      };

    case 'foresight': {
      if (pickChoice?.kind !== 'foresight') return null;
      const allowed = offer.abilityOffers?.[pickChoice.heroId] ?? [];
      if (!allowed.includes(pickChoice.abilityId)) return null;
      const hero = party.find((h) => h.id === pickChoice.heroId);
      if (!hero) return null;
      const nextParty = party.map((h) =>
        h.id === pickChoice.heroId
          ? { ...h, abilities: sortKit([...h.abilities, { id: pickChoice.abilityId, level: 1, cooldown: 0 }]) }
          : h,
      );
      return {
        party: nextParty,
        gold,
        runModifiers: nextMods,
        summaryText: `${hero.name} learns ${getAbility(pickChoice.abilityId).name}.`,
      };
    }

    case 'burn_the_bridges': {
      if (pickChoice?.kind !== 'perHeroAbility') return null;
      for (const h of party) {
        const chosen = pickChoice.picks[h.id];
        const allowed = offer.abilityOffers?.[h.id] ?? [];
        if (!chosen || !allowed.includes(chosen)) return null;
      }
      const learned: string[] = [];
      const nextParty = stripEmbers(party).map((h) => {
        const chosen = pickChoice.picks[h.id];
        learned.push(`${h.name}: ${getAbility(chosen).name}`);
        return { ...h, abilities: sortKit([...h.abilities, { id: chosen, level: 1, cooldown: 0 }]) };
      });
      return {
        party: nextParty,
        gold,
        runModifiers: nextMods,
        summaryText: `All Embers of Return turn to ash. Learned — ${learned.join(' · ')}.`,
      };
    }

    case 'blood_bought_fortune': {
      const losses: string[] = [];
      const nextParty = party.map((h) => {
        const loss = Math.max(1, Math.round(h.maxHp * 0.15));
        losses.push(`${h.name} \u2212${loss} HP`);
        return refreshHero({
          ...h,
          baseStats: { ...h.baseStats, maxHp: Math.max(1, h.baseStats.maxHp - loss) },
        });
      });
      return {
        party: nextParty,
        gold: gold + 200,
        runModifiers: nextMods,
        summaryText: `Gained +200 Gold at a cost in blood (${losses.join(', ')}).`,
      };
    }

    case 'relic_of_the_fallen': {
      if (pickChoice?.kind !== 'singleRelic') return null;
      const item = offer.relicOffers?.find((it) => it.uid === pickChoice.itemUid);
      const target = party.find((h) => h.id === pickChoice.heroId);
      if (!item || !target) return null;
      const stripped = stripStartingGear(party);
      const nextParty = stripped.map((h) => (h.id === target.id ? giveItem(h, item) : h));
      return {
        party: nextParty,
        gold,
        runModifiers: nextMods,
        summaryText: `Starting gear discarded. ${target.name} claims ${getItem(item.defId).name}.`,
      };
    }

    case 'glass_cannon_covenant': {
      const nextParty = party.map((h) => applyBoon(h, { stat: PRIMARY_SCALING[h.classId], amount: 2 }));
      return {
        party: nextParty,
        gold,
        runModifiers: { ...nextMods, postRoomHealMult: 0.5 },
        summaryText: 'Every hero gains +2 to their primary scaling stat. Post-combat healing is halved to 10%.',
      };
    }

    case 'mastery_through_scars': {
      const learned: string[] = [];
      const nextParty = party.map((h) => {
        const abilities = h.abilities.map((a) => ({ ...a, level: Math.min(2, maxLevelOf(a.id)) }));
        const tempHero = { ...h, abilities };
        const rarePool = unlearnedRaresFor(tempHero);
        const rareId = rarePool.length > 0 ? pick(rng, rarePool) : null;
        if (rareId) {
          abilities.push({ id: rareId, level: 1, cooldown: 0 });
          learned.push(`${h.name}: ${getAbility(rareId).name}`);
        }
        return {
          ...h,
          abilities: sortKit(abilities),
          hp: Math.max(1, Math.ceil(h.maxHp * 0.3)),
        };
      });
      return {
        party: nextParty,
        gold,
        runModifiers: nextMods,
        summaryText: `Starting abilities raised to Level 2, learned ${learned.join(' · ')}. Party begins at 30% HP.`,
      };
    }

    case 'blind_descent': {
      const { party: nextParty, grants } = giveRandomRaresToParty(party, rng);
      return {
        party: nextParty,
        gold: gold + 100,
        runModifiers: { ...nextMods, blindDoors: true },
        summaryText: `+100 Gold and Rare relics (${grants.join(' · ')}). All non-boss doors are shrouded for the run.`,
      };
    }

    case 'cramped_pack': {
      if (pickChoice?.kind !== 'perHeroAbility') return null;
      for (const h of party) {
        const chosen = pickChoice.picks[h.id];
        const allowed = offer.abilityOffers?.[h.id] ?? [];
        if (!chosen || !allowed.includes(chosen)) return null;
      }
      const learned: string[] = [];
      const nextParty = party.map((h) => {
        const chosen = pickChoice.picks[h.id];
        learned.push(`${h.name}: ${getAbility(chosen).name}`);
        return { ...h, abilities: sortKit([...h.abilities, { id: chosen, level: 1, cooldown: 0 }]) };
      });
      return {
        party: nextParty,
        gold,
        runModifiers: { ...nextMods, maxAbilities: MAX_ABILITIES - 1 },
        summaryText: `Learned — ${learned.join(' · ')}. Max active abilities reduced to ${MAX_ABILITIES - 1}.`,
      };
    }

    case 'marked_by_the_lich':
      return {
        party,
        gold,
        runModifiers: {
          ...nextMods,
          doubleRewards: true,
          rareDraftMult: 2,
          enemyHpMult: 1.2,
        },
        summaryText: 'Elites & Bosses drop double rewards and Rare drafts are doubled (50%). Enemies gain +20% Max HP.',
      };

    case 'cursed_arsenal': {
      if (pickChoice?.kind !== 'multiRelic') return null;
      const relics = offer.relicOffers ?? [];
      if (relics.length === 0) return null;
      for (const r of relics) {
        const targetId = pickChoice.heroByUid[r.uid];
        if (!targetId || !party.some((h) => h.id === targetId)) return null;
      }
      let nextParty = party;
      const grants: string[] = [];
      for (const r of relics) {
        const targetId = pickChoice.heroByUid[r.uid];
        const target = nextParty.find((h) => h.id === targetId)!;
        nextParty = nextParty.map((h) => (h.id === targetId ? giveItem(h, r) : h));
        grants.push(`${target.name}: ${getItem(r.defId).name}`);
      }
      return {
        party: nextParty,
        gold,
        runModifiers: { ...nextMods, cursedArsenalUntilRoom: CURSED_ARSENAL_UNTIL_ROOM },
        summaryText: `Claimed ${grants.join(' · ')}. Heroes start Rooms 1\u2013${CURSED_ARSENAL_UNTIL_ROOM} Weakened (3) and Burn 2 (2).`,
      };
    }

    case 'trial_by_fire':
      return {
        party,
        gold,
        runModifiers: { ...nextMods, trialByFire: true },
        summaryText: `Room 1 awaits with an Elite Guard, bonus Rare treasure, and +${TRIAL_BY_FIRE_BONUS_GOLD} extra Gold.`,
      };
  }
}
