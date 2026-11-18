/** Graphics quality presets for the 3D board. Medium targets a steady 60 fps on a mid-range laptop. */

export type Quality = 'low' | 'medium' | 'high';
export const QUALITIES: Quality[] = ['low', 'medium', 'high'];

export interface QualityPreset {
  /** Device-pixel-ratio range handed to the canvas. */
  dpr: [number, number];
  antialias: boolean;
  shadows: boolean;
  shadowMapSize: number;
  /** PCF filter radius (softness). */
  shadowRadius: number;
  /** Bloom + vignette post-processing (otherwise a free CSS vignette). */
  post: boolean;
  /** Multiplier on every particle burst. */
  particleScale: number;
  /** Warm point lights over lava pools. */
  lavaLights: number;
  /** Flickering point lights on braziers (the rest glow without lighting the floor). */
  torchLights: number;
  /** Ember particles rising from braziers. */
  embers: boolean;
}

export const QUALITY: Record<Quality, QualityPreset> = {
  low: { dpr: [1, 1], antialias: false, shadows: false, shadowMapSize: 512, shadowRadius: 1, post: false, particleScale: 0.4, lavaLights: 0, torchLights: 0, embers: false },
  medium: { dpr: [1, 1.5], antialias: true, shadows: true, shadowMapSize: 1024, shadowRadius: 2, post: false, particleScale: 1, lavaLights: 2, torchLights: 2, embers: true },
  // Post-processing renders off-screen with its own MSAA, so the canvas skips antialiasing.
  high: { dpr: [1, 2], antialias: false, shadows: true, shadowMapSize: 2048, shadowRadius: 3, post: true, particleScale: 1.4, lavaLights: 3, torchLights: 6, embers: true },
};
