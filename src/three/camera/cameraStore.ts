/**
 * Camera state for the 3D board. Lives outside the game store: it's pure presentation
 * and never touches engine state. The controls instance is registered here so DOM hotkeys can drive it.
 */

import { create } from 'zustand';
import type { CameraControls } from '@react-three/drei';
import { loadPref, savePref } from '../../store/prefs';

const FOLLOW_KEY = 'hexfall.follow';

interface CameraState {
  controls: CameraControls | null;
  /** True while the player is orbiting/dragging: hover and clicks are ignored meanwhile. */
  dragging: boolean;
  /** Steep near top-down view for reading the grid. */
  tactical: boolean;
  /** Glide to the acting unit at turn start and to the target of enemy actions. */
  follow: boolean;
  /** Last time (ms) the player moved the camera themselves; follow pauses briefly after. */
  manualAt: number;
  /** Bumped to request the opening view again (whole board, default angle). */
  resetTick: number;
  /** Bumped to request "frame a unit" (frameUnitId, else the selected/acting unit). */
  frameTick: number;
  frameUnitId: string | null;
  setControls: (c: CameraControls | null) => void;
  setDragging: (d: boolean) => void;
  toggleTactical: () => void;
  setFollow: (f: boolean) => void;
  markManual: () => void;
  requestFrame: (unitId?: string) => void;
  requestReset: () => void;
}

export const useCamera = create<CameraState>((set, get) => ({
  controls: null,
  dragging: false,
  tactical: false,
  follow: loadPref(FOLLOW_KEY, ['on', 'off'], 'on') === 'on',
  manualAt: 0,
  frameTick: 0,
  resetTick: 0,
  frameUnitId: null,
  setControls: (controls) => set({ controls }),
  setDragging: (dragging) => set({ dragging }),
  toggleTactical: () => set({ tactical: !get().tactical }),
  setFollow: (follow) => {
    savePref(FOLLOW_KEY, follow ? 'on' : 'off');
    set({ follow });
  },
  markManual: () => set({ manualAt: performance.now() }),
  requestReset: () => set({ resetTick: get().resetTick + 1, tactical: false }),
  requestFrame: (unitId) => set({ frameTick: get().frameTick + 1, frameUnitId: unitId ?? null }),
}));
