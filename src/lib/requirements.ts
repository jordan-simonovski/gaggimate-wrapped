/** Documented and tested against this GaggiMate release (web bundle includes Shot Analyzer + Statistics). */
export const REQUIRED_GAGGIMATE_VERSION = "1.8.0" as const;

export const GAGGIMATE_RELEASE_URL =
  "https://github.com/jniebuhr/gaggimate/releases/tag/v1.8.0" as const;

/** Default mDNS hostname for the web UI (override with local IP if .local fails). */
export const DEFAULT_GAGGIMATE_HOST = "gaggimate.local" as const;
