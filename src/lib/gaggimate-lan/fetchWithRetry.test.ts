import { describe, expect, it, vi } from "vitest";
import { fetchWithRetry } from "./fetchWithRetry";

describe("fetchWithRetry", () => {
  it("retries once on 502 then returns ok response", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 502 }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));

    const r = await fetchWithRetry(fetchImpl, "http://example.test/x", {}, { attempts: 3 });
    expect(r.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
