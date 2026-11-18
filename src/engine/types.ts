import type { Hex } from './hex';

export type Team = 'hero' | 'enemy';
/**
 * Special traits. Flying: ignores lava, pits, spikes and traps (can stand on them). Big: can't fall into pits.
 * Volatile: explodes when set on fire. Mindless: always takes the shortest path to a hero, hazards and pits included.
 * Object: a structure — never moves, can't be pushed.
 */
export type UnitAttribute = 'flying' | 'big' | 'volatile' | 'mindless' | 'object';
export type HeroClassId = 'guardian' | 'archer' | 'mage' | 'rogue' | 'cleric';
/**
 * rubble: costs 1 extra MP to enter. spikes: 4 damage to whoever steps on it. barrel: an oil barrel that blocks
 * movement and explodes when a fire attack touches it.
 */
export type Terrain = 'floor' | 'pillar' | 'lava' | 'pit' | 'rubble' | 'spikes' | 'barrel';
export type Phase = 'DEPLOY' | 'COMBAT' | 'VICTORY' | 'DEFEAT';

export type IconId =
  | 'sword'
  | 'shield'
  | 'wall'
  | 'bow'
  | 'arrow'
  | 'fire'
  | 'frost'
  | 'bolt'
  | 'dagger'
  | 'heal'
  | 'holy'
  | 'trap'
  | 'boot'
  | 'skull'
  | 'eye'
  | 'nova'
  | 'smoke'
  | 'meteor'
  | 'roar'
  | 'hook'
  | 'star'
  | 'hammer'
  | 'blood'
  | 'vortex'
  | 'claw'
  | 'summon'
  | 'beam'
  | 'quake'
  | 'target'
  | 'sun'
  | 'fist'
  | 'wind'
  | 'blink'
  | 'chain'
  | 'weak'
  | 'staff'
  | 'mace'
  | 'gem';

// ---------------------------------------------------------------- statuses

export type StatusId =
  | 'burn'
  | 'bleed'
  | 'freeze'
  | 'stun'
  | 'root'
  | 'weaken'
  | 'vulnerable'
  | 'empower'
  | 'haste'
  | 'regen'
  | 'taunt'
  | 'guard';

export interface StatusDef {
  id: StatusId;
  name: string;
  harmful: boolean;
  icon: IconId;
  /** Tailwind-independent colour used by both SVG tokens and HUD badges. */
  color: string;
  /** `refresh` keeps the stronger values; `intensify` adds potency together. */
  stacking: 'refresh' | 'intensify';
  damagePerTurn?: boolean;
  healPerTurn?: boolean;
  preventsMove?: boolean;
  preventsAction?: boolean;
  damageDealtMult?: number;
  damageDealtFlat?: boolean;
  damageTakenMult?: number;
  mpBonus?: boolean;
  taunt?: boolean;
  /** Reacts to foes moving within range of its basic attack; potency = reactions left. */
  guard?: boolean;
}

export interface StatusInstance {
  id: StatusId;
  duration: number;
  potency: number;
  sourceId?: string;
}

// ---------------------------------------------------------------- abilities

export type TargetType = 'self' | 'enemy' | 'ally' | 'unit' | 'tile' | 'emptyTile';

export type AoEShape =
  | { kind: 'single' }
  | { kind: 'radius'; radius: number; excludeCenter?: boolean }
  | { kind: 'line'; length: number }
  | { kind: 'arc' }
  | { kind: 'chain'; jumps: number; jumpRange: number };

/** Which units inside the affected area an effect applies to (relative to the caster's team). */
export type Affects = 'enemies' | 'allies' | 'all' | 'caster';

export interface StatusApplication {
  status: StatusId;
  duration: number;
  potency?: number;
}

export type Effect =
  | {
      type: 'damage';
      amount: number;
      perLevel?: number;
      bonusVsStatus?: { status: StatusId; amount: number };
      /** Extra damage when the hit is a backstab (attacker directly behind the target's facing). */
      backstabBonus?: number;
      /** Heal the caster for this share of the damage actually dealt (1 = all of it). */
      lifesteal?: number;
      affects?: Affects;
    }
  | { type: 'heal'; amount: number; perLevel?: number; affects?: Affects }
  | { type: 'shield'; amount: number; perLevel?: number; affects?: Affects }
  | { type: 'push'; distance: number; pull?: boolean; affects?: Affects }
  | ({ type: 'status'; perLevel?: number; affects?: Affects } & StatusApplication)
  | { type: 'cleanse'; affects?: Affects }
  | { type: 'resource'; mp?: number; ap?: number; affects?: Affects }
  | { type: 'teleport' }
  | { type: 'dash' }
  | { type: 'swap' }
  | { type: 'trap'; damage: number; perLevel?: number; status?: StatusApplication }
  | { type: 'summon'; enemyId: string; count: number };

export type ProjectileKind = 'arrow' | 'fireball' | 'frost' | 'lightning' | 'holy' | 'dagger' | 'shadow' | 'void' | 'bone' | 'hook';
export type VfxKind = 'slash' | 'smash' | 'pulse' | 'fire' | 'frost' | 'holy' | 'shadow' | 'arcane' | 'heal' | 'poison' | 'void' | 'lightning' | 'none';

export type AbilityOwner = HeroClassId | 'universal' | 'enemy';

export interface AbilityDef {
  id: string;
  name: string;
  owner: AbilityOwner;
  rarity: 'starter' | 'common' | 'rare';
  icon: IconId;
  flavor: string;
  apCost: number;
  /** Heroes only: mana spent on cast (heroes hold 0–3 mana, +1 at the start of each turn). */
  manaCost: number;
  cooldown: number;
  range: { min: number; max: number };
  los: boolean;
  target: TargetType;
  aoe: AoEShape;
  effects: Effect[];
  projectile?: ProjectileKind;
  vfx: VfxKind;
  /** Requires every hex between caster and target to be open (dashes). */
  clearPath?: boolean;
  /** Hero stat that boosts this ability's damage (swords: strength, daggers/bows: dexterity, spells: intellect). */
  scaling?: DamageStat;
  /**
   * Boss wind-up: casting only marks the affected hexes; the blow lands at the start of the caster's next turn.
   * Knocking the caster off its hex, or dealing `breakPct` of its max HP in the meantime, interrupts it.
   */
  telegraph?: { breakPct: number };
}

// ---------------------------------------------------------------- stats & items

/**
 * Strength / dexterity / intellect add +1 damage per point to abilities that scale with them; mobility is
 * movement points; armor removes 1 damage per point from each attack; dodge is % chance to avoid an attack.
 */
export type StatId = 'strength' | 'dexterity' | 'intellect' | 'mobility' | 'armor' | 'dodge' | 'maxHp';
export type DamageStat = 'strength' | 'dexterity' | 'intellect';
export type Stats = Record<StatId, number>;
export type StatMods = Partial<Stats>;

/** Combat-relevant stats carried on a unit (enemies have all zeros). */
export type UnitStats = Pick<Stats, DamageStat | 'armor' | 'dodge'>;

/**
 * % chance to block an attack, by where the attacker stands relative to the unit's facing.
 * Front-left is the shield side (left hand), front-right the weapon side.
 */
export interface BlockArc {
  front: number;
  frontLeft: number;
  frontRight: number;
}

/** Build-defining effects some items carry on top of their stats. */
export type Passive =
  /** Killing a foe restores mana. */
  | { kind: 'manaOnKill'; amount: number }
  /** Melee hits knock the target back this many extra hexes. */
  | { kind: 'meleePush'; amount: number }
  /** Begin every fight with this much Shield (it lasts through the first round). */
  | { kind: 'startShield'; amount: number }
  /** Spell damage (intellect abilities) sets the target on fire. */
  | { kind: 'spellBurn'; potency: number }
  /** Heal for this share of the damage your attacks deal. */
  | { kind: 'lifesteal'; pct: number }
  /** Melee attackers take this much damage back. */
  | { kind: 'thorns'; amount: number };

export type ItemKind = 'sword' | 'shield' | 'dagger' | 'bow' | 'staff' | 'mace' | 'trinket' | 'armor' | 'boots';

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  icon: IconId;
  flavor: string;
  stats: StatMods;
  /** Chance to block attacks from the front arc while carried. */
  block?: Partial<BlockArc>;
  /** Starter gear isn't found in treasure. */
  starter?: boolean;
  /** Rare relics: only from blood pacts and bonus treasure. */
  rare?: boolean;
  /** Boss relics: only dropped by bosses. */
  boss?: boolean;
  passives?: Passive[];
}

/** A specific item a hero carries; `stats` starts as the def's and is changed by corruption. */
export interface ItemInstance {
  uid: string;
  defId: string;
  stats: StatMods;
  /** Times corrupted at an altar. */
  corrupted: number;
}

export interface AbilityInstance {
  id: string;
  level: number;
  cooldown: number;
}

// ---------------------------------------------------------------- units

export interface HeroClassDef {
  id: HeroClassId;
  name: string;
  role: string;
  description: string;
  color: string;
  accent: string;
  maxHp: number;
  mp: number;
  ap: number;
  /** Higher initiative acts earlier in the turn order. */
  initiative: number;
  /** Base % chance to dodge attacks. */
  dodge?: number;
  starting: string[];
  pool: string[];
  names: string[];
}

export type EnemyAi = 'melee' | 'ranged' | 'support';

export interface EnemyDef {
  id: string;
  name: string;
  description: string;
  maxHp: number;
  mp: number;
  /** Higher initiative acts earlier in the turn order. */
  initiative: number;
  abilities: string[];
  ai: EnemyAi;
  color: string;
  boss?: boolean;
  /** Immune to push / pull. */
  stable?: boolean;
  attributes?: UnitAttribute[];
  damageMult?: number;
  /** Shield / weapon block chances, like a hero's items. */
  block?: Partial<BlockArc>;
}

export interface Unit {
  id: string;
  team: Team;
  /** HeroClassId for heroes, EnemyDef id for enemies. */
  defId: string;
  name: string;
  pos: Hex;
  hp: number;
  maxHp: number;
  shield: number;
  mp: number;
  maxMp: number;
  ap: number;
  maxAp: number;
  initiative: number;
  /** Heroes only (enemies have 0 max). */
  mana: number;
  maxMana: number;
  attributes: UnitAttribute[];
  /** Index into HEX_DIRECTIONS the unit is facing (for backstabs later). */
  facing: number;
  /** The unit's last action this turn was a move, so it may still turn to face any direction. */
  canTurn: boolean;
  damageMult: number;
  /** Hero stats (from base + items); zeros for enemies. */
  stats: UnitStats;
  /** Block chances from shields and weapons (zeros for enemies). */
  block: BlockArc;
  abilities: AbilityInstance[];
  statuses: StatusInstance[];
  alive: boolean;
  boss: boolean;
  stable: boolean;
  /** The unit that raised this one (summons). */
  summonerId?: string;
  /** Item passives (heroes). */
  passives?: Passive[];
  /** Dev room: takes damage but never loses HP (pits and chasms still kill it). */
  immortal?: boolean;
  /** Dev room: skips its turns (a training dummy). */
  dormant?: boolean;
}

export interface Tile {
  hex: Hex;
  terrain: Terrain;
}

export interface Trap {
  id: string;
  pos: Hex;
  team: Team;
  damage: number;
  status?: StatusApplication;
}

// ---------------------------------------------------------------- outcomes

export interface Outcome {
  damage: number;
  absorbed: number;
  heal: number;
  shield: number;
  statuses: StatusId[];
  pushedTo?: Hex;
  pushPath: Hex[];
  bumped: boolean;
  killed: boolean;
  backstab: boolean;
  /** Chance (0–1) the attack connects with this unit, when it can be missed, dodged or blocked. */
  hitChance?: number;
}

/** Why an attack didn't connect. */
export type AvoidReason = 'miss' | 'dodge' | 'block';

/** A boss attack winding up: `hexes` get hit at the start of the caster's next turn unless it is interrupted. */
export interface Telegraph {
  id: string;
  unitId: string;
  abilityId: string;
  target: Hex;
  hexes: Hex[];
  /** Where the caster stood when it began; being moved off it breaks the wind-up. */
  from: Hex;
  /** Damage the caster can take before the wind-up breaks; counts down as it is hit. */
  breakHp: number;
}

/** Optional goal in a fight. */
export interface Objective {
  kind: 'phylactery';
  /** The structure that has to be destroyed. */
  unitId: string;
  /** Break it on or before this round for the bonus. */
  deadline: number;
  status: 'active' | 'done' | 'failed';
}

// ---------------------------------------------------------------- state

export interface CombatState {
  room: number;
  radius: number;
  tiles: Record<string, Tile>;
  units: Unit[];
  traps: Trap[];
  phase: Phase;
  /** Round number (every living unit acts once per round). */
  turn: number;
  /** Unit ids sorted by initiative. Dead units stay in the list and are skipped. */
  order: string[];
  /** Index into `order` where the current turn (or hero group) began (-1 before the battle starts). */
  activeIndex: number;
  /**
   * Heroes adjacent in the initiative order share a turn: the player may act with any of them.
   * group[0] is the hero being controlled; the rest still have to act. Empty on enemy turns.
   */
  group: string[];
  /** Index into `order` of the last hero in the current group. */
  groupEnd: number;
  /** Snapshots taken before each move or missed attack of the controlled hero, for undo. Cleared by any other action. */
  undo: CombatState[];
  rng: number;
  nextId: number;
  scaling: { hp: number; dmg: number };
  /** Ambush: the party deploys in the centre seven hexes, surrounded. */
  ambush?: boolean;
  /** Boss wind-ups waiting to land. */
  telegraphs?: Telegraph[];
  objective?: Objective;
  /** Clearing the room earns a bonus treasure (elite guard, completed objective). */
  bonusTreasure?: boolean;
  /** Room theme the door advertised. */
  theme?: RoomTheme;
  /**
   * What lies past each side of the board, keyed by the hex just outside it: a wall (push = bump) or a chasm
   * (push = fall). Missing: wall.
   */
  edges?: Record<string, EdgeKind>;
  /** Dev room sandbox: clearing every enemy doesn't end the fight. */
  dev?: boolean;
}

export type EdgeKind = 'wall' | 'chasm';

export interface HeroRunState {
  id: string;
  classId: HeroClassId;
  name: string;
  hp: number;
  /** Total max HP (base + items); kept in sync by `refreshHero`. */
  maxHp: number;
  /** Permanent stats before items (class base plus shrine boons). `maxHp` here is the base max HP. */
  baseStats: Stats;
  items: ItemInstance[];
  abilities: AbilityInstance[];
  alive: boolean;
  /** Fell during the last room: revived, but skips that room's draft. */
  fellLastRoom: boolean;
  /** Statuses the hero starts the next fight with (blood pacts). */
  curse?: StatusApplication[];
  /** Skips the healing after the next fight (training). */
  skipNextHeal?: boolean;
}

/** What waits behind a door on the path. */
export type RoomKind = 'combat' | 'encounter';

/** Flavour of a combat room, shown on its door. */
export type RoomTheme = 'standard' | 'horde' | 'hazard' | 'elite' | 'ritual';

/** A door on the path. Everything behind it is rolled up front, so the hints (and scouting) tell the truth. */
export interface Door {
  kind: RoomKind;
  seed: number;
  /** Combat doors. */
  theme?: RoomTheme;
  /** Encounter doors: the '?' hides a fight. */
  ambush?: boolean;
  /** Short hints shown on the door. */
  tags: string[];
  /** Scouted: the enemies waiting inside (enemy ids, boss first). */
  enemies?: string[];
  scouted?: boolean;
}

/** Party-wide effects that carry into later rooms. */
export interface RunBuffs {
  /** Heroes start the next fight Empowered by this much. */
  sharpen?: number;
  /** The next set of doors is scouted. */
  scout?: boolean;
}
export type Boon = { stat: StatId; amount: number };

/** A pre-rolled corruption: one stat goes up, another goes down. */
export interface Corruption {
  gain: Boon;
  loss: Boon;
}

/** What a blood pact costs the hero who makes it. */
export type PactCost = { kind: 'blood'; pct: number } | { kind: 'curse'; statuses: StatusApplication[] };
export type PactReward = { kind: 'item'; item: ItemInstance } | { kind: 'upgrades'; count: number };
export interface BloodPact {
  cost: PactCost;
  reward: PactReward;
}

/** Training costs: lose a share of max HP now, or skip the healing after the next fight. */
export type TrainingCost = 'tax' | 'noHeal';

/** Non-combat rooms. */
export type Encounter =
  | { kind: 'spring'; healPct: number }
  /** `bonus`: spoils after a fight (elite guard / objective), not a room of its own. */
  | { kind: 'treasure'; items: ItemInstance[]; bonus?: boolean; boss?: boolean }
  | { kind: 'shrine'; boons: Boon[] }
  | { kind: 'altar'; offers: Record<string, Corruption> }
  | { kind: 'bloodShrine'; pacts: BloodPact[] }
  /** `rares`: per hero, a rare technique they could swap a starter for. */
  | { kind: 'training'; rares: Record<string, string>; taxPct: number }
  | { kind: 'campfire'; restPct: number; sharpen: number };

// ---------------------------------------------------------------- events

export type DamageSource = 'attack' | 'dot' | 'hazard' | 'bump' | 'trap' | 'explosion' | 'thorns' | 'fall';

export type CombatEvent =
  | { type: 'PHASE'; phase: Phase; turn: number }
  | { type: 'ROUND'; round: number }
  | { type: 'TURN'; unitId: string }
  | { type: 'ABILITY'; unitId: string; abilityId: string; target: Hex }
  | { type: 'MOVE_STEP'; unitId: string; from: Hex; to: Hex }
  | { type: 'TELEPORT'; unitId: string; from: Hex; to: Hex }
  | { type: 'ATTACK'; unitId: string; from: Hex; to: Hex; vfx: VfxKind }
  | { type: 'PROJECTILE'; from: Hex; to: Hex; kind: ProjectileKind }
  | { type: 'AOE'; center: Hex; hexes: Hex[]; vfx: VfxKind }
  | {
      type: 'DAMAGE';
      unitId: string;
      amount: number;
      absorbed: number;
      hp: number;
      shield: number;
      heavy: boolean;
      source: DamageSource;
      backstab: boolean;
    }
  | { type: 'HEAL'; unitId: string; amount: number; hp: number }
  | { type: 'SHIELD'; unitId: string; amount: number; shield: number }
  | { type: 'PUSH'; unitId: string; from: Hex; to: Hex }
  | { type: 'BUMP'; unitId: string; at: Hex }
  | { type: 'STATUS'; unitId: string; status: StatusId; duration: number; potency: number }
  | { type: 'CLEANSE'; unitId: string }
  | { type: 'RESOURCE'; unitId: string; mp: number; ap: number; mana?: number }
  | { type: 'DEATH'; unitId: string }
  | { type: 'SUMMON'; unit: Unit }
  | { type: 'TRAP_PLACED'; trap: Trap }
  | { type: 'TRAP_TRIGGERED'; trapId: string; at: Hex }
  | { type: 'SKIP'; unitId: string; reason: string }
  | { type: 'AVOID'; unitId: string; attackerId: string; reason: AvoidReason }
  | { type: 'REACTION'; unitId: string; targetId: string }
  | { type: 'FACE'; unitId: string; facing: number }
  /** An oil barrel or volatile unit blows up. */
  | { type: 'EXPLODE'; at: Hex; hexes: Hex[] }
  /** A tile changed terrain (a barrel is gone). */
  | { type: 'TERRAIN'; at: Hex; terrain: Terrain }
  /** Two effects reacted (Shatter, Extinguish, …). */
  | { type: 'COMBO'; unitId: string; combo: ComboId }
  | { type: 'TELEGRAPH'; telegraph: Telegraph }
  | { type: 'TELEGRAPH_END'; id: string; reason: 'resolved' | 'interrupted' | 'caster' }
  | { type: 'OBJECTIVE'; objective: Objective }
  | { type: 'LOG'; text: string; tone?: LogTone };

export type ComboId = 'shatter' | 'extinguish' | 'thaw' | 'rupture' | 'detonate';

/** Colour category for a Chronicle line. */
export type LogTone =
  | 'info'
  | 'header'
  | 'hero'
  | 'enemy'
  | 'damage'
  | 'heal'
  | 'shield'
  | 'status'
  | 'death'
  | 'hazard'
  | 'victory'
  | 'defeat';

export interface ActionResult {
  ok: boolean;
  state: CombatState;
  events: CombatEvent[];
  error?: string;
}
