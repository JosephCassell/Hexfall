/**
 * Visual mood per room, derived from the room number and its boss (rooms have no theme field).
 * Across 30 floors, the descent moves through 3 distinct visual chapters:
 *   Act I (1–10): Torch-lit Crypt Entrance → cold Deep Crypt → Act I Boss chamber
 *   Act II (11–20): Eerie Drowned Necropolis → Iron Sanctum → Act II Boss chamber
 *   Act III (21–30): Obsidian & starlight Void Abyss → Shattered Sanctum → Final Boss chamber
 */

export interface Mood {
  name: string;
  background: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
  /** Image-based light strength (metal reflections). */
  envIntensity: number;
  /** Brazier flame + light colour. */
  torchColor: string;
  /** Multiplier on brazier light intensity. */
  torchIntensity: number;
}

const BASE: Mood = {
  name: 'Crypt Entrance',
  background: '#07080f',
  fogNear: 24,
  fogFar: 52,
  hemiSky: '#9aa3d6',
  hemiGround: '#1a0f24',
  hemiIntensity: 0.9,
  keyColor: '#ffe9cc',
  keyIntensity: 2.1,
  rimColor: '#8b5cf6',
  rimIntensity: 0.35,
  envIntensity: 0.45,
  torchColor: '#ff9a3c',
  torchIntensity: 1,
};

export function roomMood(room: number, bossId: string | null): Mood {
  if (bossId === 'lich') {
    return {
      ...BASE,
      name: 'Void Sanctum',
      background: '#0a0612',
      fogNear: 18,
      fogFar: 44,
      hemiSky: '#a78bfa',
      hemiGround: '#14061f',
      hemiIntensity: 0.75,
      keyColor: '#e9d5ff',
      keyIntensity: 1.7,
      rimColor: '#d946ef',
      rimIntensity: 0.9,
      envIntensity: 0.35,
      torchColor: '#c084fc',
      torchIntensity: 1.2,
    };
  }
  if (bossId === 'architect_of_ruin') {
    return {
      ...BASE,
      name: 'Astral Crucible',
      background: '#080914',
      fogNear: 18,
      fogFar: 46,
      hemiSky: '#fde68a',
      hemiGround: '#0f1026',
      hemiIntensity: 0.82,
      keyColor: '#fef9c3',
      keyIntensity: 2.0,
      rimColor: '#38bdf8',
      rimIntensity: 0.92,
      envIntensity: 0.44,
      torchColor: '#fbbf24',
      torchIntensity: 1.3,
    };
  }
  if (bossId === 'abyssal_maw') {
    return {
      ...BASE,
      name: 'Heart of Hexfall',
      background: '#0d040c',
      fogNear: 17,
      fogFar: 42,
      hemiSky: '#f472b6',
      hemiGround: '#1a0417',
      hemiIntensity: 0.74,
      keyColor: '#fbcfe8',
      keyIntensity: 1.75,
      rimColor: '#ec4899',
      rimIntensity: 0.95,
      envIntensity: 0.36,
      torchColor: '#f43f5e',
      torchIntensity: 1.25,
    };
  }
  if (bossId === 'drowned_leviathan') {
    return {
      ...BASE,
      name: 'Submerged Cathedral',
      background: '#040b10',
      fogNear: 18,
      fogFar: 44,
      hemiSky: '#67e8f9',
      hemiGround: '#06161f',
      hemiIntensity: 0.8,
      keyColor: '#cffafe',
      keyIntensity: 1.85,
      rimColor: '#06b6d4',
      rimIntensity: 0.85,
      envIntensity: 0.42,
      torchColor: '#22d3ee',
      torchIntensity: 1.15,
    };
  }
  if (bossId === 'bone_monarch') {
    return {
      ...BASE,
      name: 'Sovereign Throne',
      background: '#0c0904',
      fogNear: 18,
      fogFar: 45,
      hemiSky: '#fde68a',
      hemiGround: '#1c1206',
      hemiIntensity: 0.82,
      keyColor: '#fef3c7',
      keyIntensity: 2.0,
      rimColor: '#eab308',
      rimIntensity: 0.8,
      envIntensity: 0.45,
      torchColor: '#f59e0b',
      torchIntensity: 1.3,
    };
  }
  if (bossId === 'fallen_seraph') {
    return {
      ...BASE,
      name: 'Eclipse Choir',
      background: '#110509',
      fogNear: 18,
      fogFar: 44,
      hemiSky: '#fda4af',
      hemiGround: '#1f0610',
      hemiIntensity: 0.78,
      keyColor: '#ffe4e6',
      keyIntensity: 1.85,
      rimColor: '#f43f5e',
      rimIntensity: 0.9,
      envIntensity: 0.38,
      torchColor: '#fb7185',
      torchIntensity: 1.25,
    };
  }
  if (bossId === 'crypt_weaver') {
    return {
      ...BASE,
      name: 'Brood Hollow',
      background: '#060c05',
      fogNear: 19,
      fogFar: 46,
      hemiSky: '#bef264',
      hemiGround: '#0c1a08',
      hemiIntensity: 0.78,
      keyColor: '#ecfccb',
      keyIntensity: 1.95,
      rimColor: '#84cc16',
      rimIntensity: 0.75,
      envIntensity: 0.38,
      torchColor: '#a3e635',
      torchIntensity: 1.15,
    };
  }
  if (bossId) {
    return {
      ...BASE,
      name: 'Ossuary Forge',
      background: '#0d0705',
      fogNear: 20,
      fogFar: 48,
      hemiSky: '#fcd9a8',
      hemiGround: '#1f0d05',
      hemiIntensity: 0.8,
      keyColor: '#ffd8a0',
      keyIntensity: 2.2,
      rimColor: '#f97316',
      rimIntensity: 0.7,
      envIntensity: 0.4,
      torchColor: '#ff7a1a',
      torchIntensity: 1.4,
    };
  }
  if (room >= 21) {
    return {
      ...BASE,
      name: 'The Void Abyss',
      background: '#080512',
      fogNear: 17,
      fogFar: 42,
      hemiSky: '#c4b5fd',
      hemiGround: '#110722',
      hemiIntensity: 0.76,
      keyColor: '#ede9fe',
      keyIntensity: 1.75,
      rimColor: '#a855f7',
      rimIntensity: 0.75,
      envIntensity: 0.38,
      torchColor: '#c084fc',
      torchIntensity: 1.05,
    };
  }
  if (room >= 11) {
    return {
      ...BASE,
      name: 'Drowned Necropolis',
      background: '#050b0c',
      fogNear: 18,
      fogFar: 42,
      hemiSky: '#8fd6c9',
      hemiGround: '#081512',
      hemiIntensity: 0.8,
      keyColor: '#d4f5ee',
      keyIntensity: 1.8,
      rimColor: '#22d3ee',
      rimIntensity: 0.55,
      envIntensity: 0.4,
      torchColor: '#5eead4',
      torchIntensity: 0.9,
    };
  }
  if (room >= 5) {
    return {
      ...BASE,
      name: 'Deep Crypt',
      background: '#05070d',
      fogNear: 20,
      fogFar: 46,
      hemiSky: '#93a8d6',
      hemiGround: '#0b0f1c',
      hemiIntensity: 0.8,
      keyColor: '#dbe7ff',
      keyIntensity: 1.9,
      rimColor: '#6366f1',
      rimIntensity: 0.45,
      envIntensity: 0.42,
      torchColor: '#ffb35c',
      torchIntensity: 0.9,
    };
  }
  return BASE;
}
