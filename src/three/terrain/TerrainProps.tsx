/** Props standing on tiles: rubble heaps, iron spikes and oil barrels. All instanced; positions from hexNoise. */

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { InstancedMesh } from 'three';
import { hexKey, keyToHex, type Hex } from '../../engine/hex';
import type { CombatState } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { hexNoise, hexToWorld, tileTopY } from '../../ui/layout';
import { useInstances, type InstanceXform } from '../instancing';
import { noRaycast, shared } from '../resources';
import { hexFillGeometry, pitWellGeometry } from './geometry';

const ROCKS_PER_TILE = 6;
const SPIKES_PER_TILE = 7;

const rockGeometry = () => shared('geo:rock', () => new THREE.DodecahedronGeometry(0.15, 0));
const spikeGeometry = () =>
  shared('geo:spike', () => {
    const g = new THREE.ConeGeometry(0.055, 0.32, 5);
    g.translate(0, 0.16, 0);
    return g;
  });
const barrelGeometry = () =>
  shared('geo:barrel', () => {
    const profile: [number, number][] = [
      [0, 0],
      [0.27, 0],
      [0.31, 0.12],
      [0.33, 0.33],
      [0.31, 0.54],
      [0.27, 0.66],
      [0, 0.66],
    ];
    const g = new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      12,
    );
    g.computeVertexNormals();
    return g;
  });
const hoopGeometry = () =>
  shared('geo:hoop', () => {
    const g = new THREE.TorusGeometry(0.325, 0.022, 5, 16);
    g.rotateX(Math.PI / 2);
    return g;
  });
const capGeometry = () =>
  shared('geo:barrelcap', () => {
    const g = new THREE.CircleGeometry(0.2, 10);
    g.rotateX(-Math.PI / 2);
    return g;
  });

const WALL_HEIGHT = 0.75;
/**
 * Kept shallower than the plinth top (y = -TILE_DEPTH - 0.1 = -0.6): a chasm floor at the same height as the plinth
 * z-fights with it and flickers as the camera moves.
 */
const CHASM_DEPTH = 0.56;
/** A squat hex block of masonry; the ring of them reads as a wall. Base at y = 0, pointy-top like the tiles. */
const wallGeometry = () =>
  shared('geo:edgewall', () => {
    const g = new THREE.CylinderGeometry(0.9, 0.97, WALL_HEIGHT, 6);
    g.translate(0, WALL_HEIGHT / 2, 0);
    return g;
  });

/** Deterministic jitter in [-0.5, 0.5) for prop `i` on hex `h`. */
const jitter = (h: Hex, i: number, salt: number) => hexNoise({ q: h.q * 7 + i * 13 + salt, r: h.r * 5 - i * 3 + salt }) - 0.5;

export function TerrainProps({ combat }: { combat: CombatState }) {
  const ghostBarrels = useGame((s) => s.ghostBarrels);
  const tiles = useMemo(() => Object.values(combat.tiles), [combat.tiles]);
  const max = tiles.length;

  const rocks = useMemo<InstanceXform[]>(() => {
    const out: InstanceXform[] = [];
    for (const t of tiles) {
      if (t.terrain !== 'rubble') continue;
      const c = hexToWorld(t.hex);
      const y = tileTopY('rubble', t.hex);
      for (let i = 0; i < ROCKS_PER_TILE; i++) {
        const a = (i / ROCKS_PER_TILE) * Math.PI * 2 + jitter(t.hex, i, 1);
        const d = i === 0 ? 0 : 0.42 + jitter(t.hex, i, 2) * 0.2;
        const scale = 0.7 + (jitter(t.hex, i, 3) + 0.5) * 0.8;
        out.push({ x: c.x + Math.cos(a) * d, y: y + 0.05 * scale, z: c.z + Math.sin(a) * d, rotY: a * 3, scale, color: i % 2 ? '#4b5163' : '#5f6577' });
      }
    }
    return out;
  }, [tiles]);

  const spikes = useMemo<InstanceXform[]>(() => {
    const out: InstanceXform[] = [];
    for (const t of tiles) {
      if (t.terrain !== 'spikes') continue;
      const c = hexToWorld(t.hex);
      const y = tileTopY('spikes', t.hex);
      for (let i = 0; i < SPIKES_PER_TILE; i++) {
        const a = (i / (SPIKES_PER_TILE - 1)) * Math.PI * 2;
        const d = i === SPIKES_PER_TILE - 1 ? 0 : 0.42;
        out.push({ x: c.x + Math.cos(a) * d, y, z: c.z + Math.sin(a) * d, rotY: a, scale: 0.85 + (jitter(t.hex, i, 4) + 0.5) * 0.35 });
      }
    }
    return out;
  }, [tiles]);
  const spikePlates = useMemo<InstanceXform[]>(
    () => tiles.filter((t) => t.terrain === 'spikes').map((t) => ({ ...hexToWorld(t.hex), y: tileTopY('spikes', t.hex) + 0.006 })),
    [tiles],
  );

  const barrels = useMemo<InstanceXform[]>(() => {
    const keys = new Set([...tiles.filter((t) => t.terrain === 'barrel').map((t) => hexKey(t.hex)), ...ghostBarrels]);
    return [...keys].map((k) => {
      const h = keyToHex(k);
      return { ...hexToWorld(h), y: tileTopY('barrel', h), rotY: hexNoise(h) * Math.PI * 2 };
    });
  }, [tiles, ghostBarrels]);
  const hoops = useMemo<InstanceXform[]>(() => barrels.flatMap((b) => [{ ...b, y: b.y + 0.14 }, { ...b, y: b.y + 0.52 }]), [barrels]);
  const caps = useMemo<InstanceXform[]>(() => barrels.map((b) => ({ ...b, y: b.y + 0.665 })), [barrels]);

  // The ring just outside the board: masonry walls, or open chasm you can be shoved into.
  const edgeHexes = useMemo(() => Object.entries(combat.edges ?? {}).map(([k, kind]) => ({ h: keyToHex(k), kind })), [combat.edges]);
  const walls = useMemo<InstanceXform[]>(
    () =>
      edgeHexes
        .filter((e) => e.kind === 'wall')
        .map((e) => ({ ...hexToWorld(e.h), y: -0.05 - hexNoise(e.h) * 0.12, color: hexNoise({ q: e.h.r, r: e.h.q }) < 0.5 ? '#3d4357' : '#454b60' })),
    [edgeHexes],
  );
  const chasms = useMemo<InstanceXform[]>(() => edgeHexes.filter((e) => e.kind === 'chasm').map((e) => ({ ...hexToWorld(e.h), y: 0 })), [edgeHexes]);
  const chasmFloors = useMemo<InstanceXform[]>(() => chasms.map((c) => ({ ...c, y: -CHASM_DEPTH + 0.02 })), [chasms]);
  const edgeMax = Math.max(1, edgeHexes.length);

  const wallRef = useRef<InstancedMesh>(null);
  const chasmRef = useRef<InstancedMesh>(null);
  const chasmFloorRef = useRef<InstancedMesh>(null);
  useInstances(wallRef, walls);
  useInstances(chasmRef, chasms);
  useInstances(chasmFloorRef, chasmFloors);

  const rockRef = useRef<InstancedMesh>(null);
  const spikeRef = useRef<InstancedMesh>(null);
  const plateRef = useRef<InstancedMesh>(null);
  const barrelRef = useRef<InstancedMesh>(null);
  const hoopRef = useRef<InstancedMesh>(null);
  const capRef = useRef<InstancedMesh>(null);
  useInstances(rockRef, rocks);
  useInstances(spikeRef, spikes);
  useInstances(plateRef, spikePlates);
  useInstances(barrelRef, barrels);
  useInstances(hoopRef, hoops);
  useInstances(capRef, caps);

  return (
    <group>
      <instancedMesh ref={wallRef} args={[wallGeometry(), undefined, edgeMax]} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial roughness={0.9} flatShading />
      </instancedMesh>
      <instancedMesh ref={chasmRef} args={[pitWellGeometry(CHASM_DEPTH), undefined, edgeMax]} raycast={noRaycast}>
        <meshStandardMaterial color="#0b0a14" roughness={1} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={chasmFloorRef} args={[hexFillGeometry(0.98), undefined, edgeMax]} raycast={noRaycast}>
        <meshBasicMaterial color="#020106" />
      </instancedMesh>
      <instancedMesh ref={rockRef} args={[rockGeometry(), undefined, max * ROCKS_PER_TILE]} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial roughness={0.95} flatShading />
      </instancedMesh>
      <instancedMesh ref={plateRef} args={[hexFillGeometry(0.72), undefined, max]} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#1f2229" roughness={0.6} metalness={0.5} />
      </instancedMesh>
      <instancedMesh ref={spikeRef} args={[spikeGeometry(), undefined, max * SPIKES_PER_TILE]} castShadow raycast={noRaycast}>
        <meshStandardMaterial color="#9aa3b2" roughness={0.35} metalness={0.8} flatShading />
      </instancedMesh>
      <instancedMesh ref={barrelRef} args={[barrelGeometry(), undefined, max]} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#7a3d1c" roughness={0.75} />
      </instancedMesh>
      <instancedMesh ref={hoopRef} args={[hoopGeometry(), undefined, max * 2]} castShadow raycast={noRaycast}>
        <meshStandardMaterial color="#2c2f36" roughness={0.4} metalness={0.8} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[capGeometry(), undefined, max]} raycast={noRaycast}>
        <meshStandardMaterial color="#1a1208" emissive="#7c2d12" emissiveIntensity={0.5} roughness={0.3} />
      </instancedMesh>
    </group>
  );
}
