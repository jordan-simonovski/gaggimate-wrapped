import type { BalanceTaste, NormalizedShot, ShotSample } from "./types";

export interface ProfileCount {
  profile: string;
  count: number;
}

export interface WrappedMetrics {
  year: number;
  totalShots: number;
  incompleteShots: number;
  /** Shots with at least one numeric rating */
  ratedCount: number;
  /** Pulls with no numeric rating */
  unratedCount: number;
  /** Share of shots that have a rating, 0–100; null if no shots */
  ratingCoveragePercent: number | null;
  avgRating: number | null;
  /** rating <= 2 when present */
  badShots: number;
  lowRatedPercent: number | null;
  topProfiles: ProfileCount[];
  balanceTaste: Record<BalanceTaste | "unknown", number>;
  /** Hour 0-23 with most shots */
  peakHour: number | null;
  /** Fraction of shots between 21:00-23:59 or 0:00-5:59 local */
  nightOwlFraction: number | null;
  /** Best single-shot pressure swing (max(cp)-min(cp)) among samples */
  maxPressureSwingBar: number | null;
  /** Mean pressure swing across shots that have samples */
  meanPressureSwingBar: number | null;
  /** Longest run of shots on same bean before first "good" rating (>=4), by bean type */
  dialInStories: { beanType: string; shotsBeforeGood: number }[];
  /** beans with most shots */
  topBeans: { beanType: string; count: number }[];
  timestamps: { first: number | null; last: number | null };
}

export function effectiveRating(shot: NormalizedShot): number | null {
  const r =
    (shot.notes && typeof shot.notes.rating === "number" ? shot.notes.rating : null) ??
    (typeof shot.rating === "number" ? shot.rating : null);
  if (r == null || Number.isNaN(r)) return null;
  return Math.max(0, Math.min(5, r));
}

function pressureSwingBar(samples: ShotSample[]): number | null {
  if (samples.length < 2) return null;
  let min = samples[0].cp;
  let max = samples[0].cp;
  for (const s of samples) {
    if (s.cp < min) min = s.cp;
    if (s.cp > max) max = s.cp;
  }
  return Math.round((max - min) * 100) / 100;
}

function beanLabel(shot: NormalizedShot): string {
  const b = shot.notes?.beanType?.trim();
  return b && b.length > 0 ? b : "Unknown bean";
}

function dialInPerBean(shots: NormalizedShot[]): WrappedMetrics["dialInStories"] {
  const byBean = new Map<string, NormalizedShot[]>();
  for (const s of shots) {
    const k = beanLabel(s);
    if (!byBean.has(k)) byBean.set(k, []);
    byBean.get(k)!.push(s);
  }
  const stories: WrappedMetrics["dialInStories"] = [];
  for (const [beanType, list] of byBean) {
    const sorted = [...list].sort((a, b) => a.timestamp - b.timestamp);
    if (!sorted.some((s) => effectiveRating(s) != null)) continue;

    let count = 0;
    for (const s of sorted) {
      const r = effectiveRating(s);
      if (r != null && r >= 4) break;
      count += 1;
    }
    stories.push({ beanType, shotsBeforeGood: count });
  }
  return stories.sort((a, b) => b.shotsBeforeGood - a.shotsBeforeGood).slice(0, 5);
}

export function computeMetrics(
  shots: NormalizedShot[],
  year: number,
): WrappedMetrics {
  const balanceTaste: WrappedMetrics["balanceTaste"] = {
    bitter: 0,
    balanced: 0,
    sour: 0,
    unknown: 0,
  };

  let ratedSum = 0;
  let ratedN = 0;
  let bad = 0;
  let incomplete = 0;
  const hours = new Array(24).fill(0);
  let night = 0;
  const swings: number[] = [];
  const profileCounts = new Map<string, number>();
  const beanCounts = new Map<string, number>();

  let tsFirst: number | null = null;
  let tsLast: number | null = null;

  for (const s of shots) {
    if (s.incomplete) incomplete += 1;
    const r = effectiveRating(s);
    if (r != null) {
      ratedN += 1;
      ratedSum += r;
      if (r <= 2) bad += 1;
    }

    const p = s.profile || "Unknown profile";
    profileCounts.set(p, (profileCounts.get(p) ?? 0) + 1);

    const bean = beanLabel(s);
    beanCounts.set(bean, (beanCounts.get(bean) ?? 0) + 1);

    const d = new Date(s.timestamp * 1000);
    const h = d.getHours();
    hours[h] += 1;
    if (h >= 21 || h < 6) night += 1;

    const sw = pressureSwingBar(s.samples);
    if (sw != null) swings.push(sw);

    if (tsFirst == null || s.timestamp < tsFirst) tsFirst = s.timestamp;
    if (tsLast == null || s.timestamp > tsLast) tsLast = s.timestamp;

    const bt = s.notes?.balanceTaste;
    if (bt === "bitter" || bt === "balanced" || bt === "sour") {
      balanceTaste[bt] += 1;
    } else {
      balanceTaste.unknown += 1;
    }
  }

  let peakHour: number | null = null;
  let peakV = -1;
  for (let i = 0; i < 24; i++) {
    if (hours[i] > peakV) {
      peakV = hours[i];
      peakHour = i;
    }
  }
  if (peakV <= 0) peakHour = null;

  const topProfiles: ProfileCount[] = [...profileCounts.entries()]
    .map(([profile, count]) => ({ profile, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const topBeans = [...beanCounts.entries()]
    .map(([beanType, count]) => ({ beanType, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const meanSwing =
    swings.length > 0
      ? Math.round((swings.reduce((a, b) => a + b, 0) / swings.length) * 100) /
        100
      : null;

  const maxSwing = swings.length > 0 ? Math.max(...swings) : null;

  const total = shots.length;
  const unratedN = total - ratedN;
  const coveragePct =
    total > 0 ? Math.round((ratedN / total) * 1000) / 10 : null;

  return {
    year,
    totalShots: total,
    incompleteShots: incomplete,
    ratedCount: ratedN,
    unratedCount: unratedN,
    ratingCoveragePercent: coveragePct,
    avgRating: ratedN > 0 ? Math.round((ratedSum / ratedN) * 100) / 100 : null,
    badShots: bad,
    lowRatedPercent:
      ratedN > 0 ? Math.round((bad / ratedN) * 1000) / 10 : null,
    topProfiles,
    balanceTaste,
    peakHour,
    nightOwlFraction: total > 0 ? Math.round((night / total) * 1000) / 1000 : null,
    maxPressureSwingBar: maxSwing,
    meanPressureSwingBar: meanSwing,
    dialInStories: dialInPerBean(shots),
    topBeans,
    timestamps: { first: tsFirst, last: tsLast },
  };
}
