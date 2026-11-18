import { describe, expect, it } from 'vitest';
import { axialToPixel, hexNeighbor, hexesInRange, ORIGIN } from '../src/engine/hex';
import { facingYaw, hexNoise, hexToWorld, LAVA_Y, tileTopY } from '../src/ui/layout';

describe('3D world mapping', () => {
  it('maps (q, r) to world (x, z) through the engine pixel conversion', () => {
    for (const h of hexesInRange(ORIGIN, 3)) {
      const p = axialToPixel(h, 1);
      expect(hexToWorld(h)).toEqual({ x: p.x, z: p.y });
    }
  });

  it('turns a model facing +z toward each neighbour', () => {
    for (let dir = 0; dir < 6; dir++) {
      const yaw = facingYaw(dir);
      // Rotating local +z by yaw about +y gives (sin yaw, cos yaw).
      const n = hexToWorld(hexNeighbor(ORIGIN, dir));
      const len = Math.hypot(n.x, n.z);
      expect(Math.sin(yaw)).toBeCloseTo(n.x / len, 9);
      expect(Math.cos(yaw)).toBeCloseTo(n.z / len, 9);
    }
    expect(facingYaw(7)).toBeCloseTo(facingYaw(1), 12);
    expect(facingYaw(-1)).toBeCloseTo(facingYaw(5), 12);
  });

  it('gives deterministic, small tile heights', () => {
    for (const h of hexesInRange(ORIGIN, 4)) {
      const n = hexNoise(h);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
      expect(hexNoise(h)).toBe(n);
      const y = tileTopY('floor', h);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(0.1);
    }
    expect(tileTopY('lava', ORIGIN)).toBe(LAVA_Y);
    expect(tileTopY('pit', ORIGIN)).toBe(0);
  });
});
