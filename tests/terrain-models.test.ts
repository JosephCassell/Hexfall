import { afterAll, describe, expect, it } from 'vitest';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3, type BufferGeometry } from 'three';
import { disposeShared } from '../src/three/resources';
import {
  PILLAR_HEIGHT, PLINTH_Y, pillarGeometry, tileGeometry, wallGeometry, wellGeometry,
} from '../src/three/terrain/masonry';
import {
  barrelGeometry, brazierGeometry, conduitGeometry, pylonGeometry, rubbleGeometry, spikesGeometry,
} from '../src/three/terrain/props';
import { EDGE_WALL_HEIGHT, LAVA_Y, TILE } from '../src/ui/layout';

afterAll(disposeShared);

const models = {
  slab: tileGeometry, pillar: pillarGeometry, wall: wallGeometry,
  pit: () => wellGeometry(false), lava: () => wellGeometry(true),
  barrel: barrelGeometry, rubble: rubbleGeometry, spikes: spikesGeometry,
  conduit: conduitGeometry, brazier: brazierGeometry, pylon: pylonGeometry,
};

function topAt(g: BufferGeometry, x = 0, z = 0) {
  const ray = new Raycaster(new Vector3(x, 3, z), new Vector3(0, -1, 0));
  const mesh = new Mesh(g, new MeshBasicMaterial());
  const hit = ray.intersectObject(mesh)[0];
  mesh.material.dispose();
  return hit?.point.y;
}

describe('terrain models', () => {
  it.each(Object.entries(models))('%s is cached and stays inside a pointy-top tile', (_, make) => {
    const g = make();
    expect(make()).toBe(g);
    const positions = g.getAttribute('position');
    expect(g.getAttribute('color').count).toBe(positions.count);
    expect(g.getAttribute('normal').array.every(Number.isFinite)).toBe(true);
    let reach = 0;
    for (let i = 0; i < positions.count; i++) {
      const x = Math.abs(positions.getX(i)), z = Math.abs(positions.getZ(i));
      reach = Math.max(reach, x, 0.5 * (x + z * Math.sqrt(3)));
    }
    expect(reach).toBeLessThanOrEqual(TILE * Math.sqrt(3) / 2);
  });

  it('keeps floor, cap and edge highlights above the rendered surfaces', () => {
    for (const [g, height] of [
      [tileGeometry(), 0], [pillarGeometry(), PILLAR_HEIGHT], [wallGeometry(), EDGE_WALL_HEIGHT],
    ] as const) {
      g.computeBoundingBox();
      expect(g.boundingBox!.max.y).toBeCloseTo(height);
      expect(topAt(g, 0.1, 0.1)).toBeGreaterThan(height - 0.08);
    }
  });

  it('keeps shafts open below the lava plane and closed above the plinth', () => {
    for (const lava of [false, true]) {
      const y = topAt(wellGeometry(lava), 0.15, 0.2);
      expect(y).toBeLessThan(LAVA_Y);
      expect(y).toBeGreaterThan(PLINTH_Y);
    }
  });

  it('allows picking the lid and the sloping sides of an oil barrel', () => {
    expect(topAt(barrelGeometry())).toBeGreaterThan(0.85);
    expect(topAt(barrelGeometry(), 0.395)).toBeGreaterThan(0.4);
  });
});
