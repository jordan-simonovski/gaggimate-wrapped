"use client";

import { useCallback, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { mergeParseResults, parseJsonFile } from "@/lib/wrapped/parse";
import type { ParseResult } from "@/lib/wrapped/types";
import { isZipFile, parseZipBuffer } from "@/lib/wrapped/zipImport";
import { REQUIRED_GAGGIMATE_VERSION } from "@/lib/requirements";

export interface FileDropZoneProps {
  onParsed: (result: ParseResult) => void;
}

export function FileDropZone({ onParsed }: FileDropZoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [label, setLabel] = useState<string | null>(null);

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;
      setBusy(true);
      setLabel(`Processing ${list.length} file(s)…`);
      try {
        let merged: ParseResult = {
          shots: [],
          warnings: [],
          errors: [],
        };
        for (const f of list) {
          if (isZipFile(f)) {
            const buf = await f.arrayBuffer();
            const part = parseZipBuffer(buf, f.name);
            merged = mergeParseResults(merged, part);
          } else if (f.name.toLowerCase().endsWith(".json")) {
            const part = await parseJsonFile(f);
            merged = mergeParseResults(merged, part);
          } else {
            merged = mergeParseResults(merged, {
              shots: [],
              warnings: [{ message: `Skipped ${f.name} (not .json or .zip)` }],
              errors: [],
            });
          }
        }
        onParsed(merged);
        setLabel(
          merged.shots.length > 0
            ? `Loaded ${merged.shots.length} shot(s)`
            : "No shots found — check your export",
        );
      } finally {
        setBusy(false);
      }
    },
    [onParsed],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      void processFiles(e.dataTransfer.files);
    },
    [processFiles],
  );

  return (
    <Card className="overflow-hidden border-0 bg-transparent shadow-none">
      <div className="border-gradient-wrapped rounded-2xl bg-black/20 p-[1px] shadow-glow-primary backdrop-blur-sm">
        <div className="rounded-2xl bg-black/35 px-1 pb-1 pt-0">
          <CardHeader className="pb-2">
            <CardTitle className="font-heading text-xl text-foreground md:text-2xl">
              Drop your shot data
            </CardTitle>
            <CardDescription className="text-base text-muted-foreground">
              Files exported from GaggiMate <strong className="text-foreground/90">v{REQUIRED_GAGGIMATE_VERSION}+</strong>{" "}
              (Shot Analyzer or Shot History). One or more{" "}
              <code className="rounded-md bg-white/10 px-1.5 py-0.5 text-xs text-[oklch(0.85_0.12_230)]">.json</code>, or a{" "}
              <code className="rounded-md bg-white/10 px-1.5 py-0.5 text-xs text-[oklch(0.82_0.14_330)]">.zip</code>. Nothing
              uploads.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 px-4 pb-5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".json,.zip,application/json,application/zip"
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                if (e.target.files) void processFiles(e.target.files);
              }}
            />
            <div
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
              className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl bg-gradient-to-br from-[oklch(0.28_0.12_300/0.45)] via-[oklch(0.22_0.08_280/0.35)] to-[oklch(0.25_0.1_160/0.25)] px-4 py-10 text-center ring-1 ring-inset ring-white/15 transition hover:ring-[oklch(0.72_0.19_145/0.5)]"
            >
              <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[oklch(0.7_0.2_330)] to-[oklch(0.72_0.19_145)] p-0.5 shadow-glow-primary">
                <div className="flex size-full items-center justify-center rounded-[0.9rem] bg-black/40 backdrop-blur-sm">
                  <Upload className="size-7 text-white" aria-hidden />
                </div>
              </div>
              <p className="font-medium text-foreground">Drag & drop here, or click to choose</p>
              <p className="mt-1 text-sm text-muted-foreground">JSON exports or a zip of many files</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                size="default"
                disabled={busy}
                className="font-heading border-white/15 bg-white/10 font-semibold hover:bg-white/20"
                onClick={() => fileInputRef.current?.click()}
              >
                Choose files
              </Button>
              {label ? (
                <span className="text-sm font-medium text-[oklch(0.78_0.12_85)]">{label}</span>
              ) : null}
            </div>
          </CardContent>
        </div>
      </div>
    </Card>
  );
}
