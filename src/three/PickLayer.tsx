/**
 * Invisible hex tops that turn pointer rays into hex hover/click, from any camera angle.
 * Decorative meshes opt out of raycasting, so this layer (plus units/pillars) decides what's under the cursor.
 */

import type { ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { InstancedMesh } from 'three';
import { keyToHex, type Hex } from '../engine/hex';
import type { CombatState } from '../engine/types';
import { useGame } from '../store/gameStore';
import { edgeWallBaseY, FLOOR_Y, hexToWorld, tileTopY } from '../ui/layout';
import { useCamera } from './camera/cameraStore';
import { useInstances } from './instancing';
import { hexFillGeometry, pillarGeometry } from './terrain/geometry';
import { barrelGeometry, wallGeometry } from './terrain/TerrainProps';

/** A click is ignored if the pointer travelled further than this (px) since pointerdown. */
export const CLICK_SLOP_PX = 6;

/** Shared pointer handlers for anything that stands for a hex (tiles, pillars, units). */
export function hexPointerHandlers(hexOf: (e: ThreeEvent<PointerEvent | MouseEvent>) => Hex | undefined) {
  return {
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      if (useCamera.getState().dragging) return;
      const h = hexOf(e);
      if (h) useGame.getState().setHover(h);
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      if (e.delta > CLICK_SLOP_PX || useCamera.getState().dragging) return;
      const h = hexOf(e);
      if (h) useGame.getState().clickHex(h);
    },
  };
}

export function PickLayer({ combat }: { combat: CombatState }) {
  const tiles = useMemo(() => Object.values(combat.tiles), [combat.tiles]);
  const pillars = useMemo(() => tiles.filter((t) => t.terrain === 'pillar'), [tiles]);
  const barrels = useMemo(() => tiles.filter((t) => t.terrain === 'barrel'), [tiles]);
  const edgeEntries = useMemo(() => Object.entries(combat.edges ?? {}).map(([k, kind]) => ({ hex: keyToHex(k), kind })), [combat.edges]);
  const edgeWalls = useMemo(() => edgeEntries.filter((e) => e.kind === 'wall'), [edgeEntries]);
  const edgeChasms = useMemo(() => edgeEntries.filter((e) => e.kind === 'chasm'), [edgeEntries]);
  const tileRef = useRef<InstancedMesh>(null);
  const pillarRef = useRef<InstancedMesh>(null);
  const barrelRef = useRef<InstancedMesh>(null);
  const wallRef = useRef<InstancedMesh>(null);
  const chasmRef = useRef<InstancedMesh>(null);
  useInstances(
    tileRef,
    useMemo(() => tiles.map((t) => ({ ...hexToWorld(t.hex), y: tileTopY(t.terrain, t.hex) + 0.004 })), [tiles]),
  );
  useInstances(
    pillarRef,
    useMemo(() => pillars.map((t) => ({ ...hexToWorld(t.hex), y: tileTopY(t.terrain, t.hex) })), [pillars]),
  );
  useInstances(
    barrelRef,
    useMemo(() => barrels.map((t) => ({ ...hexToWorld(t.hex), y: tileTopY(t.terrain, t.hex) })), [barrels]),
  );
  useInstances(
    wallRef,
    useMemo(() => edgeWalls.map((e) => ({ ...hexToWorld(e.hex), y: edgeWallBaseY(e.hex) })), [edgeWalls]),
  );
  useInstances(
    chasmRef,
    useMemo(() => edgeChasms.map((e) => ({ ...hexToWorld(e.hex), y: FLOOR_Y + 0.004 })), [edgeChasms]),
  );

  const tileHandlers = useMemo(() => hexPointerHandlers((e) => (e.instanceId !== undefined ? tiles[e.instanceId]?.hex : undefined)), [tiles]);
  const pillarHandlers = useMemo(
    () => hexPointerHandlers((e) => (e.instanceId !== undefined ? pillars[e.instanceId]?.hex : undefined)),
    [pillars],
  );
  const barrelHandlers = useMemo(
    () => hexPointerHandlers((e) => (e.instanceId !== undefined ? barrels[e.instanceId]?.hex : undefined)),
    [barrels],
  );
  const wallHandlers = useMemo(
    () => hexPointerHandlers((e) => (e.instanceId !== undefined ? edgeWalls[e.instanceId]?.hex : undefined)),
    [edgeWalls],
  );
  const chasmHandlers = useMemo(
    () => hexPointerHandlers((e) => (e.instanceId !== undefined ? edgeChasms[e.instanceId]?.hex : undefined)),
    [edgeChasms],
  );

  return (
    <group>
      <instancedMesh ref={tileRef} args={[hexFillGeometry(0.98), undefined, Math.max(1, tiles.length)]} frustumCulled={false} {...tileHandlers}>
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </instancedMesh>
      {/* Pillars occlude tiles behind them, so they're pickable too (as their own hex). */}
      <instancedMesh ref={pillarRef} args={[pillarGeometry(), undefined, Math.max(1, pillars.length)]} frustumCulled={false} {...pillarHandlers}>
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </instancedMesh>
      {/* Barrels are tall enough to occlude tiles behind them from low angles, so pick them directly too. */}
      <instancedMesh ref={barrelRef} args={[barrelGeometry(), undefined, Math.max(1, barrels.length)]} frustumCulled={false} {...barrelHandlers}>
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </instancedMesh>
      {/* Border walls and chasms are pickable so area blasts can center on map edges. */}
      <instancedMesh ref={wallRef} args={[wallGeometry(), undefined, Math.max(1, edgeWalls.length)]} frustumCulled={false} {...wallHandlers}>
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={chasmRef} args={[hexFillGeometry(0.98), undefined, Math.max(1, edgeChasms.length)]} frustumCulled={false} {...chasmHandlers}>
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
