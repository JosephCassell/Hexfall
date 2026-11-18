import type { HeroClassId, ItemDef, StatId } from '../types';

const ITEM_LIST: ItemDef[] = [
  // ---------------------------------------------------------------- starter gear
  { id: 'apprentice_staff', name: 'Apprentice Staff', kind: 'staff', icon: 'staff', starter: true, flavor: 'Hums faintly when spells are near.', stats: { intellect: 2 } },
  {
    id: 'kite_shield',
    name: 'Kite Shield',
    kind: 'shield',
    icon: 'shield',
    starter: true,
    flavor: 'Dented, dependable, and very heavy.',
    stats: { armor: 1 },
    block: { front: 40, frontLeft: 40 },
  },
  {
    id: 'arming_sword',
    name: 'Arming Sword',
    kind: 'sword',
    icon: 'sword',
    starter: true,
    flavor: 'A soldier\u2019s blade, balanced for one hand.',
    stats: { strength: 2 },
    block: { frontRight: 20 },
  },
  { id: 'left_dagger', name: 'Left-Hand Dagger', kind: 'dagger', icon: 'dagger', starter: true, flavor: 'For parrying, and for the follow-up.', stats: { dexterity: 1 } },
  { id: 'right_dagger', name: 'Right-Hand Dagger', kind: 'dagger', icon: 'dagger', starter: true, flavor: 'Thin enough to find any gap in armor.', stats: { dexterity: 1 } },
  { id: 'hunting_bow', name: 'Hunting Bow', kind: 'bow', icon: 'bow', starter: true, flavor: 'Yew limbs, waxed string, a hundred notches.', stats: { dexterity: 2 } },
  {
    id: 'holy_mace',
    name: 'Holy Mace',
    kind: 'mace',
    icon: 'mace',
    starter: true,
    flavor: 'Blessed iron. The faithful hit harder than you\u2019d think.',
    stats: { intellect: 1, armor: 1 },
    block: { front: 20, frontLeft: 20, frontRight: 20 },
  },

  // ---------------------------------------------------------------- treasure
  { id: 'bastard_sword', name: 'Bastard Sword', kind: 'sword', icon: 'sword', flavor: 'Too long for one hand, too short for two.', stats: { strength: 3 }, block: { frontRight: 20 } },
  { id: 'war_hammer', name: 'War Hammer', kind: 'mace', icon: 'hammer', flavor: 'Plate armor was a suggestion.', stats: { strength: 2, armor: 1 } },
  {
    id: 'tower_shield',
    name: 'Tower Shield',
    kind: 'shield',
    icon: 'wall',
    flavor: 'Hide behind it. Everyone else does.',
    stats: { armor: 2, mobility: -1, maxHp: 4 },
    block: { front: 55, frontLeft: 55, frontRight: 25 },
  },
  { id: 'buckler', name: 'Buckler', kind: 'shield', icon: 'shield', flavor: 'Small, quick, and always in the way of a blade.', stats: { dodge: 5 }, block: { front: 30, frontLeft: 30 } },
  { id: 'gauntlets', name: 'Iron Gauntlets', kind: 'armor', icon: 'fist', flavor: 'Make every punch count double.', stats: { strength: 1, armor: 1 } },
  { id: 'stiletto', name: 'Stiletto', kind: 'dagger', icon: 'dagger', flavor: 'All point, no edge.', stats: { dexterity: 2, dodge: 5 } },
  { id: 'longbow', name: 'Elven Longbow', kind: 'bow', icon: 'bow', flavor: 'Draws smooth as silk, hits like a mule.', stats: { dexterity: 3 } },
  { id: 'quiver', name: 'Bottomless Quiver', kind: 'trinket', icon: 'arrow', flavor: 'There is always one more arrow.', stats: { dexterity: 1, maxHp: 3 } },
  { id: 'runed_staff', name: 'Runed Staff', kind: 'staff', icon: 'staff', flavor: 'The runes rearrange themselves when no one looks.', stats: { intellect: 3 } },
  { id: 'seer_orb', name: 'Seer\u2019s Orb', kind: 'trinket', icon: 'eye', flavor: 'It shows the future, mostly in fire.', stats: { intellect: 2 } },
  { id: 'prayer_beads', name: 'Prayer Beads', kind: 'trinket', icon: 'holy', flavor: 'Worn smooth by a thousand vigils.', stats: { intellect: 1, maxHp: 6 } },
  { id: 'chainmail', name: 'Chainmail', kind: 'armor', icon: 'chain', flavor: 'Jingles, but stops blades.', stats: { armor: 2, maxHp: 4 } },
  { id: 'heart_amulet', name: 'Amulet of Vigor', kind: 'trinket', icon: 'heal', flavor: 'Beats in time with its wearer.', stats: { maxHp: 10 } },
  { id: 'swift_boots', name: 'Swiftstride Boots', kind: 'boots', icon: 'boot', flavor: 'The ground seems shorter in them.', stats: { mobility: 1 } },
  { id: 'windrunner_cloak', name: 'Windrunner Cloak', kind: 'armor', icon: 'wind', flavor: 'Catches a breeze that isn\u2019t there.', stats: { mobility: 1, dodge: 10 } },
  { id: 'shadow_cloak', name: 'Shadow Cloak', kind: 'armor', icon: 'smoke', flavor: 'Blows strike where you were a moment ago.', stats: { dodge: 15 } },
  { id: 'star_gem', name: 'Star Gem', kind: 'trinket', icon: 'gem', flavor: 'A sliver of something that fell from very high.', stats: { strength: 1, dexterity: 1, intellect: 1 } },

  // ---------------------------------------------------------------- rare relics
  {
    id: 'bloodfang',
    name: 'Bloodfang',
    kind: 'dagger',
    icon: 'blood',
    rare: true,
    flavor: 'Drinks before you do.',
    stats: { dexterity: 3, dodge: 5 },
    passives: [{ kind: 'lifesteal', pct: 0.3 }],
  },
  {
    id: 'kingsbane',
    name: 'Kingsbane',
    kind: 'sword',
    icon: 'sword',
    rare: true,
    flavor: 'Forged to end a dynasty. It did.',
    stats: { strength: 3, maxHp: 4 },
    block: { frontRight: 25 },
    passives: [{ kind: 'meleePush', amount: 1 }],
  },
  {
    id: 'aegis_of_dawn',
    name: 'Aegis of Dawn',
    kind: 'shield',
    icon: 'sun',
    rare: true,
    flavor: 'Warm as morning, hard as noon.',
    stats: { armor: 2, maxHp: 4 },
    block: { front: 45, frontLeft: 45, frontRight: 15 },
    passives: [{ kind: 'startShield', amount: 4 }],
  },
  {
    id: 'void_lens',
    name: 'Void Lens',
    kind: 'trinket',
    icon: 'eye',
    rare: true,
    flavor: 'Look through it and the world looks back.',
    stats: { intellect: 3 },
    passives: [{ kind: 'manaOnKill', amount: 1 }],
  },
  {
    id: 'hearthstone',
    name: 'Hearthstone',
    kind: 'trinket',
    icon: 'gem',
    rare: true,
    flavor: 'Still warm from a fire long out.',
    stats: { maxHp: 10, armor: 1 },
    passives: [{ kind: 'spellBurn', potency: 1 }],
  },
  {
    id: 'galeweave_boots',
    name: 'Galeweave Boots',
    kind: 'boots',
    icon: 'wind',
    rare: true,
    flavor: 'Each step lands a little further than it should.',
    stats: { mobility: 2, dodge: 10 },
  },
  {
    id: 'briar_mail',
    name: 'Briar Mail',
    kind: 'armor',
    icon: 'chain',
    rare: true,
    flavor: 'Hug it and find out.',
    stats: { armor: 1, maxHp: 6 },
    passives: [{ kind: 'thorns', amount: 3 }],
  },

  // ---------------------------------------------------------------- boss relics (the Colossus drops one)
  {
    id: 'colossus_heart',
    name: 'Colossus Heart',
    kind: 'trinket',
    icon: 'heal',
    boss: true,
    flavor: 'A stone that still beats, slow as a glacier.',
    stats: { maxHp: 12, armor: 1 },
    passives: [{ kind: 'startShield', amount: 8 }],
  },
  {
    id: 'titans_knuckle',
    name: 'Titan’s Knuckle',
    kind: 'armor',
    icon: 'fist',
    boss: true,
    flavor: 'One finger-bone of the Colossus, worn like a gauntlet.',
    stats: { strength: 3 },
    passives: [{ kind: 'meleePush', amount: 1 }, { kind: 'thorns', amount: 2 }],
  },
  {
    id: 'soulfire_brand',
    name: 'Soulfire Brand',
    kind: 'staff',
    icon: 'fire',
    boss: true,
    flavor: 'Its flame burns blue, then green, then something without a name.',
    stats: { intellect: 3 },
    passives: [{ kind: 'spellBurn', potency: 2 }, { kind: 'manaOnKill', amount: 1 }],
  },
  {
    id: 'gravethirst_ring',
    name: 'Gravethirst Ring',
    kind: 'trinket',
    icon: 'blood',
    boss: true,
    flavor: 'The band tightens when blood is spilled nearby.',
    stats: { dexterity: 2, strength: 1 },
    passives: [{ kind: 'lifesteal', pct: 0.4 }],
  },
  {
    id: 'bonewrought_bulwark',
    name: 'Bonewrought Bulwark',
    kind: 'shield',
    icon: 'wall',
    boss: true,
    flavor: 'Rib-plates of the Colossus, lashed into a shield.',
    stats: { armor: 2, maxHp: 6 },
    block: { front: 50, frontLeft: 50, frontRight: 20 },
    passives: [{ kind: 'thorns', amount: 3 }, { kind: 'startShield', amount: 4 }],
  },
];

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(ITEM_LIST.map((i) => [i.id, i]));

/** Items that can drop from treasure rooms. */
export const TREASURE_POOL: string[] = ITEM_LIST.filter((i) => !i.starter && !i.rare && !i.boss).map((i) => i.id);

/** Relics a boss can drop. */
export const BOSS_RELIC_POOL: string[] = ITEM_LIST.filter((i) => i.boss).map((i) => i.id);

/** Rare relics: blood pacts and bonus treasure. */
export const RARE_POOL: string[] = ITEM_LIST.filter((i) => i.rare).map((i) => i.id);

export const STARTING_ITEMS: Record<HeroClassId, string[]> = {
  mage: ['apprentice_staff'],
  guardian: ['arming_sword', 'kite_shield'],
  rogue: ['left_dagger', 'right_dagger'],
  archer: ['hunting_bow'],
  cleric: ['holy_mace'],
};

export function getItem(id: string): ItemDef {
  const def = ITEMS[id];
  if (!def) throw new Error(`Unknown item: ${id}`);
  return def;
}

export const STAT_INFO: Record<StatId, { name: string; short: string; color: string; text: string; suffix?: string }> = {
  strength: { name: 'Strength', short: 'STR', color: '#f87171', text: '+1 damage per point to sword and shield attacks (Guardian).' },
  dexterity: { name: 'Dexterity', short: 'DEX', color: '#4ade80', text: '+1 damage per point to dagger and bow attacks (Rogue, Archer).' },
  intellect: { name: 'Intellect', short: 'INT', color: '#c084fc', text: '+1 damage per point to spells (Mage, Cleric).' },
  mobility: { name: 'Mobility', short: 'MOB', color: '#22d3ee', text: 'Movement points: hexes per move action.' },
  armor: { name: 'Armor', short: 'ARM', color: '#94a3b8', text: '\u22121 damage per point from every attack taken (a hit always does at least 1).' },
  dodge: { name: 'Dodge', short: 'DGE', color: '#fbbf24', text: '% chance to avoid an attack entirely, from any side.', suffix: '%' },
  maxHp: { name: 'Max HP', short: 'HP', color: '#f43f5e', text: 'Maximum hit points.' },
};

export const STAT_ORDER: StatId[] = ['strength', 'dexterity', 'intellect', 'mobility', 'armor', 'dodge', 'maxHp'];

/** Typical size of one "step" of each stat, used to roll shrine boons and corruptions. */
export const STAT_STEP: Record<StatId, number> = {
  strength: 2,
  dexterity: 2,
  intellect: 2,
  armor: 1,
  mobility: 1,
  dodge: 10,
  maxHp: 6,
};
