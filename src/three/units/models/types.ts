import type { StanceId } from '../../../engine/types';
import type { Object3D } from 'three';

/** Normalized action weights for models with articulated poses. */
export interface ModelPose {
  time: number;
  /** Frame delta in playback seconds. */
  dt: number;
  cast: number;
  shotProgress?: number;
  abilityId?: string;
  strike: number;
  step?: number;
  blink?: number;
  shielded?: boolean;
  empowered?: boolean;
  /** Hold the last settled veil state until action playback finishes. */
  veilPierced?: boolean;
  /** Fraction of the current Malice capacity. Hold the previous value during playback. */
  malice?: number;
  /** Fraction of Mana capacity, held through playback. */
  mana?: number;
  /** Settled fraction of Zeal capacity, omitted during playback. */
  zeal?: number;
  archer?: { prepared: boolean; steady: boolean };
  stance?: StanceId;
  windingUp: boolean;
  bloodied: boolean;
}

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
  /** Takes ownership of the weapon swing for models with a custom rig. */
  pose?: (motion: ModelPose) => void;
  /** Release anything this instance owns (shared kit geometry/materials are released with the board). */
  dispose(): void;
}
