/** Props standing on tiles: rubble heaps, iron spikes and oil barrels. All instanced; positions from hexNoise. */

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Group, InstancedMesh } from 'three';
import { hexKey, keyToHex, type Hex } from '../../engine/hex';
import { inBoard, tileAt } from '../../engine/state';
import type { CombatState } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { EDGE_WALL_HEIGHT, edgeWallBaseY, hexNoise, hexToWorld, tileTopY } from '../../ui/layout';
import { clamp01, easeOutCubic, moveSeconds } from '../units/motion';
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
export const barrelGeometry = () =>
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
const conduitRingGeometry = () =>
  shared('geo:leyring', () => {
    const g = new THREE.TorusGeometry(0.56, 0.032, 6, 6);
    g.rotateX(Math.PI / 2);
    return g;
  });
const conduitInnerGeometry = () =>
  shared('geo:leyinner', () => {
    const g = new THREE.TorusGeometry(0.32, 0.022, 6, 18);
    g.rotateX(Math.PI / 2);
    return g;
  });
const conduitGemGeometry = () =>
  shared('geo:leygem', () => {
    const g = new THREE.OctahedronGeometry(0.11, 0);
    g.scale(1, 0.45, 1);
    return g;
  });
const pylonBaseGeometry = () =>
  shared('geo:pylonbase', () => {
    const profile: [number, number][] = [
      [0, 0],
      [0.36, 0],
      [0.32, 0.14],
      [0.2, 0.22],
      [0.15, 0.92],
      [0.22, 1.02],
      [0.06, 1.18],
      [0, 1.18],
    ];
    const g = new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      6,
    );
    g.computeVertexNormals();
    return g;
  });
const pylonCoilGeometry = () =>
  shared('geo:pyloncoil', () => {
    const g = new THREE.TorusGeometry(0.24, 0.025, 6, 16);
    g.rotateX(Math.PI / 2);
    return g;
  });
const pylonCoreGeometry = () => shared('geo:pyloncore', () => new THREE.OctahedronGeometry(0.15, 0));
const brazierStandGeometry = () =>
  shared('geo:brazierStand', () => {
    const profile: [number, number][] = [
      [0, 0],
      [0.27, 0],
      [0.29, 0.06],
      [0.13, 0.12],
      [0.09, 0.72],
      [0.16, 0.8],
      [0.34, 0.88],
      [0.37, 1.02],
      [0.29, 1.0],
      [0.12, 0.88],
      [0, 0.88],
    ];
    const g = new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      10,
    );
    g.computeVertexNormals();
    return g;
  });
const brazierCoalsGeometry = () =>
  shared('geo:brazierCoals', () => {
    const g = new THREE.CylinderGeometry(0.28, 0.2, 0.08, 10);
    g.translate(0, 0.94, 0);
    return g;
  });
const brazierFlameGeometry = () =>
  shared('geo:brazierFlame', () => {
    const g = new THREE.ConeGeometry(0.18, 0.44, 8);
    g.translate(0, 1.18, 0);
    return g;
  });

/**
 * Kept shallower than the plinth top (y = -TILE_DEPTH - 0.1 = -0.6): a chasm floor at the same height as the plinth
 * z-fights with it and flickers as the camera moves.
 */
const CHASM_DEPTH = 0.56;
/** A squat hex block of masonry; the ring of them reads as a wall. Base at y = 0, pointy-top like the tiles. */
export const wallGeometry = () =>
  shared('geo:edgewall', () => {
    const g = new THREE.CylinderGeometry(0.9, 0.97, EDGE_WALL_HEIGHT, 6);
    g.translate(0, EDGE_WALL_HEIGHT / 2, 0);
    return g;
  });

/** Deterministic jitter in [-0.5, 0.5) for prop `i` on hex `h`. */
const jitter = (h: Hex, i: number, salt: number) => hexNoise({ q: h.q * 7 + i * 13 + salt, r: h.r * 5 - i * 3 + salt }) - 0.5;

/** Single oil barrel sliding between hexes during push/pull playback. */
function MovingBarrel({
  barrel,
  combat,
}: {
  barrel: { id: string; from: Hex; pos: Hex; rotY: number; tick: number };
  combat: CombatState;
}) {
  const gRef = useRef<Group>(null);
  const posRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const animRef = useRef<{
    fromX: number;
    fromY: number;
    fromZ: number;
    toX: number;
    toY: number;
    toZ: number;
    start: number;
    duration: number;
    falling: boolean;
  } | null>(null);

  useEffect(() => {
    const startW = hexToWorld(barrel.from);
    const startY = tileTopY('barrel', barrel.from);
    const cur = posRef.current ?? { x: startW.x, y: startY, z: startW.z };
    const destW = hexToWorld(barrel.pos);
    const destTile = tileAt(combat, barrel.pos);
    const falling = !inBoard(combat, barrel.pos) || destTile?.terrain === 'pit';
    const destY = falling ? -0.4 : tileTopY(destTile?.terrain ?? 'floor', barrel.pos);
    animRef.current = {
      fromX: cur.x,
      fromY: cur.y,
      fromZ: cur.z,
      toX: destW.x,
      toY: destY,
      toZ: destW.z,
      start: performance.now() / 1000,
      duration: moveSeconds('push', 1, useGame.getState().speed),
      falling,
    };
  }, [barrel.tick, barrel.pos, barrel.from, combat]);

  useFrame(() => {
    const g = gRef.current;
    const anim = animRef.current;
    if (!g || !anim) return;
    const t = clamp01((performance.now() / 1000 - anim.start) / Math.max(0.001, anim.duration));
    const e = easeOutCubic(t);
    const x = anim.fromX + (anim.toX - anim.fromX) * e;
    const z = anim.fromZ + (anim.toZ - anim.fromZ) * e;
    const y = anim.falling
      ? anim.fromY + (anim.toY - anim.fromY) * (t * t)
      : anim.fromY + (anim.toY - anim.fromY) * e;
    posRef.current = { x, y, z };
    g.position.set(x, y, z);
    g.rotation.set(anim.falling ? t * 0.7 : 0, barrel.rotY, 0);
  });

  const initW = hexToWorld(barrel.from);
  const initY = tileTopY('barrel', barrel.from);
  return (
    <group ref={gRef} position={[initW.x, initY, initW.z]} rotation={[0, barrel.rotY, 0]}>
      <mesh geometry={barrelGeometry()} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#7a3d1c" roughness={0.75} />
      </mesh>
      <mesh geometry={hoopGeometry()} position={[0, 0.14, 0]} castShadow raycast={noRaycast}>
        <meshStandardMaterial color="#2c2f36" roughness={0.4} metalness={0.8} />
      </mesh>
      <mesh geometry={hoopGeometry()} position={[0, 0.52, 0]} castShadow raycast={noRaycast}>
        <meshStandardMaterial color="#2c2f36" roughness={0.4} metalness={0.8} />
      </mesh>
      <mesh geometry={capGeometry()} position={[0, 0.665, 0]} raycast={noRaycast}>
        <meshStandardMaterial color="#1a1208" emissive="#7c2d12" emissiveIntensity={0.5} roughness={0.3} />
      </mesh>
    </group>
  );
}

export function TerrainProps({ combat }: { combat: CombatState }) {
  const ghostBarrels = useGame((s) => s.ghostBarrels);
  const hiddenBarrels = useGame((s) => s.hiddenBarrels);
  const movingBarrels = useGame((s) => s.movingBarrels);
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
    const hiddenSet = new Set(hiddenBarrels);
    const keys = new Set([
      ...tiles.filter((t) => t.terrain === 'barrel' && !hiddenSet.has(hexKey(t.hex))).map((t) => hexKey(t.hex)),
      ...ghostBarrels,
    ]);
    return [...keys].map((k) => {
      const h = keyToHex(k);
      return { ...hexToWorld(h), y: tileTopY('barrel', h), rotY: hexNoise(h) * Math.PI * 2 };
    });
  }, [tiles, ghostBarrels, hiddenBarrels]);
  const hoops = useMemo<InstanceXform[]>(() => barrels.flatMap((b) => [{ ...b, y: b.y + 0.14 }, { ...b, y: b.y + 0.52 }]), [barrels]);
  const caps = useMemo<InstanceXform[]>(() => barrels.map((b) => ({ ...b, y: b.y + 0.665 })), [barrels]);

  const leyConduits = useMemo<InstanceXform[]>(
    () =>
      tiles
        .filter((t) => t.terrain === 'ley_conduit')
        .map((t) => ({ ...hexToWorld(t.hex), y: tileTopY('ley_conduit', t.hex) + 0.022 })),
    [tiles],
  );
  const leyGems = useMemo<InstanceXform[]>(() => leyConduits.map((c) => ({ ...c, y: c.y + 0.03 })), [leyConduits]);

  const stormPylons = useMemo<InstanceXform[]>(
    () =>
      tiles
        .filter((t) => t.terrain === 'storm_pylon')
        .map((t) => ({ ...hexToWorld(t.hex), y: tileTopY('storm_pylon', t.hex) })),
    [tiles],
  );
  const pylonCoils = useMemo<InstanceXform[]>(
    () => stormPylons.flatMap((p) => [{ ...p, y: p.y + 0.44 }, { ...p, y: p.y + 0.78 }]),
    [stormPylons],
  );
  const pylonCores = useMemo<InstanceXform[]>(() => stormPylons.map((p) => ({ ...p, y: p.y + 1.32 })), [stormPylons]);

  const braziers = useMemo<InstanceXform[]>(
    () =>
      tiles
        .filter((t) => t.terrain === 'brazier')
        .map((t) => ({ ...hexToWorld(t.hex), y: tileTopY('brazier', t.hex), rotY: hexNoise(t.hex) * Math.PI * 2 })),
    [tiles],
  );

  // The ring just outside the board: masonry walls, or open chasm you can be shoved into.
  const edgeHexes = useMemo(() => Object.entries(combat.edges ?? {}).map(([k, kind]) => ({ h: keyToHex(k), kind })), [combat.edges]);
  const walls = useMemo<InstanceXform[]>(
    () =>
      edgeHexes
        .filter((e) => e.kind === 'wall')
        .map((e) => ({ ...hexToWorld(e.h), y: edgeWallBaseY(e.h), color: hexNoise({ q: e.h.r, r: e.h.q }) < 0.5 ? '#3d4357' : '#454b60' })),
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
  const leyOuterRef = useRef<InstancedMesh>(null);
  const leyInnerRef = useRef<InstancedMesh>(null);
  const leyGemRef = useRef<InstancedMesh>(null);
  const pylonBaseRef = useRef<InstancedMesh>(null);
  const pylonCoilRef = useRef<InstancedMesh>(null);
  const pylonCoreRef = useRef<InstancedMesh>(null);
  const brazierStandRef = useRef<InstancedMesh>(null);
  const brazierCoalsRef = useRef<InstancedMesh>(null);
  const brazierFlameRef = useRef<InstancedMesh>(null);
  useInstances(rockRef, rocks);
  useInstances(spikeRef, spikes);
  useInstances(plateRef, spikePlates);
  useInstances(barrelRef, barrels);
  useInstances(hoopRef, hoops);
  useInstances(capRef, caps);
  useInstances(leyOuterRef, leyConduits);
  useInstances(leyInnerRef, leyConduits);
  useInstances(leyGemRef, leyGems);
  useInstances(pylonBaseRef, stormPylons);
  useInstances(pylonCoilRef, pylonCoils);
  useInstances(pylonCoreRef, pylonCores);
  useInstances(brazierStandRef, braziers);
  useInstances(brazierCoalsRef, braziers);
  useInstances(brazierFlameRef, braziers);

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
      <instancedMesh ref={leyOuterRef} args={[conduitRingGeometry(), undefined, max]} raycast={noRaycast}>
        <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.8} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={leyInnerRef} args={[conduitInnerGeometry(), undefined, max]} raycast={noRaycast}>
        <meshStandardMaterial color="#c084fc" emissive="#a855f7" emissiveIntensity={2.0} roughness={0.25} />
      </instancedMesh>
      <instancedMesh ref={leyGemRef} args={[conduitGemGeometry(), undefined, max]} raycast={noRaycast}>
        <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={2.4} roughness={0.2} />
      </instancedMesh>
      <instancedMesh ref={pylonBaseRef} args={[pylonBaseGeometry(), undefined, max]} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.7} flatShading />
      </instancedMesh>
      <instancedMesh ref={pylonCoilRef} args={[pylonCoilGeometry(), undefined, max * 2]} castShadow raycast={noRaycast}>
        <meshStandardMaterial color="#d97706" emissive="#93c5fd" emissiveIntensity={0.6} roughness={0.3} metalness={0.85} />
      </instancedMesh>
      <instancedMesh ref={pylonCoreRef} args={[pylonCoreGeometry(), undefined, max]} raycast={noRaycast}>
        <meshStandardMaterial color="#bfdbfe" emissive="#60a5fa" emissiveIntensity={2.8} roughness={0.2} />
      </instancedMesh>
      <instancedMesh ref={brazierStandRef} args={[brazierStandGeometry(), undefined, max]} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#2b2a33" roughness={0.45} metalness={0.7} />
      </instancedMesh>
      <instancedMesh ref={brazierCoalsRef} args={[brazierCoalsGeometry(), undefined, max]} raycast={noRaycast}>
        <meshStandardMaterial color="#3b1206" emissive="#f97316" emissiveIntensity={2.1} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={brazierFlameRef} args={[brazierFlameGeometry(), undefined, max]} raycast={noRaycast}>
        <meshBasicMaterial color="#fb923c" transparent opacity={0.82} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </instancedMesh>
      {movingBarrels.map((mb) => (
        <MovingBarrel key={mb.id} barrel={mb} combat={combat} />
      ))}
    </group>
  );
}
