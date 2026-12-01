/**
 * Visual mood per room, derived from the room number and its boss (rooms have no theme field).
 * The descent goes from torch-lit crypt → cold deep crypt → the Colossus's ember forge →
 * a sickly necropolis → the Lich's violet void.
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
  if (room >= 8) {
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
  if (room >= 3) {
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
