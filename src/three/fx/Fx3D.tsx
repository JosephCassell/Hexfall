/** Renders the store's live `fx` list as 3D effects (floats are DOM labels; see LabelLayer). */

import type { Hex } from '../../engine/hex';
import { useGame } from '../../store/gameStore';
import { hexToWorld } from '../../ui/layout';
import type { V3 } from './particleSystem';
import { Projectile3D } from './Projectile3D';
import { Bump3D, Poof3D, TrapSpring3D, Vfx3D } from './Vfx3D';

/** World position `lift` above a hex's floor. */
function worldAt(h: Hex, heightOf: (h: Hex) => number, lift: number): V3 {
  const w = hexToWorld(h);
  return [w.x, heightOf(h) + lift, w.z];
}

/** Halfway between two hexes (where a knocked-back unit hits what blocked it). */
function between(a: Hex, b: Hex, heightOf: (h: Hex) => number): V3 {
  const p = hexToWorld(a);
  const q = hexToWorld(b);
  return [(p.x + q.x) / 2, heightOf(a), (p.z + q.z) / 2];
}

export function Fx3D({ heightOf }: { heightOf: (h: Hex) => number }) {
  const fx = useGame((s) => s.fx);
  return (
    <group>
      {fx.map((f) => {
        switch (f.kind) {
          case 'projectile':
            return <Projectile3D key={f.id} from={worldAt(f.from, heightOf, 0.85)} to={worldAt(f.to, heightOf, 0.7)} kind={f.projectile} duration={f.duration} />;
          case 'vfx':
            return <Vfx3D key={f.id} at={worldAt(f.at, heightOf, 0)} kind={f.vfx} angle={f.angle} delay={f.delay / 1000} />;
          case 'bump':
            return <Bump3D key={f.id} at={between(f.at, f.toward, heightOf)} />;
          case 'poof':
            return <Poof3D key={f.id} at={worldAt(f.at, heightOf, 0)} color={f.color} />;
          case 'trap':
            return <TrapSpring3D key={f.id} at={worldAt(f.at, heightOf, 0)} />;
          case 'float':
            return null;
        }
      })}
    </group>
  );
}
