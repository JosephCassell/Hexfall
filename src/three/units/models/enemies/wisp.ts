import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, mat, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { TAU } from './relics';

// Taper both ends of a curved ribbon of spirit fire.
function plume(parent: THREE.Group, points: THREE.Vector3[], radius: number, light: THREE.Material) {
  const path = new THREE.CatmullRomCurve3(points);
  const tube = new THREE.TubeGeometry(path, 24, radius, 8, false);
  const pos = tube.attributes.position;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24,
      center = path.getPointAt(t);
    const width = 0.015 + Math.sin(Math.PI * Math.pow(t, 0.62)) * 0.98;
    for (let j = 0; j <= 8; j++) {
      const k = i * 9 + j;
      const p = new THREE.Vector3().fromBufferAttribute(pos, k).lerp(center, 1 - width);
      pos.setXYZ(k, p.x, p.y, p.z);
    }
  }
  tube.computeVertexNormals();
  part(parent, tube, light);
}

export function wisp(color: string): ModelSpec {
  const root = new THREE.Group();
  const violet = glow('#7524ef', 0.82),
    lilac = glow(color, 1.35),
    star = glow('#abfaff', 2.1);
  const dark = mat('#160e38', { roughness: 0.24, metalness: 0.48 });
  const core = node(root, 'eclipse', [0, 0.55, 0]);
  part(core, geo.sphere(0.209, 32, 20), dark);
  part(core, geo.torus(0.219, 0.018, TAU, 40), violet);
  part(core, geo.torus(0.205, 0.006, TAU, 40), lilac, [0, 0, 0.048]);
  const eye = node(core, 'iris', [0, 0.06, 0.175], [-0.33, 0, 0]);
  part(eye, geo.sphere(0.108, 24, 14), violet, undefined, undefined, [1.39, 1, 0.55]);
  part(eye, geo.sphere(0.091, 24, 14), lilac, [0, 0, 0.026], undefined, [1.34, 1, 0.45]);
  part(eye, geo.octa(0.076), dark, [0, 0, 0.068], undefined, [0.52, 1.13, 0.34]);
  part(eye, geo.octa(0.035), star, [0, 0, 0.09], undefined, [0.4, 1.36, 0.4]);
  part(eye, geo.sphere(0.016, 8, 6), star, [-0.044, 0.036, 0.067]);
  const fire = node(core, 'corona');
  const trail = node(core, 'trail');
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  mirrored((s) => {
    plume(
      fire,
      [
        v(s * 0.05, -0.17, -0.05),
        v(s * 0.247, -0.026, -0.038),
        v(s * 0.216, 0.169, -0.046),
        v(s * 0.133, 0.282, -0.025),
        v(s * 0.153, 0.404, -0.111),
      ],
      0.064,
      violet,
    );
    plume(
      fire,
      [v(s * 0.183, -0.114, 0.014), v(s * 0.261, 0.064, 0.01), v(s * 0.17, 0.216, 0.009), v(s * 0.139, 0.321, -0.026)],
      0.017,
      lilac,
    );
    plume(
      trail,
      [v(s * 0.181, -0.074, -0.046), v(s * 0.154, -0.239, -0.044), v(s * 0.067, -0.337, -0.016), v(s * 0.104, -0.434, -0.086)],
      0.036,
      violet,
    );
    for (let i = 0; i < 3; i++)
      part(core, geo.octa(0.018), lilac, [s * (0.044 + i * 0.043), -0.14 + i * 0.018, 0.145], undefined, [0.68, 1, 0.68]);
  });
  plume(fire, [v(0, 0.156, -0.043), v(-0.024, 0.269, -0.06), v(0.034, 0.371, -0.076), v(-0.014, 0.5, -0.145)], 0.063, lilac);
  plume(trail, [v(0.03, -0.097, 0), v(-0.03, -0.241, 0.032), v(0.018, -0.351, -0.006), v(-0.045, -0.515, -0.136)], 0.063, lilac);
  const orbit = node(core, 'orbit');
  for (let i = 0; i < 8; i++) {
    const shard = group(orbit, undefined, [0, (i * TAU) / 8, 0]);
    const r = i % 2 ? 0.318 : 0.365;
    part(shard, geo.octa(0.049), i % 2 ? star : violet, [r, 0, 0], [0, 0, -0.2], i % 2 ? [0.32, 0.55, 0.32] : [0.84, 1.67, 0.77]);
    part(shard, geo.octa(0.013), lilac, [r, 0.091, 0]);
  }
  const charge = node(core, 'weapon', [0, 0, 0.355]);
  part(charge, geo.octa(0.077), star);
  part(charge, geo.torus(0.104, 0.011, TAU, 20), lilac);
  anchor(core, ANCHOR_HAND, [0, 0, 0.355]);
  anchor(root, ANCHOR_HEAD, [0, 1.04, 0]);
  return { root, height: 1.04, radius: 0.32, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const core = find('eclipse'),
    eye = find('iris'),
    fire = find('corona'),
    trail = find('trail'),
    orbit = find('orbit'),
    charge = find('weapon');
  const pose = ({ time, cast, blink = 0, shotProgress }: ModelPose) => {
    const pulse = Math.sin(time * 3.4);
    const power =
      shotProgress === undefined
        ? cast
        : THREE.MathUtils.smoothstep(shotProgress, 0, 0.35) * (1 - THREE.MathUtils.smoothstep(shotProgress, 0.35, 0.44));
    core.position.y = 0.55 + 0.027 * pulse;
    core.rotation.y = 0.18 * Math.sin(time * 1.7) * (1 - cast);
    eye.rotation.x = -0.33 + 0.23 * cast;
    eye.position.y = 0.06 - 0.06 * cast;
    eye.scale.set(1 + power * 0.17, 1 + 0.09 * pulse + 0.24 * power - 0.9 * blink, 1);
    fire.scale.y = 1 + 0.063 * Math.sin(time * 5) + 0.18 * cast;
    fire.rotation.z = 0.075 * Math.sin(time * 3);
    trail.rotation.set(0.21 * Math.sin(time * 2), 0, 0.17 * Math.cos(time * 2.8));
    orbit.rotation.set(0.37 * Math.sin(time * 1.9), time * 1.48 + blink * 2, 0.51 + 0.32 * cast);
    orbit.scale.setScalar(1 - 0.19 * power + 0.65 * blink);
    charge.visible = power > 0.001;
    charge.scale.setScalar(Math.max(0.001, power));
    charge.rotation.y = time * 4;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
