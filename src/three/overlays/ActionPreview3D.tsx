/**
 * 3D parts of the ability preview: knockback arrows, the caster's dash/blink destination, a ghost trap,
 * and the crossed-out sight line for an invalid target. Text (chips, labels) lives in LabelLayer.
 */

import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';
import { getHeroClass, isHeroClassId } from '../../engine/data/heroes';
import type { Hex } from '../../engine/hex';
import { getUnit } from '../../engine/state';
import type { CombatState } from '../../engine/types';
import type { BoardOverlays } from '../../components/board/useBoardOverlays';
import { hexToWorld } from '../../ui/layout';
import { noRaycast } from '../resources';
import { TrapMarker } from './TrapMarkers';

type V3 = [number, number, number];

export function at(h: Hex, y: number): V3 {
  const w = hexToWorld(h);
  return [w.x, y, w.z];
}

function PushArrow({ from, path, heightOf }: { from: Hex; path: Hex[]; heightOf: (h: Hex) => number }) {
  const pts = useMemo(() => [from, ...path].map((h) => at(h, heightOf(h) + 0.18)), [from, path, heightOf]);
  const end = pts[pts.length - 1];
  const prev = pts[pts.length - 2] ?? pts[0];
  const yaw = Math.atan2(end[0] - prev[0], end[2] - prev[2]);
  if (pts.length < 2) return null;
  return (
    <group>
      <Line points={pts} color="#fbbf24" lineWidth={4} raycast={noRaycast} depthTest={false} renderOrder={31} />
      <mesh position={end} rotation={[Math.PI / 2, 0, -yaw]} raycast={noRaycast} renderOrder={31}>
        <coneGeometry args={[0.12, 0.28, 10]} />
        <meshBasicMaterial color="#fbbf24" depthTest={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function ActionPreview3D({ combat, o, hoverHex, heightOf }: { combat: CombatState; o: BoardOverlays; hoverHex: Hex | null; heightOf: (h: Hex) => number }) {
  const { preview, selected, hoverIssue } = o;
  const casterColor = selected && isHeroClassId(selected.defId) ? getHeroClass(selected.defId).color : '#a78bfa';
  return (
    <group>
      {preview && selected && (
        <>
          {Object.entries(preview.outcomes).map(([id, out]) => {
            const u = getUnit(combat, id);
            return u && out.pushPath.length > 0 ? <PushArrow key={id} from={u.pos} path={out.pushPath} heightOf={heightOf} /> : null;
          })}
          {(preview.barrelPushes ?? []).map((bp, i) =>
            bp.path.length > 0 ? <PushArrow key={`bp-${i}`} from={bp.from} path={bp.path} heightOf={heightOf} /> : null,
          )}
          {preview.casterTo && (
            <mesh position={at(preview.casterTo, heightOf(preview.casterTo) + 0.05)} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast} renderOrder={20}>
              <ringGeometry args={[0.5, 0.6, 40]} />
              <meshBasicMaterial color={casterColor} transparent opacity={0.85} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
            </mesh>
          )}
          {preview.trapAt && <TrapMarker position={at(preview.trapAt, heightOf(preview.trapAt))} ghost />}
        </>
      )}
      {hoverIssue?.sight && hoverHex && selected && (
        <Line
          points={[at(selected.pos, heightOf(selected.pos) + 0.7), at(hoverHex, heightOf(hoverHex) + 0.7)]}
          color="#fb7185"
          lineWidth={2.5}
          dashed
          dashSize={0.15}
          gapSize={0.12}
          raycast={noRaycast}
          renderOrder={31}
        />
      )}
    </group>
  );
}
