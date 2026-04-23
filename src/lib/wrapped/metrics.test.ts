import { describe, expect, it } from "vitest";
import type { NormalizedShot } from "./types";
import { computeMetrics, effectiveRating } from "./metrics";

function shot(partial: Partial<NormalizedShot> & { timestamp: number }): NormalizedShot {
  return {
    id: partial.id ?? "1",
    profile: partial.profile ?? "Profile",
    timestamp: partial.timestamp,
    duration: partial.duration ?? 1000,
    volume: partial.volume ?? 30,
    samples: partial.samples ?? [],
    incomplete: partial.incomplete,
    rating: partial.rating,
    notes: partial.notes ?? null,
  };
}

describe("effectiveRating", () => {
  it("prefers notes rating over top-level", () => {
    expect(
      effectiveRating(
        shot({
          timestamp: 1,
          rating: 2,
          notes: { id: "1", rating: 4 },
        }),
      ),
    ).toBe(4);
  });
});

describe("computeMetrics", () => {
  it("computes totals for a simple year", () => {
    const m = computeMetrics(
      [
        shot({
          timestamp: Math.floor(new Date("2025-06-01T10:00:00").getTime() / 1000),
          notes: { id: "1", rating: 4, balanceTaste: "balanced", beanType: "Ethiopia" },
          samples: [
            { t: 0, tt: 90, ct: 90, tp: 9, cp: 2, tf: 2, fl: 1 },
            { t: 100, tt: 90, ct: 90, tp: 9, cp: 8, tf: 2, fl: 1 },
          ],
        }),
      ],
      2025,
    );
    expect(m.totalShots).toBe(1);
    expect(m.ratedCount).toBe(1);
    expect(m.unratedCount).toBe(0);
    expect(m.ratingCoveragePercent).toBe(100);
    expect(m.avgRating).toBe(4);
    expect(m.peakHour).toBeGreaterThanOrEqual(0);
    expect(m.maxPressureSwingBar).not.toBeNull();
  });

  it("counts unrated shots and coverage", () => {
    const ts = Math.floor(new Date("2025-06-01T10:00:00").getTime() / 1000);
    const m = computeMetrics(
      [
        shot({ id: "a", timestamp: ts, notes: { id: "a", rating: 4 } }),
        shot({ id: "b", timestamp: ts + 1, notes: { id: "b" } }),
        shot({ id: "c", timestamp: ts + 2, notes: { id: "c" } }),
      ],
      2025,
    );
    expect(m.ratedCount).toBe(1);
    expect(m.unratedCount).toBe(2);
    expect(m.ratingCoveragePercent).toBeCloseTo(33.3, 0);
  });
});
