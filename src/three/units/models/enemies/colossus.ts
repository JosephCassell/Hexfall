/** Bone Colossus: an ossuary bound in black iron around a furnace heart. */
import * as THREE from 'three';
import { shared } from '../../../resources';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, mirrored, node, part, type ModelSpec, type Vec3 } from '../kit';
import type { ModelPose } from '../types';
import { AGED, BONE, bone, cranium, joint, weatherBone } from './colossusBone';

const HEIGHT = 2.18;
const CORE: Vec3 = [0, 1.23, 0.169];
const IRON = '#413a39';
const BRASS = '#cd914c';
const COAL = '#1b1212';
const HOT = '#fff0a2';
const iron = () => mat(IRON, { roughness: 0.48, metalness: 0.78 });
const brass = () => mat(BRASS, { roughness: 0.37, metalness: 0.72 });

/** A recessed, bright pupil sits behind the rim of each carved orbit. */
function skull(parent: THREE.Object3D, pos: Vec3, size: number, rot: Vec3, major = false) {
  const head = major ? node(parent, 'skull', pos, rot) : group(parent, pos, rot);
  head.scale.setScalar(size);
  cranium(head, major);
  if (!major) {
    for (let i = -2; i <= 2; i++) joint(head, [i * 0.105, -0.534, 0.57 - i * i * 0.02], [0.056, 0.1, 0.07]);
    return;
  }

  // Hinged mandible and two curved rows of individually worn teeth.
  const jaw = node(head, 'jaw', [0, -0.239, 0.055]);
  joint(head, [0, -0.56, 0.355], [0.335, 0.232, 0.235], COAL);
  mirrored((s) => {
    part(head, geo.sphere(1, 12, 8), glow('#ff4605', 2.1), [s * 0.325, -0.021, 0.467], [0, s * 0.19, s * 0.4], [0.159, 0.059, 0.083]);
    part(head, geo.sphere(1, 10, 6), glow(HOT, 3), [s * 0.309, -0.025, 0.531], [0, 0, s * 0.4], [0.098, 0.029, 0.04]);
    bone(jaw, [
      [s * 0.5, 0.09, 0, 0.106], [s * 0.454, -0.29, 0.062, 0.105],
      [s * 0.31, -0.515, 0.439, 0.092], [s * 0.16, -0.557, 0.57, 0.095], [0, -0.56, 0.596, 0.106],
    ]);
    for (let i = 0; i < 5; i++) {
      const x = s * (i + 0.5) * 0.078;
      const z = 0.667 - i * i * 0.012;
      const length = i === 3 ? 0.172 : 0.093 - i * 0.006;
      joint(head, [x, -0.555 + i * 0.01, z], [0.043, length, 0.052], BONE, [0.17, 0, -s * 0.09]);
      joint(jaw, [x * 0.94, -0.449 + i * 0.014, z - 0.11], [0.041, length * 0.79, 0.047]);
    }

    // Fluted horns sweep out from the temples and hook back in at the tips.
    bone(head, [
      [s * 0.484, 0.321, -0.04, 0.268], [s * 0.854, 0.45, -0.082, 0.237],
      [s * 1.195, 0.69, -0.13, 0.185], [s * 1.335, 1.081, -0.077, 0.112],
      [s * 1.287, 1.39, 0.145, 0.055], [s * 1.169, 1.556, 0.36, 0],
    ], { horn: true, sides: 14 });
    part(head, geo.torus(0.248, 0.035, Math.PI * 2, 18, 6), brass(), [s * 0.855, 0.449, -0.085], [0, s * 1.69, 0]).rotateX(-0.54);
    bone(head, [[s * 0.44, 0.1, -0.26, 0.154], [s * 0.81, 0.17, -0.53, 0.106], [s * 0.977, 0.51, -0.7, 0]], { tint: AGED });
    bone(head, [[s * 0.32, 0.29, 0.5, 0.098], [s * 0.616, 0.398, 0.4, 0.087], [s * 0.877, 0.68, 0.315, 0]], { tint: AGED });
  });
  // The forge's seal is set into the brow, not floating above it.
  part(head, geo.slab([[0, -0.26], [0.124, 0.036], [0, 0.292], [-0.124, 0.036]], 0.087), brass(), [0, 0.42, 0.562], [-0.65, 0, 0]);
  part(head, geo.octa(0.092), glow('#fe650d', 2.1), [0, 0.45, 0.645], [-0.65, 0, 0], [0.68, 1.47, 0.59]);
}

/** Heavy, rolled edges with raised rivets around the blackened manacles. */
function cuff(parent: THREE.Object3D, y: number, radius: number, height: number) {
  part(parent, geo.cyl(radius, radius * 0.98, height, 16), iron(), [0, y, 0]);
  mirrored((s) => part(parent, geo.torus(radius, 0.009, Math.PI * 2, 16, 5), brass(), [0, y + s * height * 0.43, 0], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    part(parent, geo.sphere(0.014, 6, 4), brass(), [radius * Math.sin(a), y, radius * Math.cos(a)]);
  }
}

function legs(root: THREE.Group, s: number) {
  const leg = group(root, [s * 0.235, 0, s * -0.055], [0, s * 0.26, 0]);
  const foot = group(leg, [s * 0.026, 0, 0]);
  joint(foot, [0, 0.085, 0.018], [0.126, 0.084, 0.163]);
  // Splayed metatarsals; a bent knee over each planted foot.
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.069 * s;
    const reach = 0.316 - 0.013 * i;
    bone(foot, [[x * 0.55, 0.129, 0.024, 0.036], [x, 0.081, 0.167, 0.036], [x * 1.16, 0.046, reach - 0.062, 0.028]]);
    joint(foot, [x * 1.15, 0.046, reach - 0.067], [0.039, 0.044, 0.044], BONE);
    bone(foot, [[x * 1.16, 0.046, reach - 0.06, 0.032], [x * 1.2, 0.041, reach - 0.021, 0.028], [x * 1.23, 0.009, reach + 0.018, 0]], { tint: AGED });
  }
  cuff(foot, 0.163, 0.112, 0.062);
  bone(leg, [[s * 0.024, 0.112, 0, 0.081], [s * 0.025, 0.296, 0.061, 0.065], [s * 0.064, 0.455, 0.096, 0.118]]);
  bone(leg, [[s * 0.09, 0.135, -0.016, 0.041], [s * 0.127, 0.322, -0.023, 0.034], [s * 0.128, 0.47, 0.061, 0.062]], { tint: AGED });
  joint(leg, [s * 0.06, 0.456, 0.096], [0.128, 0.114, 0.106], COAL);
  skull(leg, [s * 0.058, 0.466, 0.168], 0.148, [-0.21, 0, s * 0.08]);
  bone(leg, [[s * 0.057, 0.52, 0.081, 0.114], [s * 0.017, 0.641, -0.033, 0.073], [-s * 0.056, 0.758, -0.068, 0.124]]);
  bone(leg, [[s * 0.124, 0.487, 0.035, 0.055], [s * 0.105, 0.609, -0.037, 0.043], [s * 0.068, 0.776, -0.11, 0.087]], { tint: AGED });
}

function arm(root: THREE.Group, s: number) {
  const right = s === -1;
  const upper = node(root, right ? 'weapon' : 'offHand', [s * 0.527, 1.48, 0], [right ? -0.23 : 0.07, 0, s * 0.249]);
  bone(upper, [[0, 0, 0, 0.14], [0, -0.207, -0.023, 0.079], [0, -0.44, -0.01, 0.116]]);
  bone(upper, [[s * 0.081, 0, 0, 0.077], [s * 0.082, -0.21, 0.035, 0.04], [s * 0.06, -0.423, 0, 0.073]], { tint: AGED });
  joint(upper, [0, -0.421, 0], [0.13, 0.118, 0.117], COAL);
  const forearm = group(upper, [0, -0.429, 0], [-0.56, 0, -s * 0.239]);
  mirrored((d) => {
    bone(forearm, [[d * 0.064, 0, 0.025, 0.078], [d * 0.073, -0.22, 0.023, 0.051], [d * 0.052, -0.425, 0.015, 0.08]]);
    bone(forearm, [[d * 0.075, -0.17, -0.055, 0.062], [d * 0.094, 0.015, -0.092, 0.053], [d * 0.11, 0.158, -0.195, 0]], { tint: AGED });
  });
  bone(forearm, [[0, -0.36, 0.075, 0.053], [0, -0.151, 0.079, 0.06], [0, -0.006, 0.119, 0.035]]);
  cuff(forearm, -0.35, 0.15, 0.124);
  cuff(forearm, -0.115, 0.156, 0.056);
  if (right) {
    // The broken shackle still hangs from the striking arm.
    for (let i = 0; i < 4; i++) {
      part(forearm, geo.torus(0.035, 0.013, Math.PI * 2, 10, 5), iron(),
        [-0.151 - i * 0.017, -0.382 - i * 0.049, -0.036 - i * 0.036], [0.55, i % 2 ? 1.29 : -0.23, -0.26], [0.83, 1.29, 1]);
    }
  }

  const fist = group(forearm, [0, -0.501, 0.02], [-0.12, s * 0.43, 0]);
  fist.scale.setScalar(right ? 1.08 : 0.96);
  joint(fist, [0, 0, 0], [0.171, 0.161, 0.143], COAL);
  // Four curled fingers over a dark palm, with a thumb folded across them.
  for (let i = 0; i < 4; i++) {
    const x = s * (i - 1.5) * 0.086;
    const y = -0.086 + 0.01 * (i - 1) ** 2;
    const z = 0.134 - 0.01 * (i - 1.5) ** 2;
    bone(fist, [[x * 0.67, 0.125, 0.065, 0.038], [x, 0.016, z, 0.029], [x, y, z, 0.042]]);
    joint(fist, [x, y, z], [0.045, 0.05, 0.048], BONE);
    bone(fist, [[x, y - 0.03, z, 0.037], [x, y - 0.089, 0.064, 0.028], [x, y - 0.106, 0.012, 0.04]]);
    bone(fist, [[x, y - 0.106, 0.01, 0.037], [x, y - 0.092, -0.072, 0.032], [x * 0.91, y, -0.112, 0.026]], { tint: AGED });
  }
  bone(fist, [[-s * 0.084, 0.083, -0.029, 0.061], [-s * 0.181, 0.014, 0, 0.059], [-s * 0.168, -0.07, -0.098, 0.058], [-s * 0.071, -0.102, -0.149, 0.041]]);
  if (right) anchor(fist, ANCHOR_HAND, [0, -0.12, 0.13]);
}

/** Hot, turbulent centre with a cooling crust at grazing angles. Rotate the surface, not shared uniforms. */
function furnace(color: string) {
  return shared(`colossus:heart:${color}`, () => new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), gold: { value: new THREE.Color(color) } },
    fog: true,
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec3 vStone, vNormal, vView;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        vStone = normal;
        vNormal = normalMatrix * normal;
        vView = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform vec3 gold;
      varying vec3 vStone, vNormal, vView;
      void main() {
        vec3 p = vStone * vec3(5., 3., 5.);
        float veins = 0.;
        for (int i = 0; i < 4; i++) {
          p = 1.63 * p + sin(p.zxy * 1.5);
          veins += dot(cos(p), sin(p.yzx)) * .055;
        }
        float heat = dot(normalize(vNormal), normalize(vView)) + veins;
        vec3 ember = mix(vec3(.12, .006, .001), vec3(2., .09, .003), smoothstep(.17, .67, heat));
        ember = mix(ember, gold * 2., smoothstep(.7, .96, heat));
        gl_FragColor = vec4(mix(ember, vec3(4., 3., 1.4), smoothstep(.94, 1.18, heat)), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }));
}

/** The spine bends up into the skull; the collar and sacrum fan out over the joints. */
function backbone(root: THREE.Group) {
  joint(root, [0, 0.782, -0.057], [0.272, 0.124, 0.161], COAL);
  bone(root, [[0, 0.71, -0.061, 0.145], [0, 1.11, -0.164, 0.115], [0, 1.5, -0.222, 0.155], [0, 1.705, 0.171, 0.105]], { tint: COAL });
  for (let i = 0; i < 9; i++) {
    const y = 0.859 + 0.09 * i;
    const z = -0.135 - Math.sin(i * 0.27) * 0.15;
    joint(root, [0, y, z], [0.123, 0.06, 0.089]);
    bone(root, [[0, y - 0.02, z, 0.068], [0, y + 0.004, z - 0.089, 0.053], [0, y + 0.048 + i * 0.016, z - 0.139 - i * 0.016, 0]]);
  }
  for (let i = 0; i < 4; i++) {
    const y = 1.607 + i * 0.043;
    const z = -0.184 + i * 0.08;
    joint(root, [0, y, z], [0.155 - i * 0.011, 0.12, 0.069], AGED, [-0.47, 0, 0]);
    bone(root, [[0, y + 0.04, z, 0.05], [0, y + 0.124, z - 0.065, 0.036], [0, y + 0.2, z - 0.086, 0]]);
  }
  mirrored((s) => {
    bone(root, [[0, 0.712, -0.154, 0.057], [s * 0.139, 0.759, -0.172, 0.082], [s * 0.261, 0.851, -0.132, 0.065], [s * 0.331, 0.951, -0.126, 0.012]]);
    bone(root, [[0, 0.819, -0.149, 0.053], [s * 0.162, 0.856, -0.167, 0.041], [s * 0.291, 0.879, -0.12, 0.044]], { tint: AGED });
    bone(root, [[s * 0.059, 1.591, -0.249, 0.058], [s * 0.25, 1.542, -0.254, 0.089], [s * 0.412, 1.52, -0.215, 0.074], [s * 0.588, 1.429, -0.148, 0.044]]);
    bone(root, [[s * 0.24, 1.302, -0.23, 0.006], [s * 0.287, 1.466, -0.258, 0.057], [s * 0.401, 1.575, -0.226, 0.072]], { tint: AGED });
    part(root, geo.tube([[s * 0.587, 1.508, -0.14], [s * 0.389, 1.435, -0.25], [s * 0.194, 1.424, -0.278], [0, 1.536, -0.318]], 0.014, 14), brass());
  });
}

function torso(root: THREE.Group, color: string) {
  backbone(root);
  const core = node(root, 'core', CORE);
  part(core, geo.sphere(1, 24, 18), furnace(color), [0, 0, 0], [0, 0, 0], [0.145, 0.193, 0.145]).castShadow = false;
  const surge = node(root, 'surge');
  surge.visible = false;
  mirrored((s) => {
    // Flared pelvic wings and tattered remnants of burial cloth.
    bone(root, [[0, 0.711, 0.067, 0.069], [s * 0.233, 0.764, 0.083, 0.097], [s * 0.332, 0.863, -0.032, 0.073], [s * 0.37, 0.965, -0.153, 0.01]]);
    const banner = geo.cape(0.17, s === 1 ? 0.49 : 0.39, -0.045, 0.71).clone();
    const p = banner.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const fray = y < -0.33 ? 0.055 * Math.sin(190 * x) + s * x * 0.87 : 0;
      p.setXYZ(i, x + 0.015 * Math.sin(14 * y), y + fray, p.getZ(i) + 0.018 * Math.sin(93 * x + y * 3));
    }
    banner.computeVertexNormals();
    part(root, banner, mat('#561814', { doubleSide: true }), [s * 0.063, 0.79, 0.18], [-0.084, s * 0.23, s * 0.046]);
    part(root, geo.tube([[0, 0.786, 0.195], [s * 0.177, 0.775, 0.182], [s * 0.33, 0.818, 0.09], [s * 0.336, 0.86, -0.048]], 0.023, 10), brass());
    // Alternating links follow the curved line from the belt skull to each hip.
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      part(root, geo.torus(0.03, 0.009, Math.PI * 2, 10, 5), i % 2 ? iron() : brass(),
        [s * (0.048 + 0.282 * t), 0.79 - 0.093 * Math.sin(t * Math.PI), 0.204 - 0.095 * t ** 3],
        [i % 2 ? 1.11 : -0.11, s * 0.48 * t, s * (t - 0.5) * 1.7], [1.32, 0.83, 1]);
    }
    // The ribs open around the heart rather than crossing it like a stack of hoops.
    for (let i = 0; i < 6; i++) {
      const w = [0.276, 0.34, 0.392, 0.425, 0.431, 0.391][i];
      const y = 0.996 + i * 0.106;
      const gap = [0.025, 0.062, 0.115, 0.139, 0.113, 0.021][i];
      bone(root, [
        [0, y + 0.047, -w * 0.64, 0.051], [s * w * 0.71, y + 0.049, -w * 0.55, 0.041],
        [s * w, y - 0.011, -0.014, 0.038], [s * w * 0.77, y - 0.077, w * 0.53, 0.034],
        [s * gap, y - 0.031, w * 0.774, 0.018 + i * 0.004],
      ], { rib: true });
    }
    bone(root, [[0, 0.855, 0.15, 0.051], [0, 0.966, 0.229, 0.048], [s * 0.109, 1.105, 0.295, 0.035], [s * 0.151, 1.228, 0.312, 0.008]], { tint: AGED });
    bone(root, [[0, 1.462, 0.279, 0.051], [s * 0.104, 1.398, 0.311, 0.043], [s * 0.164, 1.262, 0.315, 0.009]], { tint: AGED });
    part(root, geo.tube([[s * 0.041, 1.452, 0.302], [s * 0.152, 1.347, 0.33], [s * 0.148, 1.17, 0.32], [s * 0.027, 1.001, 0.271]], 0.015, 16), brass());
    bone(root, [[0, 1.441, 0.206, 0.066], [s * 0.31, 1.531, 0.132, 0.059], [s * 0.509, 1.515, 0, 0.098]]);
    // Smaller fused skulls look out past the main face, backed by a fan of splintered scapulae.
    joint(root, [s * 0.491, 1.527, -0.047], [0.203, 0.184, 0.167], '#392720');
    part(root, geo.torus(0.176, 0.023, Math.PI * 2, 18, 6), iron(), [s * 0.497, 1.566, 0.06], [-0.32, s * 0.41, 0]);
    skull(root, [s * 0.513, 1.574, 0.098], 0.218, [-0.32, s * 0.41, -s * 0.14]);
    for (let i = 0; i < 3; i++) {
      const x = 0.38 + 0.114 * i;
      const peak = 1.952 - i * 0.107 - (s === 1 && i === 1 ? 0.08 : 0);
      bone(root, [[s * (x - 0.071), 1.404, -0.155, 0.095], [s * x, 1.594, -0.134, 0.099], [s * (x + 0.093), 1.68, -0.174, 0.058], [s * (x + 0.179), peak, -0.298, 0]], { tint: i === 1 ? AGED : BONE });
    }
    for (let i = 0; i < 4; i++) {
      const y = 1.033 + i * 0.11;
      const line = geo.tube([[s * 0.048, 1.23, 0.192], [s * 0.26, y, 0.12], [s * 0.334, y + 0.046, -0.026], [s * 0.053, y + 0.131, -0.251]], 0.015, 12);
      part(surge, line, glow('#ff580a', 2.1));
    }
  });
  skull(root, [0, 0.818, 0.212], 0.135, [-0.14, 0, 0]);
  skull(root, [0, 1.713, 0.237], 0.273, [-0.22, 0, 0], true);
}

function bindPose(root: THREE.Group) {
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) o.receiveShadow = true;
  });
  const skull = root.getObjectByName('skull')!;
  const jaw = root.getObjectByName('jaw')!;
  const core = root.getObjectByName('core')!;
  const surge = root.getObjectByName('surge')!;
  const right = root.getObjectByName('weapon')!;
  const left = root.getObjectByName('offHand')!;
  let raised = 0;
  return ({ time, dt, cast, strike, windingUp, bloodied }: ModelPose) => {
    // Seismic Slam: hoist both fists slowly, release quickly on impact or interruption.
    raised = THREE.MathUtils.damp(raised, windingUp ? 1 : 0, windingUp ? 6 : 18, dt);
    const breath = Math.sin(time * 1.63);
    const lift = raised + (1 - raised) * cast * 0.26;
    right.rotation.x = THREE.MathUtils.lerp(-0.34 + breath * 0.046 - 0.85 * strike, -1.807, lift);
    left.rotation.x = THREE.MathUtils.lerp(0.16 - breath * 0.028, -1.832, lift);
    skull.rotation.x = -0.22 + breath * 0.04 - raised * 0.16;
    skull.rotation.y = Math.sin(time * 0.73) * 0.101;
    jaw.rotation.x = 0.09 + breath * 0.037 + lift * 0.32 + strike * 0.13;
    surge.visible ||= bloodied;
    const pulse = Math.sin(time * (surge.visible ? 5.7 : 2.85));
    core.rotation.y = time * 0.65;
    core.scale.setScalar(1 + pulse * 0.049 + lift * 0.16 + (surge.visible ? 0.13 : 0));
    surge.scale.x = 1 + pulse * 0.045;
  };
}

export function colossus(color: string): ModelSpec {
  const root = new THREE.Group();
  mirrored((s) => {
    legs(root, s);
    arm(root, s);
  });
  torso(root, color);
  weatherBone(root, CORE);
  anchor(root, ANCHOR_HEAD, [0, HEIGHT, 0]);
  return { root, height: HEIGHT, radius: 0.68, bindPose };
}
