import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { ParticleSystem, particles } from './particleSystem';

/** Mounts the shared particle systems and steps them every frame. */
export function Particles({ capacity = 1600 }: { capacity?: number }) {
  const [systems] = useState(() => ({ add: new ParticleSystem(capacity, 'add'), normal: new ParticleSystem(Math.round(capacity / 2), 'normal') }));
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    particles.add = systems.add;
    particles.normal = systems.normal;
    return () => {
      if (particles.add === systems.add) particles.add = null;
      if (particles.normal === systems.normal) particles.normal = null;
      systems.add.dispose();
      systems.normal.dispose();
    };
  }, [systems]);
  useFrame((state, dt) => {
    const fov = camera instanceof THREE.PerspectiveCamera ? camera.fov : 40;
    // World-size → pixel-size factor for gl_PointSize.
    const pixelScale = (state.size.height * state.viewport.dpr) / (2 * Math.tan((fov * Math.PI) / 360));
    const step = Math.min(dt, 0.05);
    systems.add.update(step, pixelScale);
    systems.normal.update(step, pixelScale);
  });
  return (
    <>
      <primitive object={systems.normal.points} />
      <primitive object={systems.add.points} />
    </>
  );
}
