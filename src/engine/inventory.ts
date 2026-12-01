/**
 * Hero equipment: eight slots (head, neck, cloak, torso, both hands, ring, feet) plus a BACKPACK_SIZE backpack.
 * Worn items (`HeroRunState.items`, each tagged with its `slot`) count for stats and passives; backpack items don't.
 * Pure helpers: every change returns new hero objects with max HP re-derived.
 */

import { BACKPACK_SIZE } from './data/constants';
import { getItem } from './data/items';
import { refreshHero } from './stats';
import type { EquipSlot, HeroRunState, IconId, ItemInstance, ItemKind } from './types';

export const EQUIP_SLOTS: EquipSlot[] = ['head', 'neck', 'cloak', 'torso', 'mainHand', 'offHand', 'ring', 'feet'];

export const SLOT_INFO: Record<EquipSlot, { name: string; icon: IconId }> = {
  head: { name: 'Head', icon: 'helm' },
  neck: { name: 'Neck', icon: 'amulet' },
  cloak: { name: 'Cloak', icon: 'cloak' },
  torso: { name: 'Torso', icon: 'armor' },
  mainHand: { name: 'Main hand', icon: 'sword' },
  offHand: { name: 'Off hand', icon: 'shield' },
  ring: { name: 'Ring', icon: 'ring' },
  feet: { name: 'Feet', icon: 'boot' },
};

/** Where each kind of item can be worn, in order of preference. Any hero can wear anything. */
const KIND_SLOTS: Record<ItemKind, EquipSlot[]> = {
  sword: ['mainHand', 'offHand'],
  dagger: ['mainHand', 'offHand'],
  bow: ['mainHand', 'offHand'],
  staff: ['mainHand', 'offHand'],
  mace: ['mainHand', 'offHand'],
  gauntlets: ['mainHand', 'offHand'],
  shield: ['offHand', 'mainHand'],
  helm: ['head'],
  armor: ['torso'],
  cloak: ['cloak'],
  boots: ['feet'],
  amulet: ['neck'],
  ring: ['ring'],
  trinket: ['neck', 'ring'],
  consumable: [],
};

export function slotsFor(defId: string): EquipSlot[] {
  return KIND_SLOTS[getItem(defId).kind];
}

export function fitsSlot(defId: string, slot: EquipSlot): boolean {
  return slotsFor(defId).includes(slot);
}

export function itemInSlot(hero: HeroRunState, slot: EquipSlot): ItemInstance | undefined {
  return hero.items.find((it) => it.slot === slot);
}

/** First empty slot the item fits, or null. */
export function freeSlotFor(hero: HeroRunState, defId: string): EquipSlot | null {
  return slotsFor(defId).find((slot) => !itemInSlot(hero, slot)) ?? null;
}

/** The backpack, always BACKPACK_SIZE long. */
export function backpackOf(hero: HeroRunState): (ItemInstance | null)[] {
  const pack = (hero.backpack ?? []).slice(0, BACKPACK_SIZE);
  while (pack.length < BACKPACK_SIZE) pack.push(null);
  return pack;
}

export function packCount(hero: HeroRunState): number {
  return backpackOf(hero).filter(Boolean).length;
}

/** The hero has somewhere to put this item: a free slot it fits, or a free backpack space. */
export function canReceive(hero: HeroRunState, defId: string): boolean {
  return freeSlotFor(hero, defId) !== null || packCount(hero) < BACKPACK_SIZE;
}

/** Wear the item in a free slot, else stow it in the backpack. Returns the hero unchanged when there's no room. */
export function giveItem(hero: HeroRunState, item: ItemInstance): HeroRunState {
  const slot = freeSlotFor(hero, item.defId);
  if (slot) return refreshHero({ ...hero, items: [...hero.items, { ...item, slot }] });
  const pack = backpackOf(hero);
  const free = pack.indexOf(null);
  if (free < 0) return hero;
  pack[free] = { ...item, slot: undefined };
  return { ...hero, backpack: pack };
}

/** Where an item sits: one of a hero's slots or one of their backpack spaces. */
export type ItemLoc = { heroId: string; slot: EquipSlot } | { heroId: string; pack: number };

export function itemAt(party: HeroRunState[], loc: ItemLoc): ItemInstance | null {
  const hero = party.find((h) => h.id === loc.heroId);
  if (!hero) return null;
  if ('slot' in loc) return itemInSlot(hero, loc.slot) ?? null;
  return backpackOf(hero)[loc.pack] ?? null;
}

function sameLoc(a: ItemLoc, b: ItemLoc): boolean {
  if (a.heroId !== b.heroId) return false;
  if ('slot' in a) return 'slot' in b && a.slot === b.slot;
  return 'pack' in b && a.pack === b.pack;
}

/** Could `item` be placed at `loc` (backpack spaces take anything; slots only what fits)? */
function accepts(loc: ItemLoc, item: ItemInstance | null): boolean {
  if (!item || !('slot' in loc)) return true;
  return fitsSlot(item.defId, loc.slot);
}

/** Why moving the item at `from` to `to` isn't allowed, or null. A filled target swaps places. */
export function moveIssue(party: HeroRunState[], from: ItemLoc, to: ItemLoc): string | null {
  const moving = itemAt(party, from);
  if (!moving) return 'Nothing there';
  if (sameLoc(from, to)) return 'Same place';
  if (!party.some((h) => h.id === to.heroId)) return 'No such hero';
  if ('pack' in to && (to.pack < 0 || to.pack >= BACKPACK_SIZE)) return 'No such space';
  if (!accepts(to, moving)) return `Can't wear that there`;
  const displaced = itemAt(party, to);
  if (displaced && !accepts(from, displaced)) return `${getItem(displaced.defId).name} can't go where this came from`;
  return null;
}

function putAt(hero: HeroRunState, loc: ItemLoc, item: ItemInstance | null): HeroRunState {
  if ('slot' in loc) {
    const items = hero.items.filter((it) => it.slot !== loc.slot);
    if (item) items.push({ ...item, slot: loc.slot });
    return { ...hero, items };
  }
  const pack = backpackOf(hero);
  pack[loc.pack] = item ? { ...item, slot: undefined } : null;
  return { ...hero, backpack: pack };
}

/** Move an item between slots and backpacks (of the same or another hero); a filled target swaps. Null if not allowed. */
export function moveItem(party: HeroRunState[], from: ItemLoc, to: ItemLoc): HeroRunState[] | null {
  if (moveIssue(party, from, to)) return null;
  const moving = itemAt(party, from);
  const displaced = itemAt(party, to);
  const touched = new Set([from.heroId, to.heroId]);
  let next = party.map((h) => (h.id === from.heroId ? putAt(h, from, displaced) : h));
  next = next.map((h) => (h.id === to.heroId ? putAt(h, to, moving) : h));
  return next.map((h) => (touched.has(h.id) ? refreshHero(h) : h));
}

/** Throw an item away for good. */
export function discardItem(party: HeroRunState[], at: ItemLoc): HeroRunState[] | null {
  if (!itemAt(party, at)) return null;
  return party.map((h) => (h.id === at.heroId ? refreshHero(putAt(h, at, null)) : h));
}

/**
 * Older saves had no slots or backpack: put each carried item in a slot it fits, the rest in the backpack.
 * Also repairs anything out of place (two items in one slot, an item in a slot it doesn't fit).
 */
export function normalizeHero(hero: HeroRunState): HeroRunState {
  const pack = backpackOf(hero);
  let out: HeroRunState = { ...hero, items: [], backpack: pack };
  const loose: ItemInstance[] = [];
  for (const it of hero.items) {
    if (it.slot && fitsSlot(it.defId, it.slot) && !itemInSlot(out, it.slot)) out = { ...out, items: [...out.items, it] };
    else loose.push({ ...it, slot: undefined });
  }
  for (const it of loose) {
    const slot = freeSlotFor(out, it.defId);
    if (slot) out = { ...out, items: [...out.items, { ...it, slot }] };
    else {
      const free = out.backpack.indexOf(null);
      if (free >= 0) out.backpack[free] = it;
    }
  }
  // Worn items are unchanged in total unless some fell into the backpack: keep max HP in step.
  return refreshHero(out);
}
