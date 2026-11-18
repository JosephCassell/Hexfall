/**
 * Shared geometries/materials for the 3D board. Many meshes reuse the same buffers, so they're
 * created once here and released together when the board unmounts (see Board3D).
 */

interface Disposable {
  dispose(): void;
}

const cache = new Map<string, Disposable>();

export function shared<T extends Disposable>(key: string, make: () => T): T {
  const hit = cache.get(key);
  if (hit) return hit as T;
  const made = make();
  cache.set(key, made);
  return made;
}

export function disposeShared(): void {
  for (const r of cache.values()) r.dispose();
  cache.clear();
}

let users = 0;
let pending: ReturnType<typeof setTimeout> | null = null;

/**
 * Keep shared resources alive while a board is mounted. Release is deferred a tick so React
 * StrictMode's mount -> unmount -> mount in development doesn't dispose buffers still in use.
 */
export function retainShared(): () => void {
  users++;
  if (pending) {
    clearTimeout(pending);
    pending = null;
  }
  return () => {
    users--;
    if (users > 0) return;
    pending = setTimeout(() => {
      pending = null;
      if (users === 0) disposeShared();
    }, 0);
  };
}

/** Assign to `raycast` on purely decorative meshes so pointer picking skips them. */
export function noRaycast(): void {}
