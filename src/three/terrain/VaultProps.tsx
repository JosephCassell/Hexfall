/** Procedural 3D props for interactive Collapsing Vault features (reliquaries, chests, locks, levers). */

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { CombatState, VaultChest, VaultCoin, VaultFeature } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { hexToWorld, tileTopY } from '../../ui/layout';
import { hexPointerHandlers } from '../PickLayer';
import { shared } from '../resources';

const plinthGeo = () =>
  shared('geo:vault:plinth', () => {
    const g = new THREE.CylinderGeometry(0.42, 0.48, 0.14, 6);
    g.translate(0, 0.07, 0);
    return g;
  });

const chestBodyGeo = () =>
  shared('geo:vault:chestBody', () => {
    const g = new THREE.BoxGeometry(0.56, 0.34, 0.4);
    g.translate(0, 0.31, 0);
    return g;
  });

const chestLidGeo = () =>
  shared('geo:vault:chestLid', () => {
    const g = new THREE.CylinderGeometry(0.2, 0.2, 0.56, 8, 1, false, 0, Math.PI);
    g.rotateZ(Math.PI / 2);
    g.translate(0, 0.48, 0);
    return g;
  });

const crystalGeo = () =>
  shared('geo:vault:crystal', () => new THREE.OctahedronGeometry(0.18, 0));

const iceShardGeo = () =>
  shared('geo:vault:iceShard', () => {
    const g = new THREE.ConeGeometry(0.14, 0.48, 5);
    g.translate(0, 0.24, 0);
    return g;
  });

const ringGeo = () =>
  shared('geo:vault:wardRing', () => new THREE.TorusGeometry(0.38, 0.035, 6, 20));

const lockGeo = () =>
  shared('geo:vault:lock', () => {
    const g = new THREE.CylinderGeometry(0.16, 0.22, 0.46, 8);
    g.translate(0, 0.37, 0);
    return g;
  });

const leverArmGeo = () =>
  shared('geo:vault:leverArm', () => {
    const g = new THREE.CylinderGeometry(0.04, 0.05, 0.68, 6);
    g.translate(0, 0.34, 0);
    return g;
  });

const orbGeo = () => shared('geo:vault:orb', () => new THREE.SphereGeometry(0.11, 10, 8));

function stoneMat() {
  return shared('mat:vault:stone', () => new THREE.MeshStandardMaterial({ color: '#3b4254', roughness: 0.85, flatShading: true }));
}

function woodMat() {
  return shared('mat:vault:wood', () => new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.75 }));
}

function brassMat() {
  return shared('mat:vault:brass', () => new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.35, metalness: 0.8 }));
}

function ironMat() {
  return shared('mat:vault:iron', () => new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.75 }));
}

function iceMat() {
  return shared('mat:vault:ice', () =>
    new THREE.MeshStandardMaterial({
      color: '#67e8f9',
      emissive: '#0891b2',
      emissiveIntensity: 0.45,
      roughness: 0.15,
      transparent: true,
      opacity: 0.78,
    }),
  );
}

function glowMat(key: string, color: string, emissive: string) {
  return shared(`mat:vault:${key}`, () =>
    new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.95, roughness: 0.2 }),
  );
}

function VaultProp({ feature }: { feature: VaultFeature }) {
  const w = hexToWorld(feature.pos);
  const y = tileTopY('floor', feature.pos);
  const spinRef = useRef<THREE.Group>(null);
  const handlers = useMemo(() => hexPointerHandlers(() => feature.pos), [feature.pos]);

  useFrame((state) => {
    if (!spinRef.current) return;
    const t = state.clock.elapsedTime;
    spinRef.current.rotation.y = t * 1.1;
    spinRef.current.position.y = Math.sin(t * 2.4) * 0.05;
  });

  return (
    <group position={[w.x, y, w.z]} {...handlers}>
      <mesh geometry={plinthGeo()} material={stoneMat()} castShadow receiveShadow />

      {feature.kind === 'reliquary' && (
        <>
          <mesh geometry={lockGeo()} material={brassMat()} castShadow />
          <group ref={spinRef}>
            <mesh geometry={crystalGeo()} material={glowMat('reliquary', '#4ade80', '#16a34a')} position={[0, 0.78, 0]} />
          </group>
        </>
      )}

      {feature.kind === 'frozenChest' && (
        <>
          <mesh geometry={chestBodyGeo()} material={woodMat()} castShadow />
          <mesh geometry={chestLidGeo()} material={ironMat()} castShadow />
          <mesh geometry={iceShardGeo()} material={iceMat()} position={[-0.18, 0.2, 0.14]} rotation={[0.3, 0, 0.35]} />
          <mesh geometry={iceShardGeo()} material={iceMat()} position={[0.2, 0.2, -0.12]} rotation={[-0.25, 0.4, -0.3]} />
          <mesh geometry={iceShardGeo()} material={iceMat()} position={[0, 0.38, 0]} scale={1.15} />
        </>
      )}

      {feature.kind === 'pushLock' && (
        <>
          <mesh geometry={chestBodyGeo()} material={ironMat()} castShadow />
          <mesh geometry={lockGeo()} material={brassMat()} position={[0, 0.14, 0]} castShadow />
          <mesh geometry={ringGeo()} material={brassMat()} position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.75} />
        </>
      )}

      {feature.kind === 'wardedChest' && (
        <>
          <mesh geometry={chestBodyGeo()} material={woodMat()} castShadow />
          <mesh geometry={chestLidGeo()} material={brassMat()} castShadow />
          <group ref={spinRef}>
            <mesh geometry={ringGeo()} material={glowMat('wardRing', '#c084fc', '#9333ea')} position={[0, 0.48, 0]} rotation={[Math.PI / 3, 0.3, 0]} />
            <mesh geometry={crystalGeo()} material={glowMat('wardCore', '#e879f9', '#a855f7')} position={[0, 0.85, 0]} scale={0.65} />
          </group>
        </>
      )}

      {feature.kind === 'lever' && (
        <>
          <mesh geometry={chestBodyGeo()} material={ironMat()} scale={[0.7, 0.5, 0.7]} castShadow />
          <group position={[0, 0.2, 0]} rotation={[0.45, 0.4, 0]}>
            <mesh geometry={leverArmGeo()} material={brassMat()} castShadow />
            <mesh geometry={orbGeo()} material={glowMat('leverOrb', '#38bdf8', '#0284c7')} position={[0, 0.72, 0]} />
          </group>
        </>
      )}
    </group>
  );
}

const coinGeo = () =>
  shared('geo:vault:coin', () => {
    const g = new THREE.CylinderGeometry(0.11, 0.11, 0.035, 12);
    return g;
  });

function goldMat() {
  return shared('mat:vault:gold', () =>
    new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#a16207', emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.9 }),
  );
}

/** Coins stacked and scattered on a hex: [x, y, z, tiltX, tiltZ]. */
const COIN_LAYOUT: [number, number, number, number, number][] = [
  [0, 0.02, 0, 0, 0],
  [0, 0.055, 0, 0, 0],
  [0, 0.09, 0.01, 0.1, 0],
  [0.2, 0.02, 0.08, 0, 0],
  [0.22, 0.055, 0.06, 0.15, 0.1],
  [-0.18, 0.02, 0.14, 0, 0],
  [-0.12, 0.03, -0.18, 0.35, 0.2],
  [0.1, 0.02, -0.2, 0, 0],
];

/** A pile of gold coins; bobbing glint so it reads as a pickup. */
function CoinPile({ coin }: { coin: VaultCoin }) {
  const w = hexToWorld(coin.pos);
  const y = tileTopY('floor', coin.pos);
  const glint = useRef<THREE.Group>(null);
  const handlers = useMemo(() => hexPointerHandlers(() => coin.pos), [coin.pos]);
  useFrame((state) => {
    if (!glint.current) return;
    const t = state.clock.elapsedTime + coin.pos.q * 0.7;
    glint.current.rotation.y = t * 1.6;
    glint.current.position.y = 0.42 + Math.sin(t * 2.2) * 0.05;
  });
  return (
    <group position={[w.x, y, w.z]} {...handlers}>
      {COIN_LAYOUT.map(([x, cy, z, rx, rz], i) => (
        <mesh key={i} geometry={coinGeo()} material={goldMat()} position={[x, cy, z]} rotation={[rx, 0, rz]} castShadow />
      ))}
      <group ref={glint}>
        <mesh geometry={coinGeo()} material={goldMat()} rotation={[Math.PI / 2, 0, 0]} scale={1.3} />
      </group>
    </group>
  );
}

/** Treasure chest raised by a solved trigger: walk a hero onto it to loot. */
function LootChest({ chest }: { chest: VaultChest }) {
  const w = hexToWorld(chest.pos);
  const y = tileTopY('floor', chest.pos);
  const gem = useRef<THREE.Group>(null);
  const handlers = useMemo(() => hexPointerHandlers(() => chest.pos), [chest.pos]);
  useFrame((state) => {
    if (!gem.current) return;
    const t = state.clock.elapsedTime;
    gem.current.rotation.y = t * 1.3;
    gem.current.position.y = 0.95 + Math.sin(t * 2.6) * 0.06;
  });
  return (
    <group position={[w.x, y, w.z]} {...handlers}>
      <mesh geometry={chestBodyGeo()} material={woodMat()} castShadow receiveShadow />
      <mesh geometry={chestLidGeo()} material={goldMat()} castShadow />
      <mesh geometry={lockGeo()} material={brassMat()} position={[0, -0.05, 0.13]} scale={[0.5, 0.35, 0.3]} />
      <group ref={gem}>
        <mesh geometry={crystalGeo()} material={glowMat('chestGem', '#fde68a', '#f59e0b')} scale={0.8} />
      </group>
    </group>
  );
}

export function VaultProps({ combat }: { combat: CombatState }) {
  const ghostFeatures = useGame((s) => s.ghostFeatures);
  const ghostLoot = useGame((s) => s.ghostLoot);
  const hiddenLoot = useGame((s) => s.hiddenLoot);
  const features = useMemo(() => {
    const active = combat.vault?.features.filter((f) => f.state === 'active') ?? [];
    const seen = new Set(active.map((f) => f.id));
    return [...active, ...ghostFeatures.filter((g) => !seen.has(g.id))];
  }, [combat.vault, ghostFeatures]);
  const { chests, coins } = useMemo(() => {
    const v = combat.vault;
    const shown = (id: string) => !hiddenLoot.includes(id);
    const ghostChests = ghostLoot.filter((l): l is VaultChest => 'item' in l);
    const ghostCoins = ghostLoot.filter((l): l is VaultCoin => !('item' in l));
    return {
      chests: [...(v?.chests ?? []).filter((c) => shown(c.id)), ...ghostChests],
      coins: [...(v?.coins ?? []).filter((c) => shown(c.id)), ...ghostCoins],
    };
  }, [combat.vault, ghostLoot, hiddenLoot]);

  if (features.length === 0 && chests.length === 0 && coins.length === 0) return null;
  return (
    <group>
      {features.map((f) => (
        <VaultProp key={f.id} feature={f} />
      ))}
      {chests.map((c) => (
        <LootChest key={c.id} chest={c} />
      ))}
      {coins.map((c) => (
        <CoinPile key={c.id} coin={c} />
      ))}
    </group>
  );
}
