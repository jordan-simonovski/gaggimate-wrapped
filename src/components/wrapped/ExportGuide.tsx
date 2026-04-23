"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Copy, Check } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DEFAULT_GAGGIMATE_HOST,
  GAGGIMATE_RELEASE_URL,
  REQUIRED_GAGGIMATE_VERSION,
} from "@/lib/requirements";

function normalizeHost(raw: string): string {
  const t = raw.trim();
  if (!t) return "";
  return t.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
}

function hostOrDefault(raw: string): string {
  const h = normalizeHost(raw);
  return h || DEFAULT_GAGGIMATE_HOST;
}

export function ExportGuide() {
  const [hostInput, setHostInput] = useState<string>(DEFAULT_GAGGIMATE_HOST);
  const [copied, setCopied] = useState<"analyzer" | "home" | null>(null);

  const host = useMemo(() => hostOrDefault(hostInput), [hostInput]);

  const webUiUrl = useMemo(() => `http://${host}/`, [host]);

  const analyzerUrl = useMemo(() => `http://${host}/analyzer`, [host]);

  const copyAnalyzer = () => {
    void navigator.clipboard.writeText(analyzerUrl).then(() => {
      setCopied("analyzer");
      setTimeout(() => setCopied(null), 2000);
    });
  };

  const copyHome = () => {
    void navigator.clipboard.writeText(webUiUrl).then(() => {
      setCopied("home");
      setTimeout(() => setCopied(null), 2000);
    });
  };

  return (
    <Accordion defaultValue={[]} className="w-full overflow-hidden rounded-2xl border-0 shadow-none">
      <div className="border-gradient-wrapped rounded-2xl bg-black/20 p-[1px] backdrop-blur-sm">
        <AccordionItem value="howto" className="rounded-2xl border-none bg-black/30 px-1">
          <AccordionTrigger className="font-heading px-4 py-4 text-left text-base font-semibold text-foreground hover:no-underline md:px-5 md:py-5">
            How do I export my shots from GaggiMate?
          </AccordionTrigger>
          <AccordionContent className="space-y-6 px-4 pb-5 text-sm text-muted-foreground md:px-5">
            <p className="rounded-xl border border-[oklch(0.72_0.19_145/0.4)] bg-[oklch(0.2_0.08_145/0.35)] px-3 py-2 text-xs leading-relaxed text-foreground/95 md:text-sm">
              <strong className="text-[oklch(0.85_0.16_145)]">GaggiMate {REQUIRED_GAGGIMATE_VERSION}+ required.</strong>{" "}
              Older kits (e.g. 1.7.x) do not include the <strong>Shot Analyzer</strong> web bundle. Upgrade controller
              and display per{" "}
              <a
                href="https://gaggimate.eu/"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[oklch(0.78_0.12_230)] underline underline-offset-2"
              >
                gaggimate.eu
              </a>{" "}
              — release{" "}
              <a
                href={GAGGIMATE_RELEASE_URL}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[oklch(0.78_0.12_230)] underline underline-offset-2"
              >
                v{REQUIRED_GAGGIMATE_VERSION}
              </a>
              .
            </p>

            <p>
              Exports come from the <strong className="text-[oklch(0.88_0.1_330)]">GaggiMate web UI</strong> on your
              machine — not this site. Steps below assume{" "}
              <strong className="text-foreground">{REQUIRED_GAGGIMATE_VERSION}+</strong>.
            </p>

            <ol className="list-inside list-decimal space-y-3 pl-1 text-foreground/95">
              <li>Same Wi‑Fi as your GaggiMate setup.</li>
              <li>
                Open <strong>Shot Analyzer</strong> using the quick links below (default{" "}
                <code className="rounded-md bg-white/10 px-1.5 py-0.5 text-xs">http://{DEFAULT_GAGGIMATE_HOST}/analyzer</code>
                ). If <code className="text-xs">.local</code> does not resolve, set your controller&apos;s IP or hostname
                in the override field.
              </li>
              <li>
                In the <strong>Library</strong>, pick shots (filter by GaggiMate source if needed), then{" "}
                <strong>Export</strong> per row or <strong>Export all</strong> on the filtered list. Allow multiple
                downloads when the browser asks.
              </li>
              <li>
                Or use <strong>Shot History</strong> in the sidebar: per-row <strong>export</strong> for individual{" "}
                <code className="text-xs">.json</code> files.
              </li>
              <li>
                <strong>Or</strong> use <strong>Automatic</strong> import on this page (same Wi‑Fi). Chromium may prompt
                for <em>local network access</em> the first time; it calls the controller API Shot Analyzer uses (
                <code className="text-xs">index.bin</code>, <code className="text-xs">.slog</code>, optional{" "}
                <code className="text-xs">.json</code> notes) — no hand-exported files.
              </li>
              <li>
                <strong>Or</strong> choose <strong>Manual</strong> and drop exports (or a <code className="text-xs">.zip</code>) into the import zone, then select your year.
              </li>
            </ol>

            <div className="space-y-3 rounded-xl border border-white/10 bg-gradient-to-br from-[oklch(0.3_0.1_290/0.5)] to-[oklch(0.25_0.08_260/0.4)] p-4">
              <div className="space-y-2">
                <Label htmlFor="gm-host" className="text-foreground">
                  Host override (optional)
                </Label>
                <p className="text-xs text-muted-foreground">
                  Defaults to <code className="rounded bg-white/10 px-1">{DEFAULT_GAGGIMATE_HOST}</code> — works for many
                  setups via mDNS. If that fails, use e.g. <code className="rounded bg-white/10 px-1">192.168.1.42</code>.
                </p>
                <Input
                  id="gm-host"
                  name="gm-host"
                  placeholder={DEFAULT_GAGGIMATE_HOST}
                  value={hostInput}
                  onChange={(e) => setHostInput(e.target.value)}
                  autoComplete="off"
                  className="w-full border-white/20 bg-black/30 font-mono text-sm"
                />
              </div>

              <div className="space-y-2 rounded-lg border border-white/10 bg-black/20 p-3">
                <p className="text-xs font-medium text-foreground">Shot Analyzer (direct)</p>
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <Link
                    href={analyzerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 flex-1 items-center justify-center rounded-md border border-[oklch(0.72_0.19_145/0.5)] bg-gradient-to-r from-[oklch(0.35_0.12_145)] to-[oklch(0.28_0.1_160)] px-4 py-2 text-center font-heading font-semibold text-white hover:opacity-95 sm:flex-none"
                  >
                    Open Shot Analyzer
                  </Link>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="gap-1.5 border-white/15 bg-white/10 font-semibold hover:bg-white/20"
                    onClick={copyAnalyzer}
                  >
                    {copied === "analyzer" ? (
                      <>
                        <Check className="size-4 text-[oklch(0.72_0.19_145)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-4" />
                        Copy analyzer URL
                      </>
                    )}
                  </Button>
                </div>
                <p className="break-all font-mono text-[0.7rem] leading-snug text-[oklch(0.78_0.12_230)]">
                  {analyzerUrl}
                </p>
                <p className="text-xs text-muted-foreground">
                  If this URL shows a blank or 404 page, use <strong className="text-foreground/90">Open home</strong>{" "}
                  below and choose <strong>Shot Analyzer</strong> in the sidebar.
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-white/10 bg-black/15 p-3">
                <p className="text-xs font-medium text-foreground">Web UI home (fallback)</p>
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <Link
                    href={webUiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 flex-1 items-center justify-center rounded-md border border-white/20 bg-white/10 px-4 py-2 text-center text-sm font-medium text-foreground hover:bg-white/15 sm:flex-none"
                  >
                    Open home
                  </Link>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="gap-1.5 border-white/15 bg-white/5 font-medium hover:bg-white/10"
                    onClick={copyHome}
                  >
                    {copied === "home" ? (
                      <>
                        <Check className="size-4 text-[oklch(0.72_0.19_145)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-4" />
                        Copy home URL
                      </>
                    )}
                  </Button>
                </div>
                <p className="break-all font-mono text-[0.7rem] text-muted-foreground">{webUiUrl}</p>
              </div>

              <p className="text-xs text-muted-foreground/90">
                Links are built only in your browser — nothing is fetched from your network from this page.
              </p>
            </div>

            <p className="text-xs leading-relaxed opacity-90">
              Hardware docs:{" "}
              <a
                href="https://gaggimate.eu/"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[oklch(0.78_0.14_330)] underline underline-offset-2 hover:text-foreground"
              >
                gaggimate.eu
              </a>
              {" · "}
              <a
                href="https://github.com/jniebuhr/gaggimate"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[oklch(0.75_0.12_230)] underline underline-offset-2 hover:text-foreground"
              >
                Source
              </a>
            </p>
          </AccordionContent>
        </AccordionItem>
      </div>
    </Accordion>
  );
}
