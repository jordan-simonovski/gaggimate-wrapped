import { DEFAULT_GAGGIMATE_HOST } from "@/lib/requirements";
import type { NormalizedShot, ParseWarning } from "@/lib/wrapped/types";

function normalizeControllerBaseForKey(raw: string): string {
  const t = raw.trim();
  if (!t) return `http://${DEFAULT_GAGGIMATE_HOST}`;
  const withProto = /^https?:\/\//i.test(t) ? t : `http://${t}`;
  return withProto.replace(/\/$/, "");
}

const DB_NAME = "gaggimate-wrapped-lan-import";
const DB_VERSION = 1;
const STORE = "checkpoints";

export const LAN_CHECKPOINT_VERSION = 1 as const;

export type LanImportCheckpointData = {
  version: typeof LAN_CHECKPOINT_VERSION;
  orderedShotIds: string[];
  shots: NormalizedShot[];
  warnings: ParseWarning[];
  /** True once a run finished successfully (record may be deleted immediately after). */
  complete: boolean;
  updatedAt: number;
};

/** Stable key for this machine + controller URL + path mode + cap. */
export function makeLanImportKey(
  controllerBaseUrl: string,
  maxShots: number,
  useDirectLanFetch: boolean,
): string {
  return `v${LAN_CHECKPOINT_VERSION}:${useDirectLanFetch ? "d" : "p"}:${normalizeControllerBaseForKey(controllerBaseUrl)}:${maxShots}`;
}

export function orderedShotIdsMatch(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("indexedDB is not available"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("indexedDB open failed"));
  });
}

export async function saveLanImportCheckpoint(key: string, data: Omit<LanImportCheckpointData, "version">): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  const row: LanImportCheckpointData = { version: LAN_CHECKPOINT_VERSION, ...data };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("checkpoint write failed"));
    tx.onabort = () => reject(tx.error ?? new Error("checkpoint write aborted"));
    tx.objectStore(STORE).put(row, key);
  });
}

export async function loadLanImportCheckpoint(key: string): Promise<LanImportCheckpointData | null> {
  if (typeof indexedDB === "undefined") return null;
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => {
        const v = req.result as LanImportCheckpointData | undefined;
        if (!v || v.version !== LAN_CHECKPOINT_VERSION) resolve(null);
        else resolve(v);
      };
      req.onerror = () => reject(req.error ?? new Error("checkpoint read failed"));
    });
  } catch {
    return null;
  }
}

export async function clearLanImportCheckpoint(key: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("checkpoint delete failed"));
      tx.objectStore(STORE).delete(key);
    });
  } catch {
    /* ignore */
  }
}
