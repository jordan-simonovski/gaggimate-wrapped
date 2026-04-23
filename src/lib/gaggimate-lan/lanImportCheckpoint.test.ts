import { describe, expect, it } from "vitest";
import { makeLanImportKey, orderedShotIdsMatch } from "./lanImportCheckpoint";

describe("makeLanImportKey", () => {
  it("changes when controller, cap, or path mode changes", () => {
    const a = makeLanImportKey("http://gaggimate.local", 400, false);
    const b = makeLanImportKey("http://gaggimate.local", 400, true);
    const c = makeLanImportKey("http://gaggimate.local", 200, false);
    expect(a).not.toBe(b);
    expect(a).not.toBe(c);
  });
});

describe("orderedShotIdsMatch", () => {
  it("requires same length and order", () => {
    expect(orderedShotIdsMatch(["1", "2"], ["1", "2"])).toBe(true);
    expect(orderedShotIdsMatch(["1", "2"], ["2", "1"])).toBe(false);
    expect(orderedShotIdsMatch(["1"], ["1", "2"])).toBe(false);
  });
});
