import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, type ReactNode } from 'react';
import type { Group } from 'three';
import { useGame } from '../../store/gameStore';

const DURATION = 0.32;
const AMPLITUDE = 0.07;

/**
 * Heavy hits shake the world (not the camera, so CameraControls stays the only owner of the camera).
 * Labels follow because they are anchored to objects inside this group.
 */
export function ShakeGroup({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);
  const start = useRef<number | null>(null);
  const shakeTick = useGame((s) => s.shakeTick);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    start.current = performance.now() / 1000;
  }, [shakeTick]);
  useFrame(() => {
    const g = ref.current;
    if (!g || start.current === null) return;
    const t = (performance.now() / 1000 - start.current) / DURATION;
    if (t >= 1) {
      g.position.set(0, 0, 0);
      start.current = null;
      return;
    }
    const a = AMPLITUDE * (1 - t) ** 2;
    g.position.set((Math.random() - 0.5) * 2 * a, (Math.random() - 0.5) * a, (Math.random() - 0.5) * 2 * a);
  });
  return <group ref={ref}>{children}</group>;
}
