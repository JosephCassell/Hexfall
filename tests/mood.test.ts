import { describe, expect, it } from 'vitest';
import { FINAL_ROOM } from '../src/engine/data/constants';
import { roomMood } from '../src/three/lighting/mood';
import { QUALITY, QUALITIES } from '../src/three/quality';

describe('room moods', () => {
  it('changes as the party descends across all 3 Acts and for each boss', () => {
    const names = [
      roomMood(1, null),
      roomMood(6, null),
      roomMood(10, 'colossus'),
      roomMood(14, null),
      roomMood(20, 'drowned_leviathan'),
      roomMood(24, null),
      roomMood(30, 'lich'),
    ].map((m) => m.name);
    expect(new Set(names).size).toBe(7);
    expect(roomMood(2, null)).toEqual(roomMood(1, null));
  });

  it('keeps fog behind the board and lights positive across all 30 rooms', () => {
    for (let room = 1; room <= FINAL_ROOM; room++) {
      const boss = room === 10 ? 'colossus' : room === 20 ? 'bone_monarch' : room === 30 ? 'lich' : null;
      const m = roomMood(room, boss);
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
