/** Tile props, including barrel playback. Static copies of each model share one instanced draw. */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Group } from 'three';
import { hexKey, keyToHex, type Hex } from '../../engine/hex';
import { inBoard, tileAt } from '../../engine/state';
import type { CombatState, Terrain } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { hexNoise, hexToWorld, tileTopY } from '../../ui/layout';
import { clamp01, easeOutCubic, moveSeconds } from '../units/motion';
import type { InstanceXform } from '../instancing';
import { noRaycast, shared } from '../resources';
import { Instances } from './Instances';
import { STEP } from './model';
import {
  barrelGeometry, brazierGeometry, conduitGeometry, flameGeometry, paintedMetal,
  pylonGeometry, rubbleGeometry, spikesGeometry,
} from './props';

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
      <mesh geometry={barrelGeometry()} material={paintedMetal()} castShadow receiveShadow raycast={noRaycast} />
    </group>
  );
}

function glow(color: string, intensity: number) {
  return shared(`mat:glow:${color}:${intensity}`, () =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.27 }));
}

function ring(radius: number, thickness: number, segments: number) {
  return shared(`geo:ring-prop:${radius}:${thickness}:${segments}`, () =>
    new THREE.TorusGeometry(radius, thickness, 5, segments).rotateX(Math.PI / 2).rotateY(Math.PI / 6));
}

// Soft contact darkening under objects even on the shadowless Low preset.
function contactGeometry() {
  return shared('geo:terrain-contact', () => {
    const g = new THREE.CircleGeometry(0.78, 18).rotateX(-Math.PI / 2);
    const colors = new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 4), 4);
    colors.setW(0, 0.96);
    g.setAttribute('color', colors);
    return g;
  });
}

export function TerrainProps({ combat }: { combat: CombatState }) {
  const ghostBarrels = useGame((s) => s.ghostBarrels);
  const hiddenBarrels = useGame((s) => s.hiddenBarrels);
  const movingBarrels = useGame((s) => s.movingBarrels);
  const tiles = useMemo(() => Object.values(combat.tiles), [combat.tiles]);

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

  const props = useMemo(() => {
    const at = (kind: Terrain): InstanceXform[] => tiles.filter(t => t.terrain === kind)
      .map(({ hex }) => ({ ...hexToWorld(hex), y: tileTopY(kind, hex), rotY: Math.floor(hexNoise(hex) * 6) * STEP }));
    const lift = (items: InstanceXform[], dy: number) => items.map(p => ({ ...p, y: p.y + dy }));
    const conduits = at('ley_conduit'), pylons = at('storm_pylon'), braziers = at('brazier');
    return {
      rubble: at('rubble'), spikes: at('spikes'), conduits, pylons, braziers,
      rings: lift(conduits, 0.039), gems: lift(conduits, 0.088),
      coils: [0.38, 0.58, 0.78].flatMap(y => lift(pylons, y)), cores: lift(pylons, 1.36),
      flames: lift(braziers, 0.949),
    };
  }, [tiles]);

  const contacts = useMemo(() =>
    [...barrels, ...props.rubble, ...props.pylons, ...props.braziers].map(p => ({ ...p, y: p.y + 0.004 })),
    [barrels, props]);
  const shadow = shared('mat:terrain-contact', () =>
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false }));

  const fire = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!fire.current || !props.flames.length) return;
    const t = clock.elapsedTime;
    const flicker = 0.09 * Math.sin(t * 8) + 0.065 * Math.sin(t * 17);
    fire.current.scale.y = 1 + flicker;
    fire.current.position.y = -flicker;
  });

  const metal = paintedMetal();
  const rock = shared('mat:rubble', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
  const gem = shared('geo:leygem', () => new THREE.OctahedronGeometry(0.165).scale(1, 0.47, 1));
  const core = shared('geo:pyloncore', () => new THREE.OctahedronGeometry(0.185).scale(1, 1.55, 1));
  const coals = shared('geo:coals', () => new THREE.CylinderGeometry(0.337, 0.295, 0.05, 10));
  const flame = shared('mat:flame', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

  return (
    <group>
      <Instances geometry={contactGeometry()} material={shadow} items={contacts} shadows={false} />
      <Instances geometry={rubbleGeometry()} material={rock} items={props.rubble} />
      <Instances geometry={spikesGeometry()} material={metal} items={props.spikes} />
      <Instances geometry={barrelGeometry()} material={metal} items={barrels} />
      <Instances geometry={conduitGeometry()} material={metal} items={props.conduits} />
      <Instances geometry={ring(0.572, 0.024, 6)} material={glow('#2bc4ff', 1.45)} items={props.rings} shadows={false} />
      <Instances geometry={ring(0.315, 0.021, 18)} material={glow('#b259fc', 1.6)} items={props.rings} shadows={false} />
      <Instances geometry={gem} material={glow('#99eaff', 2.1)} items={props.gems} shadows={false} />
      <Instances geometry={pylonGeometry()} material={metal} items={props.pylons} />
      <Instances geometry={ring(0.254, 0.027, 14)} material={glow('#4ea0ee', 0.86)} items={props.coils} shadows={false} />
      <Instances geometry={core} material={glow('#77c5ff', 2.6)} items={props.cores} shadows={false} />
      <Instances geometry={brazierGeometry()} material={metal} items={props.braziers} />
      <Instances geometry={coals} material={glow('#ff7016', 1.5)} items={props.flames} shadows={false} />
      <group ref={fire}>
        <Instances geometry={flameGeometry()} material={flame} items={props.flames} shadows={false} />
      </group>
      {movingBarrels.map((mb) => (
        <MovingBarrel key={mb.id} barrel={mb} combat={combat} />
      ))}
    </group>
  );
}
