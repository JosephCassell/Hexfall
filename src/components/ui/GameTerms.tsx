import { Fragment, type ReactNode } from 'react';
import {
  ACT2_BUMP_DAMAGE,
  ACT3_BUMP_DAMAGE,
  ARCHER_PREP,
  BACKSTAB_MULT,
  BUMP_DAMAGE,
  CRIT_MULT,
  MAX_ELUSIVE,
  ROGUE_BACKSTAB_MALICE,
  ROGUE_HIT_MALICE,
  STEADY_CRIT_BONUS,
  UPROOT_DAMAGE,
} from '../../engine/data/constants';
import { STAT_INFO } from '../../engine/data/items';
import { getStance } from '../../engine/data/stances';
import { getStatus } from '../../engine/data/statuses';
import { DAMAGE_TYPE_INFO, ELEMENT_INFO } from '../../engine/describe';
import { Tooltip } from './Tooltip';

export interface TermDef {
  title: string;
  color: string;
  text: string;
}

export const TERM_DEFS = {
  // Statuses
  burn: {
    title: getStatus('burn').name,
    color: getStatus('burn').color,
    text: 'Takes magical damage at the start of each turn. Reapplying refreshes duration.',
  },
  bleed: {
    title: getStatus('bleed').name,
    color: getStatus('bleed').color,
    text: 'Takes physical damage at the start of each turn. Stacks in intensity.',
  },
  freeze: {
    title: getStatus('freeze').name,
    color: getStatus('freeze').color,
    text: 'Cannot move or use abilities.',
  },
  stun: {
    title: getStatus('stun').name,
    color: getStatus('stun').color,
    text: 'Cannot use abilities.',
  },
  root: {
    title: getStatus('root').name,
    color: getStatus('root').color,
    text: `Cannot move. Forcibly moving a Rooted unit deals ${UPROOT_DAMAGE} Uproot damage.`,
  },
  weaken: {
    title: getStatus('weaken').name,
    color: getStatus('weaken').color,
    text: 'Deals 40% less damage.',
  },
  vulnerable: {
    title: getStatus('vulnerable').name,
    color: getStatus('vulnerable').color,
    text: 'Takes 50% more damage.',
  },
  empower: {
    title: getStatus('empower').name,
    color: getStatus('empower').color,
    text: 'Deals bonus damage per hit.',
  },
  haste: {
    title: getStatus('haste').name,
    color: getStatus('haste').color,
    text: 'Gains bonus MP per turn.',
  },
  regen: {
    title: getStatus('regen').name,
    color: getStatus('regen').color,
    text: 'Restores HP at the start of each turn.',
  },
  taunt: {
    title: getStatus('taunt').name,
    color: getStatus('taunt').color,
    text: 'Must target the taunter.',
  },
  guard: {
    title: getStatus('guard').name,
    color: getStatus('guard').color,
    text: 'Reaction attack against enemies that move within basic attack range until your next turn.',
  },
  elusive: {
    title: getStatus('elusive').name,
    color: getStatus('elusive').color,
    text: `Automatically dodges the next attack aimed at it (never area attacks). Stacks up to ${MAX_ELUSIVE}.`,
  },
  veil: {
    title: getStatus('veil').name,
    color: getStatus('veil').color,
    text: '+50% dodge against the next attack aimed at it (never area attacks).',
  },
  focus: {
    title: getStatus('focus').name,
    color: getStatus('focus').color,
    text: 'Bonus critical hit chance on the next attack.',
  },
  chill: {
    title: getStatus('chill').name,
    color: getStatus('chill').color,
    text: 'Loses MP per turn.',
  },

  // Stances
  sentinel: {
    title: `${getStance('sentinel').name} Stance`,
    color: getStance('sentinel').color,
    text: getStance('sentinel').description,
  },
  bastion: {
    title: `${getStance('bastion').name} Stance`,
    color: getStance('bastion').color,
    text: getStance('bastion').description,
  },
  vanguard: {
    title: `${getStance('vanguard').name} Stance`,
    color: getStance('vanguard').color,
    text: getStance('vanguard').description,
  },

  // Mechanics & Keywords
  spellFocus: {
    title: 'Spell Focus',
    color: '#c084fc',
    text: 'Uses all your remaining AP, so this ability can only be cast once per turn.',
  },
  areaAttack: {
    title: 'Area Attack',
    color: '#38bdf8',
    text: 'Cannot be missed, dodged, or blocked.',
  },
  windUp: {
    title: 'Wind-up',
    color: '#fb923c',
    text: 'Marks the area now and strikes at the start of the next turn. Push the caster or deal enough damage to interrupt.',
  },
  universal: {
    title: 'Universal',
    color: '#e879f9',
    text: 'Uses class resource to pay ability cost (Mana for Mage, Malice for Rogue, Zeal for Cleric, 1 Prep for Archer, or free in Sentinel stance for Guardian).',
  },
  infuse: {
    title: 'Infuse',
    color: '#c084fc',
    text: 'You may spend any amount of Zeal before casting to empower this ability.',
  },
  backstab: {
    title: 'Backstab',
    color: '#fb7185',
    text: `Striking a target from directly behind deals ×${BACKSTAB_MULT} damage.`,
  },
  push: {
    title: 'Push / Pull',
    color: '#fb923c',
    text: `Moves targets along a line. Collisions with obstacles or units deal ${BUMP_DAMAGE} / ${ACT2_BUMP_DAMAGE} / ${ACT3_BUMP_DAMAGE} damage (Acts I–III).`,
  },
  lifesteal: {
    title: 'Lifesteal',
    color: '#f43f5e',
    text: 'Restores HP based on the damage dealt.',
  },
  crit: {
    title: 'Critical Hit',
    color: '#fbbf24',
    text: `Critical hits deal ×${CRIT_MULT} damage.`,
  },
  los: {
    title: 'Line of Sight',
    color: '#94a3b8',
    text: 'Requires an unobstructed sight line — blocked by stone pillars.',
  },
  trap: {
    title: 'Trap',
    color: '#a3e635',
    text: 'Hidden hex hazard triggered when an enemy steps onto it.',
  },
  basicAttack: {
    title: 'Basic Attack',
    color: '#cbd5e1',
    text: 'Your primary attack ability, also triggered automatically by Guard reactions.',
  },
  volatile: {
    title: 'Volatile',
    color: '#fb923c',
    text: 'Bursts when set on fire, dealing damage and Burn to adjacent units.',
  },
  conduit: {
    title: 'Conduit',
    color: '#93c5fd',
    text: 'Lightning hitting a Chilled or Frozen target triggers bonus storm damage.',
  },
  steady: {
    title: 'Steady',
    color: '#34d399',
    text: `Archer state at turn start (+${STEADY_CRIT_BONUS}% crit, full range & AoE size). Moving breaks Steady.`,
  },
  shield: {
    title: 'Shield',
    color: '#22d3ee',
    text: 'Absorbs incoming damage before HP.',
  },

  // Resources
  ap: {
    title: 'Action Points (AP)',
    color: '#fcd34d',
    text: 'Spent to move or use abilities each turn.',
  },
  mp: {
    title: 'Movement Points (MP)',
    color: '#22d3ee',
    text: 'Maximum hexes traversed per move action.',
  },
  mana: {
    title: 'Mana',
    color: '#38bdf8',
    text: 'Mage resource (+1 at turn start). Spent to cast spells.',
  },
  malice: {
    title: 'Malice',
    color: '#fb7185',
    text: `Rogue resource (+${ROGUE_HIT_MALICE} on hit, +${ROGUE_BACKSTAB_MALICE} on backstab). Spent on finishers and shadow arts.`,
  },
  zeal: {
    title: 'Zeal',
    color: '#c084fc',
    text: 'Cleric resource (persists between turns; gained from uninfused Smite hits and Templar strikes).',
  },
  prep: {
    title: 'Prep',
    color: '#34d399',
    text: `Archer resource (+${ARCHER_PREP} per turn). Moving spends 1 Prep (0 AP) and breaks Steady; also spent on setup & heavy shots.`,
  },

  // Elements & Damage types
  fire: {
    title: ELEMENT_INFO.fire.name,
    color: ELEMENT_INFO.fire.color,
    text: 'Ignites oil barrels and detonates Volatile foes.',
  },
  frost: {
    title: ELEMENT_INFO.frost.name,
    color: ELEMENT_INFO.frost.color,
    text: ELEMENT_INFO.frost.text,
  },
  holy: {
    title: ELEMENT_INFO.holy.name,
    color: ELEMENT_INFO.holy.color,
    text: ELEMENT_INFO.holy.text,
  },
  lightning: {
    title: ELEMENT_INFO.lightning.name,
    color: ELEMENT_INFO.lightning.color,
    text: 'Discharges Storm Pylons and triggers Conduit on Chilled or Frozen foes.',
  },
  physical: {
    title: DAMAGE_TYPE_INFO.physical.name,
    color: DAMAGE_TYPE_INFO.physical.color,
    text: DAMAGE_TYPE_INFO.physical.text,
  },
  magical: {
    title: DAMAGE_TYPE_INFO.magical.name,
    color: DAMAGE_TYPE_INFO.magical.color,
    text: DAMAGE_TYPE_INFO.magical.text,
  },
  both: {
    title: DAMAGE_TYPE_INFO.both.name,
    color: DAMAGE_TYPE_INFO.both.color,
    text: DAMAGE_TYPE_INFO.both.text,
  },

  // Stats
  strength: { title: STAT_INFO.strength.name, color: STAT_INFO.strength.color, text: STAT_INFO.strength.text },
  dexterity: { title: STAT_INFO.dexterity.name, color: STAT_INFO.dexterity.color, text: STAT_INFO.dexterity.text },
  intellect: { title: STAT_INFO.intellect.name, color: STAT_INFO.intellect.color, text: STAT_INFO.intellect.text },
  mobility: { title: STAT_INFO.mobility.name, color: STAT_INFO.mobility.color, text: STAT_INFO.mobility.text },
  armor: { title: STAT_INFO.armor.name, color: STAT_INFO.armor.color, text: STAT_INFO.armor.text },
  dodge: { title: STAT_INFO.dodge.name, color: STAT_INFO.dodge.color, text: STAT_INFO.dodge.text },
  maxHp: { title: STAT_INFO.maxHp.name, color: STAT_INFO.maxHp.color, text: STAT_INFO.maxHp.text },
} satisfies Record<string, TermDef>;

export type TermId = keyof typeof TERM_DEFS;

/** Inline colored term that opens a nested definition tooltip on hover. */
export function Term({ id, children, className = '' }: { id: TermId; children?: ReactNode; className?: string }) {
  const def = TERM_DEFS[id];
  return (
    <Tooltip
      inline
      interactive={false}
      width="w-60"
      content={
        <div className="space-y-1 text-[11px] leading-snug text-slate-300">
          <div className="font-display text-xs tracking-wide" style={{ color: def.color }}>
            {def.title}
          </div>
          <p>{def.text}</p>
        </div>
      }
    >
      <span
        className={`whitespace-nowrap font-semibold underline decoration-dotted underline-offset-2 ${className}`}
        style={{ color: def.color, textDecorationColor: `${def.color}88` }}
      >
        {children ?? def.title}
      </span>
    </Tooltip>
  );
}

/** Compact pill badge for ability-wide keywords (Spell Focus, Area Attack, Fire, Lightning, Infuse). */
export function TermBadge({ id, label }: { id: TermId; label?: string }) {
  const def = TERM_DEFS[id];
  return (
    <Tooltip
      inline
      interactive={false}
      width="w-60"
      content={
        <div className="space-y-1 text-[11px] leading-snug text-slate-300">
          <div className="font-display text-xs tracking-wide" style={{ color: def.color }}>
            {def.title}
          </div>
          <p>{def.text}</p>
        </div>
      }
    >
      <span
        className="inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide"
        style={{ borderColor: `${def.color}55`, backgroundColor: `${def.color}16`, color: def.color }}
      >
        {label ?? def.title}
      </span>
    </Tooltip>
  );
}

const TERM_ALIASES: [string, TermId, boolean?][] = [
  ['Physical + Magical', 'both'],
  ['critical hits', 'crit'],
  ['critical hit', 'crit'],
  ['Spell Focus', 'spellFocus'],
  ['Spell focus', 'spellFocus'],
  ['Area Attack', 'areaAttack'],
  ['Area attack', 'areaAttack'],
  ['Basic Attack', 'basicAttack'],
  ['basic attack', 'basicAttack'],
  ['Regeneration', 'regen'],
  ['Vulnerable', 'vulnerable'],
  ['Dexterity', 'dexterity'],
  ['Intellect', 'intellect'],
  ['Empowered', 'empower'],
  ['Lightning', 'lightning'],
  ['backstabs', 'backstab'],
  ['Weakened', 'weaken'],
  ['Strength', 'strength'],
  ['Mobility', 'mobility'],
  ['Sentinel', 'sentinel'],
  ['Vanguard', 'vanguard'],
  ['Guarding', 'guard'],
  ['Backstab', 'backstab'],
  ['Lifesteal', 'lifesteal'],
  ['Universal', 'universal'],
  ['Volatile', 'volatile'],
  ['Shielded', 'shield'],
  ['Bastion', 'bastion'],
  ['Stunned', 'stun'],
  ['Chilled', 'chill'],
  ['Elusive', 'elusive'],
  ['Focused', 'focus'],
  ['Taunted', 'taunt'],
  ['Wind-up', 'windUp'],
  ['Conduit', 'conduit'],
  ['Magical', 'magical'],
  ['Physical', 'physical'],
  ['Max HP', 'maxHp', true],
  ['Rooted', 'root'],
  ['Frozen', 'freeze'],
  ['Freeze', 'freeze'],
  ['Weaken', 'weaken'],
  ['Empower', 'empower'],
  ['Malice', 'malice'],
  ['Shield', 'shield'],
  ['Steady', 'steady'],
  ['Infuse', 'infuse'],
  ['pushes', 'push'],
  ['pushed', 'push'],
  ['pulled', 'push'],
  ['Guards', 'guard'],
  ['dodges', 'dodge'],
  ['dodged', 'dodge'],
  ['Max HP', 'maxHp', true],
  ['Guard', 'guard'],
  ['Bleed', 'bleed'],
  ['Haste', 'haste'],
  ['Taunt', 'taunt'],
  ['Chill', 'chill'],
  ['Armor', 'armor'],
  ['Dodge', 'dodge'],
  ['Crits', 'crit'],
  ['Frost', 'frost'],
  ['Burn', 'burn'],
  ['Stun', 'stun'],
  ['Root', 'root'],
  ['Veil', 'veil'],
  ['Mana', 'mana'],
  ['Zeal', 'zeal'],
  ['Prep', 'prep'],
  ['Push', 'push'],
  ['Pull', 'push'],
  ['Fire', 'fire'],
  ['Holy', 'holy'],
  ['Trap', 'trap'],
  ['Crit', 'crit'],
  ['LoS', 'los', true],
  ['AP', 'ap', true],
  ['MP', 'mp', true],
];

const ALIAS_MAP = new Map<string, { id: TermId; caseSensitive: boolean }>();
for (const [alias, id, cs] of TERM_ALIASES) {
  ALIAS_MAP.set(cs ? alias : alias.toLowerCase(), { id, caseSensitive: !!cs });
}

const TERM_REGEX = new RegExp(
  `\\b(${TERM_ALIASES.map(([a]) => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`,
  'gi',
);

/** Renders mechanical text with every gaming term color-coded and hoverable. */
export function RichTermText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  TERM_REGEX.lastIndex = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = TERM_REGEX.exec(text)) !== null) {
    const raw = m[0];
    const entry = ALIAS_MAP.get(raw) ?? ALIAS_MAP.get(raw.toLowerCase());
    if (!entry) continue;
    if (entry.caseSensitive && !ALIAS_MAP.has(raw)) continue;
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(
      <Term key={k++} id={entry.id}>
        {raw}
      </Term>,
    );
    last = m.index + raw.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <Fragment>{parts}</Fragment>;
}
