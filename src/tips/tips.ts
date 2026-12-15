/**
 * First-time tips: short cards shown once, the first time a player reaches a run screen or fights with a class.
 * Text uses **bold** for words that match on-screen labels.
 */

import { FINAL_ROOM } from '../engine/data/constants';
import { BOSSES } from '../engine/data/rooms';
import type { HeroClassId } from '../engine/types';

export type TipId = 'blessing' | 'draft' | 'path' | 'encounter' | 'gear' | 'runCombat' | `class:${HeroClassId}`;

export interface TipDef {
  title: string;
  body: string[];
}

const BOSS_ROOMS = [...new Set([...Object.keys(BOSSES).map(Number), FINAL_ROOM])].sort((a, b) => a - b);
const BOSS_ROOMS_TEXT =
  BOSS_ROOMS.length <= 2
    ? BOSS_ROOMS.join(' and ')
    : `${BOSS_ROOMS.slice(0, -1).join(', ')} and ${BOSS_ROOMS[BOSS_ROOMS.length - 1]}`;

export const TIPS: Record<TipId, TipDef> = {
  blessing: {
    title: 'Starting Blessing',
    body: [
      'Before Room 1, pick one of three **Blessings**. Each one shapes the whole run: gold, gear, healing, or a harsher descent for bigger rewards.',
      'Read the trade-offs: some come with a catch. You can also skip and descend as you are.',
    ],
  },
  runCombat: {
    title: 'Your first room',
    body: [
      'Win fast for more gold: clear the room by the **Speed** par shown at the top and the gold your kills drop gets a bonus.',
      'Gold buys items and healing from merchants. A fight gone wrong? **Restart Level** replays the room from the start, once per run.',
    ],
  },
  draft: {
    title: 'Spoils of battle',
    body: [
      'After each fight, survivors recover some HP and each hero may learn **one new technique** from three on offer. Hover any ability to compare.',
      'A hero holds up to 5 abilities and 2 passives. Once full, a new one replaces an old one (the first ability is their signature and stays). You can also skip.',
      'New items? Equip them in the **Gear** tab.',
    ],
  },
  path: {
    title: 'Chart your descent',
    body: [
      'Each Act is a **hex-crawl map** leading to the Boss Sanctum on the East edge. Adjacent hexes are revealed in full; hexes two steps away show their silhouette.',
      'You have limited **detours** before the collapsing **Void** forces you toward the Boss. Use **Scout Flare** (1 free per Act, or 20g) to reveal distant hexes, enemy rosters, and hidden ambushes.',
      `Bosses wait in rooms ${BOSS_ROOMS_TEXT}. **Manage gear** lets you move items between heroes before you step in.`,
    ],
  },
  encounter: {
    title: 'Not every room is a fight',
    body: [
      'Encounters offer healing, items, upgrades or deals. Most let you make one choice, then **Continue**.',
      'Some cost gold or HP, or carry a curse, so read before you click.',
    ],
  },
  gear: {
    title: 'Gear',
    body: [
      'Only **equipped** items count; the backpack just carries spares. Click or drag an item to move it between slots, backpacks and heroes.',
      'A hero carrying an **Ember of Return** is revived once after falling in a fight.',
    ],
  },
  'class:guardian': {
    title: 'Guardian: stances',
    body: [
      'The Guardian starts every fight with 3 Shield and fights in one of three **stances**: **Sentinel** guards on its own when its turn ends; **Bastion** adds Armor and Shield; **Vanguard** hits and pushes harder but takes more damage.',
      'Leaving a stance grants a bonus, and some abilities switch stance or only work in one. Once per turn, spend 1 AP to shift to any stance directly (even while keeping Guard available).',
    ],
  },
  'class:archer': {
    title: 'Archer: Prep & Steady',
    body: [
      'The Archer gets 1 **Prep** each turn and starts it **Steady**: full range, area and +20% crit.',
      'Moving spends Prep instead of AP, but breaks Steady (less range and crit). Hold your ground to spend Prep on setup and heavy shots instead.',
    ],
  },
  'class:mage': {
    title: 'Mage: Mana',
    body: [
      'Big spells cost **Mana** (the blue pips). The Mage gains 1 Mana each turn, and **Meditate** (X, from round 2) trades 2 AP for 1 more.',
      'Some spells use up all remaining AP, so move first. Once per turn, the **+1 AP** button spends 4 Mana for an extra action.',
    ],
  },
  'class:rogue': {
    title: 'Rogue: Malice',
    body: [
      'Attacks build **Malice**: +1 per foe hit, +2 on a backstab, +1 per kill. Each Malice adds damage, more against wounded foes.',
      'Spend 2 Malice on **Slip Away** to reset Shadowstep. Malice fades by 1 if a round passes without attacking or being attacked.',
    ],
  },
  'class:cleric': {
    title: 'Cleric: Zeal',
    body: [
      'Hitting an enemy with **Smite** (without infusing Zeal) earns +1 **Zeal**. The Cleric holds up to 6, and it carries over between turns.',
      'Spend 1+ Zeal on **Mend** (+3 HP per extra Zeal) and miracles, or **infuse** Smite for +2 damage per Zeal: pick the amount when you cast.',
    ],
  },
};
