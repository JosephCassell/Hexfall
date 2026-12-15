/**
 * Building blocks for procedural unit models: cached primitives (incl. lathe, extrude, tube, cape),
 * cached materials, part placement, anchors, and a template system that builds each model type once,
 * merges its static parts per material (few draw calls), and hands out cheap clones per unit.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { shared } from '../../resources';
import type { UnitModel } from './types';

export type Vec3 = readonly [number, number, number];
export type Vec2 = readonly [number, number];

// ------------------------------------------------------------------ materials

export interface MatOptions {
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  flat?: boolean;
  /** Opacity < 1 makes the material transparent. */
  transparent?: number;
  doubleSide?: boolean;
}

/** A cached standard material; identical options share one instance. */
export function mat(color: string, o: MatOptions = {}): THREE.MeshStandardMaterial {
  const key = `mat:${color}:${o.emissive ?? ''}:${o.emissiveIntensity ?? 0}:${o.roughness ?? 0.7}:${o.metalness ?? 0}:${o.flat ? 1 : 0}:${o.transparent ?? 1}:${o.doubleSide ? 1 : 0}`;
  return shared(
    key,
    () =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: o.emissive ?? '#000000',
        emissiveIntensity: o.emissiveIntensity ?? 0,
        roughness: o.roughness ?? 0.7,
        metalness: o.metalness ?? 0,
        flatShading: o.flat ?? false,
        transparent: o.transparent !== undefined && o.transparent < 1,
        opacity: o.transparent ?? 1,
        depthWrite: o.transparent === undefined || o.transparent >= 1,
        side: o.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      }),
  );
}

/** Self-lit material for glows (eyes, orbs, runes). Glow parts never cast shadows. */
export function glow(color: string, intensity = 2.5): THREE.MeshStandardMaterial {
  return mat(color, { emissive: color, emissiveIntensity: intensity, roughness: 0.3 });
}

// ------------------------------------------------------------------ geometry

const k = (v: unknown) => JSON.stringify(v);

export const geo = {
  box: (w: number, h: number, d: number) => shared(`kit:box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d)),
  cyl: (rt: number, rb: number, h: number, seg = 12) => shared(`kit:cyl:${rt}:${rb}:${h}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)),
  sphere: (r: number, ws = 16, hs = 12) => shared(`kit:sph:${r}:${ws}:${hs}`, () => new THREE.SphereGeometry(r, ws, hs)),
  /** Upper half-sphere (domes, pauldrons, skull caps). */
  dome: (r: number, ws = 14, hs = 8) => shared(`kit:dome:${r}:${ws}:${hs}`, () => new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, 0, Math.PI / 2)),
  cone: (r: number, h: number, seg = 12) => shared(`kit:cone:${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg)),
  torus: (r: number, t: number, arc = Math.PI * 2, seg = 24, radial = 8) =>
    shared(`kit:torus:${r}:${t}:${arc}:${seg}:${radial}`, () => new THREE.TorusGeometry(r, t, radial, seg, arc)),
  capsule: (r: number, len: number) => shared(`kit:cap:${r}:${len}`, () => new THREE.CapsuleGeometry(r, len, 4, 10)),
  octa: (r: number) => shared(`kit:octa:${r}`, () => new THREE.OctahedronGeometry(r)),
  /** Surface of revolution around +y from [radius, y] pairs. */
  lathe: (profile: readonly Vec2[], seg = 16) =>
    shared(`kit:lathe:${k(profile)}:${seg}`, () => {
      const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), seg);
      g.computeVertexNormals();
      return g;
    }),
  /** A flat outline (x, y) extruded along z, centred on z = 0. */
  slab: (outline: readonly Vec2[], depth: number, bevel = 0.008) =>
    shared(`kit:slab:${k(outline)}:${depth}:${bevel}`, () => {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), {
        depth,
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 1,
        curveSegments: 6,
      });
      g.translate(0, 0, -depth / 2);
      return g;
    }),
  /** A round tube along a smooth curve through `points`. */
  tube: (points: readonly Vec3[], radius: number, seg = 24, radial = 6) =>
    shared(`kit:tube:${k(points)}:${radius}:${seg}:${radial}`, () => {
      const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      return new THREE.TubeGeometry(curve, seg, radius, radial, false);
    }),
  /**
   * A cloak/cape: a plane hanging down from y = 0 to -height, curling back (-z) and flaring at the hem.
   * Its side edges wrap forward (+z) around the wearer's shoulders and back, so it hugs the body instead of
   * fanning out behind it. `jag` > 0 cuts a ragged hem.
   */
  cape: (width: number, height: number, curl = 0.12, flare = 1.3, jag = 0) =>
    shared(`kit:cape:${width}:${height}:${curl}:${flare}:${jag}`, () => {
      const sx = 8;
      const sy = 8;
      const g = new THREE.PlaneGeometry(width, height, sx, sy);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        const t = 0.5 - p.getY(i) / height; // 0 at top, 1 at hem
        const col = Math.round((x / width + 0.5) * sx);
        const ragged = jag > 0 && t > 0.99 ? (col % 2 === 0 ? jag : 0) : 0;
        const nx = x * (1 + (flare - 1) * t);
        const across = (x / (width / 2)) ** 2;
        p.setXYZ(i, nx, -t * height + ragged, -curl * t * t + across * 0.07 * (1 - 0.6 * t));
      }
      g.computeVertexNormals();
      return g;
    }),
};

// ------------------------------------------------------------------ placement

/** Add a mesh to `parent`. Parts cast shadows unless their material glows. */
export function part(
  parent: THREE.Object3D,
  g: THREE.BufferGeometry,
  m: THREE.Material,
  pos: Vec3 = [0, 0, 0],
  rot: Vec3 = [0, 0, 0],
  scale: Vec3 | number = 1,
): THREE.Mesh {
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  if (typeof scale === 'number') mesh.scale.setScalar(scale);
  else mesh.scale.set(scale[0], scale[1], scale[2]);
  const glowing = m instanceof THREE.MeshStandardMaterial && m.emissiveIntensity > 1;
  mesh.castShadow = !glowing && !m.transparent;
  parent.add(mesh);
  return mesh;
}

/** Mirror a part builder across x (left/right pairs). */
export function mirrored(fn: (side: 1 | -1) => void): void {
  fn(1);
  fn(-1);
}

/** A sub-group, e.g. an arm that pivots together. */
export function group(parent: THREE.Object3D, pos: Vec3 = [0, 0, 0], rot: Vec3 = [0, 0, 0]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(g);
  return g;
}

/** Named animatable node: kept separate from the merged body so it can move on its own. */
export function node(parent: THREE.Object3D, name: string, pos: Vec3 = [0, 0, 0], rot: Vec3 = [0, 0, 0]): THREE.Group {
  const g = group(parent, pos, rot);
  g.name = name;
  g.userData.keep = true;
  return g;
}

/** Idle motion for a node (copied onto every clone): spin about y, and/or bob up and down. */
export function idle(g: THREE.Object3D, motion: { spin?: number; bob?: number; bobSpeed?: number }): THREE.Object3D {
  g.userData.keep = true;
  if (motion.spin) g.userData.spin = motion.spin;
  if (motion.bob) {
    g.userData.bob = motion.bob;
    g.userData.bobSpeed = motion.bobSpeed ?? 2;
    g.userData.baseY = g.position.y;
  }
  return g;
}

export const ANCHOR_HEAD = 'anchor:head';
export const ANCHOR_HAND = 'anchor:hand';

/** An empty marker object (anchor point). */
export function anchor(parent: THREE.Object3D, name: string, pos: Vec3): THREE.Object3D {
  const o = new THREE.Object3D();
  o.name = name;
  o.position.set(pos[0], pos[1], pos[2]);
  parent.add(o);
  return o;
}

/** Common palette for non-team parts. */
export const PAL = {
  skin: '#e8c4a0',
  skinShade: '#c99a74',
  steel: '#a3adbd',
  darkSteel: '#4b5563',
  iron: '#3a3f4b',
  leather: '#6b4423',
  darkLeather: '#3f2a1a',
  wood: '#7c5a3a',
  bone: '#e7e2d6',
  oldBone: '#c9c0aa',
  cloth: '#2b2d42',
  gold: '#e5b93a',
  black: '#0b0a10',
  white: '#f5f5f4',
};

export const metal = (color: string = PAL.steel) => mat(color, { metalness: 0.75, roughness: 0.32 });

// ------------------------------------------------------------------ templates

/** Merge every static mesh under `g` (but not inside nested `keep` nodes) into one mesh per material. */
function mergeStatic(g: THREE.Object3D): THREE.BufferGeometry[] {
  const meshes: THREE.Mesh[] = [];
  const keeps: THREE.Object3D[] = [];
  const walk = (o: THREE.Object3D) => {
    for (const c of o.children) {
      if (c.userData.keep) keeps.push(c);
      else {
        if (c instanceof THREE.Mesh) meshes.push(c);
        walk(c);
      }
    }
  };
  walk(g);
  const owned = keeps.flatMap(mergeStatic);

  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
  const buckets = new Map<string, { m: THREE.Material; cast: boolean; parts: THREE.BufferGeometry[] }>();
  for (const mesh of meshes) {
    const m = mesh.material as THREE.Material;
    const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    for (const name of Object.keys(src.attributes)) {
      if (name === 'position' || name === 'normal' || name === 'uv' || (name === 'color' && m.vertexColors)) continue;
      src.deleteAttribute(name);
    }
    if (!src.attributes.uv) src.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (!src.attributes.normal) src.computeVertexNormals();
    src.clearGroups();
    src.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld));
    const key = `${m.uuid}:${mesh.castShadow}`;
    const bucket = buckets.get(key) ?? { m, cast: mesh.castShadow, parts: [] };
    bucket.parts.push(src);
    buckets.set(key, bucket);
    mesh.parent?.remove(mesh);
  }
  for (const b of buckets.values()) {
    const merged = mergeGeometries(b.parts);
    b.parts.forEach((p) => p.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, b.m);
    mesh.castShadow = b.cast;
    g.add(mesh);
    owned.push(merged);
  }
  return [...owned];
}

export interface ModelSpec {
  root: THREE.Group;
  /** Standing height (top of head/hat), before boss scaling. */
  height: number;
  radius: number;
  /** Resolve joints on the clone, never on the cached template. */
  bindPose?: (root: THREE.Group) => UnitModel['pose'];
}

interface Template extends ModelSpec {
  dispose(): void;
}

/**
 * Build a model type once (cached as a template with merged geometry), then clone it per unit.
 * Clones share geometry and materials; only transforms are per instance.
 */
export function fromTemplate(key: string, build: () => ModelSpec): UnitModel {
  const tpl = shared<Template>(`model:${key}`, () => {
    const spec = build();
    spec.root.updateMatrixWorld(true);
    const owned = mergeStatic(spec.root);
    return { ...spec, dispose: () => owned.forEach((g) => g.dispose()) };
  });
  const root = tpl.root.clone(true);
  const head = root.getObjectByName(ANCHOR_HEAD) ?? root;
  const hand = root.getObjectByName(ANCHOR_HAND) ?? head;
  const animated: THREE.Object3D[] = [];
  root.traverse((o) => {
    if (o.userData.spin || o.userData.bob) animated.push(o);
  });
  return {
    root,
    anchors: { head, hand },
    height: tpl.height,
    radius: tpl.radius,
    pose: tpl.bindPose?.(root),
    update: animated.length
      ? (t: number) => {
          for (const o of animated) {
            const spin = o.userData.spin as number | undefined;
            const bob = o.userData.bob as number | undefined;
            if (spin) o.rotation.y = t * spin;
            if (bob) o.position.y = (o.userData.baseY as number) + Math.sin(t * (o.userData.bobSpeed as number)) * bob;
          }
        }
      : undefined,
    dispose: () => {},
  };
}
