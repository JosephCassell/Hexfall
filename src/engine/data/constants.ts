export const BOARD_RADIUS = 4;
/** Maximum heroes in a party (starts at 3; a 4th can be recruited after the Act I boss). */
export const MAX_PARTY_SIZE = 4;
/** Active (castable) abilities a hero can know. */
export const MAX_ABILITIES = 5;
/** Passive techniques a hero can carry, on top of MAX_ABILITIES actives. */
export const MAX_PASSIVES = 2;
export const MAX_ABILITY_LEVEL = 3;
/** AP spent per move action (each move reaches up to the unit's MP in hexes). */
export const MOVE_AP_COST = 1;
/** Hero mana: starts each fight at 0, +1 at the start of each of their turns, capped here. */
export const MAX_MANA = 5;
/** Hard ceiling on max mana, however many max-mana bonuses (Void Conduit, Abyssal Heart) stack up. */
export const MANA_CEILING = 8;
/** Rogue Malice: starts at 0, +1 per hit (+2 on backstabs), capped here (boostable by Void Conduit). */
export const MAX_MALICE = 4;
export const MALICE_CEILING = 7;
export const ROGUE_HIT_MALICE = 1;
export const ROGUE_BACKSTAB_MALICE = 2;
export const ROGUE_KILL_MALICE = 1;
export const ROGUE_SLIP_AWAY_COST = 2;
export const ROGUE_MALICE_EXECUTE_PCT = 0.2;
/** Innate class passive values. */
export const ARCHER_PREP = 1;
export const STEADY_CRIT_BONUS = 20;
export const MAGE_BONUS_MAX_MANA = 1;
export const MAGE_MANA_TO_AP_COST = 4;
export const GUARDIAN_START_SHIELD = 5;
export const GUARDIAN_GUARD_SHIELD = 4;
export const GUARDIAN_PUSH_SHIELD = 3;
/** Guardian Stances. */
export const BASTION_ARMOR = 2;
export const BASTION_DAMAGE_MULT = 0.75;
export const BASTION_END_SHIELD = 4;
export const BASTION_EXIT_AP = 1;
export const BASTION_EXIT_MP = 2;
export const VANGUARD_DAMAGE_MULT = 1.5;
export const VANGUARD_TAKEN_MULT = 1.5;
export const VANGUARD_PUSH_BONUS = 1;
export const SENTINEL_END_GUARD = 1;
export const SENTINEL_EXIT_FREE_MOVES = 1;
export const VANGUARD_EXIT_HEAL = 6;
export const VANGUARD_EXIT_TAUNT_DURATION = 1;
/** Cleric Zeal: starts at 0, +1 when helping an ally with a non-Zeal skill, persists across turns. */
export const MAX_ZEAL = 6;
export const ZEAL_CEILING = 8;
/** Meditate: spend 2 AP (from round 2 onward) to gain +1 Mana and end the turn. */
export const MEDITATE_AP_COST = 2;
export const MEDITATE_MANA_GAIN = 1;
/** Damage multiplier for attacks that land from directly behind the target. */
export const BACKSTAB_MULT = 1.5;
/** Base damage multiplier for critical hits. */
export const CRIT_MULT = 1.5;
/** Most Elusive stacks (auto-dodges) a unit can hold at once. */
export const MAX_ELUSIVE = 3;
export const FINAL_ROOM = 15;

/** Damage when a pushed unit slams into a wall, pillar or another unit. */
export const BUMP_DAMAGE = 4;
/** Damage when a Rooted unit is forcibly moved (pushed, pulled or swapped) — ripped out of its roots. */
export const UPROOT_DAMAGE = 5;
/** Speed bonus: extra share of a room's gold for each round under par (winning on par earns one step). */
export const SPEED_BONUS_STEP = 0.2;
export const SPEED_BONUS_MAX = 1;
export const LAVA_DAMAGE = 10;
export const LAVA_BURN = { status: 'burn', duration: 2, potency: 2 } as const;
/** Damage for stepping (or being pushed) onto spikes. */
export const SPIKE_DAMAGE = 4;
/** Extra MP it costs to clamber into a rubble hex. */
export const RUBBLE_EXTRA_MP = 1;
/** Oil barrels and volatile units: blast radius, damage and the burn they leave. */
export const EXPLOSION_RADIUS = 1;
export const BARREL_DAMAGE = 6;
export const VOLATILE_DAMAGE = 7;
export const EXPLOSION_BURN = { status: 'burn', duration: 2, potency: 3 } as const;
/** Shatter: attacks on a Frozen unit deal this much more damage and break the ice. */
export const SHATTER_MULT = 1.5;
/** Share of a damage kind that physically/magically resistant enemies shrug off (formerly a full immunity). */
export const IMMUNITY_RESIST = 0.9;
/** Damage multipliers for 50% resistances, 50% weaknesses, Frail melee/bleed bonus, and Exposed Core. */
export const RESIST_MULT = 0.5;
export const WEAK_MULT = 1.5;
export const FRAIL_MELEE_MULT = 1.5;
export const FRAIL_BLEED_MULT = 1.5;
export const EXPOSED_CORE_MULT = 1.5;

export const POST_ROOM_HEAL_PCT = 0.2;
export const REVIVE_HP_PCT = 0.25;
export const BOSS_REVIVE_HP_PCT = 0.5;
export const DRAFT_CHOICES = 3;
/** Extra draft weight per matching non-starter ability of the same subclass already in the hero's kit. */
export const SUBCLASS_WEIGHT_BONUS = 1;
/** Maximum matching abilities counted toward subclass draft bias. */
export const SUBCLASS_BIAS_CAP = 3;
/** Chance that a regular post-fight draft includes a rare technique (one hero, one rare). */
export const RARE_DRAFT_CHANCE = 0.25;
/** Chance that a regular post-fight draft includes a legendary technique (one hero, one legendary). */
export const LEGENDARY_DRAFT_CHANCE = 0.07;
/** Legendary techniques offered to each hero after a boss (as many as their class has left, up to this). */
export const BOSS_LEGENDARY_CHOICES = 3;
export const MAX_ENEMIES_ON_BOARD = 13;
/** Flat max HP every enemy gets on top of room scaling (difficulty knob). */
export const ENEMY_BONUS_HP = 5;
/** Extra regular enemies in every combat room (difficulty knob). */
export const EXTRA_ENEMIES_PER_ROOM = 1;
/** Further extra enemies in elite rooms (on top of EXTRA_ENEMIES_PER_ROOM). */
export const ELITE_ROOM_EXTRA_ENEMIES = 3;
/** Extra enemies in the first boss's (Colossus) room. */
export const FIRST_BOSS_EXTRA_ENEMIES = 3;
/** Extra enemies in the final boss's (Lich) room. */
export const FINAL_BOSS_EXTRA_ENEMIES = 3;
/** Further max HP for Elite mini-bosses (on top of ENEMY_BONUS_HP). */
export const ELITE_BONUS_HP = 10;

/** Hit chance of abilities that fire a projectile (everything else starts at 100%; area attacks never miss). */
export const PROJECTILE_HIT_CHANCE = 0.8;
/** Hit chance never drops below this, however much dodge and block stack up. */
export const MIN_HIT_CHANCE = 0.05;
/** Share of '?' doors that turn out to be an ambush. */
export const AMBUSH_CHANCE = 0.05;
/** Spaces in a hero's backpack (one item each); worn items sit in equipment slots instead. */
export const BACKPACK_SIZE = 10;
/** Fraction of max HP a healing spring restores to living heroes (it no longer revives the fallen). */
export const SPRING_HEAL_PCT = 0.5;
/** Doors offered at each fork in the path. */
export const PATH_CHOICES = 3;
/** Campfire: Rest heals all of max HP; Sharpen empowers the next fight by this much. */
export const CAMPFIRE_REST_PCT = 1;
export const CAMPFIRE_SHARPEN = 2;
/** Blood shrine: share of max HP a blood pact costs. */
export const BLOOD_PACT_PCT = 0.4;
/** Training grounds: share of max HP the training tax costs. */
export const TRAINING_TAX_PCT = 0.15;
/** Phylactery rooms: break it by this round for the bonus treasure. */
export const PHYLACTERY_DEADLINE = 4;

/** Collapsing Vault rooms: fewest rounds to reach the exit (more foes buy up to VAULT_MAX_ROUNDS), and recoil damage when smashing a feature. */
export const VAULT_ROUNDS = 3;
export const VAULT_MAX_ROUNDS = 5;
/** Gold piles scattered in a vault, and the gold each one holds. */
export const VAULT_COIN_PILES: readonly [number, number] = [3, 5];
export const VAULT_COIN_GOLD: readonly [number, number] = [5, 10];
export const VAULT_SMASH_DAMAGE = 6;
/** Share of non-ambush '?' doors that lead to a Collapsing Vault. */
export const VAULT_CHANCE = 0.25;

/** Merchant: earliest room, reroll cost, heal cost/pct, and sellback share. */
export const MERCHANT_MIN_ROOM = 4;
export const MERCHANT_REROLL_COST = 40;
export const MERCHANT_HEAL_COST = 50;
export const MERCHANT_HEAL_PCT = 0.35;
export const MERCHANT_SELL_RATIO = 0.5;
