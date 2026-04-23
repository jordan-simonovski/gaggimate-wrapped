/**
 * GaggiMate shot shapes — see upstream schema/shot_history.json & shot_notes.json
 * https://github.com/jniebuhr/gaggimate
 */

export const WRAPPED_IMPORT_VERSION = 1 as const;

export type BalanceTaste = "bitter" | "balanced" | "sour";

/** Roast intensity for template pools (from metrics). */
export type RoastTier = "mild" | "medium" | "spicy";

/** User tone: light = clean humour, medium = default, dark = harsh / swearing allowed. */
export type RoastProfile = "light" | "medium" | "dark";

export interface ShotSample {
  t: number;
  tt: number;
  ct: number;
  tp: number;
  cp: number;
  tf: number;
  fl: number;
  pf?: number;
  vf?: number;
  v?: number;
  ev?: number;
}

export interface ShotNotes {
  id?: string;
  rating?: number;
  beanType?: string;
  doseIn?: number | string;
  doseOut?: number | string;
  ratio?: number | string;
  grindSetting?: string;
  balanceTaste?: BalanceTaste | string;
  notes?: string;
  timestamp?: number;
}

/** Normalized shot for Wrapped metrics (all client-side). */
export interface NormalizedShot {
  id: string;
  profile: string;
  profileId?: string;
  /** Unix seconds */
  timestamp: number;
  /** ms */
  duration: number;
  volume: number | null;
  samples: ShotSample[];
  incomplete?: boolean;
  /** Merged top-level rating if present on export */
  rating?: number | null;
  notes: ShotNotes | null;
}

export interface ParseWarning {
  message: string;
  filename?: string;
}

export interface ParseResult {
  shots: NormalizedShot[];
  warnings: ParseWarning[];
  errors: { message: string; filename?: string }[];
}
