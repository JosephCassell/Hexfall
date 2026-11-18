/**
 * Screen-space labels for the 3D board without nested React roots.
 * Labels are ordinary DOM elements in the app's React tree (see LabelLayer); 3D objects register
 * themselves as anchors; LabelProjector (inside the canvas) moves each label to its anchor every frame.
 */

import type { Object3D } from 'three';

export type V3 = readonly [number, number, number];

export interface LabelEntry {
  el: HTMLElement;
  /** Follow a registered moving anchor (e.g. a unit's head)… */
  anchor?: string;
  /** …or sit at a fixed world position. */
  at?: V3;
  /** Extra world-space height above the anchor/position. */
  lift: number;
}

export const anchors = new Map<string, Object3D>();
export const labels = new Map<string, LabelEntry>();
