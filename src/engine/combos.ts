/** Elemental reactions between statuses, hazards and attacks — data the engine, logs and tooltips share. */

import { BARREL_DAMAGE, SHATTER_MULT, UPROOT_DAMAGE, VOLATILE_DAMAGE } from './data/constants';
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
export const BARREL_TEXT = `Blocks movement. Any fire attack that touches it makes it explode: ${BARREL_DAMAGE} damage and Burn to everything adjacent, setting off other barrels.`;

export function comboName(id: ComboId): string {
  return COMBOS[id].name;
}

/** Fire attacks ignite oil barrels and detonate volatile units: fireballs, fire effects, anything that burns. */
export function isFireAbility(def: AbilityDef): boolean {
  return def.projectile === 'fireball' || def.vfx === 'fire' || def.effects.some((e) => e.type === 'status' && e.status === 'burn');
}

/** Reactions a status takes part in, for its tooltip. */
export const STATUS_COMBOS: Partial<Record<StatusId, ComboId[]>> = {
  freeze: ['shatter', 'extinguish', 'thaw'],
  burn: ['detonate', 'thaw', 'extinguish'],
  bleed: ['rupture'],
  root: ['uproot'],
};
