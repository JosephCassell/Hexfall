/**
 * A projectile in flight between two board points, for all 10 kinds. Arrows, bone arrows, daggers and fireballs
 * fly on arcs; magic bolts fly nearly straight with particle trails; lightning is an instant flickering bolt;
 * the hook drags a chain behind it. Colours come from PROJECTILE_COLORS.
 */

import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import * as THREE from 'three';
import type { ProjectileKind } from '../../engine/types';
import { PROJECTILE_COLORS } from '../../ui/layout';
import { noRaycast } from '../resources';
import { emit, type V3 } from './particleSystem';


/** Arc apex height per hex of distance. */
const ARC: Record<ProjectileKind, number> = {
  arrow: 0.14,
  bone: 0.14,
  dagger: 0.07,
  fireball: 0.2,
  frost: 0.04,
  holy: 0.06,
  shadow: 0.05,
  void: 0.04,
  lightning: 0,
  hook: 0,
};

function Body({ kind }: { kind: ProjectileKind }) {
  const c = PROJECTILE_COLORS[kind];
  switch (kind) {
    case 'arrow':
    case 'bone':
      return (
        <group rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.012, 0.012, 0.5, 5]} />
            <meshStandardMaterial color={kind === 'bone' ? '#d6d3d1' : '#8a5a2b'} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <coneGeometry args={[0.03, 0.09, 6]} />
            <meshStandardMaterial color={c} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.22, 0]}>
            <coneGeometry args={[0.04, 0.1, 3]} />
            <meshStandardMaterial color={kind === 'bone' ? '#a8a29e' : '#4ade80'} />
          </mesh>
        </group>
      );
    case 'dagger':
      return (
        <group name="spin">
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.04, 0.3, 4]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[-0.17, 0, 0]}>
            <boxGeometry args={[0.07, 0.03, 0.03]} />
            <meshStandardMaterial color="#7f1d1d" />
          </mesh>
        </group>
      );
    case 'hook':
      return (
        <group rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <torusGeometry args={[0.08, 0.018, 6, 14, Math.PI * 1.3]} />
            <meshStandardMaterial color={c} metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <coneGeometry args={[0.03, 0.1, 5]} />
            <meshStandardMaterial color={c} metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      );
    case 'frost':
      return (
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.7, 1.8, 0.7]}>
          <octahedronGeometry args={[0.1]} />
          <meshBasicMaterial color="#e0fbff" toneMapped={false} />
        </mesh>
      );
    default: {
      // Glowing orbs: fireball, holy, shadow, void.
      const core = kind === 'shadow' || kind === 'void' ? '#140422' : kind === 'holy' ? '#fffbeb' : '#fff3c4';
      return (
        <group>
          <mesh>
            <sphereGeometry args={[0.09, 14, 10]} />
            <meshBasicMaterial color={core} toneMapped={false} />
          </mesh>
          <mesh scale={1.9}>
            <sphereGeometry args={[0.09, 14, 10]} />
            <meshBasicMaterial color={c} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      );
    }
  }
}

const TRAIL: Partial<Record<ProjectileKind, { colors: string[]; size: [number, number]; blend?: 'normal' }>> = {
  fireball: { colors: ['#fb923c', '#fde047', '#ef4444'], size: [0.16, 0.02] },
  frost: { colors: ['#67e8f9', '#e0fbff'], size: [0.1, 0.01] },
  holy: { colors: ['#fde68a', '#fffbeb'], size: [0.1, 0.01] },
  shadow: { colors: ['#a78bfa', '#4c1d95'], size: [0.14, 0.02] },
  void: { colors: ['#d946ef', '#581c87'], size: [0.14, 0.02] },
};

/** Jagged polyline from a to b (fresh every call). */
function boltPoints(a: THREE.Vector3, b: THREE.Vector3, segments: number, jitter: number): number[] {
  const out: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const j = i === 0 || i === segments ? 0 : jitter;
    out.push(
      a.x + (b.x - a.x) * t + (Math.random() - 0.5) * j,
      a.y + (b.y - a.y) * t + (Math.random() - 0.5) * j,
      a.z + (b.z - a.z) * t + (Math.random() - 0.5) * j,
    );
  }
  return out;
}

export function Projectile3D({ from, to, kind, duration }: { from: V3; to: V3; kind: ProjectileKind; duration: number }) {
  const ref = useRef<THREE.Group>(null);
  const boltRef = useRef<ComponentRef<typeof Line>>(null);
  const chainRef = useRef<ComponentRef<typeof Line>>(null);
  const start = useRef(performance.now() / 1000);
  const arrived = useRef(false);
  const lastBolt = useRef(0);
  const a = useMemo(() => new THREE.Vector3(from[0], from[1], from[2]), [from]);
  const b = useMemo(() => new THREE.Vector3(to[0], to[1], to[2]), [to]);
  const hexes = a.distanceTo(b) / Math.sqrt(3);
  const apex = ARC[kind] * hexes + (ARC[kind] > 0 ? 0.08 : 0);
  const dur = Math.max(0.05, duration / 1000);
  const p = useRef(new THREE.Vector3());
  const ahead = useRef(new THREE.Vector3());
  // Initial values only: the frame loop owns these afterwards (new prop arrays would snap them back).
  const [initialBolt] = useState(() => boltPoints(a, b, 9, 0.3));
  const [initialPos] = useState(() => [from[0], from[1], from[2]] as [number, number, number]);

  const at = (t: number, out: THREE.Vector3) => out.lerpVectors(a, b, t).setY(a.y + (b.y - a.y) * t + apex * 4 * t * (1 - t));

  useFrame(() => {
    const now = performance.now() / 1000;
    const t = Math.min(1, (now - start.current) / dur);

    if (kind === 'lightning') {
      if (now - lastBolt.current > 0.05 && boltRef.current) {
        lastBolt.current = now;
        boltRef.current.geometry.setPositions(boltPoints(a, b, 9, 0.3));
        emit({ at: [b.x, b.y, b.z], count: 3, color: ['#bfdbfe', '#ffffff'], speed: [1, 2.5], life: [0.12, 0.25], size: [0.08, 0.01] });
      }
      const m = boltRef.current?.material;
      if (m) m.opacity = t < 1 ? 0.6 + Math.random() * 0.4 : 0;
      return;
    }

    const g = ref.current;
    if (!g) return;
    if (t >= 1) {
      if (!arrived.current) {
        arrived.current = true;
        g.visible = false;
        if (chainRef.current) chainRef.current.visible = false;
        const c = PROJECTILE_COLORS[kind];
        emit({ at: [b.x, b.y, b.z], count: 10, color: [c, '#ffffff'], speed: [0.8, 2.2], life: [0.15, 0.35], size: [0.1, 0.01], gravity: 2 });
      }
      return;
    }
    at(t, p.current);
    at(Math.min(1, t + 0.02), ahead.current);
    g.position.copy(p.current);
    if (ahead.current.distanceToSquared(p.current) > 1e-8) g.lookAt(ahead.current);
    const spin = g.getObjectByName('spin');
    if (spin) spin.rotation.x = now * 22;

    const trail = TRAIL[kind];
    if (trail) {
      emit({ at: [p.current.x, p.current.y, p.current.z], count: 2, color: trail.colors, speed: [0.05, 0.3], life: [0.2, 0.4], size: trail.size, radius: 0.04 });
      if (kind === 'shadow' || kind === 'void') emit({ at: [p.current.x, p.current.y, p.current.z], count: 1, color: '#1e0b33', speed: [0.05, 0.2], life: [0.3, 0.5], size: [0.16, 0.05], blend: 'normal', alpha: 0.6 });
    }
    if (kind === 'hook' && chainRef.current) chainRef.current.geometry.setPositions([a.x, a.y, a.z, p.current.x, p.current.y, p.current.z]);
  });

  if (kind === 'lightning') {
    return (
      <Line
        ref={boltRef}
        points={initialBolt}
        color={PROJECTILE_COLORS.lightning}
        lineWidth={3.5}
        transparent
        toneMapped={false}
        raycast={noRaycast}
        renderOrder={45}
      />
    );
  }
  return (
    <>
      <group ref={ref} position={initialPos}>
        {/* Slightly oversized so missiles read clearly at whole-board zoom. */}
        <group scale={1.5}>
          <Body kind={kind} />
        </group>
      </group>
      {kind === 'hook' && (
        <Line ref={chainRef} points={[initialPos, initialPos]} color="#64748b" lineWidth={2.5} dashed dashSize={0.06} gapSize={0.04} raycast={noRaycast} />
      )}
    </>
  );
}
