/**
 * BG3-style tactical camera on top of drei's CameraControls:
 * right/middle-drag orbit, damped wheel zoom, clamped pitch and distance, target kept on the board,
 * WASD/arrow pan relative to the view, Q/E rotate, T tactical (near top-down) toggle, C frames the selected unit.
 * Left mouse is left free for game clicks.
 */

import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { boardFrameSize } from '../../engine/hex';
import { getUnit } from '../../engine/state';
import type { CombatState } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { useViewSettings } from '../../store/viewSettings';
import { isTypingTarget } from '../../ui/keys';
import { facingYaw, hexToWorld, TILE } from '../../ui/layout';
import { useCamera } from './cameraStore';

const { ACTION } = CameraControlsImpl;

export const CAMERA_LIMITS = {
  minDistance: 2.6,
  maxDistance: 24,
  /** Near top-down; 0 would gimbal at the pole. */
  minPolar: 0.1,
  /** Keeps the camera above the floor. */
  maxPolar: 1.22,
};
const DEFAULT_POLAR = 0.86;
const DEFAULT_DISTANCE = 15;
const TACTICAL_POLAR = 0.14;
const FRAME_DISTANCE = 4.6;
/** Close-up framing in world units, including the silhouette beyond the base ring. */
const CLOSE_UP = {
  colossus: { focus: 1.5, depth: 0.75, heightFit: 4.35, widthFit: 4.1, min: 6.3, max: 10 },
  rogue: { focus: 0.67, depth: 0.32, heightFit: 1.91, widthFit: 2.16, min: 2.7, max: FRAME_DISTANCE },
};
/** After the player moves the camera, auto-follow waits this long (ms) before gliding again. */
const MANUAL_GRACE_MS = 2500;
/** Follow only re-centres when the point of interest is outside this part of the screen (NDC). */
const FOLLOW_SAFE_NDC = 0.55;
const ROTATE_SPEED = 1.9; // rad/s while Q/E held
const EDGE_PX = 14;
/** The look-at point may wander this fraction of the board radius from the centre. */
const PAN_LIMIT = 0.7;

const PAN_KEYS: Record<string, [number, number]> = {
  w: [0, 1],
  arrowup: [0, 1],
  s: [0, -1],
  arrowdown: [0, -1],
  a: [-1, 0],
  arrowleft: [-1, 0],
  d: [1, 0],
  arrowright: [1, 0],
};

/**
 * Smallest orbit distance (bisected) at which every point fits on screen with a margin,
 * for the given look-at target and angles. Used for the opening shot at any aspect ratio.
 */
export function fitDistance(
  base: THREE.PerspectiveCamera,
  target: THREE.Vector3,
  azimuth: number,
  polar: number,
  points: THREE.Vector3[],
  range: [number, number],
  margin = 0.9,
): number {
  const cam = base.clone();
  const p = new THREE.Vector3();
  const fits = (d: number) => {
    cam.position.set(
      target.x + d * Math.sin(polar) * Math.sin(azimuth),
      target.y + d * Math.cos(polar),
      target.z + d * Math.sin(polar) * Math.cos(azimuth),
    );
    cam.lookAt(target);
    cam.updateMatrixWorld();
    return points.every((pt) => {
      p.copy(pt).project(cam);
      return Math.abs(p.x) <= margin && Math.abs(p.y) <= margin && p.z < 1;
    });
  };
  let [lo, hi] = range;
  if (!fits(hi)) return hi;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

/** Outline of the board (flat-top hexagon around the tiles) plus head height, for framing. */
function boardFramePoints(bound: number): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    for (const y of [0, 1.2]) pts.push(new THREE.Vector3(Math.cos(a) * bound, y, Math.sin(a) * bound));
  }
  return pts;
}

export function TacticalCamera({ combat }: { combat: CombatState }) {
  const ref = useRef<CameraControls>(null);
  const held = useRef(new Set<string>());
  const pointer = useRef<{ x: number; y: number; inside: boolean }>({ x: 0, y: 0, inside: false });
  const beforeTactical = useRef<{ polar: number; distance: number } | null>(null);
  const tmp = useRef(new THREE.Vector3());
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const tactical = useCamera((s) => s.tactical);
  const frameTick = useCamera((s) => s.frameTick);
  const setControls = useCamera((s) => s.setControls);
  const setDragging = useCamera((s) => s.setDragging);
  const edgeScroll = useViewSettings((s) => s.edgeScroll);
  const bound = boardFrameSize(combat.radius, TILE, 0);

  /** The opening shot: whole board from the party's side, distance fitted to the viewport. */
  const resetView = (c: CameraControls, smooth: boolean) => {
    const target = new THREE.Vector3(0, 0, 0.3);
    const fit =
      camera instanceof THREE.PerspectiveCamera
        ? fitDistance(camera, target, 0, DEFAULT_POLAR, boardFramePoints(bound), [CAMERA_LIMITS.minDistance, CAMERA_LIMITS.maxDistance])
        : DEFAULT_DISTANCE;
    beforeTactical.current = null;
    void c.setLookAt(
      target.x,
      target.y + fit * Math.cos(DEFAULT_POLAR),
      target.z + fit * Math.sin(DEFAULT_POLAR),
      target.x,
      target.y,
      target.z,
      smooth,
    );
  };
  const resetRef = useRef(resetView);
  resetRef.current = resetView;
  const resetTick = useCamera((s) => s.resetTick);
  useEffect(() => {
    if (resetTick > 0 && ref.current) resetRef.current(ref.current, true);
  }, [resetTick]);

  // One-time setup: buttons, limits, board boundary, opening shot.
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.mouseButtons.left = ACTION.NONE;
    c.mouseButtons.right = ACTION.ROTATE;
    c.mouseButtons.middle = ACTION.ROTATE;
    c.mouseButtons.wheel = ACTION.DOLLY;
    c.touches.one = ACTION.NONE;
    c.touches.two = ACTION.TOUCH_DOLLY_ROTATE;
    c.touches.three = ACTION.TOUCH_TRUCK;
    c.minDistance = CAMERA_LIMITS.minDistance;
    c.maxDistance = CAMERA_LIMITS.maxDistance;
    c.minPolarAngle = CAMERA_LIMITS.minPolar;
    c.maxPolarAngle = CAMERA_LIMITS.maxPolar;
    c.smoothTime = 0.2;
    c.draggingSmoothTime = 0.08;
    c.dollySpeed = 0.7;
    c.dollyToCursor = false;
    const pan = bound * PAN_LIMIT;
    c.setBoundary(new THREE.Box3(new THREE.Vector3(-pan, -0.5, -pan), new THREE.Vector3(pan, 1.5, pan)));
    resetView(c, false);
    setControls(c);
    return () => setControls(null);
  }, [bound, setControls]);

  // Held keys for continuous pan/rotate.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k in PAN_KEYS || k === 'q' || k === 'e') {
        if (k.startsWith('arrow')) e.preventDefault();
        held.current.add(k);
      }
    };
    const up = (e: KeyboardEvent) => held.current.delete(e.key.toLowerCase());
    const clear = () => held.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, []);

  // Pointer position over the canvas, for edge-scrolling.
  useEffect(() => {
    const el = gl.domElement;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top, inside: true };
    };
    const leave = () => {
      pointer.current.inside = false;
    };
    const wheel = () => useCamera.getState().markManual();
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('wheel', wheel, { passive: true });
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('wheel', wheel);
    };
  }, [gl]);

  // T: snap to a steep top-down angle, and back to where you were.
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    if (tactical) {
      beforeTactical.current = { polar: c.polarAngle, distance: c.distance };
      c.rotatePolarTo(TACTICAL_POLAR, true);
      c.dollyTo(Math.max(c.distance, 16), true);
    } else if (beforeTactical.current) {
      c.rotatePolarTo(beforeTactical.current.polar, true);
      c.dollyTo(beforeTactical.current.distance, true);
      beforeTactical.current = null;
    }
  }, [tactical]);

  // C frames the selected (or acting) unit up close; double-clicking a unit frames that unit.
  useEffect(() => {
    const c = ref.current;
    if (!c || frameTick === 0) return;
    const { combat: s, selectedUnitId, activeUnitId, view } = useGame.getState();
    const id = useCamera.getState().frameUnitId ?? selectedUnitId ?? activeUnitId;
    const u = s && id ? getUnit(s, id) : undefined;
    const pos = u ? (view[u.id]?.pos ?? u.pos) : null;
    if (!pos) return;
    const w = hexToWorld(pos);
    if (u?.defId === 'colossus' || u?.defId === 'rogue') {
      // Take the shortest orbit to the face, reserving 108px for the turn strip and labels.
      const shot = CLOSE_UP[u.defId];
      const { clientHeight: h, clientWidth: width } = gl.domElement;
      const verticalFit = shot.depth + shot.heightFit * h / Math.max(1, h - 2 * 108);
      const horizontalFit = shot.widthFit * h / Math.max(1, width);
      const delta = facingYaw(view[u.id]?.facing ?? u.facing) - 0.24 - c.azimuthAngle;
      c.moveTo(w.x, shot.focus, w.z, true);
      c.dollyTo(THREE.MathUtils.clamp(Math.max(verticalFit, horizontalFit), shot.min, shot.max), true);
      c.rotateTo(c.azimuthAngle + Math.atan2(Math.sin(delta), Math.cos(delta)), 1.12, true);
      return;
    }
    c.moveTo(w.x, 0.5, w.z, true);
    c.dollyTo(FRAME_DISTANCE, true);
    if (c.polarAngle < 0.6) c.rotatePolarTo(0.95, true);
  }, [frameTick]);

  // Follow: glide to whoever acts, and to what enemies target — unless it's already near the centre,
  // the player just moved the camera, or follow is off.
  const cue = useGame((s) => s.cameraCue);
  const follow = useCamera((s) => s.follow);
  const speed = useGame((s) => s.speed);
  useEffect(() => {
    const c = ref.current;
    if (c) c.smoothTime = Math.max(0.08, 0.22 / speed);
  }, [speed]);
  useEffect(() => {
    const c = ref.current;
    if (!c || !cue || !follow || useCamera.getState().dragging) return;
    if (performance.now() - useCamera.getState().manualAt < MANUAL_GRACE_MS) return;
    const { view } = useGame.getState();
    const hex = cue.unitId ? view[cue.unitId]?.pos : cue.hex;
    if (!hex) return;
    const w = hexToWorld(hex);
    const p = new THREE.Vector3(w.x, 0.4, w.z).project(camera);
    if (Math.abs(p.x) < FOLLOW_SAFE_NDC && Math.abs(p.y) < FOLLOW_SAFE_NDC && p.z < 1) return;
    const t = c.getTarget(tmp.current, true);
    const pan = bound * PAN_LIMIT;
    void c.moveTo(THREE.MathUtils.clamp(w.x, -pan, pan), t.y, THREE.MathUtils.clamp(w.z, -pan, pan), true);
  }, [cue, follow, camera, bound]);

  useFrame((_, dt) => {
    const c = ref.current;
    if (!c) return;
    const step = Math.min(dt, 0.05);
    let fx = 0;
    let fz = 0;
    for (const k of held.current) {
      const v = PAN_KEYS[k];
      if (v) {
        fx += v[0];
        fz += v[1];
      }
    }
    const p = pointer.current;
    if (edgeScroll && p.inside && !useCamera.getState().dragging) {
      const { width, height } = gl.domElement.getBoundingClientRect();
      if (p.x < EDGE_PX) fx -= 1;
      if (p.x > width - EDGE_PX) fx += 1;
      if (p.y < EDGE_PX) fz += 1;
      if (p.y > height - EDGE_PX) fz -= 1;
    }
    const rot = (held.current.has('q') ? 1 : 0) - (held.current.has('e') ? 1 : 0);
    if (fx !== 0 || fz !== 0 || rot !== 0) useCamera.getState().markManual();
    if (fx !== 0 || fz !== 0) {
      // Pan relative to where the camera looks, flattened onto the floor.
      const az = c.azimuthAngle;
      const fwd = { x: -Math.sin(az), z: -Math.cos(az) };
      const right = { x: Math.cos(az), z: -Math.sin(az) };
      const len = Math.hypot(fx, fz);
      const speed = (2.5 + c.distance * 0.75) * step;
      const t = c.getTarget(tmp.current, true);
      const pan = bound * PAN_LIMIT;
      const nx = THREE.MathUtils.clamp(t.x + ((fwd.x * fz + right.x * fx) / len) * speed, -pan, pan);
      const nz = THREE.MathUtils.clamp(t.z + ((fwd.z * fz + right.z * fx) / len) * speed, -pan, pan);
      void c.moveTo(nx, t.y, nz, true);
    }
    if (rot !== 0) void c.rotate(rot * ROTATE_SPEED * step, 0, true);
  });

  return (
    <CameraControls
      ref={ref}
      makeDefault
      onControlStart={() => {
        setDragging(true);
        useCamera.getState().markManual();
      }}
      onControlEnd={() => setDragging(false)}
    />
  );
}
