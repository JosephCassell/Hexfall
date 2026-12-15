/** Human-readable text derived from data definitions (tooltips, logs). */

import { getAbility } from './data/abilities';
import { getEnemy } from './data/enemies';
import { getStance } from './data/stances';
import { getStatus } from './data/statuses';
import { isFireAbility, isLightningAbility } from './combos';
import { hasFriendlyFire, isAreaAttack, isAttack, levelScaled } from './formulas';
import { allowsEmptyTarget, scaledAmount } from './targeting';
import { ACT2_BUMP_DAMAGE, ACT3_BUMP_DAMAGE, BACKSTAB_MULT, BUMP_DAMAGE, CRIT_MULT, MAX_ELUSIVE } from './data/constants';
import type { AbilityDef, AbilityPassive, AoEShape, DamageElement, DamageType, Effect, StatusId, UnitAttribute } from './types';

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
  if (def.mpPenalty) parts.push(`loses ${potency} MP per turn`);
  if (def.taunt) parts.push('must target the taunter');
  if (def.guard) parts.push(`attacks the next ${potency === 1 ? 'enemy' : `${potency} enemies`} that move within range of its basic attack, until its next turn`);
  if (def.dodgeBonus) parts.push(`+${def.dodgeBonus}% dodge against the next ${potency <= 1 ? 'attack' : `${potency} attacks`} aimed at it (not area attacks)`);
  if (def.critBonus) parts.push(`+${potency}% critical hit chance on the next attack`);
  if (def.elusive) parts.push(`automatically dodges the next ${potency <= 1 ? 'attack' : `${potency} attacks`} against it (never area attacks)`);
  if (def.stacking === 'intensify') parts.push('stacks');
  const text = parts.join(', ');
  const dur = duration !== undefined ? ` (${plural(duration, 'turn')})` : '';
  return `${def.name}: ${text.charAt(0).toUpperCase()}${text.slice(1)}${dur}.`;
}

export const ATTRIBUTE_INFO: Record<UnitAttribute, { name: string; text: string }> = {
  flying: { name: 'Flying', text: 'Glides over lava, pits and traps without harm, and can stop on them. Knockback into a pit does nothing.' },
  big: { name: 'Big', text: 'Too big to fall into a pit: pushing it into one is like hitting a wall. Lava still burns it.' },
  heavy: { name: 'Heavy', text: 'Too massive for light shoves: resists 1-hex pushes and pulls (requires push distance 2+).' },
  volatile: { name: 'Volatile', text: 'Bursts when set on fire, dealing damage and Burn to every unit next to it — its allies included.' },
  mindless: { name: 'Mindless', text: 'Always takes the shortest path to a hero — straight through lava and spikes, and even into pits.' },
  object: { name: 'Structure', text: 'Never moves, cannot be pushed or backstabbed, and is immune to Bleed, Burn, Freeze, Stun, Root and Taunt.' },
  frail: { name: 'Frail', text: 'Takes 50% more damage from melee attacks and Bleed.' },
  skeleton: { name: 'Skeleton', text: 'Undead bone: immune to Bleed.' },
  one_eyed: { name: 'One-Eyed', text: 'Critical hits strike the eye, rooting it for 1 turn.' },
  brittle_aftermath: { name: 'Brittle Aftermath', text: 'If its attack is dodged or blocked, it overextends and becomes Vulnerable.' },
  exposed_core: { name: 'Exposed Core', text: 'Takes 50% more damage from backstabs and critical hits.' },
  bloodshield: { name: 'Bloodshield', text: 'Overhealing from lifesteal becomes Shield.' },
  mage_purge: { name: 'Mage Purge', text: 'Magical hits empower it (+2 damage).' },
  phase_flicker: { name: 'Phase Flicker', text: 'Teleports to a nearby hex whenever it survives an attack.' },
  shadow_cloak: { name: 'Shadow Cloak', text: 'Gains Elusive after a backstab; magical hits strip its physical resistance until the caster’s next turn.' },
  steady_aim: { name: 'Steady Aim', text: '+1 range when no foe is within 3 hexes; -30% accuracy if a foe is adjacent.' },
  loot_carrier: { name: 'Loot Carrier', text: 'Scurries around randomly and slips through a rift after 3 turns. Slay it before it escapes for bonus gold and treasure!' },
};

export function shapeLabel(shape: AoEShape): string {
  switch (shape.kind) {
    case 'single':
      return 'Single target';
    case 'radius':
      if (shape.radius === 0) return '1-hex burst';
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

/** True when `aoe` can hit multiple hexes (excludes single-target, chains, 0-radius bursts, and 1-hex lines). */
function isMultiHexArea(aoe: AoEShape): boolean {
  if (aoe.kind === 'single' || aoe.kind === 'chain') return false;
  if (aoe.kind === 'radius' && aoe.radius === 0) return false;
  if (aoe.kind === 'line' && aoe.length <= 1) return false;
  return true;
}

function affectsSuffix(effect: Effect, def: AbilityDef): string {
  const affects = 'affects' in effect ? effect.affects : undefined;
  if (affects === 'caster') return ' to yourself';
  const area = isMultiHexArea(def.aoe);
  if (affects === 'all') return area ? ' to all units in the area' : '';
  if (!area) return '';
  const harmful = effect.type === 'damage' || effect.type === 'push' || (effect.type === 'status' && getStatus(effect.status).harmful);
  if (!affects && harmful && hasFriendlyFire(def)) return ' to all units in the area';
  if (affects === 'allies' || (!affects && !harmful)) return ' to allies in the area';
  return ' to enemies in the area';
}

export const DAMAGE_TYPE_INFO: Record<DamageType, { name: string; color: string; text: string }> = {
  physical: { name: 'Physical', color: '#e2e8f0', text: 'Blades, arrows, claws and blunt force.' },
  magical: { name: 'Magical', color: '#c084fc', text: 'Spells, curses and elemental fire.' },
  both: { name: 'Physical + Magical', color: '#f0abfc', text: 'Enchanted: lands in full on anything not resistant to both.' },
};

export const ELEMENT_INFO: Record<DamageElement, { name: string; color: string; text: string }> = {
  fire: { name: 'Fire', color: '#fb923c', text: 'Searing flame.' },
  frost: { name: 'Frost', color: '#67e8f9', text: 'Biting cold.' },
  holy: { name: 'Holy', color: '#fde68a', text: 'Radiant divine power.' },
  lightning: { name: 'Lightning', color: '#93c5fd', text: 'Arcing storm energy.' },
};

export function describeEffect(effect: Effect, def: AbilityDef, level: number): string {
  switch (effect.type) {
    case 'damage': {
      let text = `Deal ${scaledAmount(effect.amount, effect.perLevel, level)} damage${affectsSuffix(effect, def)}`;
      if (def.aoe.kind === 'chain') text += `, arcing to ${plural(def.aoe.jumps, 'more enemy')}`.replace('enemys', 'enemies');
      if (effect.bonusVsStatus) text += ` (+${effect.bonusVsStatus.amount} vs ${getStatus(effect.bonusVsStatus.status).name})`;
      if (effect.bonusInStance) text += ` (+${effect.bonusInStance.amount} in ${getStance(effect.bonusInStance.stance).name})`;
      if (effect.perPushThisTurn) text += `, +${effect.perPushThisTurn} per foe pushed or pulled this turn`;
      if (effect.shieldRatio) text += ` plus ${Math.round(effect.shieldRatio * 100)}% of your Shield`;
      if (effect.backstabBonus) text += ` (+${effect.backstabBonus} more on a backstab)`;
      if (effect.bonusVsShield) text += ` (+${effect.bonusVsShield} vs shielded targets)`;
      if (effect.bonusVsMage) text += ` (+${effect.bonusVsMage} vs magic users)`;
      if (effect.critBonus) text += effect.critBonus >= 100 ? ' (always crits)' : ` (+${effect.critBonus}% crit chance)`;
      if (effect.critBonusVsStatus) text += ` (+${effect.critBonusVsStatus.amount}% crit vs ${getStatus(effect.critBonusVsStatus.status).name})`;
      if (effect.perManaSpent) text += `, +${effect.perManaSpent} per Mana spent`;
      if (effect.perMaliceSpent) text += `, +${effect.perMaliceSpent} per Malice spent`;
      if (effect.perZealSpent) text += `, +${effect.perZealSpent} per Zeal spent`;
      if (effect.refundApOnKill) text += `. A kill refunds ${effect.refundApOnKill} AP`;
      if (effect.lifesteal) text += effect.lifesteal >= 1 ? ', healing for the damage dealt' : `, healing for ${Math.round(effect.lifesteal * 100)}% of it`;
      if (effect.manaOnHit) {
        const mana = `+${effect.manaOnHit.amount} Mana`;
        text += effect.manaOnHit.ifStatus
          ? `. ${mana} if the target is ${getStatus(effect.manaOnHit.ifStatus).name}`
          : !isMultiHexArea(def.aoe)
            ? `. ${mana} on a hit`
            : `. ${mana} per enemy hit`;
      }
      if (effect.maliceOnHit) {
        const malice = `+${effect.maliceOnHit.amount} Malice`;
        text += effect.maliceOnHit.ifStatus
          ? `. ${malice} if the target is ${getStatus(effect.maliceOnHit.ifStatus).name}`
          : !isMultiHexArea(def.aoe)
            ? `. ${malice} on a hit`
            : `. ${malice} per enemy hit`;
      }
      if (effect.zealOnHit) {
        const zeal = `+${effect.zealOnHit.amount} Zeal`;
        const uninfused = effect.zealOnHit.ifNoZealSpent ? ' (if no Zeal is infused)' : '';
        text += effect.zealOnHit.ifStatus
          ? `. ${zeal} if the target is ${getStatus(effect.zealOnHit.ifStatus).name}${uninfused}`
          : !isMultiHexArea(def.aoe)
            ? `. ${zeal} on a hit${uninfused}`
            : `. ${zeal} per enemy hit${uninfused}`;
      }
      return `${text}.`;
    }
    case 'heal': {
      let text = `Restore ${scaledAmount(effect.amount, effect.perLevel, level)} HP${affectsSuffix(effect, def)}`;
      if (effect.perZealSpent) text += `, +${effect.perZealSpent} per Zeal spent`;
      return `${text}.`;
    }
    case 'shield':
      return `Grant ${scaledAmount(effect.amount, effect.perLevel, level)} Shield${affectsSuffix(effect, def)}.`;
    case 'push': {
      const note = effect.skipOnReaction ? ' (not on Guard reactions)' : '';
      return `${effect.pull ? 'Pull' : 'Push'} ${plural(effect.distance, 'hex').replace('hexs', 'hexes')}${
        def.aoe.kind === 'radius' && def.aoe.radius > 0 && def.target !== 'self' ? (effect.pull ? ' toward the center' : ' away from the center') : ''
      }${note}. Collisions deal ${BUMP_DAMAGE} / ${ACT2_BUMP_DAMAGE} / ${ACT3_BUMP_DAMAGE} damage (Acts I–III).`;
    }
    case 'status': {
      const potency = effect.potency !== undefined ? scaledAmount(effect.potency, effect.perLevel, level) : 0;
      const note = effect.skipOnReaction ? ' (not on Guard reactions)' : '';
      return `Apply ${describeStatus(effect.status, potency, effect.duration).replace(/\.$/, '')}${affectsSuffix(effect, def)}${note}.`;
    }
    case 'cleanse':
      return 'Remove all harmful effects.';
    case 'resource': {
      const parts = [
        effect.mp ? `+${effect.mp} MP` : '',
        effect.ap ? `+${effect.ap} AP` : '',
        effect.mana ? `+${effect.mana} Mana` : '',
        effect.malice ? `+${effect.malice} Malice` : '',
        effect.prep ? `+${effect.prep} Prep` : '',
        effect.zeal ? `+${effect.zeal} Zeal` : '',
      ].filter(Boolean);
      return `Gain ${parts.join(' and ')}${effect.affects === 'allies' ? ' (target)' : ''}.`;
    }
    case 'clarity':
      return `Gain +${effect.amount} class resource (+${effect.amount} Mana, Malice, Zeal, or Prep this turn; Guardians gain +10 Shield and +2 Empower).`;
    case 'stance': {
      if (def.variableStance) return 'Shift into another stance of your choice.';
      const st = getStance(effect.stance);
      return `Shift into ${st.name} stance (${st.summary}).`;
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
      const area = effect.radius ? ` in a ${effect.radius}-hex radius` : '';
      return `Hide a trap: the next enemy to enter triggers ${dmg} damage${st}${area}.`;
    }
    case 'summon':
      return `Raise ${effect.count} ${getEnemy(effect.enemyId).name}${effect.count > 1 ? 's' : ''}.`;
  }
}

export function describePassive(passive: AbilityPassive, level: number): string {
  switch (passive.kind) {
    case 'backstabDamage': {
      const mult = BACKSTAB_MULT + passive.bonus + (passive.perLevel ?? 0) * Math.max(0, level - 1);
      return `Passive: your backstabs deal ×${mult.toFixed(2).replace(/0$/, '')} damage instead of ×${BACKSTAB_MULT}.`;
    }
    case 'backstabVsStatus': {
      const pct = Math.round((passive.bonus + (passive.perLevel ?? 0) * Math.max(0, level - 1)) * 100);
      return `Passive: your backstabs deal +${pct}% damage to ${getStatus(passive.status).name} targets.`;
    }
    case 'bleedOnBackstab': {
      const potency = levelScaled(passive.potency, passive.potencyPerLevel, level);
      return `Passive: every backstab you land applies Bleed ${potency} (${plural(passive.duration, 'turn')}).`;
    }
    case 'elusiveOnBackstab':
      return `Passive: every backstab you land makes you Elusive (+${passive.stacks} stack, up to ${MAX_ELUSIVE}). Each stack automatically dodges the next attack against you.`;
    case 'rearArc':
      return 'Passive: behind, behind-left and behind-right all count as backstabs, not just straight behind.';
    case 'manaWhenMissed': {
      const shield = levelScaled(0, passive.shieldPerLevel, level);
      return `Passive: gain +${passive.amount} Mana${shield > 0 ? ` and ${shield} Shield` : ''} whenever an enemy attack misses you or you dodge it.`;
    }
    case 'maliceWhenMissed': {
      const shield = levelScaled(0, passive.shieldPerLevel, level);
      return `Passive: gain +${passive.amount} Malice${shield > 0 ? ` and ${shield} Shield` : ''} whenever an enemy attack misses you or you dodge it.`;
    }
    case 'manaReserve':
      return `Passive: +${passive.maxMana} max Mana, and start every fight with +${levelScaled(passive.startMana, passive.startManaPerLevel, level)} Mana.`;
    case 'maliceReserve':
      return `Passive: +${passive.maxMalice} max Malice, and start every fight with +${levelScaled(passive.startMalice, passive.startMalicePerLevel, level)} Malice.`;
    case 'dodgePerMalice': {
      const dodge = levelScaled(passive.dodge, passive.dodgePerLevel, level);
      return `Passive: gain +${dodge}% dodge for each point of Malice you hold.`;
    }
    case 'mistForm': {
      const dodge = levelScaled(passive.dodge, passive.dodgePerLevel, level);
      const area = Math.min(0.9, levelScaled(passive.areaReduction, passive.areaReductionPerLevel, level));
      return `Passive: while you have at least ${passive.minMalice} Malice, gain +${dodge}% dodge and take ${Math.round(area * 100)}% less damage from area attacks.`;
    }
    case 'hungeringDark': {
      const per = levelScaled(passive.shieldPerHit, passive.shieldPerHitPerLevel, level);
      const cap = levelScaled(passive.cap, passive.capPerLevel, level);
      return `Passive: each enemy your magical damage hits gives you +${per} Shield, and lifesteal healing past max HP becomes Shield (up to ${cap} Shield).`;
    }
    case 'noSpellFocus':
      return 'Passive: your spells lose Spell Focus and only spend their listed AP cost, letting you cast multiple times per turn.';
    case 'vulnerableOnCc':
      return `Passive: whenever you Freeze, Stun or Root a foe, they also become Vulnerable for ${passive.duration} turns.`;
    case 'critMastery': {
      const chance = levelScaled(passive.chance, passive.chancePerLevel, level);
      const mult = CRIT_MULT + levelScaled(passive.mult, passive.multPerLevel, level);
      return `Passive: +${chance}% critical hit chance, and your critical hits deal ×${mult.toFixed(2).replace(/0$/, '')} damage instead of ×${CRIT_MULT}.`;
    }
    case 'longshot': {
      const crit = levelScaled(passive.critPerHex, passive.critPerHexPerLevel, level);
      const dmg = levelScaled(passive.dmgPerHex, passive.dmgPerHexPerLevel, level);
      return `Passive: gain +${crit}% crit chance and +${dmg} damage for each hex past range ${passive.minDist}.`;
    }
    case 'apOnCrit':
      return `Passive: your first critical hit each turn refunds ${passive.ap} AP.`;
    case 'critOnCc': {
      const bonus = levelScaled(passive.critBonus, passive.critBonusPerLevel, level);
      return `Passive: +${bonus}% critical hit chance against Rooted, Stunned or Frozen foes.`;
    }
    case 'areaBleed': {
      const potency = levelScaled(passive.potency, passive.potencyPerLevel, level);
      return `Passive: your area attacks apply Bleed ${potency} (${plural(passive.duration, 'turn')}) to every enemy hit.`;
    }
    case 'areaPrep':
      return `Passive: restore +${passive.amount} Prep when an area attack hits ${passive.minHits}+ enemies.`;
    case 'shrapnelOnKill': {
      const dmg = levelScaled(passive.damage, passive.damagePerLevel, level);
      return `Passive: enemies killed by your area attacks or traps burst in a ${passive.radius}-hex radius for ${dmg} damage and Bleed ${passive.bleed}.`;
    }
    case 'damagePerPush': {
      const amt = levelScaled(passive.amount, passive.perLevel, level);
      return `Passive: your attacks deal +${amt} damage for each enemy you pushed or pulled this turn.`;
    }
    case 'bumpDamage': {
      const amt = levelScaled(passive.amount, passive.perLevel, level);
      return `Passive: collisions from your pushes and pulls deal +${amt} extra damage.`;
    }
    case 'damageOnPush': {
      const amt = levelScaled(passive.amount, passive.perLevel, level);
      return `Passive: whenever you push or pull an enemy, deal ${amt} physical damage to it.`;
    }
    case 'fortified': {
      const armor = levelScaled(passive.armor, passive.armorPerLevel, level);
      const thorns = levelScaled(passive.thornsInBastion, passive.thornsPerLevel, level);
      return `Passive: +${armor} Armor. While in Bastion, melee attackers take ${thorns} damage.`;
    }
    case 'wardenAura': {
      const sh = levelScaled(passive.shieldOnTaunt, passive.shieldPerLevel, level);
      const heal = levelScaled(passive.healOnGuard, passive.healPerLevel, level);
      return `Passive: gain +${sh} Shield whenever you Taunt an enemy, and heal ${heal} HP whenever you Guard or trigger a reaction.`;
    }
    case 'bastionRegen': {
      const armor = levelScaled(passive.bonusArmor, passive.bonusArmorPerLevel, level);
      const heal = levelScaled(passive.healEndTurn, passive.healPerLevel, level);
      return `Passive: while in Bastion, gain +${armor} extra Armor and heal ${heal} HP at the end of your turn.`;
    }
    case 'stanceFlow': {
      const sh = levelScaled(passive.shieldOnShift, passive.shieldPerLevel, level);
      const heal = levelScaled(passive.healOnExitBastion, passive.healPerLevel, level);
      return `Passive: gain +${sh} Shield whenever you shift stances, and heal ${heal} HP when leaving Bastion.`;
    }
    case 'healShieldBonus': {
      const amt = levelScaled(passive.amount, passive.perLevel, level);
      return `Passive: your heals and shields restore or grant +${amt} extra HP or Shield.`;
    }
    case 'zealSpendHeal': {
      const start = levelScaled(passive.startZeal, passive.startZealPerLevel, level);
      const amt = levelScaled(passive.amount, passive.perLevel, level);
      return `Passive: start every fight with +${start} Zeal. Whenever you spend Zeal, heal yourself and allies within ${passive.radius} hexes for ${amt} HP per Zeal spent.`;
    }
    case 'zealArmor': {
      const armor = levelScaled(passive.armor, passive.armorPerLevel, level);
      const shield = levelScaled(passive.shieldOnZeal, passive.shieldPerLevel, level);
      return `Passive: +${armor} Armor. Gain +${shield} Shield whenever you gain Zeal.`;
    }
    case 'zealMight': {
      const start = levelScaled(passive.startZeal, passive.startZealPerLevel, level);
      const dmg = levelScaled(passive.dmgPerZeal, passive.dmgPerLevel, level);
      return `Passive: +${passive.maxZeal} max Zeal, start every fight with +${start} Zeal, and your attacks deal +${dmg} damage per Zeal you hold.`;
    }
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
    effects: [
      ...(def.telegraph
        ? [`Wind-up: marks the area now and strikes at the start of the next turn. Knock the caster off its hex or deal ${Math.round(def.telegraph.breakPct * 100)}% of its max HP to interrupt.`]
        : []),
      ...(def.passive ? [describePassive(def.passive, level)] : []),
      ...def.effects.map((e) => describeEffect(e, def, level)),
      ...(isAttack(def) && isAreaAttack(def) ? ['Area attack: cannot be missed, dodged or blocked.'] : []),
      ...(def.hpCost ? [`Blood cost: costs ${def.hpCost} HP (requires more than ${def.hpCost} HP).`] : []),
      ...(def.prepCost ? [`Prep: costs ${def.prepCost} Prep (1 gained each turn; moving also uses Prep).`] : []),
      ...(def.spendsAllAp ? ['Spell focus: uses all your remaining AP, so it can only be cast once a turn.'] : []),
      ...(def.spendsAllMana ? [`Spends all your Mana (at least ${def.manaCost}).`] : []),
      ...(def.spendsAllMalice ? [`Spends all your Malice (at least ${def.maliceCost ?? 1}).`] : []),
      ...(def.spendsAllZeal ? [`Spends all your Zeal (at least ${def.zealCost ?? 1}).`] : []),
      ...(def.variableZeal
        ? [
            def.zealCost
              ? `Infuse: costs at least ${def.zealCost} Zeal; you may spend extra Zeal to empower this ability.`
              : 'Infuse: you may spend any amount of Zeal to empower this ability before casting.',
          ]
        : []),
      ...(def.replaces?.length ? [`Can replace ${def.replaces.map((id) => getAbility(id).name).join(' / ')} as your basic attack (also used on Guard).`] : []),
      ...(isFireAbility(def) ? [`Fire: ignites oil barrels${allowsEmptyTarget(def) ? ' (you can aim straight at one)' : ''} and detonates Volatile foes.`] : []),
      ...(isLightningAbility(def) ? [`Lightning: discharges Storm Pylons${allowsEmptyTarget(def) ? ' (you can aim straight at one)' : ''} and triggers Conduit on Chilled or Frozen foes.`] : []),
    ],
  };
}

export type AbilityKeywordTag = 'spellFocus' | 'areaAttack' | 'infuse' | 'fire' | 'lightning';

export interface AbilityCardDescription extends AbilityDescription {
  tags: AbilityKeywordTag[];
}

function describeStatusBrief(id: StatusId, potency: number, duration?: number, suffix = '', skipOnReaction = false): string {
  const def = getStatus(id);
  const showPotency =
    potency > 0 &&
    (def.damagePerTurn ||
      def.healPerTurn ||
      def.damageDealtFlat ||
      def.mpBonus ||
      def.mpPenalty ||
      def.critBonus ||
      ((def.guard || def.elusive) && potency > 1));
  const potText = showPotency ? (def.critBonus ? ` +${potency}%` : ` ${potency}`) : '';
  const notes: string[] = [];
  if (duration !== undefined) notes.push(plural(duration, 'turn'));
  if (skipOnReaction) notes.push('not on Guard');
  const paren = notes.length > 0 ? ` (${notes.join(', ')})` : '';
  return `Apply ${def.name}${potText}${paren}${suffix}.`;
}

/** Concise effect line for ability cards (hoverable terms carry full definitions). */
export function describeEffectCompact(effect: Effect, def: AbilityDef, level: number): string {
  switch (effect.type) {
    case 'damage': {
      let text = `Deal ${scaledAmount(effect.amount, effect.perLevel, level)} damage${affectsSuffix(effect, def)}`;
      if (def.aoe.kind === 'chain') text += `, chains ${plural(def.aoe.jumps, 'time')}`;
      if (effect.bonusVsStatus) text += ` (+${effect.bonusVsStatus.amount} vs ${getStatus(effect.bonusVsStatus.status).name})`;
      if (effect.bonusInStance) text += ` (+${effect.bonusInStance.amount} in ${getStance(effect.bonusInStance.stance).name})`;
      if (effect.perPushThisTurn) text += ` (+${effect.perPushThisTurn} per Push/Pull this turn)`;
      if (effect.shieldRatio) text += ` (+${Math.round(effect.shieldRatio * 100)}% Shield)`;
      if (effect.backstabBonus) text += ` (+${effect.backstabBonus} on Backstab)`;
      if (effect.bonusVsShield) text += ` (+${effect.bonusVsShield} vs Shielded)`;
      if (effect.bonusVsMage) text += ` (+${effect.bonusVsMage} vs Mages)`;
      if (effect.critBonus) text += effect.critBonus >= 100 ? ' (always Crits)' : ` (+${effect.critBonus}% Crit)`;
      if (effect.critBonusVsStatus) text += ` (+${effect.critBonusVsStatus.amount}% Crit vs ${getStatus(effect.critBonusVsStatus.status).name})`;
      if (effect.perManaSpent) text += ` (+${effect.perManaSpent} per Mana)`;
      if (effect.perMaliceSpent) text += ` (+${effect.perMaliceSpent} per Malice)`;
      if (effect.perZealSpent) text += ` (+${effect.perZealSpent} per Zeal)`;
      if (effect.refundApOnKill) text += `. Kill: +${effect.refundApOnKill} AP`;
      if (effect.lifesteal) text += `, ${Math.round(effect.lifesteal * 100)}% Lifesteal`;
      if (effect.manaOnHit) {
        text += effect.manaOnHit.ifStatus
          ? `. +${effect.manaOnHit.amount} Mana if ${getStatus(effect.manaOnHit.ifStatus).name}`
          : `. +${effect.manaOnHit.amount} Mana ${!isMultiHexArea(def.aoe) ? 'on hit' : 'per hit'}`;
      }
      if (effect.maliceOnHit) {
        text += effect.maliceOnHit.ifStatus
          ? `. +${effect.maliceOnHit.amount} Malice if ${getStatus(effect.maliceOnHit.ifStatus).name}`
          : `. +${effect.maliceOnHit.amount} Malice ${!isMultiHexArea(def.aoe) ? 'on hit' : 'per hit'}`;
      }
      if (effect.zealOnHit) {
        const uninfused = effect.zealOnHit.ifNoZealSpent ? ' (0 Zeal infused)' : '';
        text += effect.zealOnHit.ifStatus
          ? `. +${effect.zealOnHit.amount} Zeal if ${getStatus(effect.zealOnHit.ifStatus).name}${uninfused}`
          : `. +${effect.zealOnHit.amount} Zeal ${!isMultiHexArea(def.aoe) ? 'on hit' : 'per hit'}${uninfused}`;
      }
      return `${text}.`;
    }
    case 'heal': {
      let text = `Restore ${scaledAmount(effect.amount, effect.perLevel, level)} HP${affectsSuffix(effect, def)}`;
      if (effect.perZealSpent) text += ` (+${effect.perZealSpent} per Zeal)`;
      return `${text}.`;
    }
    case 'shield':
      return `Grant ${scaledAmount(effect.amount, effect.perLevel, level)} Shield${affectsSuffix(effect, def)}.`;
    case 'push': {
      const dir = def.aoe.kind === 'radius' && def.aoe.radius > 0 && def.target !== 'self' ? (effect.pull ? ' toward center' : ' away from center') : '';
      const note = effect.skipOnReaction ? ' (not on Guard)' : '';
      return `${effect.pull ? 'Pull' : 'Push'} ${plural(effect.distance, 'hex').replace('hexs', 'hexes')}${dir}${affectsSuffix(effect, def)}${note}.`;
    }
    case 'status': {
      const potency = effect.potency !== undefined ? scaledAmount(effect.potency, effect.perLevel, level) : 0;
      return describeStatusBrief(effect.status, potency, effect.duration, affectsSuffix(effect, def), !!effect.skipOnReaction);
    }
    case 'cleanse':
      return 'Remove all harmful effects.';
    case 'resource': {
      const parts = [
        effect.mp ? `+${effect.mp} MP` : '',
        effect.ap ? `+${effect.ap} AP` : '',
        effect.mana ? `+${effect.mana} Mana` : '',
        effect.malice ? `+${effect.malice} Malice` : '',
        effect.prep ? `+${effect.prep} Prep` : '',
        effect.zeal ? `+${effect.zeal} Zeal` : '',
      ].filter(Boolean);
      return `Gain ${parts.join(' and ')}${effect.affects === 'allies' ? ' (target)' : ''}.`;
    }
    case 'clarity':
      return `Gain +${effect.amount} class resource (Guardian: +10 Shield & +2 Empower).`;
    case 'stance':
      return def.variableStance ? 'Shift to chosen stance.' : `Shift to ${getStance(effect.stance).name}.`;
    case 'teleport':
      return 'Teleport to target hex.';
    case 'dash':
      return 'Dash along a clear line to target.';
    case 'swap':
      return 'Swap places with target.';
    case 'trap': {
      const dmg = scaledAmount(effect.damage, effect.perLevel, level);
      const st = effect.status ? ` and ${getStatus(effect.status.status).name} (${plural(effect.status.duration, 'turn')})` : '';
      const area = effect.radius ? ` in ${effect.radius}-hex radius` : '';
      return `Place Trap: ${dmg} damage${st}${area}.`;
    }
    case 'summon':
      return `Raise ${effect.count} ${getEnemy(effect.enemyId).name}${effect.count > 1 ? 's' : ''}.`;
  }
}

/** Concise card description for tooltips: short bullets + hoverable keyword tags. */
export function describeAbilityCard(id: string, level = 1): AbilityCardDescription {
  const def = getAbility(id);
  const tags: AbilityKeywordTag[] = [];
  if (isAttack(def) && isAreaAttack(def)) tags.push('areaAttack');
  if (def.spendsAllAp) tags.push('spellFocus');
  if (def.variableZeal) tags.push('infuse');
  if (isFireAbility(def)) tags.push('fire');
  if (isLightningAbility(def)) tags.push('lightning');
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
    effects: [
      ...(def.telegraph
        ? [`Wind-up: strikes next turn (interrupt: push or ${Math.round(def.telegraph.breakPct * 100)}% max HP dmg).`]
        : []),
      ...(def.passive ? [describePassive(def.passive, level)] : []),
      ...def.effects.map((e) => describeEffectCompact(e, def, level)),
      ...(def.hpCost ? [`Costs ${def.hpCost} HP to cast (requires > ${def.hpCost} HP).`] : []),
      ...(def.spendsAllMana ? [`Spends all Mana (min ${def.manaCost}).`] : []),
      ...(def.spendsAllMalice ? [`Spends all Malice (min ${def.maliceCost ?? 1}).`] : []),
      ...(def.spendsAllZeal ? [`Spends all Zeal (min ${def.zealCost ?? 1}).`] : []),
      ...(def.replaces?.length ? [`Replaces ${def.replaces.map((r) => getAbility(r).name).join(' / ')} (Basic Attack).`] : []),
    ],
    tags,
  };
}

export function cooldownLabel(cooldown: number): string {
  if (cooldown <= 0) return 'No cooldown';
  if (cooldown === 1) return 'Once per turn';
  return `Cooldown ${cooldown} turns`;
}
