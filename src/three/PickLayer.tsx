/**
 * Invisible hex tops that turn pointer rays into hex hover/click, from any camera angle.
 * Decorative meshes opt out of raycasting, so this layer (plus units/pillars) decides what's under the cursor.
 */

import type { ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { InstancedMesh } from 'three';
import type { Hex } from '../engine/hex';
import type { CombatState } from '../engine/types';
import { useGame } from '../store/gameStore';
import { hexToWorld, tileTopY } from '../ui/layout';
import { useCamera } from './camera/cameraStore';
import { useInstances } from './instancing';
import { hexFillGeometry, pillarGeometry } from './terrain/geometry';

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
  const tileRef = useRef<InstancedMesh>(null);
  const pillarRef = useRef<InstancedMesh>(null);
  useInstances(
    tileRef,
    useMemo(() => tiles.map((t) => ({ ...hexToWorld(t.hex), y: tileTopY(t.terrain, t.hex) + 0.004 })), [tiles]),
  );
  useInstances(
    pillarRef,
    useMemo(() => pillars.map((t) => ({ ...hexToWorld(t.hex), y: tileTopY(t.terrain, t.hex) })), [pillars]),
  );

  const tileHandlers = useMemo(() => hexPointerHandlers((e) => (e.instanceId !== undefined ? tiles[e.instanceId]?.hex : undefined)), [tiles]);
  const pillarHandlers = useMemo(
    () => hexPointerHandlers((e) => (e.instanceId !== undefined ? pillars[e.instanceId]?.hex : undefined)),
    [pillars],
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
    </group>
  );
}
