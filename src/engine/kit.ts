/**
 * A hero's kit holds up to MAX_ABILITIES active abilities and MAX_PASSIVES passive techniques, capped separately.
 * Actives come first in the list (so hotkeys 1–5 are always actives), passives after.
 */

import { getAbility } from './data/abilities';
import { MAX_ABILITIES, MAX_PASSIVES } from './data/constants';

export function isPassiveAbility(id: string): boolean {
  return !!getAbility(id).passive;
}

/** How many of this kind (active or passive) a kit can hold. */
export function kitCap(passive: boolean, maxActives = MAX_ABILITIES): number {
  return passive ? MAX_PASSIVES : maxActives;
}

export function kitCount(abilities: { id: string }[], passive: boolean): number {
  return abilities.filter((a) => isPassiveAbility(a.id) === passive).length;
}

/** There's a free spot for `id` (actives and passives each have their own cap). */
export function hasRoomFor(abilities: { id: string }[], id: string, maxActives = MAX_ABILITIES): boolean {
  const passive = isPassiveAbility(id);
  return kitCount(abilities, passive) < kitCap(passive, maxActives);
}

/** Actives first, then passives; order within each group kept. */
export function sortKit<T extends { id: string }>(abilities: T[]): T[] {
  return [...abilities.filter((a) => !isPassiveAbility(a.id)), ...abilities.filter((a) => isPassiveAbility(a.id))];
}

/** Indices of the castable abilities, in hotkey order. */
export function activeIndices(abilities: { id: string }[]): number[] {
  return abilities.flatMap((a, i) => (isPassiveAbility(a.id) ? [] : [i]));
}
