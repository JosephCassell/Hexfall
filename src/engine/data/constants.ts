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
export const LAVA_DAMAGE = 4;
export const LAVA_BURN = { status: 'burn', duration: 2, potency: 2 } as const;

export const POST_ROOM_HEAL_PCT = 0.2;
export const REVIVE_HP_PCT = 0.25;
export const DRAFT_CHOICES = 3;
export const UNIVERSAL_OFFER_CHANCE = 0.18;
export const MAX_ENEMIES_ON_BOARD = 10;
