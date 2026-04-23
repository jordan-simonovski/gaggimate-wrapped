import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeLanHttpBase, resolveLanPullBase } from "./pullShotsFromLan";

describe("normalizeLanHttpBase", () => {
  it("adds http and strips trailing slash", () => {
    expect(normalizeLanHttpBase("gaggimate.local")).toBe("http://gaggimate.local");
    expect(normalizeLanHttpBase("http://gm.local/")).toBe("http://gm.local");
  });

  it("preserves explicit scheme", () => {
    expect(normalizeLanHttpBase("http://192.168.1.42")).toBe("http://192.168.1.42");
  });
});

describe("resolveLanPullBase", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses /api/gaggi on localhost by default (no extra public env)", () => {
    vi.stubEnv("NEXT_PUBLIC_GAGGIMATE_LAN_PROXY", "");
    vi.stubEnv("NEXT_PUBLIC_GAGGIMATE_DIRECT_LAN", "");
    expect(
      resolveLanPullBase({
        controllerBaseUrl: "http://gaggimate.local",
        pageOrigin: "http://localhost:3000",
      }),
    ).toEqual({ apiBase: "http://localhost:3000/api/gaggi", useDirectLanFetch: false });
  });

  it("uses direct controller on localhost when NEXT_PUBLIC_GAGGIMATE_DIRECT_LAN is set", () => {
    vi.stubEnv("NEXT_PUBLIC_GAGGIMATE_DIRECT_LAN", "1");
    expect(
      resolveLanPullBase({
        controllerBaseUrl: "http://gaggimate.local",
        pageOrigin: "http://localhost:3000",
      }),
    ).toEqual({ apiBase: "http://gaggimate.local", useDirectLanFetch: true });
  });

  it("uses direct controller for a LAN page origin without proxy env", () => {
    vi.stubEnv("NEXT_PUBLIC_GAGGIMATE_LAN_PROXY", "");
    vi.stubEnv("NEXT_PUBLIC_GAGGIMATE_DIRECT_LAN", "");
    expect(
      resolveLanPullBase({
        controllerBaseUrl: "http://gaggimate.local",
        pageOrigin: "http://192.168.1.10:3000",
      }),
    ).toEqual({ apiBase: "http://gaggimate.local", useDirectLanFetch: true });
  });

  it("uses same-origin /api/gaggi when proxy env is set", () => {
    vi.stubEnv("NEXT_PUBLIC_GAGGIMATE_LAN_PROXY", "1");
    expect(
      resolveLanPullBase({
        controllerBaseUrl: "http://gaggimate.local",
        pageOrigin: "http://localhost:3000",
      }),
    ).toEqual({ apiBase: "http://localhost:3000/api/gaggi", useDirectLanFetch: false });
  });

  it("never proxies without page origin (SSR / node)", () => {
    vi.stubEnv("NEXT_PUBLIC_GAGGIMATE_LAN_PROXY", "1");
    expect(
      resolveLanPullBase({
        controllerBaseUrl: "http://gaggimate.local",
        pageOrigin: null,
      }),
    ).toEqual({ apiBase: "http://gaggimate.local", useDirectLanFetch: true });
  });
});
