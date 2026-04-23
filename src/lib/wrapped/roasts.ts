import type { WrappedMetrics } from "./metrics";
import { mulberry32, shuffleInPlace } from "./rng";
import {
  pickBadSlide,
  pickBalanceSlide,
  pickBeanSlide,
  pickDialinSlide,
  pickIntroEmptyBody,
  pickIntroOkBody,
  pickIntroTitle,
  pickOutro,
  pickPeakSlide,
  pickPressureSlide,
  pickProfileSlide,
  pickRatingSlide,
  pickUnratedSlide,
  unratedRoastMode,
} from "./snarkPools";
import type { NormalizedShot, RoastProfile, RoastTier } from "./types";
import { fnv1a32, seedFromMetricsFingerprint, wrappedSeed } from "./wrappedSeed";

export type { RoastTier } from "./types";

export function tierFromMetrics(m: WrappedMetrics): RoastTier {
  if (m.totalShots < 5) return "mild";
  if (m.lowRatedPercent != null && m.lowRatedPercent >= 25) return "spicy";
  if (m.badShots >= 5) return "spicy";
  return "medium";
}

/** Share-card bullet (Instagram square / Reels export). */
export interface WrappedShareHighlight {
  label: string;
  value: string;
}

export interface WrappedSlide {
  id: string;
  title: string;
  subtitle: string;
  /** Main roast or fact line */
  body: string;
  /** Optional numeric highlight */
  stat?: string;
  /** Outro only: factual year stats for share exports */
  highlights?: readonly WrappedShareHighlight[];
}

export interface BuildSlidesOptions {
  /** Shots after year filter — drives stable per-export seed when non-empty. */
  shots: Pick<NormalizedShot, "id" | "timestamp">[];
  /** Tone: light (clean) → dark (harsh language). Default medium. */
  roastProfile?: RoastProfile;
}

/** Deterministic share bullets from metrics (not RNG). */
export function buildShareHighlights(m: WrappedMetrics): WrappedShareHighlight[] {
  const out: WrappedShareHighlight[] = [
    { label: "Total pulls", value: String(m.totalShots) },
  ];

  const bean = m.topBeans[0];
  if (bean && bean.beanType !== "Unknown bean") {
    out.push({ label: "Top bean", value: `${bean.beanType} (${bean.count}×)` });
  }

  if (m.avgRating != null) {
    out.push({ label: "Avg rating", value: `${m.avgRating.toFixed(1)} / 5` });
  }

  const topProfile = m.topProfiles[0];
  if (topProfile) {
    out.push({ label: "Top profile", value: `${topProfile.profile} (${topProfile.count}×)` });
  }

  if (m.peakHour != null) {
    const h = String(m.peakHour).padStart(2, "0");
    out.push({ label: "Peak hour", value: `${h}:00` });
  }

  if (m.nightOwlFraction != null && m.nightOwlFraction >= 0.35) {
    out.push({ label: "Late-night pulls", value: `${Math.round(m.nightOwlFraction * 100)}% after dark` });
  }

  const { bitter, balanced, sour } = m.balanceTaste;
  const tasteRows: { name: string; n: number }[] = [
    { name: "Bitter", n: bitter },
    { name: "Balanced", n: balanced },
    { name: "Sour", n: sour },
  ];
  const topTaste = tasteRows.reduce((a, b) => (b.n > a.n ? b : a));
  if (topTaste.n > 0) {
    out.push({ label: "Most-tagged taste", value: `${topTaste.name} (${topTaste.n})` });
  }

  if (m.maxPressureSwingBar != null) {
    out.push({ label: "Wildest pressure swing", value: `${m.maxPressureSwingBar.toFixed(1)} bar` });
  }

  return out.slice(0, 8);
}

function slideSeed(
  m: WrappedMetrics,
  shots: Pick<NormalizedShot, "id" | "timestamp">[],
  roastProfile: RoastProfile,
): number {
  if (shots.length > 0) {
    return (wrappedSeed(m.year, shots) ^ fnv1a32(`rp=${roastProfile}`)) >>> 0;
  }
  return seedFromMetricsFingerprint(
    m.year,
    m.totalShots,
    m.topProfiles[0]?.profile ?? "",
    m.badShots,
    m.ratedCount,
    m.unratedCount,
    roastProfile,
  );
}

export function buildSlides(m: WrappedMetrics, options: BuildSlidesOptions): WrappedSlide[] {
  const roastProfile = options.roastProfile ?? "medium";
  const rng = mulberry32(slideSeed(m, options.shots, roastProfile));
  const tier = tierFromMetrics(m);

  const intro: WrappedSlide = {
    id: "intro",
    title: pickIntroTitle(rng, roastProfile),
    subtitle: String(m.year),
    body:
      m.totalShots === 0
        ? pickIntroEmptyBody(rng, roastProfile, m.year)
        : pickIntroOkBody(rng, roastProfile, m.year, m.totalShots),
    stat: m.totalShots > 0 ? `${m.totalShots}` : undefined,
  };

  const middle: WrappedSlide[] = [];

  const unratedMode = unratedRoastMode(m);
  if (unratedMode) {
    const picked = pickUnratedSlide(rng, roastProfile, tier, unratedMode, {
      year: m.year,
      total: m.totalShots,
      rated: m.ratedCount,
      unrated: m.unratedCount,
      pct: m.ratingCoveragePercent != null ? String(Math.round(m.ratingCoveragePercent)) : "0",
    });
    middle.push({
      id: "unrated",
      title: picked.title,
      subtitle: "Star hygiene",
      body: picked.body,
      stat: picked.stat,
    });
  }

  if (m.topProfiles[0]) {
    const top = m.topProfiles[0];
    const picked = pickProfileSlide(rng, roastProfile, tier, top.profile, top.count);
    middle.push({
      id: "profile",
      title: picked.title,
      subtitle: "Top profile",
      body: picked.body,
      stat: `${top.count}×`,
    });
  }

  if (m.avgRating != null) {
    const picked = pickRatingSlide(
      rng,
      roastProfile,
      tier,
      m.avgRating.toFixed(2),
      m.avgRating.toFixed(1),
    );
    middle.push({
      id: "rating",
      title: picked.title,
      subtitle: "Star reality",
      body: picked.body,
      stat: picked.stat,
    });
  }

  if (m.badShots > 0 && m.ratedCount > 0) {
    const picked = pickBadSlide(rng, roastProfile, tier, m.badShots);
    middle.push({
      id: "bad",
      title: picked.title,
      subtitle: "Low ratings",
      body: picked.body,
      stat: picked.stat,
    });
  }

  const bitter = m.balanceTaste.bitter;
  const sour = m.balanceTaste.sour;
  const balanced = m.balanceTaste.balanced;
  const balancePicked = pickBalanceSlide(rng, roastProfile, tier, bitter, sour, balanced);
  if (balancePicked) {
    middle.push({
      id: "balance",
      title: balancePicked.title,
      subtitle: "What you admitted",
      body: balancePicked.body,
    });
  }

  if (m.peakHour != null) {
    const hourLabel = `${String(m.peakHour).padStart(2, "0")}:00`;
    const peakPicked = pickPeakSlide(rng, roastProfile, tier, hourLabel, m.nightOwlFraction);
    if (peakPicked) {
      middle.push({
        id: "peak",
        title: peakPicked.title,
        subtitle: "When you actually pulled",
        body: peakPicked.body,
        stat: peakPicked.stat,
      });
    }
  }

  if (m.maxPressureSwingBar != null) {
    const picked = pickPressureSlide(rng, roastProfile, tier, m.maxPressureSwingBar, m.maxPressureSwingBar.toFixed(1));
    middle.push({
      id: "pressure",
      title: picked.title,
      subtitle: "Boiler says relax",
      body: picked.body,
      stat: picked.stat,
    });
  }

  if (m.dialInStories[0]) {
    const d = m.dialInStories[0];
    const picked = pickDialinSlide(rng, roastProfile, tier, d.beanType, d.shotsBeforeGood);
    middle.push({
      id: "dialin",
      title: picked.title,
      subtitle: "Before the first decent shot",
      body: picked.body,
      stat: picked.stat,
    });
  }

  if (m.topBeans[0] && m.topBeans[0].beanType !== "Unknown bean") {
    const b = m.topBeans[0];
    const picked = pickBeanSlide(rng, roastProfile, b.beanType, b.count);
    middle.push({
      id: "bean",
      title: picked.title,
      subtitle: "Most-used bean",
      body: picked.body,
      stat: picked.stat,
    });
  }

  shuffleInPlace(rng, middle);

  const out = pickOutro(rng, roastProfile, m.year);
  const outro: WrappedSlide = {
    id: "outro",
    title: out.title,
    subtitle: out.subtitle,
    body: out.body,
    highlights: buildShareHighlights(m),
  };

  return [intro, ...middle, outro];
}
