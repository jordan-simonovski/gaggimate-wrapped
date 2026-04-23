/**
 * Chromium Local Network Access / Private Network Access — `fetch()` extension.
 * @see https://developer.chrome.com/blog/local-network-access
 */
type IPAddressSpace = "public" | "local" | "loopback";

interface RequestInit {
  targetAddressSpace?: IPAddressSpace;
}
