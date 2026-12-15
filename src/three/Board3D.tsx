/**
 * The 3D board: a lazily loaded react-three-fiber canvas that renders from the same
 * combat state, view state and overlays the store provides. HUD panels stay DOM overlays.
 */

import { Canvas } from '@react-three/fiber';
import { lazy, Suspense, useEffect, useMemo, useRef, type RefObject } from 'react';
import { useViewSettings } from '../store/viewSettings';
import { FpsSampler } from './FpsMeter';
import { particles } from './fx/particleSystem';
import { Lights } from './lighting/Lights';
import { roomMood } from './lighting/mood';
import { QUALITY, type QualityPreset } from './quality';
import { Braziers } from './terrain/Braziers';
import { getHeroClass, isHeroClassId } from '../engine/data/heroes';
import { hexToWorld } from '../ui/layout';
import { useBoardOverlays, type BoardOverlays } from '../components/board/useBoardOverlays';
import { LabelLayer } from './labels/LabelLayer';
import { LabelProjector } from './labels/LabelProjector';
import type { CombatState } from '../engine/types';
import { useGame } from '../store/gameStore';
import { TacticalCamera } from './camera/TacticalCamera';
import { Fx3D } from './fx/Fx3D';
import { Particles } from './fx/Particles';
import { ShakeGroup } from './fx/ShakeGroup';
import { TileDecals } from './overlays/TileDecals';
import { CLICK_SLOP_PX, PickLayer } from './PickLayer';
import { retainShared } from './resources';
import { plinthRadius, Terrain } from './terrain/Terrain';
import { TerrainProps } from './terrain/TerrainProps';
import { VaultProps } from './terrain/VaultProps';
import { Units } from './units/Units';
import { ActionPreview3D } from './overlays/ActionPreview3D';
import { FacingPicker3D } from './overlays/FacingPicker3D';
import { TrapMarkers } from './overlays/TrapMarkers';
import { useHeightOf } from './heights';

// Bloom/vignette (postprocessing) only download when High quality is chosen.
const PostFx = lazy(() => import('./fx/PostFx').then((m) => ({ default: m.PostFx })));

function Scene({ combat, overlays, quality, fpsRef }: { combat: CombatState; overlays: BoardOverlays; quality: QualityPreset; fpsRef: RefObject<HTMLDivElement | null> }) {
  const hoverHex = useGame((s) => s.hoverHex);
  const view = useGame((s) => s.view);
  const isAnimating = useGame((s) => s.isAnimating);
  const heightOf = useHeightOf(combat);
  const { selected, entry, deploying, canInteract } = overlays;
  const selectedView = selected ? view[selected.id] : undefined;
  const showFacing =
    !!selected && selected.team === 'hero' && !entry && !!selectedView?.alive && !isAnimating && (deploying || (canInteract && selected.canTurn));
  const bossId = useMemo(() => combat.units.find((u) => u.boss)?.defId ?? null, [combat.units]);
  const mood = useMemo(() => roomMood(combat.room, bossId), [combat.room, bossId]);
  const showFps = useViewSettings((s) => s.showFps);
  useEffect(() => {
    particles.scale = quality.particleScale;
  }, [quality.particleScale]);
  return (
    <>
      <Lights combat={combat} mood={mood} quality={quality} />
      <ShakeGroup>
        <Terrain combat={combat} embers={quality.embers} />
        <TerrainProps combat={combat} />
        <VaultProps combat={combat} />
        <Braziers plinthRadius={plinthRadius(combat.radius)} mood={mood} quality={quality} />
        <TileDecals combat={combat} o={overlays} hoverHex={hoverHex} linearBlend={quality.post} />
        <TrapMarkers traps={combat.traps} heightOf={heightOf} />
        <Units combat={combat} o={overlays} />
        <ActionPreview3D combat={combat} o={overlays} hoverHex={hoverHex} heightOf={heightOf} />
        <Fx3D heightOf={heightOf} />
        <Particles />
      </ShakeGroup>
      {showFacing && selected && selectedView && (
        <FacingPicker3D
          position={[hexToWorld(selectedView.pos).x, heightOf(selectedView.pos), hexToWorld(selectedView.pos).z]}
          facing={selected.facing}
          color={isHeroClassId(selected.defId) ? getHeroClass(selected.defId).color : '#a78bfa'}
        />
      )}
      <PickLayer combat={combat} />
      <TacticalCamera combat={combat} />
      <LabelProjector />
      {quality.post && (
        <Suspense fallback={null}>
          <PostFx />
        </Suspense>
      )}
      {showFps && <FpsSampler target={fpsRef} />}
    </>
  );
}

export default function Board3D() {
  const combat = useGame((s) => s.combat);
  if (!combat) return null;
  return <BoardRoot combat={combat} />;
}

function BoardRoot({ combat }: { combat: CombatState }) {
  const rightDown = useRef<{ x: number; y: number } | null>(null);
  // Computed once here and shared by the 3D scene and the DOM label layer.
  const overlays = useBoardOverlays(combat);
  const heightOf = useHeightOf(combat);

  const qualityId = useViewSettings((s) => s.quality);
  const showFps = useViewSettings((s) => s.showFps);
  const quality = QUALITY[qualityId];
  const fpsRef = useRef<HTMLDivElement>(null);

  // Shared geometries/materials live as long as the board does.
  useEffect(() => retainShared(), []);

  return (
    <div
      className="relative h-full w-full"
      onPointerDown={(e) => {
        if (e.button === 2) rightDown.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        // A right *click* (no drag) cancels the selected ability; a right *drag* orbits the camera.
        const start = rightDown.current;
        rightDown.current = null;
        if (e.button === 2 && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) <= CLICK_SLOP_PX) {
          useGame.getState().selectAbility(null);
        }
      }}
      onPointerLeave={() => useGame.getState().setHover(null)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Canvas
        // Antialiasing is fixed at context creation, so switching quality rebuilds the canvas.
        key={qualityId}
        shadows={quality.shadows ? 'percentage' : false}
        dpr={quality.dpr}
        camera={{ fov: 38, near: 0.1, far: 140, position: [0, 11, 12] }}
        gl={{ antialias: quality.antialias, powerPreference: 'high-performance' }}
      >
        <Scene combat={combat} overlays={overlays} quality={quality} fpsRef={fpsRef} />
      </Canvas>
      {!quality.post && (
        // Free vignette for low/medium (high gets a real one in post-processing).
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.55)_100%)]" />
      )}
      <LabelLayer combat={combat} o={overlays} heightOf={heightOf} />
      {showFps && (
        <div ref={fpsRef} className="pointer-events-none absolute bottom-9 right-2 z-10 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
          … fps
        </div>
      )}
    </div>
  );
}
