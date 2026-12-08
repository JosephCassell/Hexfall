/** Elemental reactions between statuses, hazards and attacks — data the engine, logs and tooltips share. */

import { BARREL_DAMAGE, BRAZIER_DAMAGE, BRAZIER_LAVA_ROUNDS, BRAZIER_SPILL_LENGTH, CONDUIT_MULT, SHATTER_MULT, STORM_PYLON_DAMAGE, UPROOT_DAMAGE, VOLATILE_DAMAGE } from './data/constants';
import { isAttack } from './formulas';
import type { AbilityDef, ComboId, StatusId } from './types';

export interface ComboInfo {
  name: string;
  color: string;
  /** Tooltip text. */
  text: string;
  /** Good for whoever triggers it (red = a trap for the unwary). */
  helpful: boolean;
}

export const COMBOS: Record<ComboId, ComboInfo> = {
  shatter: {
    name: 'Shatter',
    color: '#a5f3fc',
    text: `Hitting a Frozen unit deals ${Math.round((SHATTER_MULT - 1) * 100)}% more damage and breaks the ice.`,
    helpful: true,
  },
  rupture: {
    name: 'Rupture',
    color: '#fb7185',
    text: 'Knocking a Bleeding unit into a wall, pillar or unit tears its wounds: extra damage equal to its Bleed.',
    helpful: true,
  },
  uproot: {
    name: 'Uproot',
    color: '#a3e635',
    text: `Forcibly moving a Rooted unit (push, pull or swap) tears it free: ${UPROOT_DAMAGE} damage.`,
    helpful: true,
  },
  detonate: {
    name: 'Detonate',
    color: '#fb923c',
    text: `Setting a Volatile unit on fire makes it burst: ${VOLATILE_DAMAGE} damage and Burn to everything next to it.`,
    helpful: true,
  },
  purge: {
    name: 'Purge',
    color: '#fde68a',
    text: 'Hitting a Burning unit with Holy damage consumes the Burn, dealing all its remaining damage at once.',
    helpful: true,
  },
  conduit: {
    name: 'Conduit',
    color: '#93c5fd',
    text: `Hitting a Chilled or Frozen unit with Lightning arcs ${Math.round(CONDUIT_MULT * 100)}% of the damage to adjacent foes.`,
    helpful: true,
  },
  extinguish: {
    name: 'Extinguish',
    color: '#94a3b8',
    text: 'Freezing a Burning unit puts the fire out — the Burn is lost.',
    helpful: false,
  },
  thaw: {
    name: 'Thaw',
    color: '#94a3b8',
    text: 'Burning a Frozen unit melts the ice — it is free to act again.',
    helpful: false,
  },
};

/** Oil barrel rules text (shared by the inspect panel and docs). */
export const BARREL_TEXT = `Blocks movement. Can be pushed or pulled. Any fire attack that touches it makes it explode: ${BARREL_DAMAGE} damage and Burn to everything adjacent, setting off other barrels.`;

/** Storm pylon rules text (shared by the inspect panel and docs). */
export const STORM_PYLON_TEXT = `Blocks movement. Any lightning attack that touches it makes it discharge: ${STORM_PYLON_DAMAGE} magical lightning damage to everything adjacent, chaining to nearby Storm Pylons.`;

/** Toppleable brazier rules text (shared by the inspect panel and docs). */
export const BRAZIER_TEXT = `Blocks movement. A melee attack, push, or knockback tips it over away from the attacker, spilling coals ${BRAZIER_SPILL_LENGTH} hexes forward for ${BRAZIER_DAMAGE} fire damage, Burn, and ${BRAZIER_LAVA_ROUNDS} rounds of temporary lava.`;

export function comboName(id: ComboId): string {
  return COMBOS[id].name;
}

/** Fire attacks ignite oil barrels and detonate volatile units: fireballs, fire effects, anything that burns. */
export function isFireAbility(def: AbilityDef): boolean {
  return def.projectile === 'fireball' || def.vfx === 'fire' || !!def.elements?.includes('fire') || def.effects.some((e) => e.type === 'status' && e.status === 'burn');
}

/** Lightning attacks discharge Storm Pylons and trigger Conduit on Chilled/Frozen foes. */
export function isLightningAbility(def: AbilityDef): boolean {
  return def.projectile === 'lightning' || def.vfx === 'lightning' || !!def.elements?.includes('lightning');
}

/** Melee attacks and non-pull push/knockback abilities topple braziers away from the attacker. */
export function canToppleBrazier(def: AbilityDef): boolean {
  const isMeleeAttack = def.target !== 'self' && def.range.max <= 1 && isAttack(def);
  return isMeleeAttack || def.effects.some((e) => e.type === 'push' && !e.pull);
}

/** Reactions a status takes part in, for its tooltip. */
export const STATUS_COMBOS: Partial<Record<StatusId, ComboId[]>> = {
  freeze: ['shatter', 'conduit', 'extinguish', 'thaw'],
  burn: ['detonate', 'purge', 'thaw', 'extinguish'],
  bleed: ['rupture'],
  root: ['uproot'],
  chill: ['conduit'],
};
