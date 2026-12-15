/**
 * Flat highlight decals on tile tops: deploy zone, move range, targets, blocked line of sight,
 * AoE preview, threat zone and hover. Colours: cyan = reachable, amber = valid target, slate = no line of sight,
 * red = ability area / threat, green = support area, violet = deploy zone, orange = a boss wind-up landing next turn.
 */

import { Line } from '@react-three/drei';
import { createContext, useContext, useMemo, useRef } from 'react';
import type { InstancedMesh } from 'three';
import { hexKey, keyToHex, type Hex } from '../../engine/hex';
import type { CombatState } from '../../engine/types';
import type { BoardOverlays } from '../../components/board/useBoardOverlays';
import { useGame } from '../../store/gameStore';
import { TUTORIAL_STEPS } from '../../tutorial/script';
import { hexToWorld } from '../../ui/layout';
import { useHeightOf } from '../heights';
import { useInstances } from '../instancing';
import { noRaycast } from '../resources';
import { hexDashedRingGeometry, hexFillGeometry, hexRingGeometry } from '../terrain/geometry';
import { PILLAR_HEIGHT } from '../terrain/masonry';

const CAPACITY = 128;

interface DecalStyle {
  color: string;
  fill: number;
  ring: number;
  dashed?: boolean;
  /** Inset decals (radius 0.8) leave room for a full-size one on the same hex. */
  small?: boolean;
}

/**
 * Post-processing (High quality) blends translucent overlays in linear light, which makes them read much
 * stronger than on Low/Medium; this scales them back so every quality level shows the same colours.
 */
const DecalOpacity = createContext(1);

function HexDecals({ hexes, style, heightOf, layer }: { hexes: Hex[]; style: DecalStyle; heightOf: (h: Hex) => number; layer: number }) {
  const k = useContext(DecalOpacity);
  const fillRef = useRef<InstancedMesh>(null);
  const ringRef = useRef<InstancedMesh>(null);
  const items = useMemo(
    () => hexes.slice(0, CAPACITY).map((h) => ({ ...hexToWorld(h), y: heightOf(h) + 0.012 + layer * 0.004 })),
    [hexes, heightOf, layer],
  );
  useInstances(fillRef, items);
  useInstances(ringRef, items);
  const radius = style.small ? 0.8 : 0.92;
  const ringGeo = style.dashed ? hexDashedRingGeometry(radius, 0.07) : hexRingGeometry(radius, 0.06);
  if (hexes.length === 0) return null;
  return (
    <group renderOrder={10 + layer}>
      {style.fill > 0 && (
        <instancedMesh ref={fillRef} args={[hexFillGeometry(radius), undefined, CAPACITY]} raycast={noRaycast} frustumCulled={false} renderOrder={10 + layer}>
          <meshBasicMaterial color={style.color} transparent opacity={style.fill * k} depthWrite={false} toneMapped={false} />
        </instancedMesh>
      )}
      <instancedMesh ref={ringRef} args={[ringGeo, undefined, CAPACITY]} raycast={noRaycast} frustumCulled={false} renderOrder={11 + layer}>
        <meshBasicMaterial color={style.color} transparent opacity={Math.min(1, style.ring * (0.5 + 0.5 * k))} depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

const keys = (ks: Iterable<string>) => [...ks].map(keyToHex);

export function TileDecals({ combat, o, hoverHex, linearBlend = false }: { combat: CombatState; o: BoardOverlays; hoverHex: Hex | null; linearBlend?: boolean }) {
  const groundHeight = useHeightOf(combat);
  // Keep rings visible on solid columns. Paths, units and projectiles still use floor height.
  const heightOf = useMemo(() => (h: Hex) =>
    groundHeight(h) + (combat.tiles[hexKey(h)]?.terrain === 'pillar' ? PILLAR_HEIGHT : 0),
    [combat.tiles, groundHeight]);
  const telegraphs = useGame((s) => s.telegraphs);
  const windupHexes = useMemo(() => telegraphs.flatMap((t) => t.hexes), [telegraphs]);
  // Tutorial: the hexes the coach card points at (e.g. where to stand for a push), ringed in gold.
  const tutorialStep = useGame((s) => s.tutorial?.step);
  const tutorialHexes = useMemo(() => (tutorialStep === undefined ? [] : (TUTORIAL_STEPS[tutorialStep]?.hexes ?? [])), [tutorialStep]);

  const threatLayers = useMemo(() => {
    if (!o.threat) return null;
    const { move, attack } = o.threat;
    return {
      both: keys([...attack].filter((k) => move.has(k))),
      attackOnly: keys([...attack].filter((k) => !move.has(k))),
      moveOnly: keys([...move].filter((k) => !attack.has(k))),
    };
  }, [o.threat]);
  const moveHexes = useMemo(() => (o.moveOpts ? keys(o.moveOpts.destinations) : []), [o.moveOpts]);
  const targetHexes = useMemo(() => keys(o.targetKeys), [o.targetKeys]);
  const blockedHexes = useMemo(() => keys(o.blockedKeys), [o.blockedKeys]);
  const hoverHexes = useMemo(() => {
    if (!hoverHex) return [];
    const k = hexKey(hoverHex);
    return combat.tiles[k] || combat.edges?.[k] || o.targetKeys.has(k) || o.blockedKeys.includes(k) ? [hoverHex] : [];
  }, [hoverHex, combat.tiles, combat.edges, o.targetKeys, o.blockedKeys]);

  const pathPoints = useMemo(() => {
    if (!o.movePath || !o.selected) return null;
    return [o.selected.pos, ...o.movePath].map((h) => {
      const w = hexToWorld(h);
      return [w.x, heightOf(h) + 0.08, w.z] as [number, number, number];
    });
  }, [o.movePath, o.selected, heightOf]);

  return (
    <DecalOpacity.Provider value={linearBlend ? 0.5 : 1}>
    <group>
      <HexDecals hexes={o.deployZone} heightOf={heightOf} layer={0} style={{ color: '#a78bfa', fill: 0.22, ring: 0.8, dashed: true, small: true }} />
      <HexDecals hexes={o.exitZone} heightOf={heightOf} layer={0} style={{ color: '#34d399', fill: 0.28, ring: 0.95 }} />
      <HexDecals hexes={o.exitZone} heightOf={heightOf} layer={1} style={{ color: '#fbbf24', fill: 0, ring: 0.8, dashed: true, small: true }} />
      <HexDecals hexes={o.collapseZone} heightOf={heightOf} layer={0} style={{ color: '#f97316', fill: 0.3, ring: 0.95 }} />
      <HexDecals hexes={o.collapseZone} heightOf={heightOf} layer={1} style={{ color: '#fde047', fill: 0, ring: 0.85, dashed: true, small: true }} />
      {threatLayers && (
        <>
          <HexDecals hexes={threatLayers.moveOnly} heightOf={heightOf} layer={1} style={{ color: '#f43f5e', fill: 0.22, ring: 0.45 }} />
          <HexDecals hexes={threatLayers.both} heightOf={heightOf} layer={1} style={{ color: '#f43f5e', fill: 0.28, ring: 0.85 }} />
          <HexDecals hexes={threatLayers.attackOnly} heightOf={heightOf} layer={1} style={{ color: '#fb7185', fill: 0.14, ring: 0.85, dashed: true }} />
        </>
      )}
      {/* Boss wind-ups: where the blow will land next turn. */}
      <HexDecals hexes={windupHexes} heightOf={heightOf} layer={1} style={{ color: '#f97316', fill: 0.38, ring: 1 }} />
      <HexDecals hexes={windupHexes} heightOf={heightOf} layer={2} style={{ color: '#fde047', fill: 0, ring: 0.9, dashed: true, small: true }} />
      <HexDecals hexes={moveHexes} heightOf={heightOf} layer={2} style={{ color: '#22d3ee', fill: 0.22, ring: 0.75, small: true }} />
      <HexDecals hexes={targetHexes} heightOf={heightOf} layer={3} style={{ color: '#fbbf24', fill: 0.16, ring: 0.85, dashed: true, small: true }} />
      <HexDecals hexes={blockedHexes} heightOf={heightOf} layer={3} style={{ color: '#0f172a', fill: 0.55, ring: 0, small: true }} />
      <HexDecals hexes={blockedHexes} heightOf={heightOf} layer={4} style={{ color: '#94a3b8', fill: 0, ring: 0.5, dashed: true, small: true }} />
      {o.preview && (
        <HexDecals
          hexes={o.preview.affected}
          heightOf={heightOf}
          layer={5}
          style={o.support ? { color: '#4ade80', fill: 0.38, ring: 0.95 } : { color: '#f43f5e', fill: 0.42, ring: 0.95 }}
        />
      )}
      <HexDecals hexes={tutorialHexes} heightOf={heightOf} layer={6} style={{ color: '#fcd34d', fill: 0.18, ring: 1 }} />
      <HexDecals hexes={hoverHexes} heightOf={heightOf} layer={6} style={{ color: '#ffffff', fill: 0.08, ring: 0.7 }} />

      {pathPoints && pathPoints.length > 1 && (
        <group>
          <Line points={pathPoints} color="#67e8f9" lineWidth={3} dashed dashSize={0.12} gapSize={0.16} raycast={noRaycast} depthTest={false} renderOrder={30} />
        </group>
      )}
    </group>
    </DecalOpacity.Provider>
  );
}
