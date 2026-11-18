export const BOARD_RADIUS = 4;
export const MAX_ABILITIES = 4;
export const MAX_ABILITY_LEVEL = 3;
/** AP spent per move action (each move reaches up to the unit's MP in hexes). */
export const MOVE_AP_COST = 1;
/** Hero mana: starts each fight at 0, +1 at the start of each of their turns, capped here. */
export const MAX_MANA = 3;
/** Damage multiplier for attacks that land from directly behind the target. */
export const BACKSTAB_MULT = 1.5;
export const FINAL_ROOM = 10;
export const BOSS_ROOM_INTERVAL = 5;

/** Damage when a pushed unit slams into a wall, pillar or another unit. */
export const BUMP_DAMAGE = 2;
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

export const POST_ROOM_HEAL_PCT = 0.2;
export const REVIVE_HP_PCT = 0.25;
export const DRAFT_CHOICES = 3;
export const UNIVERSAL_OFFER_CHANCE = 0.18;
export const MAX_ENEMIES_ON_BOARD = 10;

/** Hit chance of abilities that fire a projectile (everything else starts at 100%). */
export const PROJECTILE_HIT_CHANCE = 0.8;
/** Hit chance never drops below this, however much dodge and block stack up. */
export const MIN_HIT_CHANCE = 0.05;
/** Share of '?' doors that turn out to be an ambush. */
export const AMBUSH_CHANCE = 0.25;
/** Items a hero can carry. */
export const MAX_ITEMS = 4;
/** Fraction of max HP restored (and fallen heroes revived to) by a healing spring. */
export const SPRING_HEAL_PCT = 0.5;
/** Doors offered at each fork in the path. */
export const PATH_CHOICES = 3;
/** Campfire: Rest heals this share of max HP; Sharpen empowers the next fight by this much. */
export const CAMPFIRE_REST_PCT = 0.35;
export const CAMPFIRE_SHARPEN = 2;
/** Blood shrine: share of max HP a blood pact costs. */
export const BLOOD_PACT_PCT = 0.4;
/** Training grounds: share of max HP the training tax costs. */
export const TRAINING_TAX_PCT = 0.15;
/** Phylactery rooms: break it by this round for the bonus treasure. */
export const PHYLACTERY_DEADLINE = 4;
