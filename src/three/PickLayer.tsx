/**
 * Invisible hex tops that turn pointer rays into hex hover/click, from any camera angle.
 * Decorative meshes opt out of raycasting, so this layer (plus units/pillars) decides what's under the cursor.
 */

import type { ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { CylinderGeometry, type BufferGeometry, type InstancedMesh } from 'three';
import { keyToHex, type Hex } from '../engine/hex';
import type { CombatState } from '../engine/types';
import { useGame } from '../store/gameStore';
import { edgeWallBaseY, FLOOR_Y, hexNoise, hexToWorld, tileTopY } from '../ui/layout';
import { useCamera } from './camera/cameraStore';
import { useInstances, type InstanceXform } from './instancing';
import { shared } from './resources';
import { STEP } from './terrain/model';
import { hexFillGeometry } from './terrain/geometry';
import { pillarGeometry, wallGeometry } from './terrain/masonry';
import { barrelGeometry } from './terrain/props';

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
    onDoubleClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      if (useCamera.getState().dragging) return;
      const h = hexOf(e);
      if (h) useGame.getState().inspectTile(h);
    },
  };
}

interface PickItem extends InstanceXform {
  hex: Hex;
}

function PickBatch({ geometry, items }: { geometry: BufferGeometry; items: PickItem[] }) {
  const ref = useRef<InstancedMesh>(null);
  useInstances(ref, items);
  const handlers = useMemo(() => hexPointerHandlers(e =>
    e.instanceId !== undefined ? items[e.instanceId]?.hex : undefined), [items]);
  if (!items.length) return null;
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]} frustumCulled={false} {...handlers}>
      <meshBasicMaterial colorWrite={false} depthWrite={false} />
    </instancedMesh>
  );
}

// Include the glowy core and animated flame in the silhouettes without raycasting VFX.
function standHitbox(top: number, bottom: number, height: number) {
  return shared(`geo:stand-pick:${top}:${bottom}:${height}`, () =>
    new CylinderGeometry(top, bottom, height, 10).translate(0, height / 2, 0));
}

export function PickLayer({ combat }: { combat: CombatState }) {
  const { tiles, pillars, barrels, walls, pylons, braziers } = useMemo(() => {
    const tiles: PickItem[] = [], pillars: PickItem[] = [], barrels: PickItem[] = [];
    const walls: PickItem[] = [], pylons: PickItem[] = [], braziers: PickItem[] = [];
    for (const { hex, terrain } of Object.values(combat.tiles)) {
      const item = { hex, ...hexToWorld(hex), y: tileTopY(terrain, hex) };
      tiles.push({ ...item, y: item.y + 0.004 });
      switch (terrain) {
        case 'pillar': pillars.push(item); break;
        case 'barrel': barrels.push({ ...item, rotY: hexNoise(hex) * 2 * Math.PI }); break;
        case 'brazier': braziers.push(item); break;
        case 'storm_pylon': pylons.push(item); break;
      }
    }
    for (const [key, kind] of Object.entries(combat.edges ?? {})) {
      const hex = keyToHex(key);
      const item = { hex, ...hexToWorld(hex) };
      if (kind === 'wall') walls.push({ ...item, y: edgeWallBaseY(hex), rotY: Math.floor(hexNoise(hex) * 6) * STEP });
      else tiles.push({ ...item, y: FLOOR_Y + 0.004 });
    }
    return { tiles, pillars, barrels, walls, pylons, braziers };
  }, [combat.tiles, combat.edges]);

  return (
    <group>
      <PickBatch geometry={hexFillGeometry(0.98)} items={tiles} />
      <PickBatch geometry={pillarGeometry()} items={pillars} />
      <PickBatch geometry={barrelGeometry()} items={barrels} />
      <PickBatch geometry={wallGeometry()} items={walls} />
      <PickBatch geometry={standHitbox(0.32, 0.38, 1.62)} items={pylons} />
      <PickBatch geometry={standHitbox(0.34, 0.38, 1.51)} items={braziers} />
    </group>
  );
}
