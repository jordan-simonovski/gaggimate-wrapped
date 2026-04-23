/** Mulberry32 — deterministic PRNG from a 32-bit seed. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickIndex(rng: () => number, length: number): number {
  if (length <= 0) return 0;
  return Math.floor(rng() * length) % length;
}

export function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[pickIndex(rng, items.length)]!;
}

/** Fisher–Yates shuffle in place using rng. */
export function shuffleInPlace<T>(rng: () => number, arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = pickIndex(rng, i + 1);
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
}
