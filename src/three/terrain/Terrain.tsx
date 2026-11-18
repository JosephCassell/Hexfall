/** Static room geometry: beveled floor slabs, stone columns, recessed lava and open pits (props live in TerrainProps). */

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { DoubleSide, type InstancedMesh } from 'three';
import { boardFrameSize } from '../../engine/hex';
import type { CombatState, Tile } from '../../engine/types';
import { hexNoise, hexToWorld, LAVA_Y, tileTopY, TILE } from '../../ui/layout';
import { useInstances, type InstanceXform } from '../instancing';
import { noRaycast } from '../resources';
import { boardBaseGeometry, hexFillGeometry, pillarGeometry, pitWellGeometry, TILE_DEPTH, tileGeometry } from './geometry';
import { lavaMaterial } from './lavaMaterial';

const PIT_DEPTH = 0.55;
/** Margin of stone plinth around the tiles (room for braziers and rubble). */
const PLINTH_PADDING = 1.6;

/** Circumradius of the flat-top stone plinth the board sits on. */
export function plinthRadius(boardRadius: number): number {
  return boardFrameSize(boardRadius, TILE, PLINTH_PADDING);
}
const FLOOR_TONES = ['#2a2f45', '#262a3e', '#2e3349', '#24283a'];

function floorTone(t: Tile): string {
  return FLOOR_TONES[Math.floor(hexNoise({ q: t.hex.q + 11, r: t.hex.r - 5 }) * FLOOR_TONES.length)];
}

export function Terrain({ combat }: { combat: CombatState }) {
  const tiles = useMemo(() => Object.values(combat.tiles), [combat.tiles]);

  const floors = useMemo<InstanceXform[]>(
    () =>
      tiles
        .filter((t) => t.terrain !== 'lava' && t.terrain !== 'pit')
        .map((t) => ({ ...hexToWorld(t.hex), y: tileTopY(t.terrain, t.hex), color: floorTone(t) })),
    [tiles],
  );
  const lavaCrust = useMemo<InstanceXform[]>(
    () => tiles.filter((t) => t.terrain === 'lava').map((t) => ({ ...hexToWorld(t.hex), y: LAVA_Y - 0.06 })),
    [tiles],
  );
  const lavaSurface = useMemo<InstanceXform[]>(
    () => tiles.filter((t) => t.terrain === 'lava').map((t) => ({ ...hexToWorld(t.hex), y: LAVA_Y - 0.02 })),
    [tiles],
  );
  const pits = useMemo<InstanceXform[]>(
    () => tiles.filter((t) => t.terrain === 'pit').map((t) => ({ ...hexToWorld(t.hex), y: tileTopY('pit', t.hex) })),
    [tiles],
  );
  const pillars = useMemo<InstanceXform[]>(
    () =>
      tiles
        .filter((t) => t.terrain === 'pillar')
        .map((t) => ({ ...hexToWorld(t.hex), y: tileTopY('pillar', t.hex), rotY: hexNoise(t.hex) * Math.PI, scale: 0.92 + hexNoise({ q: t.hex.r, r: t.hex.q }) * 0.14 })),
    [tiles],
  );

  const floorRef = useRef<InstancedMesh>(null);
  const crustRef = useRef<InstancedMesh>(null);
  const lavaRef = useRef<InstancedMesh>(null);
  const pitRef = useRef<InstancedMesh>(null);
  const pitFloorRef = useRef<InstancedMesh>(null);
  const pillarRef = useRef<InstancedMesh>(null);
  useInstances(floorRef, floors);
  useInstances(crustRef, lavaCrust);
  useInstances(lavaRef, lavaSurface);
  useInstances(pitRef, pits);
  useInstances(pitFloorRef, useMemo(() => pits.map((p) => ({ ...p, y: p.y - PIT_DEPTH + 0.01 })), [pits]));
  useInstances(pillarRef, pillars);

  const lava = lavaMaterial();
  useFrame((state) => {
    const u = lava.uniforms.uTime;
    if (u) u.value = state.clock.elapsedTime;
  });

  const baseRadius = plinthRadius(combat.radius);
  const max = tiles.length;

  return (
    <group>
      <mesh geometry={boardBaseGeometry(baseRadius, 0.7)} position={[0, -TILE_DEPTH - 0.1, 0]} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#0d0f19" roughness={0.95} />
      </mesh>

      <instancedMesh ref={floorRef} args={[tileGeometry(), undefined, max]} receiveShadow castShadow raycast={noRaycast}>
        <meshStandardMaterial roughness={0.86} metalness={0.05} />
      </instancedMesh>

      <instancedMesh ref={crustRef} args={[tileGeometry(), undefined, max]} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#2a0d06" roughness={0.9} emissive="#3b0a00" emissiveIntensity={0.6} />
      </instancedMesh>
      <instancedMesh ref={lavaRef} args={[hexFillGeometry(0.86), lava, max]} raycast={noRaycast} />

      <instancedMesh ref={pitRef} args={[pitWellGeometry(PIT_DEPTH), undefined, max]} raycast={noRaycast}>
        <meshStandardMaterial color="#0b0a14" roughness={1} side={DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={pitFloorRef} args={[hexFillGeometry(0.82), undefined, max]} raycast={noRaycast}>
        <meshBasicMaterial color="#05030b" />
      </instancedMesh>

      <instancedMesh ref={pillarRef} args={[pillarGeometry(), undefined, max]} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#5b6478" roughness={0.78} flatShading />
      </instancedMesh>
    </group>
  );
}
