/**
 * Which first-time tips this browser has already seen, and which ones the screens on show are asking for.
 * The TipHost card shows the first requested tip not yet seen, so tips queue instead of stacking.
 */

import { useEffect } from 'react';
import { create } from 'zustand';
import { TIPS, type TipId } from '../tips/tips';

const SEEN_KEY = 'hexfall.tipsSeen';
const OFF_KEY = 'hexfall.tipsOff';

function loadSeen(): TipId[] {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as unknown;
    return Array.isArray(raw) ? raw.filter((id): id is TipId => typeof id === 'string' && id in TIPS) : [];
  } catch {
    return [];
  }
}

function loadOff(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) === '1';
  } catch {
    return false;
  }
}

function store(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: tips just come back next session */
  }
}

interface TipRequest {
  token: number;
  ids: TipId[];
}

interface TipsState {
  seen: TipId[];
  /** "Hide all tips": nothing shows until tips are reset. */
  off: boolean;
  /** Tips asked for by the screens currently mounted, in mount order. */
  requests: TipRequest[];
  request: (ids: TipId[]) => number;
  release: (token: number) => void;
  dismiss: (id: TipId) => void;
  hideAll: () => void;
  /** Show every tip again. */
  reset: () => void;
}

let nextToken = 1;

export const useTipsStore = create<TipsState>((set, get) => ({
  seen: loadSeen(),
  off: loadOff(),
  requests: [],
  request: (ids) => {
    const token = nextToken++;
    set({ requests: [...get().requests, { token, ids }] });
    return token;
  },
  release: (token) => set({ requests: get().requests.filter((r) => r.token !== token) }),
  dismiss: (id) => {
    if (get().seen.includes(id)) return;
    const seen = [...get().seen, id];
    store(SEEN_KEY, JSON.stringify(seen));
    set({ seen });
  },
  hideAll: () => {
    store(OFF_KEY, '1');
    set({ off: true });
  },
  reset: () => {
    store(SEEN_KEY, null);
    store(OFF_KEY, null);
    set({ seen: [], off: false });
  },
}));

/** The tip to show now: the first one requested by a mounted screen that hasn't been seen. */
export function currentTip(s: Pick<TipsState, 'seen' | 'off' | 'requests'>): TipId | null {
  if (s.off) return null;
  for (const r of s.requests) for (const id of r.ids) if (!s.seen.includes(id)) return id;
  return null;
}

/** Ask for these tips while the calling component is mounted (and `enabled`). */
export function useTips(ids: TipId[], enabled = true): void {
  const key = ids.join('|');
  useEffect(() => {
    if (!enabled || key === '') return;
    const { request, release } = useTipsStore.getState();
    const token = request(key.split('|') as TipId[]);
    return () => release(token);
  }, [key, enabled]);
}
