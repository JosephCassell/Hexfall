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

void main() {
  vec2 p = vWorld * 1.7;
  float t = uTime * 0.22;
  float warp = lavaFbm(p * 0.7 - vec2(t * 0.6, t));
  float n = lavaFbm(p + vec2(t, -t * 0.7) + warp * 1.6);
  vec3 crust = vec3(0.16, 0.025, 0.0);
  vec3 hot = vec3(0.92, 0.26, 0.02);
  vec3 core = vec3(1.0, 0.62, 0.16);
  vec3 col = mix(crust, hot, smoothstep(0.38, 0.62, n));
  col = mix(col, core, smoothstep(0.66, 0.86, n));
  float pulse = 0.85 + 0.15 * sin(uTime * 1.7 + n * 6.0);
  // The palette above is authored in sRGB; convert to linear light before tone mapping + output encoding,
  // otherwise it comes out pale. A modest boost keeps the cores glowing (and catching bloom on High).
  gl_FragColor = vec4(pow(col, vec3(2.2)) * pulse * 1.6, 1.0);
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
