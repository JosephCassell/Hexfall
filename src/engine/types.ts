import type { Hex } from './hex';

export type Team = 'hero' | 'enemy';
/** Special traits. Flying: ignores lava, pits and traps (can stand on them). Big: can't fall into pits. */
export type UnitAttribute = 'flying' | 'big';
export type HeroClassId = 'guardian' | 'archer' | 'mage' | 'rogue' | 'cleric';
export type Terrain = 'floor' | 'pillar' | 'lava' | 'pit';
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
  | 'weak';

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
  | 'taunt';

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
  abilities: AbilityInstance[];
  statuses: StatusInstance[];
  alive: boolean;
  boss: boolean;
  stable: boolean;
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
  /** Snapshots taken before each move of the controlled hero, for undo. Cleared by any other action. */
  undo: CombatState[];
  rng: number;
  nextId: number;
  scaling: { hp: number; dmg: number };
}

export interface HeroRunState {
  id: string;
  classId: HeroClassId;
  name: string;
  hp: number;
  maxHp: number;
  abilities: AbilityInstance[];
  alive: boolean;
  /** Fell during the last room: revived, but skips that room's draft. */
  fellLastRoom: boolean;
}

// ---------------------------------------------------------------- events

export type DamageSource = 'attack' | 'dot' | 'hazard' | 'bump' | 'trap';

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
  | { type: 'RESOURCE'; unitId: string; mp: number; ap: number }
  | { type: 'DEATH'; unitId: string }
  | { type: 'SUMMON'; unit: Unit }
  | { type: 'TRAP_PLACED'; trap: Trap }
  | { type: 'TRAP_TRIGGERED'; trapId: string; at: Hex }
  | { type: 'SKIP'; unitId: string; reason: string }
  | { type: 'FACE'; unitId: string; facing: number }
  | { type: 'LOG'; text: string; tone?: LogTone };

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
