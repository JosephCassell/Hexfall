/**
 * Pooled particle bursts for 3D VFX. Two fixed-size systems (additive glow, normal-blended smoke/dust),
 * simulated on the CPU and drawn as one Points draw call each. Emitting overwrites the oldest particles.
 */

import * as THREE from 'three';

export type Blend = 'add' | 'normal';
export type V3 = readonly [number, number, number];

export interface EmitOptions {
  at: V3;
  count: number;
  color: string | readonly string[];
  /** Initial speed range (world units / s). */
  speed: readonly [number, number];
  /** Preferred direction (normalised internally); omitted = all directions. */
  dir?: V3;
  /** 0 = exactly along `dir`, 1 = anywhere in the hemisphere/sphere. */
  spread?: number;
  /** Seconds. */
  life: readonly [number, number];
  /** Point size in world units at birth → death. */
  size: readonly [number, number];
  gravity?: number;
  /** Velocity damping per second (0 = none). */
  drag?: number;
  /** Random spawn offset radius (horizontal disc). */
  radius?: number;
  alpha?: number;
  /** Particles start on a sphere of `radius` and fly toward `at`. */
  implode?: boolean;
  blend?: Blend;
}

const tmpColor = new THREE.Color();
const rand = (a: number, b: number) => a + Math.random() * (b - a);

const vertexShader = /* glsl */ `
attribute float aSize;
attribute vec4 aColor;
uniform float uScale;
varying vec4 vColor;
void main() {
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uScale / max(0.001, -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

const fragmentShader = /* glsl */ `
varying vec4 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5 || vColor.a <= 0.0) discard;
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vColor.rgb, vColor.a * a * a);
}
`;

export class ParticleSystem {
  readonly points: THREE.Points;
  private readonly cap: number;
  private next = 0;
  private live = 0;
  private readonly pos: Float32Array;
  private readonly vel: Float32Array;
  private readonly col: Float32Array;
  private readonly size: Float32Array;
  private readonly rgba: Float32Array;
  private readonly age: Float32Array;
  private readonly life: Float32Array;
  private readonly s0: Float32Array;
  private readonly s1: Float32Array;
  private readonly grav: Float32Array;
  private readonly drag: Float32Array;
  private readonly alpha: Float32Array;
  readonly material: THREE.ShaderMaterial;

  constructor(capacity: number, blend: Blend) {
    this.cap = capacity;
    this.pos = new Float32Array(capacity * 3);
    this.vel = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    this.rgba = new Float32Array(capacity * 4);
    this.size = new Float32Array(capacity);
    this.age = new Float32Array(capacity).fill(1);
    this.life = new Float32Array(capacity).fill(0);
    this.s0 = new Float32Array(capacity);
    this.s1 = new Float32Array(capacity);
    this.grav = new Float32Array(capacity);
    this.drag = new Float32Array(capacity);
    this.alpha = new Float32Array(capacity);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.rgba, 4).setUsage(THREE.DynamicDrawUsage));
    this.material = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 400 } },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: blend === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = blend === 'add' ? 40 : 35;
  }

  emit(o: EmitOptions, scale = 1): void {
    const n = Math.max(1, Math.round(o.count * scale));
    const colors = typeof o.color === 'string' ? [o.color] : o.color;
    const d = o.dir ? new THREE.Vector3(...o.dir).normalize() : null;
    const spread = o.spread ?? 1;
    const v = new THREE.Vector3();
    for (let k = 0; k < n; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.cap;
      // Random direction, blended toward `dir` by (1 - spread).
      v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();
      if (d) {
        if (v.dot(d) < 0) v.negate();
        v.lerp(d, 1 - spread).normalize();
      }
      const r = o.radius ?? 0;
      const a = Math.random() * Math.PI * 2;
      const rr = Math.sqrt(Math.random()) * r;
      let px = o.at[0] + Math.cos(a) * rr;
      let py = o.at[1];
      let pz = o.at[2] + Math.sin(a) * rr;
      const speed = rand(o.speed[0], o.speed[1]);
      let vx = v.x * speed;
      let vy = v.y * speed;
      let vz = v.z * speed;
      if (o.implode) {
        const R = Math.max(0.2, r);
        px = o.at[0] + v.x * R;
        py = o.at[1] + v.y * R;
        pz = o.at[2] + v.z * R;
        vx = -v.x * speed;
        vy = -v.y * speed;
        vz = -v.z * speed;
      }
      this.pos.set([px, py, pz], i * 3);
      this.vel.set([vx, vy, vz], i * 3);
      tmpColor.set(colors[Math.floor(Math.random() * colors.length)]);
      this.col.set([tmpColor.r, tmpColor.g, tmpColor.b], i * 3);
      this.age[i] = 0;
      this.life[i] = rand(o.life[0], o.life[1]);
      this.s0[i] = o.size[0];
      this.s1[i] = o.size[1];
      this.grav[i] = o.gravity ?? 0;
      this.drag[i] = o.drag ?? 0;
      this.alpha[i] = o.alpha ?? 1;
    }
    this.live = this.cap;
  }

  update(dt: number, pixelScale: number): void {
    this.material.uniforms.uScale.value = pixelScale;
    if (this.live === 0) return;
    let alive = 0;
    for (let i = 0; i < this.cap; i++) {
      const life = this.life[i];
      if (life <= 0 || this.age[i] >= life) {
        if (this.rgba[i * 4 + 3] !== 0) {
          this.rgba[i * 4 + 3] = 0;
          this.size[i] = 0;
        }
        continue;
      }
      alive++;
      this.age[i] += dt;
      const t = Math.min(1, this.age[i] / life);
      const damp = Math.max(0, 1 - this.drag[i] * dt);
      const j = i * 3;
      this.vel[j] *= damp;
      this.vel[j + 1] = this.vel[j + 1] * damp - this.grav[i] * dt;
      this.vel[j + 2] *= damp;
      this.pos[j] += this.vel[j] * dt;
      this.pos[j + 1] += this.vel[j + 1] * dt;
      this.pos[j + 2] += this.vel[j + 2] * dt;
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * t;
      const fade = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
      this.rgba.set([this.col[j], this.col[j + 1], this.col[j + 2], this.alpha[i] * fade], i * 4);
    }
    this.live = alive > 0 ? this.cap : 0;
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.aSize.needsUpdate = true;
    g.attributes.aColor.needsUpdate = true;
  }

  /** Living particle count (for tests / perf overlay). */
  aliveCount(): number {
    let n = 0;
    for (let i = 0; i < this.cap; i++) if (this.life[i] > 0 && this.age[i] < this.life[i]) n++;
    return n;
  }

  dispose(): void {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}

/** The scene's particle systems; set while the 3D board is mounted. */
export const particles: { add: ParticleSystem | null; normal: ParticleSystem | null; scale: number } = {
  add: null,
  normal: null,
  /** Particle count multiplier (graphics quality). */
  scale: 1,
};

export function emit(o: EmitOptions): void {
  const sys = o.blend === 'normal' ? particles.normal : particles.add;
  sys?.emit(o, particles.scale);
}
