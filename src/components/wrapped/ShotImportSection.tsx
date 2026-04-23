"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { Download, ExternalLink, Loader2 } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { ExportGuide } from "@/components/wrapped/ExportGuide";
import { FileDropZone } from "@/components/wrapped/FileDropZone";
import { DEFAULT_GAGGIMATE_HOST } from "@/lib/requirements";
import {
  clearLanImportCheckpoint,
  DEFAULT_LAN_IMPORT_MAX_SHOTS,
  lanImportUsesNextProxy,
  loadLanImportCheckpoint,
  makeLanImportKey,
  normalizeLanHttpBase,
  pullShotsFromLan,
  saveLanImportCheckpoint,
  type LanImportCheckpointData,
} from "@/lib/gaggimate-lan";
import type { ParseResult } from "@/lib/wrapped/types";
import { cn } from "@/lib/utils";

type ShotImportMode = "auto" | "manual";

type LanImportBarState =
  | { kind: "idle" }
  | { kind: "index" }
  | { kind: "shots"; loaded: number; total: number; shotId: string };

export interface ShotImportSectionProps {
  onParsed: (result: ParseResult) => void;
}

const LAN_MAX_SLIDER = 800;
const LAN_MIN_SLIDER = 25;
const LAN_SLIDER_STEP = 25;

export function ShotImportSection({ onParsed }: ShotImportSectionProps) {
  const groupId = useId();
  const [mode, setMode] = useState<ShotImportMode>("auto");
  const [host, setHost] = useState(`http://${DEFAULT_GAGGIMATE_HOST}`);
  const [maxShotsLimit, setMaxShotsLimit] = useState(DEFAULT_LAN_IMPORT_MAX_SHOTS);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lanBar, setLanBar] = useState<LanImportBarState>({ kind: "idle" });
  const [savedCheckpoint, setSavedCheckpoint] = useState<LanImportCheckpointData | null>(null);

  const base = normalizeLanHttpBase(host);
  const analyzerUrl = `${base}/analyzer`;

  const pageOrigin = typeof window !== "undefined" ? window.location.origin : null;
  const useDirectLanFetch = !lanImportUsesNextProxy(pageOrigin);
  const checkpointKey = useMemo(
    () => makeLanImportKey(base, maxShotsLimit, useDirectLanFetch),
    [base, maxShotsLimit, useDirectLanFetch],
  );

  useEffect(() => {
    if (mode !== "auto" || typeof window === "undefined") return;
    let cancelled = false;
    void loadLanImportCheckpoint(checkpointKey).then((d) => {
      if (cancelled || !d || d.complete) return;
      if (d.shots.length > 0 && d.shots.length < d.orderedShotIds.length) {
        setSavedCheckpoint(d);
      } else {
        setSavedCheckpoint(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [mode, checkpointKey]);

  const refreshCheckpointBanner = useCallback(async () => {
    const d = await loadLanImportCheckpoint(checkpointKey);
    if (d && !d.complete && d.shots.length > 0 && d.shots.length < d.orderedShotIds.length) {
      setSavedCheckpoint(d);
    } else {
      setSavedCheckpoint(null);
    }
  }, [checkpointKey]);

  const discardSavedImport = useCallback(async () => {
    await clearLanImportCheckpoint(checkpointKey);
    setSavedCheckpoint(null);
  }, [checkpointKey]);

  const importFromController = useCallback(
    async (resumeData: LanImportCheckpointData | null) => {
      setBusy(true);
      setError(null);
      setProgress(null);
      setLanBar({ kind: "idle" });
      if (!resumeData) {
        await clearLanImportCheckpoint(checkpointKey);
      }
      try {
        const result = await pullShotsFromLan({
          baseUrl: base,
          maxShots: maxShotsLimit,
          resume: resumeData
            ? {
                orderedShotIds: resumeData.orderedShotIds,
                priorShots: resumeData.shots,
                priorWarnings: resumeData.warnings,
              }
            : undefined,
          onImportProgress: (p) => {
            if (p.phase === "index") {
              setLanBar({ kind: "index" });
              setProgress("Reading shot index from controller…");
              return;
            }
            const { loaded, total, shotId } = p;
            const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
            setLanBar({ kind: "shots", loaded, total, shotId });
            if (total === 0) {
              setProgress("No shots in index.");
            } else if (loaded === 0) {
              setProgress(`Downloading ${total} shot file(s) (.slog + optional notes)…`);
            } else {
              setProgress(
                shotId
                  ? `${pct}% — shot ${shotId} (${loaded}/${total})`
                  : `${pct}% — starting downloads (${total} total)`,
              );
            }
          },
          onCheckpoint: async (payload) => {
            await saveLanImportCheckpoint(checkpointKey, {
              ...payload,
              complete: false,
              updatedAt: Date.now(),
            });
          },
        });
        if (result.resumeDropped) {
          await clearLanImportCheckpoint(checkpointKey);
          setSavedCheckpoint(null);
        }
        if (result.errors.length > 0) {
          setError(
            [...result.errors.map((e) => e.message), ...result.warnings.map((w) => w.message)].join("\n\n"),
          );
        } else if (result.warnings.length > 0 && result.shots.length === 0) {
          setError(result.warnings.map((w) => w.message).join("\n\n"));
        }
        if (result.shots.length === 0 && result.errors.length === 0 && result.warnings.length === 0) {
          setError("No shots returned. Is shot history empty on the controller?");
        }
        if (result.shots.length > 0) {
          onParsed(result);
          setProgress(`Imported ${result.shots.length} shot(s).`);
          await clearLanImportCheckpoint(checkpointKey);
          setSavedCheckpoint(null);
        }
      } catch (e) {
        setError(String(e));
      } finally {
        setBusy(false);
        await refreshCheckpointBanner();
      }
    },
    [base, maxShotsLimit, onParsed, checkpointKey, refreshCheckpointBanner],
  );

  const showLanBar = busy && (lanBar.kind === "index" || lanBar.kind === "shots");
  const shotProgressPct =
    lanBar.kind === "shots" && lanBar.total > 0
      ? Math.min(100, Math.round((lanBar.loaded / lanBar.total) * 100))
      : lanBar.kind === "shots" && lanBar.total === 0
        ? 100
        : 0;

  return (
    <fieldset className="space-y-5 rounded-2xl border border-white/10 bg-black/15 p-5 backdrop-blur-sm">
      <legend className="font-heading px-1 text-base font-semibold text-foreground">Import shots</legend>

      <div
        role="radiogroup"
        aria-labelledby={`${groupId}-label`}
        className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3"
      >
        <span id={`${groupId}-label`} className="sr-only">
          Import method
        </span>
        <label
          className={cn(
            "flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-3 text-sm transition-colors sm:min-w-[200px]",
            mode === "auto"
              ? "border-[oklch(0.72_0.19_145/0.55)] bg-[oklch(0.22_0.08_145/0.35)] text-foreground"
              : "border-white/15 bg-black/25 text-muted-foreground hover:border-white/25",
          )}
        >
          <input
            type="radio"
            name={`import-mode-${groupId}`}
            className="size-4 accent-[oklch(0.72_0.19_145)]"
            checked={mode === "auto"}
            onChange={() => setMode("auto")}
          />
          <span>
            <span className="font-medium text-foreground">Automatic</span>
            <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
              From controller (same Wi‑Fi, Chromium local-network prompt)
            </span>
          </span>
        </label>
        <label
          className={cn(
            "flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-3 text-sm transition-colors sm:min-w-[200px]",
            mode === "manual"
              ? "border-[oklch(0.65_0.22_330/0.5)] bg-[oklch(0.22_0.08_300/0.3)] text-foreground"
              : "border-white/15 bg-black/25 text-muted-foreground hover:border-white/25",
          )}
        >
          <input
            type="radio"
            name={`import-mode-${groupId}`}
            className="size-4 accent-[oklch(0.65_0.22_330)]"
            checked={mode === "manual"}
            onChange={() => setMode("manual")}
          />
          <span>
            <span className="font-medium text-foreground">Manual</span>
            <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
              Drop exported .json or .zip from your computer
            </span>
          </span>
        </label>
      </div>

      {mode === "auto" ? (
        <div className="space-y-4 rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Pulls shot history from your GaggiMate over Wi‑Fi — the same library as in{" "}
            <strong className="text-foreground/90">Shot Analyzer</strong>, without exporting files first.
          </p>
          {savedCheckpoint ? (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-lg border border-[oklch(0.72_0.19_145/0.45)] bg-[oklch(0.2_0.08_145/0.35)] p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="text-xs leading-relaxed text-foreground/95">
                <strong className="font-semibold">Saved import progress:</strong>{" "}
                {savedCheckpoint.shots.length}/{savedCheckpoint.orderedShotIds.length} shots in this browser. You can
                resume after a disconnect or slow controller timeout.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  className="border-0 bg-[oklch(0.55_0.18_145)] font-medium text-white hover:opacity-95"
                  onClick={() => void importFromController(savedCheckpoint)}
                >
                  Resume import
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void discardSavedImport()}>
                  Discard saved
                </Button>
              </div>
            </div>
          ) : null}
          <Accordion defaultValue={[]} className="w-full overflow-hidden rounded-lg border border-white/10 bg-black/25">
            <AccordionItem value="auto-import-technical" className="border-none">
              <AccordionTrigger className="px-3 py-3 text-left text-sm font-medium text-foreground hover:no-underline">
                Technical details (networking and endpoints)
              </AccordionTrigger>
              <AccordionContent className="px-3 pt-0 pb-3">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Fetches the same shot history the <strong className="text-foreground/90">Shot Analyzer</strong> uses (
                  <code className="rounded bg-white/10 px-1 text-[0.65rem]">/api/history/index.bin</code>, then each{" "}
                  <code className="rounded bg-white/10 px-1 text-[0.65rem]">.slog</code> + optional{" "}
                  <code className="rounded bg-white/10 px-1 text-[0.65rem]">.json</code> notes). Your browser turns that
                  into Wrapped-ready shots — no hand-exported files. The{" "}
                  <code className="text-[0.65rem]">/analyzer</code> page is the UI; this button talks to the API directly.
                  On <strong className="text-foreground/90">localhost / 127.0.0.1</strong>, automatic import uses this
                  app at <code className="rounded bg-white/10 px-1 text-[0.65rem]">/api/gaggi</code> (server defaults to{" "}
                  <code className="rounded bg-white/10 px-1 text-[0.65rem]">http://{DEFAULT_GAGGIMATE_HOST}</code>;
                  override with <code className="rounded bg-white/10 px-1 text-[0.65rem]">GAGGIMATE_BASE_URL</code> in{" "}
                  <code className="rounded bg-white/10 px-1 text-[0.65rem]">.env.local</code> if needed, restart dev) so
                  the controller does not need CORS. From another host (e.g. LAN IP), set{" "}
                  <code className="rounded bg-white/10 px-1 text-[0.65rem]">NEXT_PUBLIC_GAGGIMATE_LAN_PROXY=1</code> or
                  use manual export.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          <div className="space-y-3 rounded-lg border border-white/10 bg-black/25 p-3">
            <div className="flex items-baseline justify-between gap-2">
              <Label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Max shots (newest first)
              </Label>
              <span className="font-mono text-xs tabular-nums text-foreground">{maxShotsLimit}</span>
            </div>
            <Slider
              disabled={busy}
              min={LAN_MIN_SLIDER}
              max={LAN_MAX_SLIDER}
              step={LAN_SLIDER_STEP}
              value={[maxShotsLimit]}
              onValueChange={(v) => {
                const n = Array.isArray(v) ? v[0] : v;
                if (typeof n === "number" && !Number.isNaN(n)) setMaxShotsLimit(n);
              }}
              className="w-full"
            />
            <p className="text-[0.65rem] leading-snug text-muted-foreground">
              Each shot is two slow requests (.slog + optional .json). Large values take several minutes on the
              controller.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1 space-y-1.5">
              <Label htmlFor="lan-host" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Controller base URL
              </Label>
              <Input
                id="lan-host"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder={`http://${DEFAULT_GAGGIMATE_HOST}`}
                disabled={busy}
                className="border-white/20 bg-black/30 font-mono text-sm"
                autoComplete="url"
                spellCheck={false}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                disabled={busy}
                className="gap-2 border-0 bg-gradient-to-r from-[oklch(0.55_0.22_330)] to-[oklch(0.65_0.2_145)] font-heading font-bold text-white hover:opacity-95"
                onClick={() => void importFromController(null)}
              >
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
                Import from controller
              </Button>
              <a
                href={analyzerUrl}
                target="_blank"
                rel="noreferrer"
                className={cn(
                  buttonVariants({ variant: "outline", size: "default" }),
                  "inline-flex gap-1.5 border-white/20 bg-black/30 font-medium hover:bg-white/10",
                )}
              >
                Open /analyzer
                <ExternalLink className="size-3.5 opacity-80" aria-hidden />
              </a>
            </div>
          </div>
          {showLanBar ? (
            <div className="space-y-2" aria-live="polite">
              {lanBar.kind === "index" ? (
                <>
                  <div className="flex justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">Shot index</span>
                  </div>
                  <div
                    className="relative h-2 w-full overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-busy="true"
                    aria-label="Loading shot index"
                  >
                    <div className="absolute inset-y-0 left-0 w-[40%] rounded-full bg-primary motion-safe:animate-pulse" />
                  </div>
                </>
              ) : (
                <Progress value={shotProgressPct} className="w-full flex-col gap-1.5">
                  <div className="flex w-full min-w-0 items-center justify-between gap-2">
                    <ProgressLabel className="truncate text-xs font-medium text-muted-foreground">
                      {lanBar.shotId ? `Shot ${lanBar.shotId}` : "Downloading shots"}
                    </ProgressLabel>
                    <ProgressValue className="shrink-0 text-xs tabular-nums text-muted-foreground" />
                  </div>
                </Progress>
              )}
            </div>
          ) : null}
          {progress ? <p className="text-xs text-[oklch(0.78_0.12_85)]">{progress}</p> : null}
          {error ? <p className="text-xs text-destructive whitespace-pre-wrap">{error}</p> : null}
        </div>
      ) : (
        <div className="space-y-5">
          <ExportGuide />
          <FileDropZone onParsed={onParsed} />
        </div>
      )}
    </fieldset>
  );
}
