import { useLayoutEffect, type RefObject } from 'react';
import * as THREE from 'three';

export interface InstanceXform {
  x: number;
  y: number;
  z: number;
  rotY?: number;
  scale?: number;
  color?: THREE.ColorRepresentation;
}

const tmpObj = new THREE.Object3D();
const tmpColor = new THREE.Color();

/** Write instance matrices (and optional colours) whenever `items` changes. */
export function useInstances(ref: RefObject<THREE.InstancedMesh | null>, items: InstanceXform[]): void {
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((it, i) => {
      tmpObj.position.set(it.x, it.y, it.z);
      tmpObj.rotation.set(0, it.rotY ?? 0, 0);
      tmpObj.scale.setScalar(it.scale ?? 1);
      tmpObj.updateMatrix();
      mesh.setMatrixAt(i, tmpObj.matrix);
      if (it.color !== undefined) mesh.setColorAt(i, tmpColor.set(it.color));
    });
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [ref, items]);
}
