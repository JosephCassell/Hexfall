/** Scene lighting driven by the room mood and the graphics-quality preset. */

import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { CombatState } from '../../engine/types';
import { hexToWorld, LAVA_Y } from '../../ui/layout';
import type { QualityPreset } from '../quality';
import type { Mood } from './mood';

/** Procedural image-based lighting (three's RoomEnvironment: generated boxes + lights, no files) so metal reads as metal. */
function Environment({ intensity }: { intensity: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
      room.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
    };
  }, [gl, scene]);
  useEffect(() => {
    scene.environmentIntensity = intensity;
  }, [scene, intensity]);
  return null;
}

/** Up to `max` lava pools, spread apart, to hang warm point lights over. */
function lavaSpots(combat: CombatState, max: number): { x: number; z: number }[] {
  const picked: { x: number; z: number }[] = [];
  for (const t of Object.values(combat.tiles)) {
    if (picked.length >= max) break;
    if (t.terrain !== 'lava') continue;
    const w = hexToWorld(t.hex);
    if (picked.every((p) => Math.hypot(p.x - w.x, p.z - w.z) > 2.5)) picked.push(w);
  }
  return picked;
}

export function Lights({ combat, mood, quality }: { combat: CombatState; mood: Mood; quality: QualityPreset }) {
  const lava = useMemo(() => lavaSpots(combat, quality.lavaLights), [combat, quality.lavaLights]);
  return (
    <>
      <color attach="background" args={[mood.background]} />
      <fog attach="fog" args={[mood.background, mood.fogNear, mood.fogFar]} />
      <Environment intensity={mood.envIntensity} />
      <hemisphereLight args={[mood.hemiSky, mood.hemiGround, mood.hemiIntensity]} />
      <ambientLight intensity={0.12} />
      <directionalLight
        // Remount when the shadow map size changes (three allocates it once).
        key={quality.shadowMapSize}
        position={[6, 14, 7]}
        intensity={mood.keyIntensity}
        color={mood.keyColor}
        castShadow={quality.shadows}
        shadow-mapSize-width={quality.shadowMapSize}
        shadow-mapSize-height={quality.shadowMapSize}
        shadow-radius={quality.shadowRadius}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-8, 6, -6]} intensity={mood.rimIntensity} color={mood.rimColor} />
      {lava.map((p, i) => (
        <pointLight key={i} position={[p.x, LAVA_Y + 0.7, p.z]} color="#ff7a1a" intensity={5} distance={4.5} decay={2} />
      ))}
    </>
  );
}
