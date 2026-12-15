/** Sculpting tools for the Colossus. Only the merged, shaded surfaces reach the renderer. */
import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { shared } from '../../../resources';
import { geo, part, type Vec3 } from '../kit';

// Tileable mineral staining and fine pits. The same linear map modulates pigment and relief.
export function ivory() {
  return shared('colossus:ivory', () => {
    const map = shared('colossus:grain', () => {
      const n = 128;
      const data = new Uint8Array(n * n * 4);
      let seed = 4831;
      const noise = Float32Array.from({ length: n * n }, () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      });
      const at = (x: number, y: number) => noise[(x % n) + (y % n) * n];
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          let value = 0;
          for (const step of [16, 8, 4, 2, 1]) {
            const i = x - x % step;
            const j = y - y % step;
            const u = (x - i) / step;
            const v = (y - j) / step;
            const a = THREE.MathUtils.lerp(at(i, j), at(i + step, j), u);
            const b = THREE.MathUtils.lerp(at(i, j + step), at(i + step, j + step), u);
            value += THREE.MathUtils.lerp(a, b, v);
          }
          const grain = Math.min(255, 40 + value * 68) * (at(x, y) < 0.052 ? 0.36 : 1);
          data.set([grain, grain * 0.975, grain * 0.92, 255], 4 * (x + y * n));
        }
      }
      const texture = new THREE.DataTexture(data, n, n);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
      return texture;
    });
    return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.76, map, bumpMap: map, bumpScale: 0.0011 });
  });
}

export const BONE = '#e0d3bc';
export const AGED = '#bfa484';

/** Rounded condyles, finger joints and teeth. Never paint the kit's shared sphere directly. */
export function joint(parent: THREE.Object3D, pos: Vec3, size: Vec3, tint = AGED, rot?: Vec3) {
  const g = shared(`colossus:joint:${tint}`, () => {
    const ball = geo.sphere(1, 10, 7).clone();
    const p = ball.attributes.position;
    const color = new THREE.Color(tint);
    const paint = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
    for (let i = 0; i < p.count; i++) {
      const light = 0.8 + 0.2 * p.getY(i);
      paint.setXYZ(i, color.r * light, color.g * light, color.b * light);
    }
    return ball.setAttribute('color', paint);
  });
  part(parent, g.clone(), ivory(), pos, rot, size);
}

type Knot = readonly [x: number, y: number, z: number, radius: number];

/** Sweep a variable, slightly irregular cross-section along a bone's centre line. */
export function bone(
  parent: THREE.Object3D,
  knots: Knot[],
  { tint = BONE, horn = false, rib = false, sides = 8 }: { tint?: string; horn?: boolean; rib?: boolean; sides?: number } = {},
) {
  const curve = new THREE.CatmullRomCurve3(knots.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const steps = (knots.length - 1) * (horn ? 10 : 3);
  const pos: number[] = [];
  const paint: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const base = new THREE.Color(tint);
  const stain = new THREE.Color('#503627');
  const edge = new THREE.Color();
  const tangent = curve.getTangent(0);
  const up = Math.abs(tangent.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const across = new THREE.Vector3();
  const point = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const k = t * (knots.length - 1);
    const j = Math.min(Math.floor(k), knots.length - 2);
    const radius = THREE.MathUtils.lerp(knots[j][3], knots[j + 1][3], k - j);
    curve.getPoint(t, point);
    curve.getTangent(t, tangent);
    across.crossVectors(tangent, up).normalize();
    up.crossVectors(across, tangent).normalize();
    const ring = horn ? Math.pow(0.5 + 0.5 * Math.cos(i * 2.4), 3) * (1 - t) : 0;
    const wear = horn ? 0.9 * (1 - t) ** 3 + t ** 3 : 0.78 * (2 * t - 1) ** 4;
    edge.copy(base).lerp(stain, Math.min(1, wear + 0.45 * ring));
    for (let m = 0; m < sides; m++) {
      const a = m * Math.PI * 2 / sides;
      const r = Math.max(0.0001, radius) * (1 + 0.11 * ring + 0.05 * Math.sin(a * 3 + t * 5) + 0.035 * Math.cos(a * 5 - t * 2));
      v.copy(point).addScaledVector(up, r * Math.cos(a) * (rib ? 1.23 : 1)).addScaledVector(across, r * Math.sin(a) * (rib ? 0.78 : 1));
      pos.push(v.x, v.y, v.z);
      paint.push(edge.r, edge.g, edge.b);
      uv.push(3 * v.x + 1.6 * v.z, 3 * v.y - 1.8 * v.z);
      if (i === 0) continue;
      const b = i * sides + m;
      const c = i * sides + (m + 1) % sides;
      indices.push(b - sides, c - sides, b, b, c - sides, c);
    }
  }
  for (let i = 1; i < sides - 1; i++) {
    const end = sides * steps;
    indices.push(0, i + 1, i, end, end + i, end + i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  part(parent, g, ivory());
}

// Positive inside. Smooth unions fuse the vault, orbital ridge, cheek arches and maxilla.
function egg(x: number, y: number, z: number, rx: number, ry: number, rz: number) {
  return (1 - Math.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2)) * Math.min(rx, ry, rz);
}

function fuse(a: number, b: number, softness = 0.09) {
  return Math.max(a, b) + Math.max(0, softness - Math.abs(a - b)) ** 2 / (4 * softness);
}

function hollows(x: number, y: number, z: number) {
  const orbit = egg(x - 0.344, y + 0.039 - 0.37 * (x - 0.34), z - 0.59, 0.252, 0.184, 0.34);
  const nose = egg(x - 0.047, y + 0.299, z - 0.719, Math.max(0.036, 0.066 - 0.18 * (y + 0.3)), 0.152, 0.21);
  return Math.max(orbit, nose);
}

function skullField(x: number, y: number, z: number) {
  const vault = egg(x, y - 0.2, z + 0.09, 0.695, 0.608, 0.72);
  const brow = egg(x - 0.31, y - 0.156 - 0.395 * (x - 0.31), z - 0.504, 0.36, 0.158, 0.237);
  const cheek = egg(x - 0.485, y + 0.202 - 0.36 * (x - 0.485), z - 0.366, 0.208, 0.145, 0.235);
  const arch = egg(x - 0.574, y + 0.158, z - 0.114, 0.103, 0.113, 0.35);
  const jaw = egg(x, y + 0.333, z - 0.446, 0.374, 0.258, 0.305);
  const bridge = egg(x, y + 0.068, z - 0.533, 0.144, 0.33, 0.235);
  const face = fuse(fuse(vault, brow), fuse(fuse(cheek, arch), fuse(jaw, bridge)));
  return -fuse(-face, hollows(x, y, z), 0.038);
}

/** Extract only the occupied part of the field once, at lower resolution for satellite skulls. */
export function cranium(parent: THREE.Object3D, major: boolean) {
  const material = ivory();
  const g = shared(`colossus:skull:${major}`, () => {
    const n = major ? 40 : 22;
    const field = new MarchingCubes(n, material, false, false, 12 * n * n);
    field.isolation = 0;
    const coord = (i: number) => 2 * i / n - 1;
    for (let z = 0; z < n; z++) {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) field.setCell(x, y, z, skullField(Math.abs(coord(x)), coord(y), coord(z)));
      }
    }
    field.update();
    const geometry = new THREE.BufferGeometry();
    const p = new THREE.BufferAttribute(field.positionArray.slice(0, field.count * 3), 3);
    const normal = new THREE.BufferAttribute(field.normalArray.slice(0, field.count * 3), 3);
    field.geometry.dispose();
    const paint = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
    const uv = new THREE.BufferAttribute(new Float32Array(p.count * 2), 2);
    const color = new THREE.Color(major ? BONE : AGED);
    const soot = new THREE.Color('#100908');
    const shade = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i));
      const y = p.getY(i);
      const z = p.getZ(i);
      const depth = THREE.MathUtils.smoothstep(hollows(x, y, z), -0.045, -0.002);
      const seam = Math.abs(x - 0.19 - 0.1 * y - 0.014 * Math.sin(42 * y) - 0.02 * Math.sin(23 * z));
      const crack = major && y > 0.26 && p.getX(i) < 0 ? Math.max(0, 1 - seam * 32) : 0;
      shade.copy(color).lerp(soot, Math.max(depth, 0.92 * crack, 0.55 * Math.max(0, -z)));
      if (major && z > 0.24) {
        const ember = depth * Math.exp(-22 * ((x - 0.34) ** 2 + (y + 0.03) ** 2));
        shade.r += 0.92 * ember;
        shade.g += 0.105 * ember;
      }
      paint.setXYZ(i, shade.r, shade.g, shade.b);
      uv.setXY(i, p.getX(i) + 0.4 * z, y - 0.6 * z);
    }
    geometry.setAttribute('position', p);
    geometry.setAttribute('normal', normal);
    geometry.normalizeNormals();
    geometry.setAttribute('color', paint);
    return geometry.setAttribute('uv', uv);
  });
  part(parent, g.clone(), material);
}

/**
 * Bake short-range contact shadows in the rest pose. A small occupancy grid lets the
 * ribs shade one another and the fingers shade the palm even on Low, without SSAO.
 * All ivory meshes have private vertex buffers until the kit merges the template.
 */
export function weatherBone(root: THREE.Group, core: Vec3) {
  root.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  const grid = new Uint8Array(96 * 128 * 96);
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const matrix = new THREE.Matrix3();
  const cell = (x: number, y: number, z: number) =>
    Math.round(x * 48 + 48) + 96 * (Math.round(y * 48 + 8) + 128 * Math.round(z * 48 + 40));
  root.traverse((mesh) => {
    if (!(mesh instanceof THREE.Mesh) || mesh.material !== ivory()) return;
    meshes.push(mesh);
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
      grid[cell(point.x, point.y, point.z)] = 1;
    }
  });
  const rays = [];
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        if (x || y || z) rays.push({ dir: new THREE.Vector3(x, y, z).normalize(), step: x + 96 * (y + 128 * z) });
      }
    }
  }
  for (const mesh of meshes) {
    const { position, color, normal: normals } = mesh.geometry.attributes;
    matrix.getNormalMatrix(mesh.matrixWorld);
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      normal.fromBufferAttribute(normals, i).applyNormalMatrix(matrix);
      const origin = cell(point.x, point.y, point.z);
      let occlusion = 0;
      for (const { dir, step } of rays) {
        const facing = normal.dot(dir);
        if (facing <= 0.1) continue;
        // Near-tangent rays start one cell farther out to avoid self-shadowing the skull.
        for (let d = facing < 0.65 ? 2 : 1; d <= 5; d++) {
          if (grid[origin + step * d]) {
            occlusion += facing * (6 - d) / 5;
            break;
          }
        }
      }
      const light = (0.59 + normal.y * 0.41) * Math.exp(-0.53 * occlusion);
      const dx = core[0] - point.x;
      const dy = core[1] - point.y;
      const dz = core[2] - point.z;
      const distance = dx * dx + dy * dy + dz * dz;
      const fire = Math.max(0, dx * normal.x + dy * normal.y + dz * normal.z) * Math.max(0, 1 - 6 * distance) * 5;
      color.setXYZ(i, color.getX(i) * light + fire, color.getY(i) * light + fire * 0.137, color.getZ(i) * light);
    }
  }
}
