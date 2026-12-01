/**
 * Set dressing on the stone plinth around the board: six braziers at its corners (flickering flames,
 * optional point lights and embers by quality) and scattered rubble.
 */

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { hexNoise } from '../../ui/layout';
import { emit } from '../fx/particleSystem';
import { useInstances, type InstanceXform } from '../instancing';
import type { Mood } from '../lighting/mood';
import type { QualityPreset } from '../quality';
import { noRaycast, shared } from '../resources';

const PLINTH_Y = -0.6;

function pedestalGeo() {
  return shared('geo:brazierPedestal', () =>
    new THREE.LatheGeometry(
      ([[0.28, 0], [0.3, 0.06], [0.14, 0.12], [0.1, 0.7], [0.16, 0.78], [0.34, 0.86], [0.38, 1.02], [0.3, 1.0], [0.12, 0.88]] as const).map(([r, y]) => new THREE.Vector2(r, y)),
      10,
    ),
  );
}

function rubbleGeo() {
  return shared('geo:rubble', () => new THREE.DodecahedronGeometry(0.16, 0));
}

function Brazier({ position, mood, lit, embers, index }: { position: [number, number, number]; mood: Mood; lit: boolean; embers: boolean; index: number }) {
  const flame = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const lastEmber = useRef(0);
  useFrame((state) => {
    const t = state.clock.elapsedTime + index * 1.7;
    const flicker = 0.85 + Math.sin(t * 9.3) * 0.08 + Math.sin(t * 23.7) * 0.05 + Math.sin(t * 3.1) * 0.04;
    if (flame.current) flame.current.scale.set(1, flicker * 1.1, 1);
    if (light.current) light.current.intensity = 7 * mood.torchIntensity * flicker;
    if (embers && t - lastEmber.current > 0.22) {
      lastEmber.current = t;
      emit({ at: [position[0], position[1] + 1.15, position[2]], count: 1, color: [mood.torchColor, '#fde68a'], speed: [0.3, 0.8], dir: [0, 1, 0], spread: 0.25, life: [0.8, 1.4], size: [0.05, 0.01], radius: 0.12 });
    }
  });
  return (
    <group position={position}>
      <mesh geometry={pedestalGeo()} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#2b2a33" metalness={0.6} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.0, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.28, 0.28, 0.04, 12]} />
        <meshStandardMaterial color="#1a0d06" emissive={mood.torchColor} emissiveIntensity={0.6} />
      </mesh>
      <group ref={flame} position={[0, 1.0, 0]}>
        <mesh position={[0, 0.22, 0]} raycast={noRaycast}>
          <coneGeometry args={[0.2, 0.5, 10]} />
          <meshBasicMaterial color={mood.torchColor} transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.16, 0]} raycast={noRaycast}>
          <coneGeometry args={[0.11, 0.32, 8]} />
          <meshBasicMaterial color="#fff1c2" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      {lit && <pointLight ref={light} position={[0, 1.4, 0]} color={mood.torchColor} distance={7} decay={2} intensity={7} />}
    </group>
  );
}

export function Braziers({ plinthRadius, mood, quality }: { plinthRadius: number; mood: Mood; quality: QualityPreset }) {
  // Corners of the flat-top plinth hexagon, out past the wall/chasm ring (pulled in just enough to stand on it).
  const spots = useMemo(
    () =>
      [0, 1, 2, 3, 4, 5].map((i) => {
        const a = (Math.PI / 3) * i;
        const r = plinthRadius - 0.75;
        return [Math.cos(a) * r, PLINTH_Y, Math.sin(a) * r] as [number, number, number];
      }),
    [plinthRadius],
  );
  // Lights go on the braziers nearest the camera side first (+z), where they light what the player sees.
  const litOrder = useMemo(() => spots.map((p, i) => ({ i, z: p[2] })).sort((a, b) => b.z - a.z).map((s) => s.i), [spots]);
  const lit = new Set(litOrder.slice(0, quality.torchLights));

  const rubbleRef = useRef<THREE.InstancedMesh>(null);
  const rubble = useMemo<InstanceXform[]>(() => {
    const out: InstanceXform[] = [];
    for (let i = 0; i < 30; i++) {
      const n1 = hexNoise({ q: i, r: 7 });
      const n2 = hexNoise({ q: 3, r: i });
      const a = n1 * Math.PI * 2;
      // Keep rubble in the outer band of the plinth, beyond the wall/chasm ring: distance to the hexagon's
      // edge at this angle, minus a small margin.
      const apothem = (plinthRadius * Math.sqrt(3)) / 2;
      const dev = ((((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3)) - Math.PI / 6);
      const r = (apothem - 0.75 + n2 * 0.5) / Math.cos(dev);
      out.push({ x: Math.cos(a) * r, y: PLINTH_Y + 0.05, z: Math.sin(a) * r, rotY: n2 * 6, scale: 0.4 + n1 * 0.9, color: n2 > 0.5 ? '#3a3b46' : '#2c2d36' });
    }
    return out;
  }, [plinthRadius]);
  useInstances(rubbleRef, rubble);

  return (
    <group>
      {spots.map((p, i) => (
        <Brazier key={i} index={i} position={p} mood={mood} lit={lit.has(i)} embers={quality.embers} />
      ))}
      <instancedMesh ref={rubbleRef} args={[rubbleGeo(), undefined, rubble.length]} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial roughness={0.9} flatShading />
      </instancedMesh>
    </group>
  );
}
