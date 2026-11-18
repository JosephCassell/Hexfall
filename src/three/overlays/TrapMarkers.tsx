/** Hidden traps the party has placed: a spiked plate on the tile (enemies don't see them in fiction). */

import type { Hex } from '../../engine/hex';
import type { Trap } from '../../engine/types';
import { hexToWorld } from '../../ui/layout';
import { noRaycast } from '../resources';

export function TrapMarker({ position, ghost = false }: { position: [number, number, number]; ghost?: boolean }) {
  const opacity = ghost ? 0.55 : 1;
  return (
    <group position={position}>
      <mesh position={[0, 0.03, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.3, 0.34, 0.05, 6]} />
        <meshStandardMaterial color="#1a2e05" emissive="#3f6212" emissiveIntensity={0.6} transparent={ghost} opacity={opacity} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.18, 0.11, Math.cos(a) * 0.18]} raycast={noRaycast}>
            <coneGeometry args={[0.04, 0.14, 4]} />
            <meshStandardMaterial color="#bef264" emissive="#a3e635" emissiveIntensity={0.5} transparent={ghost} opacity={opacity} />
          </mesh>
        );
      })}
    </group>
  );
}

export function TrapMarkers({ traps, heightOf }: { traps: Trap[]; heightOf: (h: Hex) => number }) {
  return (
    <group>
      {traps.map((t) => {
        const w = hexToWorld(t.pos);
        return <TrapMarker key={t.id} position={[w.x, heightOf(t.pos), w.z]} />;
      })}
    </group>
  );
}
