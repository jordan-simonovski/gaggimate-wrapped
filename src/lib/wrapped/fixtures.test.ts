import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { computeMetrics } from "./metrics";
import { buildSlides } from "./roasts";
import { filterShotsByYear, parseJsonString } from "./parse";

const FIXTURE = join(process.cwd(), "test/fixtures/wrapped-scenarios-2025.json");

describe("test/fixtures/wrapped-scenarios-2025.json", () => {
  it("parses and produces rich metrics for 2025", () => {
    const raw = readFileSync(FIXTURE, "utf8");
    const parsed = parseJsonString(raw, "wrapped-scenarios-2025.json");
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.shots.length).toBeGreaterThan(50);

    const year = 2025;
    const shots = filterShotsByYear(parsed.shots, year);
    expect(shots.length).toBe(parsed.shots.length);

    const m = computeMetrics(shots, year);
    expect(m.totalShots).toBe(shots.length);
    expect(m.ratedCount).toBeGreaterThan(0);
    expect(m.unratedCount).toBeGreaterThan(0);
    expect(m.badShots).toBeGreaterThan(0);
    expect(m.avgRating).not.toBeNull();
    expect(m.topProfiles.length).toBeGreaterThan(1);
    expect(m.dialInStories.length).toBeGreaterThan(0);
    expect(m.maxPressureSwingBar).not.toBeNull();

    const slides = buildSlides(m, { shots, roastProfile: "medium" });
    expect(slides.length).toBeGreaterThan(5);
    expect(slides[0]?.id).toBe("intro");
  });
});
