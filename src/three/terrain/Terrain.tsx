/** Hex flooring, obstacles, hazards and the masonry frame around the board. */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { MeshStandardMaterial } from 'three';
import { boardFrameSize, keyToHex } from '../../engine/hex';
import type { CombatState } from '../../engine/types';
import { edgeWallBaseY, hexNoise, hexToWorld, LAVA_Y, tileTopY, TILE } from '../../ui/layout';
import { emit } from '../fx/particleSystem';
import type { InstanceXform } from '../instancing';
import { noRaycast, shared } from '../resources';
import { hexFillGeometry } from './geometry';
import { Instances } from './Instances';
import { lavaMaterial } from './lavaMaterial';
import { boardBaseGeometry, pillarGeometry, PLINTH_Y, tileGeometry, wallGeometry, wellGeometry } from './masonry';
import { STEP } from './model';
import { stoneMaterial } from './stone';

/** Margin of stone plinth around the tiles: covers the wall/chasm ring with room beyond it for braziers and rubble. */
const PLINTH_PADDING = 2.6;

/** Circumradius of the flat-top stone plinth the board sits on. */
export function plinthRadius(boardRadius: number): number {
  return boardFrameSize(boardRadius, TILE, PLINTH_PADDING);
}

const FLOOR_TONES = ['#d2dae9', '#b9c3d6', '#bdc8da', '#cbd0db', '#c4cadd'];

export function Terrain({ combat, embers = false }: { combat: CombatState; embers?: boolean }) {
  const { floors, pillars, walls, pits, pools, surfaces } = useMemo(() => {
    const floors: InstanceXform[] = [], pillars: InstanceXform[] = [], walls: InstanceXform[] = [];
    const pits: InstanceXform[] = [], pools: InstanceXform[] = [];
    for (const { hex, terrain } of Object.values(combat.tiles)) {
      const at = { ...hexToWorld(hex), y: tileTopY(terrain, hex) };
      const variation = hexNoise({ q: hex.q + 11, r: hex.r - 5 });
      const rotY = Math.floor(variation * 6) * STEP;
      if (terrain === 'lava') pools.push({ ...at, y: 0, rotY });
      else if (terrain === 'pit') pits.push({ ...at, rotY });
      else {
        floors.push({ ...at, color: FLOOR_TONES[Math.floor(variation * FLOOR_TONES.length)] });
        if (terrain === 'pillar') pillars.push(at);
      }
    }
    for (const [key, kind] of Object.entries(combat.edges ?? {})) {
      const hex = keyToHex(key);
      const at = { ...hexToWorld(hex), rotY: Math.floor(hexNoise(hex) * 6) * STEP };
      if (kind === 'wall') walls.push({ ...at, y: edgeWallBaseY(hex) });
      else pits.push({ ...at, y: 0 });
    }
    const surfaces = pools.map(p => ({ ...p, y: LAVA_Y - 0.007 }));
    return { floors, pillars, walls, pits, pools, surfaces };
  }, [combat.tiles, combat.edges]);

  const lava = lavaMaterial();
  const lastSpark = useRef(0);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    lava.uniforms.uTime.value = t;
    if (!embers || !pools.length || t - lastSpark.current < Math.max(0.08, 0.42 / pools.length)) return;
    lastSpark.current = t;
    const p = pools[Math.floor(Math.random() * pools.length)];
    emit({ at: [p.x, LAVA_Y, p.z], count: 1, color: ['#ff822e', '#ffe483'], radius: 0.66,
      dir: [0, 1, 0], spread: 0.35, speed: [0.35, 0.95], life: [0.5, 1.15], size: [0.075, 0.01] });
  });

  const stone = stoneMaterial();
  const basalt = shared('mat:basalt', () => new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  return (
    <group>
      <mesh geometry={boardBaseGeometry(plinthRadius(combat.radius))} position={[0, PLINTH_Y, 0]}
        material={stone} receiveShadow raycast={noRaycast} />
      <Instances geometry={tileGeometry()} material={stone} items={floors} />
      <Instances geometry={pillarGeometry()} material={stone} items={pillars} />
      <Instances geometry={wallGeometry()} material={stone} items={walls} />
      <Instances geometry={wellGeometry(false)} material={basalt} items={pits} shadows={false} />
      <Instances geometry={wellGeometry(true)} material={basalt} items={pools} shadows={false} />
      <Instances geometry={hexFillGeometry(0.958)} material={lava} items={surfaces} shadows={false} />
    </group>
  );
}
