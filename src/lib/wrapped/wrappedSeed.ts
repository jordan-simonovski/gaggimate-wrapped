import type { NormalizedShot } from "./types";

/** FNV-1a 32-bit — stable fingerprint for same shot set + year. */
export function fnv1a32(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Seed for snark / slide order. Same year + same shots (ids + timestamps) ⇒ same seed.
 * Different people / exports ⇒ different seeds.
 */
export function wrappedSeed(year: number, shots: Pick<NormalizedShot, "id" | "timestamp">[]): number {
  const sorted = [...shots].sort((a, b) => {
    const c = a.id.localeCompare(b.id);
    return c !== 0 ? c : a.timestamp - b.timestamp;
  });
  const payload = `${year}\n${sorted.map((s) => `${s.id}:${s.timestamp}`).join("\n")}`;
  return fnv1a32(payload);
}

/** Fallback when no shot list (e.g. tests): still varies a bit by metrics shape. */
export function seedFromMetricsFingerprint(
  year: number,
  total: number,
  topProfile: string,
  badShots: number,
  rated: number,
  unrated: number,
  roastProfile?: string,
): number {
  const tone = roastProfile ?? "medium";
  return fnv1a32(`${year}|n=${total}|p=${topProfile}|b=${badShots}|r=${rated}|u=${unrated}|t=${tone}`);
}
