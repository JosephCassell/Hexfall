import { afterAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ENEMIES } from '../src/engine/data/enemies';
import { HERO_CLASS_IDS } from '../src/engine/data/heroes';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel, ENEMY_MODEL_IDS, type UnitModel } from '../src/three/units/models';

function meshes(m: UnitModel): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  m.root.traverse((o) => {
    if (o instanceof THREE.Mesh) out.push(o);
  });
  return out;
}

afterAll(() => disposeShared());

const ALL_IDS = [...HERO_CLASS_IDS, ...Object.keys(ENEMIES)];

describe('procedural unit models', () => {
  it('every enemy type has its own builder', () => {
    expect([...ENEMY_MODEL_IDS].sort()).toEqual(Object.keys(ENEMIES).sort());
  });

  it.each(ALL_IDS)('%s builds a usable, merged model', (id) => {
    const m = buildUnitModel(id);
    const ms = meshes(m);
    expect(ms.length).toBeGreaterThan(2);
    // Static parts are merged per material, so even detailed models stay cheap to draw.
    expect(ms.length).toBeLessThanOrEqual(26);
    expect(m.height).toBeGreaterThan(0.7);
    expect(m.radius).toBeGreaterThan(0.2);
    expect(m.anchors.head.name).toBe('anchor:head');
    expect(m.anchors.hand.name).toBe('anchor:hand');
    let inTree = 0;
    m.root.traverse((o) => {
      if (o === m.anchors.head || o === m.anchors.hand) inTree++;
    });
    expect(inTree).toBe(2);
    // Stands on the floor; the head anchor sits at the model's height.
    m.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m.root);
    expect(box.min.y).toBeGreaterThan(-0.12);
    expect(m.anchors.head.getWorldPosition(new THREE.Vector3()).y).toBeCloseTo(m.height, 5);
    // Idle details (if any) can run without throwing.
    m.update?.(1.5);
    m.dispose();
  });

  it('clones share geometry and materials but not transforms', () => {
    const a = buildUnitModel('mage');
    const b = buildUnitModel('mage');
    const ma = meshes(a);
    const mb = meshes(b);
    expect(ma.length).toBe(mb.length);
    ma.forEach((mesh, i) => {
      expect(mesh.geometry).toBe(mb[i].geometry);
      expect(mesh.material).toBe(mb[i].material);
    });
    expect(a.root).not.toBe(b.root);
    // Animated nodes move independently per instance.
    a.update?.(0.5);
    b.update?.(2.0);
    const crystalA = a.root.getObjectByName('crystal');
    const crystalB = b.root.getObjectByName('crystal');
    expect(crystalA && crystalB && crystalA.rotation.y !== crystalB.rotation.y).toBe(true);
  });
});
