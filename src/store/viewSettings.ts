/** 3D board presentation preferences (not part of the run or the engine). */

import { create } from 'zustand';
import { QUALITIES, type Quality } from '../three/quality';
import { loadPref, savePref } from './prefs';

const EDGE_KEY = 'hexfall.edgeScroll';
const QUALITY_KEY = 'hexfall.quality';
const FPS_KEY = 'hexfall.showFps';

interface ViewSettings {
  /** Pan the 3D camera when the pointer touches the board edge. Off by default. */
  edgeScroll: boolean;
  /** 3D graphics quality (shadows, post-processing, particles, pixel ratio). */
  quality: Quality;
  /** Small frame-rate readout on the 3D board. */
  showFps: boolean;
  setQuality: (q: Quality) => void;
  setShowFps: (on: boolean) => void;
  setEdgeScroll: (on: boolean) => void;
}

export const useViewSettings = create<ViewSettings>((set) => ({
  edgeScroll: loadPref(EDGE_KEY, ['on', 'off'], 'off') === 'on',
  quality: loadPref<Quality>(QUALITY_KEY, QUALITIES, 'medium'),
  showFps: loadPref(FPS_KEY, ['on', 'off'], 'off') === 'on',
  setQuality: (quality) => {
    savePref(QUALITY_KEY, quality);
    set({ quality });
  },
  setShowFps: (showFps) => {
    savePref(FPS_KEY, showFps ? 'on' : 'off');
    set({ showFps });
  },
  setEdgeScroll: (edgeScroll) => {
    savePref(EDGE_KEY, edgeScroll ? 'on' : 'off');
    set({ edgeScroll });
  },
}));
