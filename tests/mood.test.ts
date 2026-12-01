import { describe, expect, it } from 'vitest';
import { FINAL_ROOM } from '../src/engine/data/constants';
import { roomMood } from '../src/three/lighting/mood';
import { QUALITY, QUALITIES } from '../src/three/quality';

describe('room moods', () => {
  it('changes as the party descends and for each boss', () => {
    const names = [roomMood(1, null), roomMood(3, null), roomMood(7, 'colossus'), roomMood(9, null), roomMood(15, 'lich')].map((m) => m.name);
    expect(new Set(names).size).toBe(5);
    expect(roomMood(2, null)).toEqual(roomMood(1, null));
  });

  it('keeps fog behind the board and lights positive', () => {
    for (let room = 1; room <= FINAL_ROOM; room++) {
      const m = roomMood(room, room === 7 ? 'colossus' : room === 15 ? 'lich' : null);
      expect(m.fogFar).toBeGreaterThan(m.fogNear);
      expect(m.fogNear).toBeGreaterThan(15);
      expect(m.keyIntensity).toBeGreaterThan(1);
      expect(m.background).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe('quality presets', () => {
  it('scale cost monotonically from low to high', () => {
    const [low, med, high] = QUALITIES.map((q) => QUALITY[q]);
    expect(low.shadows).toBe(false);
    expect(med.shadows && high.shadows).toBe(true);
    expect(low.particleScale).toBeLessThan(med.particleScale);
    expect(med.particleScale).toBeLessThan(high.particleScale);
    expect(low.dpr[1]).toBeLessThanOrEqual(med.dpr[1]);
    expect(med.dpr[1]).toBeLessThanOrEqual(high.dpr[1]);
    expect(low.torchLights + low.lavaLights).toBe(0);
    expect(high.post && !med.post && !low.post).toBe(true);
  });
});
