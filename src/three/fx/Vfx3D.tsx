/**
 * Impact effects in 3D for every VfxKind, plus bump / poof / trap. Each one is a particle burst
 * (see particleSystem.ts) plus a short-lived mesh: expanding ground ring, light beam, slash arc, sky bolt
 * or rune circle. Colours come from VFX_COLORS so 2D and 3D speak the same colour language.
 */

import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import * as THREE from 'three';
import type { VfxKind } from '../../engine/types';
import { VFX_COLORS } from '../../ui/layout';
import { noRaycast } from '../resources';
import { emit, type V3 } from './particleSystem';

/** Calls `onStart` once after `delay` s, then `onFrame(t)` with t in [0, 1] over `dur` s. */
function useTimeline(delay: number, dur: number, onStart: () => void, onFrame: (t: number) => void): void {
  const born = useRef(performance.now() / 1000);
  const started = useRef(false);
  useFrame(() => {
    const e = performance.now() / 1000 - born.current - delay;
    if (e < 0) {
      onFrame(-1);
      return;
    }
    if (!started.current) {
      started.current = true;
      onStart();
    }
    onFrame(Math.min(1, e / dur));
  });
}

const flat = [-Math.PI / 2, 0, 0] as const;

/** Flat ring on the floor that grows from `from` to `to` radius while fading. */
function Ring({ at, color, delay = 0, dur = 0.5, from = 0.2, to = 0.9, opacity = 0.9, width = 0.08 }: { at: V3; color: string; delay?: number; dur?: number; from?: number; to?: number; opacity?: number; width?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useTimeline(delay, dur, () => {}, (t) => {
    const m = ref.current;
    if (!m) return;
    m.visible = t >= 0 && t < 1;
    if (t < 0) return;
    m.scale.setScalar(from + (to - from) * (1 - (1 - t) ** 2));
    (m.material as THREE.MeshBasicMaterial).opacity = opacity * (1 - t);
  });
  return (
    <mesh ref={ref} position={[at[0], at[1] + 0.04, at[2]]} rotation={flat} visible={false} raycast={noRaycast} renderOrder={36}>
      <ringGeometry args={[1 - width, 1, 40]} />
      <meshBasicMaterial color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Vertical column of light (holy, pulse). */
function Beam({ at, color, delay = 0, dur = 0.6, height = 2.4, radius = 0.35 }: { at: V3; color: string; delay?: number; dur?: number; height?: number; radius?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useTimeline(delay, dur, () => {}, (t) => {
    const m = ref.current;
    if (!m) return;
    m.visible = t >= 0 && t < 1;
    if (t < 0) return;
    const w = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
    m.scale.set(radius * (0.4 + 0.6 * w), 1, radius * (0.4 + 0.6 * w));
    (m.material as THREE.MeshBasicMaterial).opacity = 0.55 * w;
  });
  return (
    <mesh ref={ref} position={[at[0], at[1] + height / 2, at[2]]} visible={false} raycast={noRaycast} renderOrder={37}>
      <cylinderGeometry args={[1, 1, height, 18, 1, true]} />
      <meshBasicMaterial color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** A sweeping crescent for slashes, facing `angle` (radians on the floor plane). */
function SlashArc({ at, color, angle, delay = 0 }: { at: V3; color: string; angle: number; delay?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useTimeline(delay, 0.28, () => {}, (t) => {
    const m = ref.current;
    if (!m) return;
    m.visible = t >= 0 && t < 1;
    if (t < 0) return;
    m.rotation.z = -1.2 + 2.0 * t;
    (m.material as THREE.MeshBasicMaterial).opacity = 1 - t;
  });
  return (
    <group position={[at[0], at[1] + 0.7, at[2]]} rotation={[0, -angle + Math.PI / 2, 0.5]}>
      <mesh ref={ref} visible={false} raycast={noRaycast} renderOrder={38}>
        <torusGeometry args={[0.42, 0.035, 4, 24, Math.PI * 0.7]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Lightning striking from the sky onto the point. */
function SkyBolt({ at, color, delay = 0 }: { at: V3; color: string; delay?: number }) {
  const ref = useRef<ComponentRef<typeof Line>>(null);
  const last = useRef(0);
  const make = () => {
    const pts: number[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const j = i === 0 || i === 8 ? 0 : 0.25;
      pts.push(at[0] + (Math.random() - 0.5) * j, at[1] + 4.5 * (1 - t), at[2] + (Math.random() - 0.5) * j);
    }
    return pts;
  };
  const [initial] = useState(make);
  useTimeline(delay, 0.35, () => {}, (t) => {
    const l = ref.current;
    if (!l) return;
    l.visible = t >= 0 && t < 1;
    if (t < 0) return;
    const now = performance.now();
    if (now - last.current > 45) {
      last.current = now;
      l.geometry.setPositions(make());
    }
    l.material.opacity = (1 - t) * (0.7 + Math.random() * 0.3);
  });
  return <Line ref={ref} points={initial} color={color} lineWidth={4} transparent toneMapped={false} visible={false} raycast={noRaycast} renderOrder={45} />;
}

/** Spinning rune circle on the floor (arcane). */
function Runes({ at, color, delay = 0 }: { at: V3; color: string; delay?: number }) {
  const ref = useRef<THREE.Group>(null);
  useTimeline(delay, 0.7, () => {}, (t) => {
    const g = ref.current;
    if (!g) return;
    g.visible = t >= 0 && t < 1;
    if (t < 0) return;
    g.rotation.y = t * 2.4;
    const s = 0.5 + 0.4 * Math.min(1, t * 4);
    g.scale.setScalar(s);
    g.children.forEach((c) => {
      if (c instanceof THREE.Mesh) (c.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - t);
    });
  });
  return (
    <group ref={ref} position={[at[0], at[1] + 0.05, at[2]]} visible={false}>
      {[1, 0.7].map((r) => (
        <mesh key={r} rotation={flat} raycast={noRaycast} renderOrder={36}>
          <ringGeometry args={[r - 0.05, r, 6]} />
          <meshBasicMaterial color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.047) * 0.85, 0, Math.sin(i * 1.047) * 0.85]} rotation={flat} raycast={noRaycast} renderOrder={36}>
          <circleGeometry args={[0.07, 4]} />
          <meshBasicMaterial color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Ice spikes jutting out of the floor (frost). */
function Spikes({ at, color, delay = 0 }: { at: V3; color: string; delay?: number }) {
  const ref = useRef<THREE.Group>(null);
  const spikes = useMemo(
    () => Array.from({ length: 5 }, (_, i) => ({ a: (i / 5) * Math.PI * 2 + Math.random() * 0.6, r: 0.15 + Math.random() * 0.2, h: 0.25 + Math.random() * 0.25 })),
    [],
  );
  useTimeline(delay, 0.7, () => {}, (t) => {
    const g = ref.current;
    if (!g) return;
    g.visible = t >= 0 && t < 1;
    if (t < 0) return;
    const grow = t < 0.15 ? t / 0.15 : t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
    g.scale.set(1, Math.max(0.01, grow), 1);
  });
  return (
    <group ref={ref} position={[at[0], at[1], at[2]]} visible={false}>
      {spikes.map((s, i) => (
        <mesh key={i} position={[Math.cos(s.a) * s.r, s.h / 2, Math.sin(s.a) * s.r]} rotation={[Math.sin(s.a) * 0.4, 0, -Math.cos(s.a) * 0.4]} raycast={noRaycast}>
          <coneGeometry args={[0.05, s.h, 5]} />
          <meshStandardMaterial color="#e0fbff" emissive={color} emissiveIntensity={0.8} roughness={0.15} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/** Particle burst for a VFX kind (called once when the effect starts). */
function burst(kind: VfxKind, at: V3, angle: number): void {
  const c = VFX_COLORS[kind];
  const up: V3 = [0, 1, 0];
  const body: V3 = [at[0], at[1] + 0.6, at[2]];
  const side: V3 = [Math.cos(angle), 0.3, Math.sin(angle)];
  switch (kind) {
    case 'slash':
      emit({ at: body, count: 14, color: ['#ffffff', c], speed: [1.5, 3.5], dir: side, spread: 0.6, life: [0.15, 0.3], size: [0.07, 0.01], gravity: 3 });
      break;
    case 'smash':
      emit({ at, count: 18, color: ['#a8a29e', '#78716c', '#57534e'], speed: [0.6, 1.8], dir: up, spread: 0.9, life: [0.4, 0.8], size: [0.18, 0.35], gravity: 1.5, drag: 2.5, radius: 0.3, blend: 'normal', alpha: 0.75 });
      emit({ at: body, count: 14, color: [c, '#fde68a'], speed: [1.5, 3], dir: up, spread: 0.8, life: [0.2, 0.4], size: [0.08, 0.01], gravity: 6 });
      break;
    case 'pulse':
      emit({ at: body, count: 16, color: [c, '#ffffff'], speed: [1, 2.2], spread: 1, life: [0.25, 0.5], size: [0.09, 0.01], drag: 2 });
      break;
    case 'fire':
      emit({ at, count: 26, color: ['#fb923c', '#f97316', '#fde047', '#ef4444'], speed: [0.6, 1.6], dir: up, spread: 0.35, life: [0.35, 0.7], size: [0.26, 0.04], radius: 0.4, drag: 1 });
      emit({ at, count: 8, color: '#1c1917', speed: [0.3, 0.8], dir: up, spread: 0.3, life: [0.6, 1], size: [0.2, 0.45], radius: 0.3, blend: 'normal', alpha: 0.5 });
      break;
    case 'frost':
      emit({ at: body, count: 18, color: ['#67e8f9', '#e0fbff', '#a5f3fc'], speed: [0.8, 2], spread: 1, life: [0.3, 0.6], size: [0.09, 0.02], gravity: 1.5, drag: 1.5 });
      break;
    case 'holy':
      emit({ at, count: 22, color: ['#fde68a', '#fffbeb', '#facc15'], speed: [0.6, 1.6], dir: up, spread: 0.2, life: [0.4, 0.8], size: [0.09, 0.01], radius: 0.35 });
      break;
    case 'shadow':
      emit({ at: body, count: 12, color: ['#1e0b33', '#2e1065'], speed: [0.2, 0.7], spread: 1, life: [0.5, 0.9], size: [0.25, 0.5], drag: 2, blend: 'normal', alpha: 0.7 });
      emit({ at: body, count: 10, color: [c, '#c4b5fd'], speed: [0.5, 1.4], spread: 1, life: [0.3, 0.6], size: [0.08, 0.01], drag: 2 });
      break;
    case 'arcane':
      emit({ at, count: 20, color: [c, '#f5d0fe', '#ffffff'], speed: [0.4, 1.2], dir: up, spread: 0.5, life: [0.4, 0.8], size: [0.07, 0.01], radius: 0.6 });
      break;
    case 'heal':
      emit({ at, count: 18, color: ['#4ade80', '#bbf7d0', '#22c55e'], speed: [0.4, 1], dir: up, spread: 0.15, life: [0.5, 0.9], size: [0.1, 0.03], radius: 0.35 });
      break;
    case 'poison':
      emit({ at, count: 14, color: ['#a3e635', '#65a30d', '#d9f99d'], speed: [0.3, 0.8], dir: up, spread: 0.3, life: [0.5, 0.9], size: [0.06, 0.14], radius: 0.4 });
      emit({ at: body, count: 8, color: ['#3f6212', '#4d7c0f'], speed: [0.1, 0.4], spread: 1, life: [0.7, 1.1], size: [0.3, 0.55], drag: 1.5, blend: 'normal', alpha: 0.55 });
      break;
    case 'void':
      emit({ at: body, count: 26, color: [c, '#f0abfc', '#581c87'], speed: [1.2, 2.2], life: [0.35, 0.5], size: [0.1, 0.02], radius: 0.9, implode: true });
      break;
    case 'lightning':
      emit({ at, count: 22, color: ['#bfdbfe', '#ffffff', c], speed: [1.5, 3.5], dir: up, spread: 0.9, life: [0.12, 0.3], size: [0.08, 0.01], gravity: 4 });
      break;
    case 'none':
      break;
  }
}

/** One impact effect at a board point. `angle` (radians) points away from the AoE centre. */
export function Vfx3D({ at, kind, angle, delay }: { at: V3; kind: VfxKind; angle: number; delay: number }) {
  const c = VFX_COLORS[kind];
  const fired = useRef(false);
  useTimeline(delay, 0.01, () => {
    if (fired.current) return;
    fired.current = true;
    burst(kind, at, angle);
  }, () => {});
  switch (kind) {
    case 'slash':
      return <SlashArc at={at} color={c} angle={angle} delay={delay} />;
    case 'smash':
      return <Ring at={at} color={c} delay={delay} dur={0.45} from={0.2} to={1.1} width={0.14} />;
    case 'pulse':
      return (
        <>
          <Ring at={at} color={c} delay={delay} dur={0.5} to={1} />
          <Beam at={at} color={c} delay={delay} dur={0.4} height={1.4} radius={0.25} />
        </>
      );
    case 'fire':
      return <Ring at={at} color={c} delay={delay} dur={0.7} from={0.6} to={0.9} opacity={0.6} width={0.4} />;
    case 'frost':
      return (
        <>
          <Spikes at={at} color={c} delay={delay} />
          <Ring at={at} color={c} delay={delay} dur={0.6} to={0.9} />
        </>
      );
    case 'holy':
      return (
        <>
          <Beam at={at} color={c} delay={delay} />
          <Ring at={at} color={c} delay={delay} dur={0.6} to={0.9} />
        </>
      );
    case 'shadow':
      return <Ring at={at} color={c} delay={delay} dur={0.6} from={0.9} to={0.4} opacity={0.7} width={0.2} />;
    case 'arcane':
      return <Runes at={at} color={c} delay={delay} />;
    case 'heal':
      return (
        <>
          <Ring at={at} color={c} delay={delay} dur={0.7} from={0.3} to={0.85} />
          <Beam at={at} color={c} delay={delay} dur={0.6} height={1.2} radius={0.3} />
        </>
      );
    case 'poison':
      return <Ring at={at} color={c} delay={delay} dur={0.8} from={0.5} to={0.95} opacity={0.5} width={0.3} />;
    case 'void':
      return <Ring at={at} color={c} delay={delay} dur={0.5} from={1.1} to={0.1} width={0.12} />;
    case 'lightning':
      return (
        <>
          <SkyBolt at={at} color={c} delay={delay} />
          <Ring at={at} color={c} delay={delay} dur={0.35} to={0.8} />
        </>
      );
    case 'none':
      return null;
  }
}

/** Two units colliding (knockback into a wall/unit). */
export function Bump3D({ at }: { at: V3 }) {
  const fired = useRef(false);
  useTimeline(0, 0.01, () => {
    if (fired.current) return;
    fired.current = true;
    emit({ at: [at[0], at[1] + 0.5, at[2]], count: 16, color: ['#fde047', '#fbbf24', '#ffffff'], speed: [1.5, 3], spread: 1, life: [0.15, 0.35], size: [0.08, 0.01], gravity: 4 });
    emit({ at, count: 8, color: ['#a8a29e', '#78716c'], speed: [0.4, 1], dir: [0, 1, 0], spread: 0.9, life: [0.4, 0.7], size: [0.15, 0.3], drag: 2, blend: 'normal', alpha: 0.6 });
  }, () => {});
  return <Ring at={at} color="#fbbf24" dur={0.35} from={0.1} to={0.6} />;
}

/** Teleport / summon puff. */
export function Poof3D({ at, color }: { at: V3; color: string }) {
  const fired = useRef(false);
  useTimeline(0, 0.01, () => {
    if (fired.current) return;
    fired.current = true;
    emit({ at: [at[0], at[1] + 0.5, at[2]], count: 20, color: [color, '#ffffff'], speed: [0.6, 1.6], spread: 1, life: [0.3, 0.6], size: [0.1, 0.01], drag: 2 });
    emit({ at: [at[0], at[1] + 0.3, at[2]], count: 10, color: ['#312e81', '#1e1b4b'], speed: [0.2, 0.6], spread: 1, life: [0.5, 0.8], size: [0.25, 0.5], drag: 2, blend: 'normal', alpha: 0.6 });
  }, () => {});
  return <Ring at={at} color={color} dur={0.5} from={0.2} to={0.9} />;
}

/** A sprung trap snapping shut. */
export function TrapSpring3D({ at }: { at: V3 }) {
  const fired = useRef(false);
  useTimeline(0, 0.01, () => {
    if (fired.current) return;
    fired.current = true;
    emit({ at, count: 16, color: ['#bef264', '#a3e635', '#ffffff'], speed: [1.2, 2.6], dir: [0, 1, 0], spread: 0.5, life: [0.2, 0.4], size: [0.08, 0.01], gravity: 5 });
  }, () => {});
  return <Ring at={at} color="#a3e635" dur={0.45} from={0.2} to={0.8} width={0.12} />;
}
