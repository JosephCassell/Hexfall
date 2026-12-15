import * as THREE from 'three';
import { shared } from '../../../resources';
import { geo, part, type Vec3 } from '../kit';

const TAU = Math.PI * 2;

/** A repeating twill with alternating over/under threads, generated without a canvas. */
function textile() {
  return shared('heroes:twill', () => {
    const weave = shared('heroes:weave', () => {
      const size = 128;
      const pixels = new Uint8Array(size * size * 4);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const thread = (Math.floor(x / 4) + Math.floor(y / 4)) % 4 < 2 ? x : y;
          const grain = 23 * Math.sin(x * 127.1 + y * 311.7) + 12 * Math.cos(x * TAU / 32 + 3 * Math.cos(y * TAU / 16));
          const value = Math.min(255, 183 + 28 * Math.sin(thread * TAU / 4) + 17 * Math.sin((x + y) * TAU / 16) + grain);
          pixels.set([value, value, value, 255], (y * size + x) * 4);
        }
      }
      const texture = new THREE.DataTexture(pixels, size, size);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.needsUpdate = true;
      return texture;
    });
    return new THREE.MeshStandardMaterial({
      vertexColors: true, side: THREE.DoubleSide, roughness: 0.84, map: weave, bumpMap: weave, bumpScale: 0.00032,
    });
  });
}

function alloy() {
  return shared('heroes:alloy', () => new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, metalness: 0.67, roughness: 0.44,
    map: textile().map, bumpMap: textile().map, bumpScale: 0.00016,
  }));
}

function paint(g: THREE.BufferGeometry, tint: string, shade?: (i: number) => number) {
  const rgb = new THREE.Color(tint);
  const count = g.attributes.position.count;
  const colors = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  for (let i = 0; i < count; i++) {
    const k = shade?.(i) ?? 1;
    colors.setXYZ(i, rgb.r * k, rgb.g * k, rgb.b * k);
  }
  return g.setAttribute('color', colors);
}

/** Tint copies, never the shared kit primitives. Each joint uses just two surface materials. */
export function cloth(p: THREE.Object3D, shape: THREE.BufferGeometry, tint: string, pos?: Vec3, rot?: Vec3, scale?: Vec3 | number) {
  return part(p, paint(shape.clone(), tint), textile(), pos, rot, scale);
}

export function hardware(p: THREE.Object3D, shape: THREE.BufferGeometry, tint: string, pos?: Vec3, rot?: Vec3, scale?: Vec3 | number) {
  return part(p, paint(shape.clone(), tint), alloy(), pos, rot, scale);
}

export type Pattern = (u: number, v: number) => Vec3;

/** The same parametric pattern positions the folds, bound edges and surface embroidery. */
export function panel(p: THREE.Object3D, pattern: Pattern, width: number, height: number, tint: string,
  light: (u: number, v: number) => number, metallic = false) {
  const g = new THREE.PlaneGeometry(1, 1, width, height);
  const { position, uv } = g.attributes;
  const shades = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const u = (i % (width + 1)) / width;
    const v = Math.floor(i / (width + 1)) / height;
    position.setXYZ(i, ...pattern(u, v));
    uv.setXY(i, u * width / 7, v * height / 7);
    shades[i] = light(u, v);
  }
  g.computeVertexNormals();
  part(p, paint(g, tint, (i) => shades[i]), metallic ? alloy() : textile());
}

export function piping(p: THREE.Object3D, path: (t: number) => Vec3, tint: string, radius: number, count = 18) {
  const points = Array.from({ length: count + 1 }, (_, i) => path(i / count));
  hardware(p, geo.tube(points, radius, count, 5), tint);
}
