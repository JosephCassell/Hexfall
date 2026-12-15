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

  it('articulates each Guardian independently and shows only its active stance', () => {
    const a = buildUnitModel('guardian');
    const b = buildUnitModel('guardian');
    const idle = { time: 0, dt: 1, cast: 0, strike: 0, windingUp: false, bloodied: false };
    const shield = a.root.getObjectByName('shield')!;
    const hand = () => a.anchors.hand.getWorldPosition(new THREE.Vector3());
    a.pose?.(idle);
    const rest = hand();
    const guard = shield.getWorldPosition(new THREE.Vector3());
    a.pose?.({ ...idle, stance: 'bastion' });
    expect(shield.getWorldPosition(new THREE.Vector3()).y).toBeGreaterThan(guard.y);
    for (const stance of ['bastion', 'vanguard', 'sentinel'] as const) {
      a.pose?.({ ...idle, stance });
      for (const id of ['sentinel', 'bastion', 'vanguard']) {
        expect(a.root.getObjectByName('sigil:' + id)?.visible).toBe(id === stance);
        expect(b.root.getObjectByName('sigil:' + id)?.visible).toBe(id === 'sentinel');
      }
      a.pose?.({ ...idle, stance, strike: 1, cast: 1 });
      expect(hand().z).toBeGreaterThan(rest.z);
    }
    a.pose?.(idle);
    expect(hand().distanceTo(rest)).toBeLessThan(0.0001);
    a.dispose();
    b.dispose();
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

  it('keeps the Colossus wind-up, recovery and bloodied surge local to each clone', () => {
    const a = buildUnitModel('colossus');
    const b = buildUnitModel('colossus');
    const idle = { time: 0, dt: 1, cast: 0, strike: 0, windingUp: false, bloodied: false };
    const handY = (m: UnitModel) => m.anchors.hand.getWorldPosition(new THREE.Vector3()).y;
    a.pose?.(idle);
    b.pose?.(idle);
    const rest = handY(a);
    a.pose?.({ ...idle, windingUp: true, bloodied: true });
    expect(handY(a)).toBeGreaterThan(1.9);
    expect(a.root.getObjectByName('offHand')!.rotation.x).toBeLessThan(-Math.PI / 2);
    expect(a.root.getObjectByName('surge')!.visible).toBe(true);
    expect(handY(b)).toBeCloseTo(rest);
    expect(b.root.getObjectByName('surge')!.visible).toBe(false);
    a.pose?.({ ...idle, bloodied: true });
    expect(handY(a)).toBeCloseTo(rest);
    expect(a.root.getObjectByName('surge')!.visible).toBe(true);
    a.dispose();
    b.dispose();
  });

  it('animates the Rogue’s mantle and forward sweep without moving the other clone', () => {
    const a = buildUnitModel('rogue');
    const b = buildUnitModel('rogue');
    const idle = { time: 0, dt: 1, cast: 0, strike: 0, windingUp: false, bloodied: false };
    const hand = (m: UnitModel) => m.anchors.hand.getWorldPosition(new THREE.Vector3());
    const mantle = a.root.getObjectByName('mantle')!;
    const scarf = a.root.getObjectByName('streamers')!;
    a.pose?.(idle);
    b.pose?.(idle);
    const rest = hand(a);
    const restCape = mantle.rotation.x;
    const restScarf = scarf.rotation.x;
    expect(new THREE.Box3().setFromObject(a.root, true).min.y).toBeCloseTo(0, 4);
    a.pose?.({ ...idle, step: 1 });
    expect(mantle.rotation.x).toBeGreaterThan(restCape);
    a.pose?.({ ...idle, blink: 1 });
    expect(scarf.rotation.x).toBeGreaterThan(restScarf);
    // The cast lean can still be active at peak lunge. The talon must point forward in both cases.
    for (const cast of [0, 1]) {
      a.pose?.({ ...idle, strike: 1, cast });
      const talon = a.root.getObjectByName('talon:R')!;
      const tip = talon.localToWorld(new THREE.Vector3(0, 0.22, 0));
      expect(hand(a).z).toBeGreaterThan(rest.z);
      expect(tip.z).toBeGreaterThan(hand(a).z);
      expect(hand(b)).toEqual(rest);
    }
    a.pose?.(idle);
    expect(hand(a)).toEqual(rest);
    expect(mantle.rotation.x).toBeCloseTo(restCape);
    expect(scarf.rotation.x).toBeCloseTo(restScarf);
    a.dispose();
    b.dispose();
  });

  it('holds the Rogue’s settled Malice through playback without lighting another Rogue', () => {
    const a = buildUnitModel('rogue');
    const b = buildUnitModel('rogue');
    const idle = { time: 0, dt: 1, cast: 0, strike: 0, windingUp: false, bloodied: false };
    a.pose?.({ ...idle, malice: 0.5 });
    a.pose?.({ ...idle, cast: 1 });
    a.pose?.(idle);
    expect(a.root.getObjectByName('talon:R')!.scale.y).toBeCloseTo(0.5);
    for (const name of ['malice', 'talon:L', 'talon:R']) {
      expect(a.root.getObjectByName(name)!.visible).toBe(true);
      expect(b.root.getObjectByName(name)!.visible).toBe(false);
    }
    a.pose?.({ ...idle, malice: 0 });
    expect(a.root.getObjectByName('malice')!.visible).toBe(false);
    a.dispose();
    b.dispose();
  });
});
