/** Animated, self-lit lava: flowing fbm noise in world space so neighbouring tiles join seamlessly. */

import * as THREE from 'three';
import { shared } from '../resources';

const vertexShader = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
varying vec2 vWorld;
void main() {
  vec4 local = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  local = instanceMatrix * local;
  #endif
  vec4 worldPos = modelMatrix * local;
  vWorld = worldPos.xz;
  vec4 mvPosition = viewMatrix * worldPos;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const fragmentShader = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform float uTime;
varying vec2 vWorld;

float lavaHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lavaNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(lavaHash(i), lavaHash(i + vec2(1.0, 0.0)), u.x),
             mix(lavaHash(i + vec2(0.0, 1.0)), lavaHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float lavaFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * lavaNoise(p); p *= 2.03; a *= 0.5; }
  return v;
}

// Difference between the closest two Voronoi sites gives a branching network of hot seams.
float fissures(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  vec2 nearest = vec2(9.0);
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 offset = vec2(float(x), float(y));
      vec2 site = cell + offset;
      vec2 jitter = vec2(lavaHash(site), lavaHash(site + 53.7));
      vec2 d = offset + 0.18 + 0.64 * jitter - f;
      float dist = dot(d, d);
      nearest = vec2(min(dist, nearest.x), min(nearest.y, max(nearest.x, dist)));
    }
  }
  return sqrt(nearest.y) - sqrt(nearest.x);
}

void main() {
  float t = uTime * 0.13;
  vec2 p = vWorld * 2.15 + vec2(t, -t * 0.72);
  float churn = lavaFbm(p + vec2(0.0, t * 1.4));
  float heat = lavaFbm(p * 0.65 - vec2(t, 0.0) + churn);
  float edge = fissures(p + vec2(churn, heat) * 0.72);
  float seam = 1.0 - smoothstep(0.025, 0.13, edge);
  float melt = smoothstep(0.25, 0.64, heat + churn * 0.32 - edge * 0.65);
  vec3 rock = mix(vec3(0.026, 0.005, 0.009), vec3(0.3, 0.012, 0.002), churn);
  vec3 col = mix(rock, vec3(1.48, 0.092, 0.002), melt * melt);
  col = mix(col, vec3(2.3, 0.68, 0.048), seam * smoothstep(0.18, 0.63, heat));
  col += vec3(0.85, 0.38, 0.065) * smoothstep(0.61, 0.78, heat) * melt;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

export function lavaMaterial(): THREE.ShaderMaterial {
  return shared(
    'mat:lava',
    () =>
      new THREE.ShaderMaterial({
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
        vertexShader,
        fragmentShader,
        fog: true,
      }),
  );
}
