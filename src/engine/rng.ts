/** Seeded, deterministic RNG (mulberry32). State lives on a plain object so it can be serialised. */

export interface RngHolder {
  rng: number;
}

export function random(holder: RngHolder): number {
  holder.rng = (holder.rng + 0x6d2b79f5) | 0;
  let t = holder.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(holder: RngHolder, min: number, maxInclusive: number): number {
  return min + Math.floor(random(holder) * (maxInclusive - min + 1));
}

export function pick<T>(holder: RngHolder, items: readonly T[]): T {
  return items[Math.floor(random(holder) * items.length)];
}

export function shuffle<T>(holder: RngHolder, items: readonly T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random(holder) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function weightedPick<T>(holder: RngHolder, items: readonly { item: T; weight: number }[]): T {
  const total = items.reduce((sum, it) => sum + it.weight, 0);
  let roll = random(holder) * total;
  for (const it of items) {
    roll -= it.weight;
    if (roll <= 0) return it.item;
  }
  return items[items.length - 1].item;
}

/** Sample up to `count` distinct items without replacement, with selection probability proportional to `weightOf`. */
export function weightedSample<T>(holder: RngHolder, items: readonly T[], weightOf: (item: T) => number, count: number): T[] {
  const pool = items.map((item) => ({ item, weight: Math.max(0, weightOf(item)) }));
  const out: T[] = [];
  const n = Math.min(count, pool.length);
  for (let i = 0; i < n; i++) {
    const total = pool.reduce((sum, it) => sum + it.weight, 0);
    if (total <= 0) {
      const idx = Math.floor(random(holder) * pool.length);
      out.push(pool.splice(idx, 1)[0].item);
      continue;
    }
    let roll = random(holder) * total;
    let chosen = pool.length - 1;
    for (let j = 0; j < pool.length; j++) {
      roll -= pool[j].weight;
      if (roll <= 0) {
        chosen = j;
        break;
      }
    }
    out.push(pool.splice(chosen, 1)[0].item);
  }
  return out;
}
