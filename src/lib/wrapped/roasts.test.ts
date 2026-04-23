import { describe, expect, it } from "vitest";
import type { NormalizedShot } from "./types";
import { computeMetrics } from "./metrics";
import { buildShareHighlights, buildSlides } from "./roasts";
import { wrappedSeed } from "./wrappedSeed";

function shot(partial: Partial<NormalizedShot> & { timestamp: number; id: string }): NormalizedShot {
  return {
    id: partial.id,
    profile: partial.profile ?? "Profile",
    timestamp: partial.timestamp,
    duration: partial.duration ?? 1000,
    volume: partial.volume ?? 30,
    samples: partial.samples ?? [{ t: 0, tt: 90, ct: 90, tp: 9, cp: 2, tf: 2, fl: 1 }],
    incomplete: partial.incomplete,
    rating: partial.rating,
    notes: partial.notes ?? null,
  };
}

describe("wrappedSeed", () => {
  it("is stable for the same year and shot ids + timestamps", () => {
    const shots = [
      { id: "b", timestamp: 2 },
      { id: "a", timestamp: 1 },
    ];
    expect(wrappedSeed(2025, shots)).toBe(wrappedSeed(2025, [...shots].reverse()));
  });

  it("differs when shot identity changes", () => {
    const a = [{ id: "x", timestamp: 1 }];
    const b = [{ id: "y", timestamp: 1 }];
    expect(wrappedSeed(2025, a)).not.toBe(wrappedSeed(2025, b));
  });
});

describe("buildSlides", () => {
  it("is deterministic for the same metrics and shot list", () => {
    const shots = [
      shot({
        id: "1",
        timestamp: Math.floor(new Date("2025-06-01T10:00:00Z").getTime() / 1000),
        notes: { id: "1", rating: 4, balanceTaste: "balanced", beanType: "Ethiopia" },
      }),
      shot({
        id: "2",
        timestamp: Math.floor(new Date("2025-06-01T11:00:00Z").getTime() / 1000),
        notes: { id: "2", rating: 3, balanceTaste: "bitter", beanType: "Ethiopia" },
      }),
    ];
    const m = computeMetrics(shots, 2025);
    const a = buildSlides(m, { shots });
    const b = buildSlides(m, { shots });
    expect(a).toEqual(b);
    expect(a[0]?.id).toBe("intro");
    expect(a[a.length - 1]?.id).toBe("outro");
    const out = a[a.length - 1]!;
    expect(out.highlights?.length).toBeGreaterThan(0);
    expect(out.highlights?.[0]).toEqual({ label: "Total pulls", value: "2" });
    expect(buildShareHighlights(m)[0]).toEqual({ label: "Total pulls", value: "2" });
  });

  it("varies copy when shot ids change (same metrics, different seed)", () => {
    const s1 = [
      shot({
        id: "1-a",
        timestamp: Math.floor(new Date("2025-06-01T10:00:00Z").getTime() / 1000),
        notes: { id: "1", rating: 4, balanceTaste: "balanced", beanType: "Ethiopia" },
      }),
      shot({
        id: "2-a",
        timestamp: Math.floor(new Date("2025-06-01T11:00:00Z").getTime() / 1000),
        notes: { id: "2", rating: 2, balanceTaste: "sour", beanType: "Colombia" },
      }),
    ];
    const s2 = [
      { ...s1[0]!, id: "1-b" },
      { ...s1[1]!, id: "2-b" },
    ];
    const m = computeMetrics(s1, 2025);
    expect(wrappedSeed(2025, s1)).not.toBe(wrappedSeed(2025, s2));
    expect(buildSlides(m, { shots: s1 })).not.toEqual(buildSlides(m, { shots: s2 }));
  });

  it("changes intro copy with roast profile", () => {
    const shots = [
      shot({
        id: "1",
        timestamp: Math.floor(new Date("2025-06-01T10:00:00Z").getTime() / 1000),
        notes: { id: "1", rating: 4, balanceTaste: "balanced", beanType: "Ethiopia" },
      }),
      shot({
        id: "2",
        timestamp: Math.floor(new Date("2025-06-01T11:00:00Z").getTime() / 1000),
        notes: { id: "2", rating: 3, balanceTaste: "bitter", beanType: "Ethiopia" },
      }),
    ];
    const m = computeMetrics(shots, 2025);
    const light = buildSlides(m, { shots, roastProfile: "light" });
    const dark = buildSlides(m, { shots, roastProfile: "dark" });
    expect(light[0]!.body).not.toBe(dark[0]!.body);
  });
});
