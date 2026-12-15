import { useRef } from 'react';
import type { BufferGeometry, InstancedMesh, Material } from 'three';
import { useInstances, type InstanceXform } from '../instancing';
import { noRaycast } from '../resources';

/** One draw per model, regardless of the number of hexes using it. */
export function Instances({ geometry, material, items, shadows = true }: {
  geometry: BufferGeometry;
  material: Material;
  items: InstanceXform[];
  shadows?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  useInstances(ref, items);
  if (!items.length) return null;
  return (
    <instancedMesh ref={ref} args={[geometry, material, items.length]}
      castShadow={shadows} receiveShadow={shadows} raycast={noRaycast} />
  );
}
