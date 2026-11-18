import type { Object3D } from 'three';

/**
 * Everything the scene needs from a unit's visual model. Procedural builders implement it today;
 * a .glb loader could return the same shape later without touching gameplay or scene code.
 * Models face +z, stand on y = 0 and are sized in world units (1 = hex circumradius).
 */
export interface UnitModel {
  root: Object3D;
  anchors: {
    /** Top of the model: HP bars and labels float above this. */
    head: Object3D;
    /** Where projectiles and swings start. */
    hand: Object3D;
  };
  /** Approximate standing height (before any boss scaling). */
  height: number;
  /** Approximate footprint radius. */
  radius: number;
  /** Optional per-frame idle detail (orbiting runes, bobbing orbs). `t` is elapsed seconds. */
  update?: (t: number) => void;
  /** Release anything this instance owns (shared kit geometry/materials are released with the board). */
  dispose(): void;
}
