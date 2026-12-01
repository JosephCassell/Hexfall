/**
 * Combat-screen layout preferences: panel widths, collapsed panels and UI scale.
 * Saved per browser so the player's arrangement survives reloads.
 */

import { create } from 'zustand';

const KEY = 'hexfall.layout';

export interface LayoutValues {
  /** Party sidebar width in screen px. */
  partyWidth: number;
  partyOpen: boolean;
  /** Inspect/Chronicle sidebar width in screen px. */
  intelWidth: number;
  intelOpen: boolean;
  /** Height of the Inspect box (the Chronicle takes the rest), in screen px. */
  inspectHeight: number;
  /** Ability bar zoom (1 = 100%). */
  actionScale: number;
  actionOpen: boolean;
  /** Zoom for the top bar and both sidebars' contents (1 = 100%). */
  uiScale: number;
  /** Tile colour key in the board's bottom-left corner. */
  showLegend: boolean;
}

export const LIMITS = {
  partyWidth: [160, 480],
  intelWidth: [200, 560],
  inspectHeight: [90, 700],
  actionScale: [0.55, 1.5],
  uiScale: [0.7, 1.4],
} as const satisfies Partial<Record<keyof LayoutValues, readonly [number, number]>>;

/** Defaults sized to the screen the game first opens on, so small laptops start roomier. */
function defaults(): LayoutValues {
  const vw = typeof window === 'undefined' ? 1600 : window.innerWidth;
  const small = vw < 1280;
  const tiny = vw < 1000;
  return {
    partyWidth: small ? 200 : 240,
    partyOpen: !tiny,
    intelWidth: small ? 240 : 288,
    intelOpen: !tiny,
    inspectHeight: 208,
    actionScale: tiny ? 0.75 : small ? 0.85 : 1,
    actionOpen: true,
    uiScale: 1,
    showLegend: !small,
  };
}

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

function sanitize(v: Partial<LayoutValues>): LayoutValues {
  const d = defaults();
  const num = (k: keyof typeof LIMITS) => {
    const x = v[k];
    return typeof x === 'number' && Number.isFinite(x) ? clamp(x, LIMITS[k]) : d[k];
  };
  const bool = (k: 'partyOpen' | 'intelOpen' | 'actionOpen' | 'showLegend') => (typeof v[k] === 'boolean' ? (v[k] as boolean) : d[k]);
  return {
    partyWidth: num('partyWidth'),
    partyOpen: bool('partyOpen'),
    intelWidth: num('intelWidth'),
    intelOpen: bool('intelOpen'),
    inspectHeight: num('inspectHeight'),
    actionScale: num('actionScale'),
    actionOpen: bool('actionOpen'),
    uiScale: num('uiScale'),
    showLegend: bool('showLegend'),
  };
}

function load(): LayoutValues {
  try {
    const raw = localStorage.getItem(KEY);
    return sanitize(raw ? (JSON.parse(raw) as Partial<LayoutValues>) : {});
  } catch {
    return defaults();
  }
}

let saveTimer: number | undefined;
function save(v: LayoutValues) {
  // Dragging fires many updates; write once it settles.
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch {
      /* storage unavailable: layout just won't persist */
    }
  }, 200);
}

interface LayoutStore extends LayoutValues {
  set: (patch: Partial<LayoutValues>) => void;
  toggle: (k: 'partyOpen' | 'intelOpen' | 'actionOpen' | 'showLegend') => void;
  /** Hide every panel, or bring them all back if any are hidden. */
  toggleAll: () => void;
  reset: () => void;
}

function values(s: LayoutStore): LayoutValues {
  const { set: _s, toggle: _t, toggleAll: _a, reset: _r, ...v } = s;
  return v;
}

export const useLayout = create<LayoutStore>((setState, get) => {
  const apply = (patch: Partial<LayoutValues>) => {
    const next = sanitize({ ...values(get()), ...patch });
    setState(next);
    save(next);
  };
  return {
    ...load(),
    set: apply,
    toggle: (k) => apply({ [k]: !get()[k] }),
    toggleAll: () => {
      const s = get();
      const anyHidden = !s.partyOpen || !s.intelOpen || !s.actionOpen;
      apply({ partyOpen: anyHidden, intelOpen: anyHidden, actionOpen: anyHidden });
    },
    reset: () => {
      window.clearTimeout(saveTimer);
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* ignore */
      }
      const d = defaults();
      setState(d);
    },
  };
});

export { clamp as clampLayout };
