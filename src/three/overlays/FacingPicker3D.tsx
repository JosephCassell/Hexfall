/** Six clickable floor arrows around a hero for choosing which way they face (deploy, or right after a move). */

import type { ThreeEvent } from '@react-three/fiber';
import { useState } from 'react';
import * as THREE from 'three';
import { useGame } from '../../store/gameStore';
import { facingYaw } from '../../ui/layout';
import { useCamera } from '../camera/cameraStore';
import { CLICK_SLOP_PX } from '../PickLayer';
import { shared } from '../resources';

/** Flat triangle on the floor pointing along local +z. */
function arrowGeo(): THREE.BufferGeometry {
  return shared('geo:facingArrow', () =>
    new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, -0.17), new THREE.Vector2(0.12, 0.07), new THREE.Vector2(0, 0.02), new THREE.Vector2(-0.12, 0.07)])).rotateX(-Math.PI / 2),
  );
}

const RADIUS = 0.82;

export function FacingPicker3D({ position, facing, color }: { position: [number, number, number]; facing: number; color: string }) {
  const [hover, setHover] = useState<number | null>(null);
  return (
    <group position={position}>
      {[0, 1, 2, 3, 4, 5].map((dir) => {
        const yaw = facingYaw(dir);
        const current = dir === facing;
        const lit = current || hover === dir;
        return (
          <mesh
            key={dir}
            geometry={arrowGeo()}
            position={[Math.sin(yaw) * RADIUS, 0.06, Math.cos(yaw) * RADIUS]}
            rotation={[0, yaw, 0]}
            scale={hover === dir ? 1.25 : 1}
            renderOrder={25}
            onPointerMove={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              if (hover !== dir) setHover(dir);
            }}
            onPointerOut={() => setHover((h) => (h === dir ? null : h))}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              if (e.delta > CLICK_SLOP_PX || useCamera.getState().dragging) return;
              useGame.getState().faceDirection(dir);
            }}
          >
            <meshBasicMaterial color={color} transparent opacity={lit ? 1 : 0.4} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
}
