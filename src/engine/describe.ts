/** Human-readable text derived from data definitions (tooltips, logs). */

import { getAbility } from './data/abilities';
import { getEnemy } from './data/enemies';
import { getStatus } from './data/statuses';
import { hasFriendlyFire } from './formulas';
import { allowsEmptyTarget, scaledAmount } from './targeting';
import type { AbilityDef, AoEShape, Effect, StatusId, UnitAttribute } from './types';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function describeStatus(id: StatusId, potency: number, duration?: number): string {
  const def = getStatus(id);
  const parts: string[] = [];
  if (def.damagePerTurn) parts.push(`takes ${potency} damage at the start of each turn`);
  if (def.healPerTurn) parts.push(`restores ${potency} HP at the start of each turn`);
  if (def.preventsMove && def.preventsAction) parts.push('cannot move or act');
  else if (def.preventsMove) parts.push('cannot move');
  else if (def.preventsAction) parts.push('cannot use abilities');
  if (def.damageDealtMult !== undefined) parts.push(`deals ${Math.round((1 - def.damageDealtMult) * 100)}% less damage`);
  if (def.damageDealtFlat) parts.push(`deals +${potency} damage per hit`);
  if (def.damageTakenMult !== undefined) parts.push(`takes ${Math.round((def.damageTakenMult - 1) * 100)}% more damage`);
  if (def.mpBonus) parts.push(`gains +${potency} MP per turn`);
  if (def.taunt) parts.push('must target the taunter');
  if (def.stacking === 'intensify') parts.push('stacks');
  const text = parts.join(', ');
  const dur = duration !== undefined ? ` (${plural(duration, 'turn')})` : '';
  return `${def.name}: ${text.charAt(0).toUpperCase()}${text.slice(1)}${dur}.`;
}

export const ATTRIBUTE_INFO: Record<UnitAttribute, { name: string; text: string }> = {
  flying: { name: 'Flying', text: 'Glides over lava, pits and traps without harm, and can stop on them. Knockback into a pit does nothing.' },
  big: { name: 'Big', text: 'Too big to fall into a pit: pushing it into one is like hitting a wall. Lava still burns it.' },
};

export function shapeLabel(shape: AoEShape): string {
  switch (shape.kind) {
    case 'single':
      return 'Single target';
    case 'radius':
      return shape.excludeCenter ? `Ring, radius ${shape.radius}` : `Burst, radius ${shape.radius}`;
    case 'line':
      return `Line, ${shape.length} hexes`;
    case 'arc':
      return 'Cleave (3 hexes)';
    case 'chain':
      return `Chain, ${plural(shape.jumps, 'jump')} (${shape.jumpRange} hex)`;
  }
}

export function rangeLabel(def: AbilityDef): string {
  if (def.target === 'self') return 'Self';
  const { min, max } = def.range;
  if (max <= 1 && min >= 1) return 'Melee';
  return min === max ? `${max}` : `${min}–${max}`;
}

export function targetLabel(def: AbilityDef): string {
  switch (def.target) {
    case 'self':
      return 'Self';
    case 'enemy':
      return allowsEmptyTarget(def) ? 'Enemy or empty hex' : 'Enemy';
    case 'ally':
      return 'Ally';
    case 'unit':
      return 'Any unit';
    case 'tile':
      return 'Any hex';
    case 'emptyTile':
      return 'Empty hex';
  }
}

function affectsSuffix(effect: Effect, def: AbilityDef): string {
  const affects = 'affects' in effect ? effect.affects : undefined;
  if (affects === 'caster') return ' to yourself';
  const area = def.aoe.kind !== 'single' && def.aoe.kind !== 'chain';
  if (affects === 'all') return area ? ' to all units in the area' : '';
  if (!area) return '';
  const harmful = effect.type === 'damage' || effect.type === 'push' || (effect.type === 'status' && getStatus(effect.status).harmful);
  if (affects === 'allies' || (!affects && !harmful)) return ' to allies in the area';
  return ' to enemies in the area';
}

export function describeEffect(effect: Effect, def: AbilityDef, level: number): string {
  switch (effect.type) {
    case 'damage': {
      let text = `Deal ${scaledAmount(effect.amount, effect.perLevel, level)} damage${affectsSuffix(effect, def)}`;
      if (hasFriendlyFire(def) && !effect.affects) text += ' — allies in the area are hit too';
      if (def.aoe.kind === 'chain') text += `, arcing to ${plural(def.aoe.jumps, 'more enemy')}`.replace('enemys', 'enemies');
      if (effect.bonusVsStatus) text += ` (+${effect.bonusVsStatus.amount} vs ${getStatus(effect.bonusVsStatus.status).name})`;
      if (effect.backstabBonus) text += ` (+${effect.backstabBonus} more on a backstab)`;
      return `${text}.`;
    }
    case 'heal':
      return `Restore ${scaledAmount(effect.amount, effect.perLevel, level)} HP${affectsSuffix(effect, def)}.`;
    case 'shield':
      return `Grant ${scaledAmount(effect.amount, effect.perLevel, level)} Shield${affectsSuffix(effect, def)}.`;
    case 'push':
      return `${effect.pull ? 'Pull' : 'Push'} ${plural(effect.distance, 'hex').replace('hexs', 'hexes')}${
        def.aoe.kind === 'radius' && def.target !== 'self' ? (effect.pull ? ' toward the center' : ' away from the center') : ''
      }. Collisions deal 2 damage.`;
    case 'status': {
      const potency = effect.potency !== undefined ? scaledAmount(effect.potency, effect.perLevel, level) : 0;
      return `Apply ${describeStatus(effect.status, potency, effect.duration).replace(/\.$/, '')}${affectsSuffix(effect, def)}.`;
    }
    case 'cleanse':
      return 'Remove all harmful effects.';
    case 'resource': {
      const parts = [effect.mp ? `+${effect.mp} MP` : '', effect.ap ? `+${effect.ap} AP` : ''].filter(Boolean);
      return `Gain ${parts.join(' and ')}${effect.affects === 'allies' ? ' (target)' : ''}.`;
    }
    case 'teleport':
      return 'Teleport to the target hex.';
    case 'dash':
      return 'Dash along a clear line to the target.';
    case 'swap':
      return 'Swap places with the target.';
    case 'trap': {
      const dmg = scaledAmount(effect.damage, effect.perLevel, level);
      const st = effect.status ? ` and ${getStatus(effect.status.status).name} (${plural(effect.status.duration, 'turn')})` : '';
      return `Hide a trap: the next enemy to enter takes ${dmg} damage${st}.`;
    }
    case 'summon':
      return `Raise ${effect.count} ${getEnemy(effect.enemyId).name}${effect.count > 1 ? 's' : ''}.`;
  }
}

export interface AbilityDescription {
  name: string;
  level: number;
  flavor: string;
  apCost: number;
  cooldown: number;
  range: string;
  target: string;
  area: string;
  los: boolean;
  effects: string[];
}

export function describeAbility(id: string, level = 1): AbilityDescription {
  const def = getAbility(id);
  return {
    name: def.name,
    level,
    flavor: def.flavor,
    apCost: def.apCost,
    cooldown: def.cooldown,
    range: rangeLabel(def),
    target: targetLabel(def),
    area: shapeLabel(def.aoe),
    los: def.los,
    effects: def.effects.map((e) => describeEffect(e, def, level)),
  };
}

export function cooldownLabel(cooldown: number): string {
  if (cooldown <= 0) return 'No cooldown';
  if (cooldown === 1) return 'Once per turn';
  return `Cooldown ${cooldown} turns`;
}
