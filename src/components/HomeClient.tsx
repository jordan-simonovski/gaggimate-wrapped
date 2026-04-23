"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ShotImportSection } from "@/components/wrapped/ShotImportSection";
import { WrappedSlideshow } from "@/components/wrapped/WrappedSlideshow";
import {
  buildSlides,
  computeMetrics,
  filterShotsByYear,
  mergeParseResults,
} from "@/lib/wrapped";
import type { ParseResult, RoastProfile } from "@/lib/wrapped/types";
import { Cpu, Sparkles } from "lucide-react";
import { GAGGIMATE_RELEASE_URL, REQUIRED_GAGGIMATE_VERSION } from "@/lib/requirements";

const YEARS = [2026, 2025, 2024, 2023, 2022, 2021];

const ROAST_PROFILES: { value: RoastProfile; label: string; description: string }[] = [
  { value: "light", label: "Light roast", description: "Gentle teasing, workplace-safe." },
  { value: "medium", label: "Medium roast", description: "Default snark — a little spicy." },
  { value: "dark", label: "Dark roast", description: "Strong language & darker humour." },
];

/** UTC calendar year — matches server and client (avoids hydration mismatch from local vs server TZ). */
function currentUtcYear(): number {
  return new Date().getUTCFullYear();
}

export function HomeClient() {
  const [year, setYear] = useState(() => currentUtcYear());
  const [roastProfile, setRoastProfile] = useState<RoastProfile>("medium");
  const [parse, setParse] = useState<ParseResult | null>(null);
  const [showWrapped, setShowWrapped] = useState(false);

  const onParsed = useCallback((r: ParseResult) => {
    setParse((prev) => (prev ? mergeParseResults(prev, r) : r));
    setShowWrapped(false);
  }, []);

  const filteredAndMetrics = useMemo(() => {
    if (!parse) return { shots: [], metrics: null as ReturnType<typeof computeMetrics> | null };
    const shots = filterShotsByYear(parse.shots, year);
    const metrics = computeMetrics(shots, year);
    return { shots, metrics };
  }, [parse, year]);

  const slides = useMemo(() => {
    if (!filteredAndMetrics.metrics) return [];
    return buildSlides(filteredAndMetrics.metrics, {
      shots: filteredAndMetrics.shots,
      roastProfile,
    });
  }, [filteredAndMetrics.metrics, filteredAndMetrics.shots, roastProfile]);

  const canGenerate = parse && parse.shots.length > 0;

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col gap-10 px-4 py-14 md:gap-12 md:py-20">
      <header className="space-y-4 text-center sm:text-left">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm sm:text-sm">
            <Sparkles className="size-3.5 text-[oklch(0.78_0.16_85)]" aria-hidden />
            Parody — not affiliated with Spotify
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[oklch(0.72_0.19_145/0.45)] bg-[oklch(0.18_0.06_145/0.4)] px-3 py-1 text-xs font-medium text-foreground/90 backdrop-blur-sm sm:text-sm">
            <Cpu className="size-3.5 text-[oklch(0.78_0.16_145)]" aria-hidden />
            Requires GaggiMate{" "}
            <a
              href={GAGGIMATE_RELEASE_URL}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[oklch(0.82_0.14_145)] underline underline-offset-2 hover:text-white"
            >
              v{REQUIRED_GAGGIMATE_VERSION}+
            </a>
          </div>
        </div>
        <h1 className="font-heading text-5xl font-extrabold tracking-tight md:text-6xl lg:text-7xl">
          <span className="text-gradient-wrapped">Gaggimate</span>
          <br />
          <span className="text-foreground">Wrapped</span>
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground md:text-xl">
          Your year in espresso—summarized with attitude.
        </p>
      </header>

      <ShotImportSection onParsed={onParsed} />

      <div className="flex flex-col gap-4 rounded-2xl border-gradient-wrapped p-5 shadow-glow-primary sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:gap-6">
          <div className="space-y-2">
            <Label htmlFor="year" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Review year
            </Label>
            <Select
              value={String(year)}
              onValueChange={(v) => {
                setYear(Number(v));
                setShowWrapped(false);
              }}
            >
              <SelectTrigger
                id="year"
                className="h-11 w-full border-white/20 bg-black/20 font-heading text-lg font-semibold backdrop-blur-sm sm:w-[200px]"
              >
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent className="border-white/15 backdrop-blur-xl">
                {YEARS.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-0 flex-1 space-y-2 sm:max-w-sm">
            <Label
              htmlFor="roast-profile"
              className="text-xs font-semibold uppercase tracking-widest text-muted-foreground"
            >
              Roast profile
            </Label>
            <Select
              value={roastProfile}
              onValueChange={(v) => {
                setRoastProfile(v as RoastProfile);
                setShowWrapped(false);
              }}
            >
              <SelectTrigger
                id="roast-profile"
                className="h-11 w-full border-white/20 bg-black/20 font-heading text-base font-semibold backdrop-blur-sm"
              >
                <SelectValue placeholder="Tone" />
              </SelectTrigger>
              <SelectContent className="border-white/15 backdrop-blur-xl">
                {ROAST_PROFILES.map((p) => (
                  <SelectItem key={p.value} value={p.value} title={p.description}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {ROAST_PROFILES.find((p) => p.value === roastProfile)?.description}
            </p>
          </div>
        </div>
        <Button
          type="button"
          disabled={!canGenerate}
          onClick={() => setShowWrapped(true)}
          size="lg"
          className="font-heading h-12 shrink-0 px-8 text-base font-bold shadow-glow-primary"
        >
          Generate Wrapped
        </Button>
      </div>

      {parse ? (
        <div className="rounded-2xl border border-white/10 bg-black/25 p-5 text-sm text-muted-foreground backdrop-blur-md">
          <p className="text-foreground/90">
            <strong className="font-heading text-[oklch(0.85_0.18_145)]">{parse.shots.length}</strong>{" "}
            shot(s) loaded total;{" "}
            <strong className="font-heading text-[oklch(0.82_0.14_330)]">
              {filteredAndMetrics.shots.length}
            </strong>{" "}
            in {year}.
          </p>
          {parse.errors.length > 0 ? (
            <ul className="mt-2 list-inside list-disc text-destructive">
              {parse.errors.map((e, i) => (
                <li key={`e-${i}`}>{e.filename ? `${e.filename}: ` : ""}{e.message}</li>
              ))}
            </ul>
          ) : null}
          {parse.warnings.length > 0 ? (
            <ul className="mt-2 list-inside list-disc opacity-90">
              {parse.warnings.map((w, i) => (
                <li key={`w-${i}`}>{w.filename ? `${w.filename}: ` : ""}{w.message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {showWrapped && filteredAndMetrics.metrics ? (
        <section className="space-y-6" aria-labelledby="wrapped-heading">
          <h2 id="wrapped-heading" className="sr-only">
            Your {year} Wrapped
          </h2>
          <WrappedSlideshow slides={slides} year={year} onClose={() => setShowWrapped(false)} />
        </section>
      ) : null}

      <footer className="border-t border-white/10 pt-10 text-center text-xs text-muted-foreground">
        <p className="max-w-md mx-auto leading-relaxed">
          Data never leaves your browser. GaggiMate is a third-party project — see{" "}
          <a
            href="https://github.com/jniebuhr/gaggimate"
            className="font-medium text-[oklch(0.78_0.12_230)] underline underline-offset-2 hover:text-foreground"
            target="_blank"
            rel="noreferrer"
          >
            jniebuhr/gaggimate
          </a>
          . LAN proxy: README.
        </p>
      </footer>
    </div>
  );
}
