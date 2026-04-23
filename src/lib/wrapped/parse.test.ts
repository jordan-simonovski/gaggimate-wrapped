import { describe, expect, it } from "vitest";
import type { NormalizedShot } from "./types";
import {
  dedupeShots,
  filterShotsByYear,
  mergeParseResults,
  normalizeShotRecord,
  parseJsonString,
} from "./parse";

describe("normalizeShotRecord", () => {
  it("accepts minimal valid export", () => {
    const shot = normalizeShotRecord({
      id: "1",
      profile: "Test",
      timestamp: 1700000000,
      duration: 30000,
      volume: 36,
      samples: [
        {
          t: 0,
          tt: 92,
          ct: 91,
          tp: 9,
          cp: 0,
          tf: 2,
          fl: 0,
        },
      ],
    });
    expect(shot).not.toBeNull();
    expect(shot!.profile).toBe("Test");
    expect(shot!.samples).toHaveLength(1);
  });

  it("rejects missing timestamp", () => {
    expect(normalizeShotRecord({ profile: "x" })).toBeNull();
  });
});

describe("parseJsonString", () => {
  it("parses array of shots", () => {
    const { shots, errors } = parseJsonString(
      JSON.stringify([
        {
          timestamp: 1700000000,
          duration: 1,
          samples: [
            { t: 0, tt: 1, ct: 1, tp: 1, cp: 1, tf: 1, fl: 1 },
          ],
        },
      ]),
    );
    expect(errors).toHaveLength(0);
    expect(shots).toHaveLength(1);
  });

  it("dedupes duplicate id+timestamp in one file", () => {
    const row = {
      id: "dup",
      timestamp: 1700000000,
      duration: 1,
      samples: [{ t: 0, tt: 1, ct: 1, tp: 1, cp: 1, tf: 1, fl: 1 }],
    };
    const { shots } = parseJsonString(JSON.stringify([row, { ...row, duration: 99 }]));
    expect(shots).toHaveLength(1);
    expect(shots[0]!.duration).toBe(99);
  });
});

describe("mergeParseResults", () => {
  it("merges shots and warnings", () => {
    const a = parseJsonString(
      JSON.stringify({
        timestamp: 1700000000,
        duration: 1,
        samples: [{ t: 0, tt: 1, ct: 1, tp: 1, cp: 1, tf: 1, fl: 1 }],
      }),
    );
    const b = parseJsonString(
      JSON.stringify({
        timestamp: 1700000100,
        duration: 1,
        samples: [{ t: 0, tt: 1, ct: 1, tp: 1, cp: 1, tf: 1, fl: 1 }],
      }),
    );
    const m = mergeParseResults(a, b);
    expect(m.shots).toHaveLength(2);
  });

  it("dedupes when the same shot is merged twice (last wins)", () => {
    const row = {
      id: "same",
      timestamp: 1700000000,
      duration: 1,
      samples: [{ t: 0, tt: 1, ct: 1, tp: 1, cp: 1, tf: 1, fl: 1 }],
    };
    const a = parseJsonString(JSON.stringify(row));
    const b = parseJsonString(JSON.stringify({ ...row, duration: 42 }));
    const m = mergeParseResults(a, b);
    expect(m.shots).toHaveLength(1);
    expect(m.shots[0]!.duration).toBe(42);
  });
});

describe("dedupeShots", () => {
  it("sorts by timestamp then id", () => {
    const late: NormalizedShot = {
      id: "b",
      profile: "p",
      timestamp: 2,
      duration: 1,
      volume: 30,
      samples: [],
      notes: null,
    };
    const early: NormalizedShot = { ...late, id: "a", timestamp: 1 };
    expect(dedupeShots([late, early]).map((x) => x.id)).toEqual(["a", "b"]);
  });
});

describe("filterShotsByYear", () => {
  it("filters by local calendar year", () => {
    const ts = Math.floor(new Date("2023-07-15T12:00:00").getTime() / 1000);
    const shots = [
      {
        id: "a",
        profile: "p",
        timestamp: ts,
        duration: 1,
        volume: null,
        samples: [],
        notes: null,
      },
    ];
    const filtered = filterShotsByYear(shots as never, 2023);
    expect(filtered).toHaveLength(1);
  });
});
