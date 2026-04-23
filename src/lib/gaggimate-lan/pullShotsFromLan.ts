import { DEFAULT_GAGGIMATE_HOST } from "@/lib/requirements";
import { dedupeShots, normalizeShotRecord } from "@/lib/wrapped/parse";
import type { NormalizedShot, ParseResult, ParseWarning, ShotNotes } from "@/lib/wrapped/types";
import { fetchWithRetry } from "./fetchWithRetry";
import { orderedShotIdsMatch } from "./lanImportCheckpoint";
import { indexToShotList, parseBinaryIndex } from "./parseBinaryIndex.js";
import { parseBinaryShot } from "./parseBinaryShot.js";
import { lanFetch } from "./lanFetch";

export function normalizeLanHttpBase(raw: string): string {
  const t = raw.trim();
  if (!t) return `http://${DEFAULT_GAGGIMATE_HOST}`;
  const withProto = /^https?:\/\//i.test(t) ? t : `http://${t}`;
  return withProto.replace(/\/$/, "");
}

const PROXY_ENV = () => {
  const v = process.env.NEXT_PUBLIC_GAGGIMATE_LAN_PROXY?.trim();
  return v === "1" || v?.toLowerCase() === "true";
};

const FORCE_DIRECT_LAN = () => {
  const v = process.env.NEXT_PUBLIC_GAGGIMATE_DIRECT_LAN?.trim();
  return v === "1" || v?.toLowerCase() === "true";
};

/** True when the Wrapped app is opened on loopback (typical `next dev`). */
export function isLoopbackDevPageOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    const h = u.hostname;
    return h === "localhost" || h === "127.0.0.1" || h === "[::1]";
  } catch {
    return false;
  }
}

/**
 * Browser should call same-origin `/api/gaggi/…` (Next → controller) instead of the
 * controller URL from the browser, so the device does not need CORS. Upstream base is
 * `GAGGIMATE_BASE_URL` or **http://gaggimate.local**. Enabled on **loopback** origins by default,
 * or when `NEXT_PUBLIC_GAGGIMATE_LAN_PROXY=1`. Set `NEXT_PUBLIC_GAGGIMATE_DIRECT_LAN=1` to force
 * direct fetches to the controller host even on localhost.
 */
export function lanImportUsesNextProxy(pageOrigin: string | null): boolean {
  if (!pageOrigin || FORCE_DIRECT_LAN()) return false;
  return PROXY_ENV() || isLoopbackDevPageOrigin(pageOrigin);
}

export function resolveLanPullBase(options: {
  controllerBaseUrl: string;
  pageOrigin: string | null;
}): { apiBase: string; useDirectLanFetch: boolean } {
  if (lanImportUsesNextProxy(options.pageOrigin)) {
    return {
      apiBase: `${options.pageOrigin!.replace(/\/$/, "")}/api/gaggi`,
      useDirectLanFetch: false,
    };
  }
  return {
    apiBase: normalizeLanHttpBase(options.controllerBaseUrl),
    useDirectLanFetch: true,
  };
}

function round2(v: unknown): number {
  if (v == null || typeof v !== "number" || Number.isNaN(v)) return 0;
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function normalizeSampleOut(s: Record<string, unknown>): Record<string, unknown> {
  const o: Record<string, unknown> = {
    t: s.t,
    tt: round2(s.tt),
    ct: round2(s.ct),
    tp: round2(s.tp),
    cp: round2(s.cp),
    fl: round2(s.fl),
    tf: round2(s.tf),
  };
  if (s.pf != null) o.pf = round2(s.pf);
  if (s.vf != null) o.vf = round2(s.vf);
  if (s.v != null) o.v = round2(s.v);
  if (s.ev != null) o.ev = round2(s.ev);
  if (s.pr != null) o.pr = round2(s.pr);
  if (s.systemInfo != null) o.systemInfo = s.systemInfo;
  if (s.phaseNumber != null) o.phaseNumber = s.phaseNumber;
  if (s.phaseDisplayNumber != null) o.phaseDisplayNumber = s.phaseDisplayNumber;
  return o;
}

function normalizeNotesBlock(notesJson: Record<string, unknown> | null, shotId: string): ShotNotes {
  const defaults = {
    id: shotId,
    rating: 0,
    beanType: "",
    doseIn: "",
    doseOut: "",
    ratio: "",
    grindSetting: "",
    balanceTaste: "balanced" as const,
    notes: "",
  };
  const merged = { ...defaults, ...(notesJson ?? {}) };
  merged.id = shotId;
  return merged as ShotNotes;
}

/** Match Shot Analyzer `buildHistoryLikeShotExport` enough for `normalizeShotRecord`. */
function toExportJson(
  fullShot: Record<string, unknown>,
  listItem: Record<string, unknown>,
  notesJson: Record<string, unknown> | null,
): Record<string, unknown> {
  const shotId = String(fullShot.id ?? listItem.id ?? "");
  const samplesArr = Array.isArray(fullShot.samples)
    ? (fullShot.samples as unknown[]).map((s) => normalizeSampleOut(s as Record<string, unknown>))
    : [];
  const volumeRaw = (listItem.volume as number | null | undefined) ?? fullShot.volume ?? null;
  const rating = (listItem.rating as number | null | undefined) ?? null;
  const incomplete = Boolean(listItem.incomplete ?? fullShot.incomplete);
  const notes = normalizeNotesBlock(notesJson, shotId);
  return {
    ...fullShot,
    id: shotId,
    profile: String(fullShot.profile || listItem.profile || ""),
    profileId: String(fullShot.profileId || listItem.profileId || ""),
    timestamp: fullShot.timestamp,
    duration: fullShot.duration,
    samples: samplesArr,
    volume: volumeRaw != null ? round2(volumeRaw) : null,
    rating,
    incomplete,
    notes,
    loaded: true,
    data: null,
    version: fullShot.version ?? 5,
    sampleInterval: fullShot.sampleInterval,
    fieldsMask: fullShot.fieldsMask,
    trailingBytes: fullShot.trailingBytes,
    samplesExpected: fullShot.samplesExpected,
    phaseTransitions: fullShot.phaseTransitions,
  };
}

async function loadNotesJson(
  base: string,
  shotId: string,
  signal: AbortSignal | undefined,
  fetchImpl: typeof fetch,
): Promise<Record<string, unknown> | null> {
  const padded = String(shotId).padStart(6, "0");
  const r = await fetchWithRetry(fetchImpl, `${base}/api/history/${padded}.json`, { signal }, { signal });
  if (r.status === 404) return null;
  if (!r.ok) return null;
  try {
    return (await r.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Default cap for automatic import (newest first); override with `maxShots`. */
export const DEFAULT_LAN_IMPORT_MAX_SHOTS = 400;

export type LanImportProgress =
  | { phase: "index" }
  | { phase: "shots"; loaded: number; total: number; shotId: string };

export type PullShotsFromLanResume = {
  orderedShotIds: string[];
  priorShots: NormalizedShot[];
  priorWarnings?: ParseWarning[];
};

export type LanImportCheckpointPayload = {
  orderedShotIds: string[];
  shots: NormalizedShot[];
  warnings: ParseWarning[];
};

export interface PullShotsFromLanOptions {
  baseUrl: string;
  /** Max shots to download (newest first). Default {@link DEFAULT_LAN_IMPORT_MAX_SHOTS}. */
  maxShots?: number;
  signal?: AbortSignal;
  onImportProgress?: (p: LanImportProgress) => void;
  /** Skip shots already in `priorShots` when `orderedShotIds` still matches the controller index. */
  resume?: PullShotsFromLanResume;
  /** Called after each shot row is finished (including resumed rows) so the client can persist progress. */
  onCheckpoint?: (p: LanImportCheckpointPayload) => void | Promise<void>;
}

export interface PullShotsFromLanResult extends ParseResult {
  /** True when a resume payload was ignored because the index no longer matches. */
  resumeDropped?: boolean;
}

/**
 * Pull shot history over HTTP from the controller (same endpoints as Shot Analyzer).
 * On **localhost / 127.0.0.1 / ::1**, fetches use same-origin `/api/gaggi/…` (needs
 * `GAGGIMATE_BASE_URL` on the server, defaulting to **http://gaggimate.local**). Other page origins use the browser → controller URL
 * unless `NEXT_PUBLIC_GAGGIMATE_LAN_PROXY=1`. `NEXT_PUBLIC_GAGGIMATE_DIRECT_LAN=1` forces
 * direct fetches even on loopback (CORS applies).
 */
export async function pullShotsFromLan(options: PullShotsFromLanOptions): Promise<PullShotsFromLanResult> {
  const warnings: ParseWarning[] = [];
  const errors: ParseResult["errors"] = [];
  const shots: NormalizedShot[] = [];
  const pageOrigin =
    typeof globalThis !== "undefined" && "location" in globalThis ? globalThis.location.origin : null;
  const { apiBase: base, useDirectLanFetch } = resolveLanPullBase({
    controllerBaseUrl: options.baseUrl,
    pageOrigin,
  });
  const fetchImpl: typeof fetch = useDirectLanFetch ? lanFetch : fetch;
  const maxShots = options.maxShots ?? DEFAULT_LAN_IMPORT_MAX_SHOTS;
  const { signal, onImportProgress, onCheckpoint, resume: resumeOpt } = options;
  let resumeDropped = false;

  onImportProgress?.({ phase: "index" });

  if (pageOrigin && !lanImportUsesNextProxy(pageOrigin)) {
    warnings.push({
      message:
        "This tab is not on **localhost** or **127.0.0.1**, so the app talks to the controller **directly** from the browser (CORS applies). Open **`http://localhost:<port>`** on the machine running `next dev`, or set **NEXT_PUBLIC_GAGGIMATE_LAN_PROXY=1** plus **GAGGIMATE_BASE_URL** in `.env.local` and restart.",
    });
  }

  let indexRes: Response;
  try {
    indexRes = await fetchWithRetry(
      fetchImpl,
      `${base}/api/history/index.bin`,
      {
        signal,
        headers: { Accept: "application/octet-stream" },
      },
      { signal },
    );
  } catch (e) {
    errors.push({
      message: useDirectLanFetch
        ? `Cannot reach ${base} (${String(e)}). Allow **local network access** in the browser prompt, check HTTPS→HTTP rules, and ensure the controller is on Wi‑Fi.`
        : `Cannot reach import proxy at ${base} (${String(e)}). If Node cannot reach **gaggimate.local**, set **GAGGIMATE_BASE_URL** to the controller IP in **.env.local** and restart \`next dev\`.`,
    });
    return { shots, warnings, errors, resumeDropped };
  }

  if (indexRes.status === 502) {
    let detail = "";
    try {
      const j = (await indexRes.json()) as { error?: string };
      if (j?.error) detail = ` ${j.error}`;
    } catch {
      /* ignore */
    }
    errors.push({
      message: `Import proxy could not reach the controller (HTTP 502).${detail}`,
    });
    return { shots, warnings, errors, resumeDropped };
  }

  if (indexRes.status === 404) {
    warnings.push({ message: "No index.bin — shot history is empty on the controller." });
    return { shots, warnings, errors, resumeDropped };
  }

  if (!indexRes.ok) {
    errors.push({ message: `index.bin failed: HTTP ${indexRes.status}` });
    return { shots, warnings, errors, resumeDropped };
  }

  const indexBuf = await indexRes.arrayBuffer();
  let list: ReturnType<typeof indexToShotList>;
  try {
    list = indexToShotList(parseBinaryIndex(indexBuf));
  } catch (e) {
    errors.push({ message: `Bad index.bin: ${String(e)}` });
    return { shots, warnings, errors, resumeDropped };
  }

  const slice = list.slice(0, maxShots);
  const total = slice.length;
  const orderedShotIds = slice.map((row) => String((row as unknown as Record<string, unknown>).id ?? ""));

  let resumeMap: Map<string, NormalizedShot> | null = null;
  if (resumeOpt?.orderedShotIds?.length) {
    if (orderedShotIdsMatch(orderedShotIds, resumeOpt.orderedShotIds)) {
      if (resumeOpt.priorShots?.length) {
        resumeMap = new Map(resumeOpt.priorShots.map((s) => [s.id, s]));
      }
      if (resumeOpt.priorWarnings?.length) warnings.push(...resumeOpt.priorWarnings);
    } else {
      resumeDropped = true;
      warnings.push({
        message:
          "Saved import did not match the current controller list (history may have changed). Downloading everything again.",
      });
    }
  }

  onImportProgress?.({ phase: "shots", loaded: 0, total, shotId: "" });

  for (let i = 0; i < slice.length; i++) {
    const listItem = slice[i] as unknown as Record<string, unknown>;
    const id = String(listItem.id ?? "");
    if (!id) {
      onImportProgress?.({ phase: "shots", loaded: i + 1, total, shotId: "—" });
      await onCheckpoint?.({ orderedShotIds, shots: [...shots], warnings: [...warnings] });
      continue;
    }

    if (resumeMap?.has(id)) {
      const s = resumeMap.get(id);
      if (s) shots.push(s);
      onImportProgress?.({ phase: "shots", loaded: i + 1, total, shotId: id });
      await onCheckpoint?.({ orderedShotIds, shots: [...shots], warnings: [...warnings] });
      continue;
    }

    const padded = id.padStart(6, "0");
    try {
      const slogRes = await fetchWithRetry(
        fetchImpl,
        `${base}/api/history/${padded}.slog`,
        {
          signal,
          headers: { Accept: "application/octet-stream" },
        },
        { signal },
      );
      if (!slogRes.ok) {
        warnings.push({ message: `Shot ${id}: HTTP ${slogRes.status} for .slog` });
        continue;
      }
      const slogBuf = await slogRes.arrayBuffer();
      const fullShot = parseBinaryShot(slogBuf, id) as unknown as Record<string, unknown>;
      const notesJson = await loadNotesJson(base, id, signal, fetchImpl);
      const raw = toExportJson(fullShot, listItem, notesJson);
      const n = normalizeShotRecord(raw);
      if (n) shots.push(n);
      else warnings.push({ message: `Shot ${id}: could not normalize` });
    } catch (e) {
      warnings.push({ message: `Shot ${id}: ${String(e)}` });
    }
    onImportProgress?.({ phase: "shots", loaded: i + 1, total, shotId: id });
    await onCheckpoint?.({ orderedShotIds, shots: [...shots], warnings: [...warnings] });
  }

  return { shots: dedupeShots(shots), warnings, errors, resumeDropped };
}
