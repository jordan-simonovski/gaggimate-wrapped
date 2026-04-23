/**
 * Browser fetch annotated for Local Network Access (Chrome 138+ / Chromium).
 * `.local` and RFC1918 hosts count as local; `targetAddressSpace: "local"`
 * opts into the permission / mixed-content rules for HTTPS → HTTP.
 */
export function lanFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return fetch(input, {
    ...init,
    targetAddressSpace: init?.targetAddressSpace ?? "local",
  });
}
