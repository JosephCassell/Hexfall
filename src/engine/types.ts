import type { Hex } from './hex';

export type Team = 'hero' | 'enemy';
/**
 * Special traits. Flying: ignores lava, pits, spikes and traps (can stand on them). Big: can't fall into pits.
 * Volatile: explodes when set on fire. Mindless: always takes the shortest path to a hero, hazards and pits included.
 * Object: a structure — never moves, can't be pushed.
 */
export type UnitAttribute =
  | 'flying'
  | 'big'
  | 'volatile'
  | 'mindless'
  | 'object'
  | 'frail'
  | 'skeleton'
  | 'one_eyed'
  | 'brittle_aftermath'
  | 'exposed_core'
  | 'bloodshield'
  | 'mage_purge'
  | 'phase_flicker'
  | 'shadow_cloak'
  | 'steady_aim'
  | 'loot_carrier'
  | 'heavy';
export type HeroClassId = 'guardian' | 'archer' | 'mage' | 'rogue' | 'cleric';
/**
 * rubble: costs 1 extra MP to enter. spikes: 4 damage to whoever steps on it. barrel: an oil barrel that blocks
 * movement and explodes when a fire attack touches it. ley_conduit: contested rune floor granting Shield & resource
 * at turn end. storm_pylon: conductive obelisk that discharges lightning AoE when struck by lightning.
 * brazier: tall iron stand of burning coals that blocks movement and topples away from melee/push hits.
 */
export type Terrain = 'floor' | 'pillar' | 'lava' | 'pit' | 'rubble' | 'spikes' | 'barrel' | 'ley_conduit' | 'storm_pylon' | 'brazier';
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
  | 'gem'
  | 'helm'
  | 'amulet'
  | 'cloak'
  | 'armor'
  | 'ring';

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
  | 'guard'
  | 'elusive'
  | 'veil'
  | 'focus'
  | 'chill';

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
  mpPenalty?: boolean;
  taunt?: boolean;
  /** Reacts to foes moving within range of its basic attack; potency = reactions left. */
  guard?: boolean;
  /** Each stack automatically dodges one incoming attack (area attacks excepted), then is used up. */
  elusive?: boolean;
  /**
   * Extra % dodge while it lasts; potency = how many more foe attacks it covers. Each single-target attack a foe
   * aims at the unit uses one up, whether it lands or not (area attacks can't be dodged and don't use it).
   */
  dodgeBonus?: number;
  /** Extra % critical hit chance on the next attack (potency = % bonus); cleared after attacking. */
  critBonus?: boolean;
  /** Kind of damage its per-turn ticks deal. */
  damageType?: DamageType;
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

export type StanceId = 'sentinel' | 'bastion' | 'vanguard';

export type Effect =
  | {
      type: 'damage';
      amount: number;
      perLevel?: number;
      bonusVsStatus?: { status: StatusId; amount: number };
      /** Extra damage when the caster is in `stance`. */
      bonusInStance?: { stance: StanceId; amount: number };
      /** Extra damage per enemy pushed or pulled by the caster earlier this turn. */
      perPushThisTurn?: number;
      /** Extra damage equal to this share of the caster's current Shield. */
      shieldRatio?: number;
      /** Extra damage when the hit is a backstab (attacker directly behind the target's facing). */
      backstabBonus?: number;
      /** Extra damage against targets currently holding Shield. */
      bonusVsShield?: number;
      /** Extra damage against magic-using targets (units with magical attacks or Mana/Zeal). */
      bonusVsMage?: number;
      /** Heal the caster for this share of the damage actually dealt (1 = all of it). */
      lifesteal?: number;
      /** Give the caster this many AP back when the hit kills its target. */
      refundApOnKill?: number;
      /** The caster gains this much mana for each foe the hit connects with (only foes with `ifStatus`, if set). */
      manaOnHit?: { amount: number; ifStatus?: StatusId };
      /** The caster gains this much Malice for each foe the hit connects with (only foes with `ifStatus`, if set). */
      maliceOnHit?: { amount: number; ifStatus?: StatusId };
      /** The caster gains this much Zeal for each foe the hit connects with (only foes with `ifStatus`, or only when no Zeal was spent if `ifNoZealSpent`). */
      zealOnHit?: { amount: number; ifStatus?: StatusId; ifNoZealSpent?: boolean };
      /** Extra damage per point of mana spent on the cast (abilities with `spendsAllMana`). */
      perManaSpent?: number;
      /** Extra damage per point of Malice spent on the cast (abilities with `spendsAllMalice`). */
      perMaliceSpent?: number;
      /** Extra damage per point of Zeal spent on the cast (`spendsAllZeal` or `variableZeal`). */
      perZealSpent?: number;
      /** Extra % critical hit chance for this hit (e.g. 25 for +25%, 100 for guaranteed crit). */
      critBonus?: number;
      /** Extra % critical hit chance when the target has `status`. */
      critBonusVsStatus?: { status: StatusId; amount: number };
      affects?: Affects;
    }
  | { type: 'heal'; amount: number; perLevel?: number; perZealSpent?: number; affects?: Affects }
  | { type: 'shield'; amount: number; perLevel?: number; affects?: Affects }
  | { type: 'push'; distance: number; pull?: boolean; affects?: Affects; skipOnReaction?: boolean }
  | ({ type: 'status'; perLevel?: number; affects?: Affects; skipOnReaction?: boolean } & StatusApplication)
  | { type: 'cleanse'; affects?: Affects }
  | { type: 'resource'; mp?: number; ap?: number; mana?: number; malice?: number; prep?: number; zeal?: number; affects?: Affects }
  | { type: 'clarity'; amount: number }
  | { type: 'stance'; stance: StanceId }
  | { type: 'teleport' }
  | { type: 'dash' }
  | { type: 'swap' }
  | { type: 'trap'; damage: number; perLevel?: number; status?: StatusApplication; radius?: number }
  | { type: 'summon'; enemyId: string; count: number };

/**
 * Every hit is physical (blades, arrows, claws, falling rocks), magical (spells, curses, fire) or both
 * (enchanted weapons). A unit resistant to one kind (90%) still takes a hit that is both in full.
 */
export type DamageType = 'physical' | 'magical' | 'both';
/**
 * Elemental flavour a hit can carry on top of its kind (an ability can carry several).
 */
export type DamageElement = 'fire' | 'frost' | 'holy' | 'lightning';
/** The two pure damage kinds a unit can resist (90% reduction). */
export type DamageKind = 'physical' | 'magical';
/** Damage kinds or elements a unit can resist (-50%) or be weak to (+50%). */
export type DamageResistance = DamageKind | DamageElement;

export type ProjectileKind = 'arrow' | 'fireball' | 'frost' | 'lightning' | 'holy' | 'dagger' | 'shadow' | 'void' | 'bone' | 'hook';
export type VfxKind = 'slash' | 'smash' | 'pulse' | 'fire' | 'frost' | 'holy' | 'shadow' | 'arcane' | 'heal' | 'poison' | 'void' | 'lightning' | 'none';

export type AbilityOwner = HeroClassId | 'universal' | 'blood' | 'enemy' | 'consumable';

/**
 * Always-on techniques that sit in a kit slot but are never cast. `bonus` / `perLevel` scale with the
 * ability's level like damage does.
 */
export type AbilityPassive =
  /** Backstabs multiply damage by this much more (BACKSTAB_MULT + bonus). */
  | { kind: 'backstabDamage'; bonus: number; perLevel?: number }
  /** Backstabs deal extra multiplier damage against targets with `status`. */
  | { kind: 'backstabVsStatus'; status: StatusId; bonus: number; perLevel?: number }
  /** Every backstab you land applies Bleed. */
  | { kind: 'bleedOnBackstab'; potency: number; potencyPerLevel?: number; duration: number }
  /** Every backstab you land grants this many stacks of Elusive. */
  | { kind: 'elusiveOnBackstab'; stacks: number }
  /** Attacks from behind, behind-left and behind-right all count as backstabs. */
  | { kind: 'rearArc' }
  /** Each foe attack that misses you or is dodged gives this much mana (and, from level 2, Shield). */
  | { kind: 'manaWhenMissed'; amount: number; shieldPerLevel?: number }
  /** Each foe attack that misses you or is dodged gives this much Malice (and, from level 2, Shield). */
  | { kind: 'maliceWhenMissed'; amount: number; shieldPerLevel?: number }
  /** Raises max mana and starts every fight with extra mana. */
  | { kind: 'manaReserve'; maxMana: number; startMana: number; startManaPerLevel?: number }
  /** Raises max Malice and starts every fight with extra Malice. */
  | { kind: 'maliceReserve'; maxMalice: number; startMalice: number; startMalicePerLevel?: number }
  /** Gain +% dodge for each point of Malice you currently hold. */
  | { kind: 'dodgePerMalice'; dodge: number; dodgePerLevel?: number }
  /** While you hold at least `minMalice` Malice: +`dodge`% dodge and `areaReduction` less damage from area attacks. */
  | { kind: 'mistForm'; minMalice: number; dodge: number; dodgePerLevel?: number; areaReduction: number; areaReductionPerLevel?: number }
  /**
   * Each foe your magical damage hits gives `shieldPerHit` Shield, and lifesteal healing past max HP becomes
   * Shield; neither raises your Shield above `cap`.
   */
  | { kind: 'hungeringDark'; shieldPerHit: number; shieldPerHitPerLevel?: number; cap: number; capPerLevel?: number }
  /** Removes Spell Focus (`spendsAllAp`) from the unit's spells so they only spend their listed AP cost. */
  | { kind: 'noSpellFocus' }
  /** Freezing, stunning or rooting a foe also applies Vulnerable for `duration` turns. */
  | { kind: 'vulnerableOnCc'; duration: number }
  /** Grants +% critical hit chance and increases critical hit damage multiplier (CRIT_MULT + mult). */
  | { kind: 'critMastery'; chance: number; chancePerLevel?: number; mult: number; multPerLevel?: number }
  /** Bonus % crit chance and flat damage per hex beyond `minDist`. */
  | { kind: 'longshot'; minDist: number; critPerHex: number; critPerHexPerLevel?: number; dmgPerHex: number; dmgPerHexPerLevel?: number }
  /** First critical hit each turn refunds `ap` AP. */
  | { kind: 'apOnCrit'; ap: number }
  /** Bonus % critical hit chance against Rooted, Stunned or Frozen foes. */
  | { kind: 'critOnCc'; critBonus: number; critBonusPerLevel?: number }
  /** Area attacks apply Bleed to every foe they hit. */
  | { kind: 'areaBleed'; potency: number; potencyPerLevel?: number; duration: number }
  /** Restore Prep when an area attack hits at least `minHits` foes. */
  | { kind: 'areaPrep'; minHits: number; amount: number }
  /** Foes killed by your area attacks or traps burst, dealing damage and Bleed to adjacent foes. */
  | { kind: 'shrapnelOnKill'; radius: number; damage: number; damagePerLevel?: number; bleed: number; bleedDuration: number }
  /** Guardian: attacks deal +`amount` damage per enemy pushed or pulled this turn. */
  | { kind: 'damagePerPush'; amount: number; perLevel?: number }
  /** Guardian: collisions from pushes and pulls deal +`amount` extra damage. */
  | { kind: 'bumpDamage'; amount: number; perLevel?: number }
  /** Guardian: pushing or pulling an enemy deals `amount` physical damage to it. */
  | { kind: 'damageOnPush'; amount: number; perLevel?: number }
  /** Guardian: gain +`armor` Armor; while in Bastion, melee attackers take `thornsInBastion` damage. */
  | { kind: 'fortified'; armor: number; armorPerLevel?: number; thornsInBastion: number; thornsPerLevel?: number }
  /** Guardian: taunting an enemy grants Shield; Guarding or reacting heals HP. */
  | { kind: 'wardenAura'; shieldOnTaunt: number; shieldPerLevel?: number; healOnGuard: number; healPerLevel?: number }
  /** Guardian: in Bastion, gain extra Armor and heal HP at the end of your turn. */
  | { kind: 'bastionRegen'; healEndTurn: number; healPerLevel?: number; bonusArmor: number; bonusArmorPerLevel?: number }
  /** Guardian: shifting stance grants Shield, and leaving Bastion heals HP. */
  | { kind: 'stanceFlow'; shieldOnShift: number; shieldPerLevel?: number; healOnExitBastion: number; healPerLevel?: number }
  /** Cleric: healing and shielding effects restore/grant extra HP/Shield. */
  | { kind: 'healShieldBonus'; amount: number; perLevel?: number }
  /** Cleric: start combat with extra Zeal, and spending Zeal heals allies within `radius` per Zeal spent. */
  | { kind: 'zealSpendHeal'; amount: number; perLevel?: number; radius: number; startZeal: number; startZealPerLevel?: number }
  /** Cleric: gain +`armor` Armor, and gain Shield whenever you gain Zeal. */
  | { kind: 'zealArmor'; armor: number; armorPerLevel?: number; shieldOnZeal: number; shieldPerLevel?: number }
  /** Cleric: raise max Zeal, start combat with extra Zeal, and deal bonus attack damage per Zeal held. */
  | { kind: 'zealMight'; maxZeal: number; startZeal: number; startZealPerLevel?: number; dmgPerZeal: number; dmgPerLevel?: number };

export type SubclassId = 'marksman' | 'bombardier' | 'evoker' | 'hexbinder' | 'assassin' | 'umbral' | 'juggernaut' | 'warden' | 'luminary' | 'templar';

export interface AbilityDef {
  id: string;
  name: string;
  owner: AbilityOwner;
  subclass?: SubclassId;
  rarity: 'starter' | 'common' | 'rare' | 'legendary';
  icon: IconId;
  flavor: string;
  apCost: number;
  /** Heroes only: mana spent on cast (heroes hold 0–3 mana, +1 at the start of each turn). */
  manaCost: number;
  /** Blood abilities: HP spent on cast (requires strictly more than `hpCost` HP). */
  hpCost?: number;
  /** Rogue only: Malice spent on cast. */
  maliceCost?: number;
  /** Cleric only: Zeal spent on cast. */
  zealCost?: number;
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
  /** Passive techniques are never cast: they take effect while the unit carries them. */
  passive?: AbilityPassive;
  /** Highest level this ability can be upgraded to (default MAX_ABILITY_LEVEL). */
  maxLevel?: number;
  /** Casting spends every AP the caster has left (so it can't be cast twice in a turn). */
  spendsAllAp?: boolean;
  /** Archer only: Prep spent on cast (replaces Mana for Archer setup & heavy shots). */
  prepCost?: number;
  /** Guardian only: castable only while in this stance (how Guardians use universal techniques). */
  requiresStance?: StanceId;
  /** Casting spends all the caster's mana (`manaCost` is the minimum needed); see `perManaSpent`. */
  spendsAllMana?: boolean;
  /** Casting spends all the caster's Malice (`maliceCost` is the minimum needed); see `perMaliceSpent`. */
  spendsAllMalice?: boolean;
  /** Casting spends all the caster's Zeal (`zealCost` is the minimum needed); see `perZealSpent`. */
  spendsAllZeal?: boolean;
  /** Player may choose 0 or more extra Zeal to infuse into this cast; see `perZealSpent`. */
  variableZeal?: boolean;
  /** Guardian only: player chooses any other stance to shift into on cast. */
  variableStance?: boolean;
  /** If set, this ability can replace the listed starter ability in slot 0 (e.g. `['r_backstab']`), becoming the hero's Guard reaction attack. */
  replaces?: string[];
  /** Hero stat that boosts this ability's damage (swords: strength, daggers/bows: dexterity, spells: intellect). */
  scaling?: DamageStat;
  /** What kind of damage this ability's damage effects deal (filled in by the ability builder). */
  damageType?: DamageType;
  /** Elements this ability's damage carries (e.g. Smite: fire and holy). */
  elements?: DamageElement[];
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
  | { kind: 'thorns'; amount: number }
  /** Backstabs ignore the target's armor. */
  | { kind: 'backstabPierce' }
  /** Backstabs apply Bleed. */
  | { kind: 'backstabBleed'; potency: number; duration: number }
  /** The first backstab you land each turn restores mana. */
  | { kind: 'backstabMana'; amount: number }
  /** Each attack that misses you (miss, dodge or block) gives this much extra MP on your next turn. */
  | { kind: 'mpWhenMissed'; amount: number }
  /** Killing a foe grants MP at once. */
  | { kind: 'mpOnKill'; amount: number }
  /** Killing a foe resets this ability's cooldown. */
  | { kind: 'resetOnKill'; abilityId: string }
  /** Begin every fight with this much mana. */
  | { kind: 'startMana'; amount: number }
  /** Raises max mana. */
  | { kind: 'maxMana'; amount: number }
  /** Heal for this share of the magical damage your attacks deal. */
  | { kind: 'magicLifesteal'; pct: number }
  /** Weapon attacks (strength / dexterity abilities) deal both physical and magical damage. */
  | { kind: 'weaponBoth' }
  /** Casting a 0 AP ability restores mana, once per turn. */
  | { kind: 'manaOnFreeCast'; amount: number }
  /** The first time each fight you drop below half HP, gain mana. */
  | { kind: 'manaAtHalfHp'; amount: number }
  /** Extra damage added to area attacks. */
  | { kind: 'areaDamageBonus'; amount: number }
  /** Restore mana when an area attack hits at least `minHits` foes. */
  | { kind: 'manaOnMultiHit'; minHits: number; amount: number }
  /** Restore mana when you Freeze, Stun or Root a foe. */
  | { kind: 'manaOnCc'; amount: number }
  /** Weakened, Vulnerable and Rooted you apply last this many extra turns. */
  | { kind: 'debuffDurationBonus'; amount: number }
  /** Extra % critical hit chance. */
  | { kind: 'critChance'; amount: number }
  /** Extra critical hit damage multiplier (e.g. 0.25 = +25% crit damage). */
  | { kind: 'critDamage'; amount: number }
  /** The first critical hit you land each turn restores mana. */
  | { kind: 'critMana'; amount: number }
  /** Critical hits apply Bleed. */
  | { kind: 'critBleed'; potency: number; duration: number }
  /** Critical hits ignore the target's armor. */
  | { kind: 'critPierce' }
  /** Guardian: start every fight in Bastion stance. */
  | { kind: 'bastionStart' }
  /** Guardian: gain Shield whenever you shift stances. */
  | { kind: 'stanceShiftShield'; amount: number }
  /** Guardian: gain MP whenever you shift stances. */
  | { kind: 'mpOnStanceShift'; amount: number }
  /** Guardian: extra Armor while in Bastion. */
  | { kind: 'bastionArmorBonus'; amount: number }
  /** Guardian: all pushes and pulls move foes extra hexes. */
  | { kind: 'pushDistanceBonus'; amount: number }
  /** Guardian: collisions from pushes and pulls deal extra damage. */
  | { kind: 'bumpDamageBonus'; amount: number }
  /** Guardian: attacks deal extra damage per foe pushed or pulled this turn. */
  | { kind: 'damagePerPush'; amount: number }
  /** Guardian: foes you push or pull become Vulnerable. */
  | { kind: 'vulnerableOnPush'; duration: number }
  /** Guardian: extra Guard reactions when ending turn in Sentinel or Guarding. */
  | { kind: 'extraGuardReaction'; amount: number }
  /** Guardian: `abilityId` keeps its push on Guard reactions while in `stance` stance. */
  | { kind: 'reactionPush'; abilityId: string; stance: StanceId }
  /** Guardian: Guard reaction attacks deal extra damage. */
  | { kind: 'guardDamageBonus'; amount: number }
  /** Guardian: gain Shield whenever you Taunt a foe. */
  | { kind: 'shieldOnTaunt'; amount: number }
  /** Guardian: healing abilities restore extra HP. */
  | { kind: 'healBonus'; amount: number }
  /** Guardian: keep a percentage of Shield at the start of each turn. */
  | { kind: 'retainShieldPct'; pct: number }
  /** Cleric: raises max Zeal. */
  | { kind: 'maxZeal'; amount: number }
  /** Cleric: start each fight with extra Zeal. */
  | { kind: 'startZeal'; amount: number }
  /** Cleric: killing a foe grants Zeal. */
  | { kind: 'zealOnKill'; amount: number }
  /** Cleric: applying hard CC grants Zeal. */
  | { kind: 'zealOnCc'; amount: number }
  /** Cleric: Smite gains extra damage per Zeal spent. */
  | { kind: 'smiteZealBonus'; amount: number }
  /** Cleric: blocking an attack grants Zeal. */
  | { kind: 'zealOnBlock'; amount: number }
  /** Cleric: hitting `minHits`+ foes with an area attack grants Zeal. */
  | { kind: 'zealOnMultiHit'; minHits: number; amount: number }
  /** Cleric: spending Zeal grants Shield per Zeal spent. */
  | { kind: 'shieldOnZealSpend'; amount: number }
  /** Cleric: casting a 0 AP ability grants Zeal (once per turn). */
  | { kind: 'zealOnFreeCast'; amount: number }
  /** Cleric: healing and shielding abilities restore/grant extra HP/Shield. */
  | { kind: 'healShieldBonus'; amount: number }
  /** Archer: your first move each turn does not break Steady. */
  | { kind: 'steadyMove' }
  /** Rogue: raises max Malice. */
  | { kind: 'maxMalice'; amount: number }
  /** Rogue: start each fight with extra Malice. */
  | { kind: 'startMalice'; amount: number }
  /** Rogue: killing a foe grants Malice. */
  | { kind: 'maliceOnKill'; amount: number }
  /** Rogue: the first backstab you land each turn grants Malice. */
  | { kind: 'backstabMalice'; amount: number }
  /** Rogue: casting a 0 AP ability grants Malice (once per turn). */
  | { kind: 'maliceOnFreeCast'; amount: number }
  /** Rogue: each enemy attack that misses you or is dodged grants Malice. */
  | { kind: 'maliceWhenMissed'; amount: number }
  /** Rogue: hitting `minHits`+ foes with an area attack grants Malice. */
  | { kind: 'maliceOnMultiHit'; minHits: number; amount: number }
  /** Rogue: spending Malice grants Shield per Malice spent. */
  | { kind: 'shieldOnMaliceSpend'; amount: number }
  /** Rogue: Malice-spending attacks deal extra damage per Malice spent. */
  | { kind: 'maliceSpendDamageBonus'; amount: number };

export type ItemKind =
  | 'sword'
  | 'shield'
  | 'dagger'
  | 'bow'
  | 'staff'
  | 'mace'
  | 'gauntlets'
  | 'helm'
  | 'armor'
  | 'cloak'
  | 'boots'
  | 'amulet'
  | 'ring'
  /** Small charms: worn at the neck or on the ring finger. */
  | 'trinket'
  /** Carried in the backpack and used up by its effect; never worn. */
  | 'consumable';

/** Where a hero wears an item. */
export type EquipSlot = 'head' | 'neck' | 'cloak' | 'torso' | 'mainHand' | 'offHand' | 'ring' | 'feet';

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
  /** Consumed after a fight the carrier fell in to revive them (REVIVE_HP_PCT HP, no draft). Can't be sold. */
  revive?: boolean;
  /** Castable backpack consumable: ability id resolved when used in combat (1 AP, or 1 Prep for Archer). */
  consumableAbility?: string;
  /** Explicit Merchant buy price override (defaults by rarity). */
  price?: number;
  passives?: Passive[];
}

/** A specific item a hero carries; `stats` starts as the def's and is changed by corruption. */
export interface ItemInstance {
  uid: string;
  defId: string;
  stats: StatMods;
  /** Times corrupted at an altar. */
  corrupted: number;
  /** Equipped items: the slot it is worn in. */
  slot?: EquipSlot;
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
  /** Legendary techniques: only ever offered by boss drafts, and rarely. */
  legendary?: string[];
  /** Innate class passive always active on every hero of this class. */
  innate: { name: string; description: string };
  names: string[];
}

export type EnemyAi = 'melee' | 'ranged' | 'support';

export interface EnemyDef {
  id: string;
  name: string;
  description: string;
  maxHp: number;
  mp: number;
  /** Action points per turn (defaults to 2; Bosses and Solo Elites carry 3 AP). */
  ap?: number;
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
  /** Damage kinds that can't hurt it (a hit that is both physical and magical still lands). */
  immune?: DamageKind[];
  /** Damage kinds or elements it resists by 50%. */
  resist?: DamageResistance[];
  /** Damage kinds or elements it is weak to (+50% damage taken). */
  weak?: DamageResistance[];
  /** Status effects this unit is immune to. */
  statusImmune?: StatusId[];
  /** Gold dropped when slain (summoned enemies never drop gold). */
  gold: number;
  /** Dedicated Elite Guard mini-boss. */
  elite?: boolean;
  /** Innate stat overrides (e.g. armor, dodge). */
  stats?: Partial<UnitStats>;
  /** Innate thorns damage reflected on melee/adjacent hits. */
  thorns?: number;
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
  /** Heroes only (enemies and Rogue have 0 max). */
  mana: number;
  maxMana: number;
  /** Rogue only: gained on hit (+1) and backstab (+2), spent on finishers and shadow arts. */
  malice?: number;
  maxMalice?: number;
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
  elite?: boolean;
  stable: boolean;
  /** The unit that raised this one (summons). */
  summonerId?: string;
  /** Item passives (heroes). */
  passives?: Passive[];
  /** Dev room: takes damage but never loses HP (pits and chasms still kill it). */
  immortal?: boolean;
  /** Dev room: skips its turns (a training dummy). */
  dormant?: boolean;
  /** Tutorial: a pit's edge stops it like a wall when it's pushed (as for big units), so it can't be knocked in. */
  noFall?: boolean;
  /** Damage kinds that can't hurt it. */
  immune?: DamageKind[];
  /** Damage kinds or elements it resists by 50%. */
  resist?: DamageResistance[];
  /** Damage kinds or elements it is weak to (+50% damage taken). */
  weak?: DamageResistance[];
  /** Status effects this unit is immune to. */
  statusImmune?: StatusId[];
  /** Unit ID whose magical attack stripped this unit's physical resistance until the start of that unit's next turn. */
  immuneSuppressedBy?: string;
  /** Already gained mana from a backstab this turn (Bandit's Ring). */
  backstabManaUsed?: boolean;
  /** Extra MP waiting for the unit's next turn (Mirror-Edge Cloak). */
  bonusMp?: number;
  /** Already gained mana from a 0 AP cast this turn (Censer of Night). */
  freeCastManaUsed?: boolean;
  /** Already gained mana from dropping below half HP this fight (Abyssal Heart). */
  halfHpManaUsed?: boolean;
  /** Base % critical hit chance (0–100). */
  critChance?: number;
  /** Already refunded AP from a critical hit this turn (Hair Trigger). */
  critApUsed?: boolean;
  /** Already gained mana from a critical hit this turn (Hawkseye Hood / Deadeye Monocle). */
  critManaUsed?: boolean;
  /** Archer only: Prep remaining this turn / per turn (spent on moving or heavy/setup shots). */
  prep?: number;
  maxPrep?: number;
  /** Archer only: true until the Archer moves this turn (+20% crit, full range & AoE size). */
  steady?: boolean;
  /** Archer only: already used the free Steady-preserving move from `steadyMove` this turn. */
  steadyMoveUsed?: boolean;
  /** Cleric only: persistent Zeal pool generated by helping allies (or Templar strikes) and spent on miracles & Smite. */
  zeal?: number;
  maxZeal?: number;
  /** Mage innate: already converted Mana to AP this turn. */
  manaToApUsed?: boolean;
  /** Rogue innate: already used Slip Away this turn. */
  slipAwayUsed?: boolean;
  /** Rogue innate: true if the hero attacked or was attacked since their last turn started (prevents Malice decay). */
  maliceEngaged?: boolean;
  /** Rogue innate: true once the hero has started their first turn (prevents Turn 1 Malice decay). */
  maliceTurnStarted?: boolean;
  /** Guardian only: current combat stance ('sentinel' | 'bastion' | 'vanguard'). */
  stance?: StanceId;
  /** Guardian innate: already manually shifted stance this turn. */
  stanceShiftUsed?: boolean;
  /** Guardian only: enemies pushed or pulled by this unit during the current turn. */
  pushesThisTurn?: number;
  /** Guardian only: free (0 AP) moves remaining this turn (from leaving Sentinel stance). */
  freeMoves?: number;
  /** Guardian only: leaving Bastion grants +20% attack damage and +1 push/pull distance for the rest of the turn. */
  bastionExitBoost?: boolean;
  /** True while resolving a Guard reaction attack. */
  reacting?: boolean;
  /** Heroes only: usable backpack consumables carried into this combat (synced back to backpack afterward). */
  consumables?: ItemInstance[];
  /** Bosses & Elites: rounds remaining before they can be Taunted again. */
  tauntImmuneTurns?: number;
  /** Bosses only: true once their 50% HP phase shift has triggered. */
  bloodied?: boolean;
  /** Loot Carrier only: turns acted so far (slips into a rift after LOOT_CARRIER_TURNS). */
  fleeTurns?: number;
}

export interface Tile {
  hex: Hex;
  terrain: Terrain;
  /** Temporary terrain override (e.g. spilled brazier embers) that reverts after `turnsLeft` rounds. */
  tempTerrain?: { revertTo: Terrain; turnsLeft: number };
}

export interface Trap {
  id: string;
  pos: Hex;
  team: Team;
  damage: number;
  status?: StatusApplication;
  radius?: number;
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
  crit: boolean;
  /** A hit on this unit was a damage kind it resists (90% reduction). */
  immune?: boolean;
  /** Chance (0–1) the attack connects with this unit, when it can be missed, dodged or blocked. */
  hitChance?: number;
  /** Chance (0–1) the attack critically strikes this unit, when 0 < crit < 1. */
  critChance?: number;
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

export type VaultFeatureKind = 'reliquary' | 'frozenChest' | 'pushLock' | 'wardedChest' | 'lever';
export type VaultFeatureState = 'active' | 'claimed' | 'smashed' | 'collapsed';

export interface VaultFeature {
  id: string;
  kind: VaultFeatureKind;
  pos: Hex;
  state: VaultFeatureState;
  item: ItemInstance;
}

/** Treasure chest left behind once a vault trigger is solved; a hero walks onto it to take the item. */
export interface VaultChest {
  id: string;
  /** The trigger that raised it. */
  featureId: string;
  pos: Hex;
  item: ItemInstance;
  /** Whether the trigger was forced open (the curse already landed on whoever smashed it). */
  smashed: boolean;
}

/** Scattered gold a hero picks up by walking over it. */
export interface VaultCoin {
  id: string;
  pos: Hex;
  gold: number;
}

export interface VaultCollected {
  heroId: string;
  item: ItemInstance;
  smashed: boolean;
}

/** Collapsing vault: reach the far exit within `maxRounds`, claiming skill-gated loot along the way. */
export interface VaultState {
  maxRounds: number;
  exitHexes: Hex[];
  /** Hexes telegraphed to collapse into pits at the end of the current round. */
  collapseNext: Hex[];
  /** Heroes who started in the vault. */
  entrantIds: string[];
  /** Heroes who have reached an exit hex and escaped. */
  escapedIds: string[];
  features: VaultFeature[];
  /** Chests raised by solved triggers, waiting to be walked over. */
  chests: VaultChest[];
  /** Gold piles still on the floor. */
  coins: VaultCoin[];
  /** Gold picked up from coin piles so far. */
  gold: number;
  collected: VaultCollected[];
  /** Curses picked up by smashing features, applied for the next combat. */
  curses: Record<string, StatusApplication[]>;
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
  /** Seed the room was built from (Restart Level rebuilds it). Missing in older saves. */
  seed?: number;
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
  /** Tutorial: hero attacks always connect (no miss, dodge or block), so a lesson never hinges on a roll. */
  sureHits?: boolean;
  /** Collapsing vault room: race to the exit past a few guards. */
  vault?: VaultState;
  /** Run modifier: multiplier on enemy max HP (default 1). */
  enemyHpMult?: number;
  /** Run modifier: multiplier on gold dropped by enemies (default 1). */
  goldMult?: number;
  /** Flat bonus gold awarded on victory (e.g. Trial by Fire). */
  bonusGold?: number;
  /** Enemy ids (e.g. Loot Carrier) that escaped through a rift rather than being slain. */
  escapedEnemyIds?: string[];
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
  /** Equipped items, each with its `slot`. */
  items: ItemInstance[];
  /** Carried but not worn: BACKPACK_SIZE spaces, null = empty. */
  backpack: (ItemInstance | null)[];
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
export type RoomKind = 'combat' | 'encounter' | 'campfire' | 'merchant';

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
  /** Encounter doors: the '?' leads to a Collapsing Vault. */
  vault?: boolean;
  /** Short hints shown on the door. */
  tags: string[];
  /** Scouted: the enemies waiting inside (enemy ids, boss first). */
  enemies?: string[];
  scouted?: boolean;
}

export type HexNodeKind = 'start' | 'boss' | RoomKind;

/** One hex chamber on an Act's hex-crawl map. */
export interface HexMapNode {
  hex: Hex;
  col: number;
  row: number;
  kind: HexNodeKind;
  /** Rolled door contents (for all non-start nodes; boss nodes use the Act Boss room). */
  door?: Door;
  visited: boolean;
  scouted: boolean;
  revealed: boolean;
  glimpsed: boolean;
}

/** Per-Act hex-crawl map: navigate from startHex to bossHex before the Void closes off the path. */
export interface HexMapState {
  act: 1 | 2 | 3;
  startHex: Hex;
  bossHex: Hex;
  currentHex: Hex;
  /** Ordered hex keys visited so far, starting with startHex. */
  trail: string[];
  /** Playable chambers keyed by hexKey(hex). Absent hexes are chasm gaps. */
  nodes: Record<string, HexMapNode>;
  /** Free Scout Flares remaining in this Act. */
  freeScouts: number;
}

/** Party-wide effects that carry into later rooms. */
export interface RunBuffs {
  /** Heroes start the next fight Empowered by this much. */
  sharpen?: number;
  /** The next set of doors is scouted. */
  scout?: boolean;
}

/** Permanent run-wide modifiers applied by starting Blessings. */
export interface RunModifiers {
  /** Chosen starting blessing id (for display/tracking). */
  blessingId?: BlessingId;
  /** Multiplier on post-room healing (default 1). */
  postRoomHealMult?: number;
  /** Override max active abilities per hero (default MAX_ABILITIES). */
  maxAbilities?: number;
  /** Hide door hints, themes and tags on the Path screen. */
  blindDoors?: boolean;
  /** Multiplier on enemy max HP across the run (default 1). */
  enemyHpMult?: number;
  /** Multiplier on rare draft chance (default 1). */
  rareDraftMult?: number;
  /** Elites and Bosses drop double gold and double relic picks. */
  doubleRewards?: boolean;
  /** Heroes start combats in rooms 1..N with Weakened (3) and Burn 2 (2). */
  cursedArsenalUntilRoom?: number;
  /** Room 1 becomes an Elite Guard fight with bonus treasure + extra gold. */
  trialByFire?: boolean;
}

export type BlessingId =
  | 'merchants_purse'
  | 'quartermasters_pack'
  | 'forged_starters'
  | 'stout_hearts'
  | 'foresight'
  | 'burn_the_bridges'
  | 'blood_bought_fortune'
  | 'relic_of_the_fallen'
  | 'glass_cannon_covenant'
  | 'mastery_through_scars'
  | 'blind_descent'
  | 'cramped_pack'
  | 'marked_by_the_lich'
  | 'cursed_arsenal'
  | 'trial_by_fire';

export type BlessingTier = 'boon' | 'pact';

export interface BlessingChoiceOffer {
  id: BlessingId;
  /** Pre-rolled per-hero ability choices (foresight, burn_the_bridges, cramped_pack). */
  abilityOffers?: Record<string, string[]>;
  /** Pre-rolled items (relic_of_the_fallen: 3 boss relics; cursed_arsenal: 2 boss relics). */
  relicOffers?: ItemInstance[];
}

/** One room the party has been through, for the run-progress hover cards. */
export interface RoomRecord {
  room: number;
  kind: 'combat' | 'elite' | 'boss' | 'ambush' | 'vault' | 'campfire' | 'merchant' | 'encounter';
  title: string;
  /** What was there and what happened, one short line each. */
  lines: string[];
}

/** The starting Blessing the run took (kept so the top bar can remind the player). */
export interface ChosenBlessing {
  id: BlessingId;
  /** What applying it actually did (e.g. which hero gained what). */
  summary: string | null;
}

export interface BlessingState {
  choices: BlessingChoiceOffer[];
  selectedId: BlessingId | null;
  step: 'choose' | 'pick' | 'summary';
  summaryText: string | null;
}
export type Boon = { stat: StatId; amount: number };

/** A pre-rolled corruption: one stat goes up, another goes down. */
export interface Corruption {
  gain: Boon;
  loss: Boon;
}

/** Training costs: lose a share of max HP now, or skip the healing after the next fight. */
export type TrainingCost = 'tax' | 'noHeal';

export type MerchantTier = 'regular' | 'rare' | 'legendary' | 'consumable';

export interface MerchantOffer {
  item: ItemInstance;
  price: number;
  tier: MerchantTier;
  sold?: boolean;
}

/** Non-combat rooms. */
export type Encounter =
  | { kind: 'spring'; healPct: number }
  /** `bonus`: spoils after a fight (elite guard / objective), not a room of its own. */
  | { kind: 'treasure'; items: ItemInstance[]; bonus?: boolean; boss?: boolean; picks?: number }
  | { kind: 'shrine'; boons: Boon[] }
  | { kind: 'altar'; offers: Record<string, Corruption> }
  | { kind: 'bloodShrine'; abilities: string[]; hpPct: number; maxHpLoss: number }
  /** `rares`: per hero, a rare technique they could swap a starter for. `itemBuffs`: pre-rolled stat buff per worn item uid. */
  | { kind: 'training'; rares: Record<string, string>; itemBuffs: Record<string, Boon>; taxPct: number; claimed?: string[] }
  | { kind: 'campfire'; restPct: number; sharpen: number }
  | {
      kind: 'merchant';
      stock: MerchantOffer[];
      rerollCost: number;
      healCost: number;
      healPct: number;
      healed?: boolean;
    }
  | { kind: 'recruit'; candidates: HeroRunState[] }
  | { kind: 'vault'; escapedIds: string[]; lostIds: string[]; collected: VaultCollected[]; cursedIds: string[]; gold?: number };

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
      crit: boolean;
      damageType?: DamageType;
      /** Elements the hit carried (fire, holy…). */
      elements?: DamageElement[];
      /** The target resists this kind of damage: only 10% landed. */
      immune?: boolean;
    }
  | { type: 'HEAL'; unitId: string; amount: number; hp: number }
  | { type: 'SHIELD'; unitId: string; amount: number; shield: number }
  | { type: 'PUSH'; unitId: string; from: Hex; to: Hex }
  | { type: 'BUMP'; unitId: string; at: Hex }
  | { type: 'BARREL_PUSH'; from: Hex; to: Hex }
  | { type: 'BARREL_BUMP'; at: Hex }
  | { type: 'STATUS'; unitId: string; status: StatusId; duration: number; potency: number }
  | { type: 'CLEANSE'; unitId: string }
  | {
      type: 'RESOURCE';
      unitId: string;
      mp: number;
      ap: number;
      mana?: number;
      malice?: number;
      prep?: number;
      zeal?: number;
      hp?: number;
      newHp?: number;
    }
  | { type: 'STANCE'; unitId: string; from: StanceId; to: StanceId }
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
  | { type: 'ESCAPE'; unitId: string; at: Hex }
  | { type: 'VAULT_FEATURE'; featureId: string; pos: Hex; outcome: 'claimed' | 'smashed' | 'collapsed'; unitId?: string; item?: ItemInstance }
  | { type: 'VAULT_CHEST'; chest: VaultChest }
  | { type: 'VAULT_PICKUP'; lootId: string; pos: Hex; unitId?: string; gold?: number; item?: ItemInstance; lost?: boolean }
  | { type: 'LOG'; text: string; tone?: LogTone };

export type ComboId = 'shatter' | 'extinguish' | 'thaw' | 'rupture' | 'detonate' | 'uproot' | 'purge' | 'conduit';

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
