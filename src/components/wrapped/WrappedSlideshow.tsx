"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { toPng } from "html-to-image";
import { ChevronLeft, ChevronRight, Download, RectangleVertical, Square } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { WrappedShareHighlight, WrappedSlide } from "@/lib/wrapped/roasts";

const SLIDE_GRADIENTS = [
  "from-[#2d1b4e] via-[#1a0a2e] to-[#0d0221]",
  "from-[#0f2942] via-[#0a1628] to-[#050d18]",
  "from-[#1a3d2e] via-[#0d2319] to-[#061910]",
  "from-[#4a1942] via-[#2a0f24] to-[#140818]",
  "from-[#3d2a1a] via-[#23180f] to-[#120c08]",
] as const;

function slideGradientClass(i: number): string {
  return SLIDE_GRADIENTS[i % SLIDE_GRADIENTS.length]!;
}

function solidBgForGradient(gClass: string): string {
  if (gClass.includes("#2d1b4e")) return "#1a0a2e";
  if (gClass.includes("#0f2942")) return "#0a1628";
  if (gClass.includes("#1a3d2e")) return "#0d2319";
  if (gClass.includes("#4a1942")) return "#2a0f24";
  return "#23180f";
}

/** Outro body + highlights + export CTAs: single source for live slide and PNG export. */
function OutroSlideMainContent({
  slide,
  onExportSquare,
  onExportReels,
  exportReplica,
}: {
  slide: WrappedSlide;
  onExportSquare?: () => void;
  onExportReels?: () => void;
  /** Off-screen export clone: no share buttons (PNG is the share asset). */
  exportReplica?: boolean;
}) {
  return (
    <>
      {slide.stat ? (
        <p className="bg-gradient-to-br from-[#bef264] via-[#f472b6] to-[#38bdf8] bg-clip-text font-heading text-6xl font-extrabold tabular-nums tracking-tighter text-transparent drop-shadow-sm md:text-7xl">
          {slide.stat}
        </p>
      ) : null}
      <p className="text-pretty text-base leading-relaxed text-white/85 md:text-lg">{slide.body}</p>
      {slide.highlights && slide.highlights.length > 0 ? (
        <div className="space-y-3 border-t border-white/10 pt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">Shareable highlights</p>
          <ul className="space-y-2.5 text-left text-sm text-white/85 md:text-base">
            {slide.highlights.map((h) => (
              <li
                key={h.label}
                className="flex justify-between gap-4 border-b border-white/5 pb-2 last:border-0"
              >
                <span className="text-white/55">{h.label}</span>
                <span className="shrink-0 font-semibold text-white">{h.value}</span>
              </li>
            ))}
          </ul>
          {!exportReplica ? (
            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:flex-wrap">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="gap-2 border border-white/20 bg-white/10 font-heading text-white hover:bg-white/20"
                onClick={() => onExportSquare?.()}
              >
                <Square className="size-4" aria-hidden />
                Square 1080×1080
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="gap-2 border border-white/20 bg-white/10 font-heading text-white hover:bg-white/20"
                onClick={() => onExportReels?.()}
              >
                <RectangleVertical className="size-4" aria-hidden />
                Reels 1080×1920
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

/** Same shell as the live slide card, for pixel-matched share exports. */
function OutroExportCardShell({
  innerRef,
  slide,
  gradientClass,
  backgroundColor,
  exportKind,
}: {
  innerRef?: RefObject<HTMLDivElement | null>;
  slide: WrappedSlide;
  gradientClass: string;
  backgroundColor: string;
  exportKind: "square" | "reels";
}) {
  const W = 1080;
  const H = exportKind === "square" ? 1080 : 1920;
  /** max-w-lg (32rem) design width, scaled to fit canvas */
  const designW = 448;
  const approxContentH = 1020;
  const scale =
    exportKind === "reels"
      ? Math.min(W / designW, (H * 0.95) / approxContentH)
      : W / designW;

  return (
    <div
      ref={innerRef}
      className="box-border overflow-hidden"
      style={{ width: W, height: H, backgroundColor }}
    >
      <div className="flex h-full w-full items-center justify-center">
        <div
          className="flex shrink-0 items-center justify-center"
          style={{ width: designW, transform: `scale(${scale})`, transformOrigin: "center center" }}
        >
          <div className={`rounded-3xl bg-gradient-to-br ${gradientClass} p-[2px] shadow-2xl ring-1 ring-white/20`}>
            <div className="rounded-[22px] bg-black/25 p-6 backdrop-blur-[2px] md:p-8">
              <Card className="border-0 bg-transparent shadow-none">
                <CardHeader className="space-y-2 pb-3">
                  <CardDescription className="font-medium uppercase tracking-[0.2em] text-[oklch(0.78_0.1_85)]">
                    {slide.subtitle}
                  </CardDescription>
                  <CardTitle className="font-heading text-balance text-3xl leading-tight text-white md:text-4xl">
                    {slide.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pt-0">
                  <OutroSlideMainContent slide={slide} exportReplica />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface WrappedSlideshowProps {
  slides: WrappedSlide[];
  year: number;
  onClose?: () => void;
}

export function WrappedSlideshow({
  slides,
  year,
  onClose,
}: WrappedSlideshowProps) {
  const [index, setIndex] = useState(0);
  const slideRef = useRef<HTMLDivElement>(null);
  const shareSquareRef = useRef<HTMLDivElement>(null);
  const shareReelsRef = useRef<HTMLDivElement>(null);
  const total = slides.length;
  const progress = total > 0 ? ((index + 1) / total) * 100 : 0;

  const outroSlide = total > 0 ? slides[total - 1] : undefined;
  const shareHighlights =
    outroSlide?.id === "outro" && outroSlide.highlights && outroSlide.highlights.length > 0
      ? outroSlide.highlights
      : null;

  const bgForCapture = useMemo(() => solidBgForGradient(slideGradientClass(index)), [index]);

  const go = useCallback(
    (dir: -1 | 1) => {
      setIndex((i) => {
        const n = i + dir;
        if (n < 0) return total - 1;
        if (n >= total) return 0;
        return n;
      });
    },
    [total],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape" && onClose) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  const exportPng = useCallback(async () => {
    const el = slideRef.current;
    if (!el) return;
    const dataUrl = await toPng(el, {
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: bgForCapture,
      /** Avoids html-to-image embed path that calls `.trim()` on undefined `rule.style.fontFamily` for some @font-face sheets (Next/font + Tailwind). */
      skipFonts: true,
    });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `gaggimate-wrapped-${year}-slide-${index + 1}.png`;
    a.click();
  }, [year, index, bgForCapture]);

  const exportShareCard = useCallback(
    async (kind: "square" | "reels") => {
      const el = kind === "square" ? shareSquareRef.current : shareReelsRef.current;
      if (!el) return;
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      const w = 1080;
      const h = kind === "square" ? 1080 : 1920;
      const outroG = slideGradientClass(total - 1);
      const dataUrl = await toPng(el, {
        width: w,
        height: h,
        pixelRatio: 1,
        cacheBust: true,
        backgroundColor: solidBgForGradient(outroG),
        /** `false` walks embed-webfonts and can throw when `rule.style.fontFamily` is undefined (Next/font + Tailwind). */
        skipFonts: true,
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `gaggimate-wrapped-${year}-share-${kind}.png`;
      a.click();
    },
    [year, total],
  );

  if (total === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground">No slides to show.</p>
    );
  }

  const slide = slides[index]!;
  const gClass = slideGradientClass(index);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
      <Progress value={progress} className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-label="Slide progress" />
      <div className="flex items-center justify-between gap-2">
        <Badge className="border-white/15 bg-white/10 font-heading text-muted-foreground backdrop-blur-sm">
          {index + 1} / {total}
        </Badge>
        <div className="flex gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous slide"
            className="border-white/20 bg-black/30 hover:bg-white/10"
            onClick={() => go(-1)}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next slide"
            className="border-white/20 bg-black/30 hover:bg-white/10"
            onClick={() => go(1)}
          >
            <ChevronRight className="size-4" />
          </Button>
          <Button
            type="button"
            size="sm"
            className="gap-1.5 border-0 bg-gradient-to-r from-[oklch(0.55_0.22_330)] to-[oklch(0.65_0.2_145)] font-heading font-bold text-white hover:opacity-95"
            onClick={() => void exportPng()}
          >
            <Download className="size-4" />
            PNG
          </Button>
        </div>
      </div>

      <div
        ref={slideRef}
        className={`rounded-3xl bg-gradient-to-br ${gClass} p-[2px] shadow-2xl ring-1 ring-white/20`}
      >
        <div className="rounded-[22px] bg-black/25 p-6 backdrop-blur-[2px] md:p-8">
          <Card className="border-0 bg-transparent shadow-none">
            <CardHeader className="space-y-2 pb-3">
              <CardDescription className="font-medium uppercase tracking-[0.2em] text-[oklch(0.78_0.1_85)]">
                {slide.subtitle}
              </CardDescription>
              <CardTitle className="font-heading text-balance text-3xl leading-tight text-white md:text-4xl">
                {slide.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              {slide.id === "outro" ? (
                <OutroSlideMainContent
                  slide={slide}
                  onExportSquare={() => void exportShareCard("square")}
                  onExportReels={() => void exportShareCard("reels")}
                />
              ) : (
                <>
                  {slide.stat ? (
                    <p className="bg-gradient-to-br from-[#bef264] via-[#f472b6] to-[#38bdf8] bg-clip-text font-heading text-6xl font-extrabold tabular-nums tracking-tighter text-transparent drop-shadow-sm md:text-7xl">
                      {slide.stat}
                    </p>
                  ) : null}
                  <p className="text-pretty text-base leading-relaxed text-white/85 md:text-lg">{slide.body}</p>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {shareHighlights && outroSlide ? (
        <div className="pointer-events-none fixed left-[-12000px] top-0 z-0" aria-hidden>
          <OutroExportCardShell
            innerRef={shareSquareRef}
            slide={outroSlide}
            gradientClass={slideGradientClass(total - 1)}
            backgroundColor={solidBgForGradient(slideGradientClass(total - 1))}
            exportKind="square"
          />
          <OutroExportCardShell
            innerRef={shareReelsRef}
            slide={outroSlide}
            gradientClass={slideGradientClass(total - 1)}
            backgroundColor={solidBgForGradient(slideGradientClass(total - 1))}
            exportKind="reels"
          />
        </div>
      ) : null}

      <div className="flex justify-center gap-2">
        {slides.map((s, i) => (
          <button
            type="button"
            key={`${s.id}-${i}`}
            aria-label={`Go to slide ${i + 1}`}
            onClick={() => setIndex(i)}
            className={
              i === index
                ? "h-3 w-8 rounded-full bg-gradient-to-r from-[oklch(0.65_0.22_330)] to-[oklch(0.72_0.19_145)] shadow-glow-primary transition-all"
                : "h-2 w-2 rounded-full bg-white/25 transition hover:bg-white/50"
            }
          />
        ))}
      </div>
    </div>
  );
}
