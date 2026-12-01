import { describe, expect, it } from 'vitest';
import { ParticleSystem } from '../src/three/fx/particleSystem';

const burst = { at: [0, 0, 0] as const, count: 10, color: '#ffffff', speed: [1, 2] as const, life: [0.5, 0.5] as const, size: [0.1, 0.01] as const };

describe('particle pool', () => {
  it('spawns, ages and expires particles', () => {
    const p = new ParticleSystem(64, 'add');
    p.emit(burst);
    expect(p.aliveCount()).toBe(10);
    p.update(0.25, 400);
    expect(p.aliveCount()).toBe(10);
    p.update(0.3, 400);
    expect(p.aliveCount()).toBe(0);
    p.dispose();
  });

  it('scales counts by quality and never exceeds capacity', () => {
    const p = new ParticleSystem(16, 'normal');
    p.emit(burst, 0.5);
    expect(p.aliveCount()).toBe(5);
    p.emit({ ...burst, count: 100 });
    expect(p.aliveCount()).toBe(16);
    p.dispose();
  });

  it('moves particles and applies gravity', () => {
    const p = new ParticleSystem(4, 'add');
    p.emit({ ...burst, count: 1, dir: [0, 1, 0], spread: 0, gravity: 10, life: [2, 2] });
    const pos = p.points.geometry.attributes.position;
    p.update(0.05, 400);
    const y1 = pos.getY(0);
    expect(y1).toBeGreaterThan(0);
    for (let i = 0; i < 10; i++) p.update(0.05, 400);
    expect(pos.getY(0)).toBeLessThan(y1);
    p.dispose();
  });
});
