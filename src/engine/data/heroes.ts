import type { HeroClassDef, HeroClassId } from '../types';

export const HERO_CLASSES: Record<HeroClassId, HeroClassDef> = {
  guardian: {
    id: 'guardian',
    name: 'Guardian',
    role: 'Tank · Melee',
    description: 'An iron bulwark. Soaks punishment, shields allies and shoves enemies out of position.',
    color: '#60a5fa',
    accent: '#bfdbfe',
    maxHp: 42,
    mp: 3,
    ap: 2,
    initiative: 2,
    starting: ['g_shield_bash', 'g_bulwark'],
    pool: ['g_roar', 'g_ground_slam', 'g_shield_wall', 'g_charge', 'g_chain_hook', 'g_earthshaker'],
    names: ['Brann', 'Helga', 'Torvald', 'Ysolde'],
  },
  archer: {
    id: 'archer',
    name: 'Archer',
    role: 'Ranged DPS · Mobile',
    description: 'Strikes from across the field with precise shots, traps and piercing arrows.',
    color: '#4ade80',
    accent: '#bbf7d0',
    maxHp: 28,
    mp: 4,
    ap: 2,
    initiative: 6,
    starting: ['a_quick_shot', 'a_fleet_foot'],
    pool: ['a_piercing_arrow', 'a_snare_trap', 'a_volley', 'a_concussive_shot', 'a_hunters_mark', 'a_headshot'],
    names: ['Lyra', 'Fenwick', 'Sylvi', 'Rowan'],
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    role: 'AoE · Control',
    description: 'Fragile, but commands fire, frost and lightning across whole clusters of hexes.',
    color: '#c084fc',
    accent: '#e9d5ff',
    maxHp: 22,
    mp: 3,
    ap: 2,
    initiative: 4,
    starting: ['m_fireball', 'm_frost_bolt'],
    pool: ['m_chain_lightning', 'm_blink', 'm_meteor', 'm_frost_nova', 'm_gravity_well', 'm_ignite'],
    names: ['Ilsabet', 'Corvin', 'Mirae', 'Thessaly'],
  },
  rogue: {
    id: 'rogue',
    name: 'Rogue',
    role: 'Assassin · Burst',
    description: 'Fast and lethal. Flanks with allies for backstabs, stacks bleeds and vanishes.',
    color: '#f43f5e',
    accent: '#fecdd3',
    maxHp: 26,
    mp: 5,
    ap: 2,
    initiative: 8,
    dodge: 20,
    starting: ['r_backstab', 'r_shadowstep'],
    pool: ['r_serrated_blade', 'r_fan_of_knives', 'r_throwing_dagger', 'r_smoke_bomb', 'r_eviscerate', 'r_adrenaline'],
    names: ['Vex', 'Nyx', 'Kestrel', 'Sable'],
  },
  cleric: {
    id: 'cleric',
    name: 'Cleric',
    role: 'Support · Healer',
    description: 'Keeps the party standing with heals, barriers and blessings — and smites the wicked.',
    color: '#facc15',
    accent: '#fef08a',
    maxHp: 32,
    mp: 3,
    ap: 2,
    initiative: 3,
    starting: ['c_mend', 'c_smite'],
    pool: ['c_divine_aegis', 'c_sanctuary', 'c_purify', 'c_blessing', 'c_holy_nova', 'c_judgement'],
    names: ['Aurelia', 'Benedikt', 'Solenne', 'Osric'],
  },
};

export const HERO_CLASS_IDS: HeroClassId[] = ['guardian', 'archer', 'mage', 'rogue', 'cleric'];

export function getHeroClass(id: HeroClassId): HeroClassDef {
  return HERO_CLASSES[id];
}

export function isHeroClassId(id: string): id is HeroClassId {
  return id in HERO_CLASSES;
}
