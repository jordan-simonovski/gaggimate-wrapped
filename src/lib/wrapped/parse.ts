import type {
  NormalizedShot,
  ParseResult,
  ParseWarning,
  ShotNotes,
  ShotSample,
} from "./types";

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function str(v: unknown, fallback = ""): string {
  if (typeof v === "string") return v;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return fallback;
}

function normalizeSample(raw: Record<string, unknown>): ShotSample | null {
  const t = num(raw.t);
  if (t == null) return null;
  const tt = num(raw.tt);
  const ct = num(raw.ct);
  const tp = num(raw.tp);
  const cp = num(raw.cp);
  const tf = num(raw.tf);
  const fl = num(raw.fl);
  if (tt == null || ct == null || tp == null || cp == null || tf == null || fl == null) {
    return null;
  }
  return {
    t,
    tt,
    ct,
    tp,
    cp,
    tf,
    fl,
    pf: num(raw.pf) ?? undefined,
    vf: num(raw.vf) ?? undefined,
    v: num(raw.v) ?? undefined,
    ev: num(raw.ev) ?? undefined,
  };
}

export function normalizeNotes(raw: unknown): ShotNotes | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const balance = str(o.balanceTaste, "");
  return {
    id: str(o.id),
    rating: num(o.rating) ?? undefined,
    beanType: str(o.beanType),
    doseIn: o.doseIn as ShotNotes["doseIn"],
    doseOut: o.doseOut as ShotNotes["doseOut"],
    ratio: o.ratio as ShotNotes["ratio"],
    grindSetting: str(o.grindSetting),
    balanceTaste:
      balance === "bitter" || balance === "balanced" || balance === "sour"
        ? balance
        : balance || undefined,
    notes: str(o.notes),
    timestamp: num(o.timestamp) ?? undefined,
  };
}

/**
 * Accepts GaggiMate JSON export (LibraryService / shot-notes-api merged shape) or raw shot_history-like object.
 */
export function normalizeShotRecord(raw: unknown): NormalizedShot | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;

  const timestamp = num(o.timestamp);
  if (timestamp == null) return null;

  const duration = num(o.duration) ?? 0;
  const samplesRaw = o.samples;
  const samples: ShotSample[] = [];
  if (Array.isArray(samplesRaw)) {
    for (const s of samplesRaw) {
      if (s && typeof s === "object") {
        const ns = normalizeSample(s as Record<string, unknown>);
        if (ns) samples.push(ns);
      }
    }
  }

  const volume = num(o.volume);
  const notes = normalizeNotes(o.notes);

  const id =
    str(o.id) ||
    String(Math.floor(timestamp)) ||
    `shot-${samples.length}-${duration}`;

  const profile = str(o.profile, "Unknown profile");

  const topRating = num(o.rating);

  return {
    id,
    profile,
    profileId: str(o.profileId) || undefined,
    timestamp,
    duration,
    volume,
    samples,
    incomplete: Boolean(o.incomplete),
    rating: topRating,
    notes,
  };
}

/** Same identity as `wrappedSeed`: last occurrence wins (e.g. re-importing the same export). */
export function dedupeShots(shots: NormalizedShot[]): NormalizedShot[] {
  const byKey = new Map<string, NormalizedShot>();
  for (const s of shots) {
    byKey.set(`${s.id}:${s.timestamp}`, s);
  }
  return [...byKey.values()].sort((a, b) =>
    a.timestamp !== b.timestamp ? a.timestamp - b.timestamp : a.id.localeCompare(b.id),
  );
}

function parseJsonText(text: string, filename?: string): ParseResult {
  const warnings: ParseWarning[] = [];
  const errors: ParseResult["errors"] = [];
  const shots: NormalizedShot[] = [];

  let data: unknown;
  try {
    data = JSON.parse(text) as unknown;
  } catch {
    errors.push({ message: "Invalid JSON", filename });
    return { shots, warnings, errors };
  }

  if (Array.isArray(data)) {
    for (const item of data) {
      const n = normalizeShotRecord(item);
      if (n) shots.push(n);
      else warnings.push({ message: "Skipped invalid entry in array", filename });
    }
    return { shots: dedupeShots(shots), warnings, errors };
  }

  const one = normalizeShotRecord(data);
  if (one) {
    shots.push(one);
    return { shots: dedupeShots(shots), warnings, errors };
  }

  warnings.push({ message: "Could not normalize JSON as shot export", filename });
  return { shots, warnings, errors };
}

export function mergeParseResults(
  a: ParseResult,
  b: ParseResult,
): ParseResult {
  return {
    shots: dedupeShots([...a.shots, ...b.shots]),
    warnings: [...a.warnings, ...b.warnings],
    errors: [...a.errors, ...b.errors],
  };
}

export function parseJsonFile(file: File): Promise<ParseResult> {
  return file.text().then((text) => parseJsonText(text, file.name));
}

export function parseJsonString(text: string, filename?: string): ParseResult {
  return parseJsonText(text, filename);
}

export function filterShotsByYear(shots: NormalizedShot[], year: number): NormalizedShot[] {
  return shots.filter((s) => {
    const d = new Date(s.timestamp * 1000);
    return d.getFullYear() === year;
  });
}
