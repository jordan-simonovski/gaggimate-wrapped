#!/usr/bin/env node
/**
 * Generates synthetic GaggiMate-style shot JSON for Wrapped QA.
 * Shape matches shot_history exports (see ../shot-313.json).
 * Run: node test/fixtures/generate-fixtures.mjs
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

function utcTs(y, m, d, h, mi = 0, s = 0) {
  return Math.floor(Date.UTC(y, m, d, h, mi, s) / 1000);
}

/** Two samples; second cp bumped for optional pressure swing (bar delta). */
function samples(cpSwing = 1.2) {
  const a = { t: 0, tt: 93, ct: 90.5, tp: 2, cp: 1.0, tf: 0, fl: 8.2 };
  const b = {
    t: 500,
    tt: 93,
    ct: 89.8,
    tp: 2,
    cp: Math.round((1.0 + cpSwing) * 100) / 100,
    tf: 0,
    fl: 10.1,
  };
  return [a, b];
}

function makeShot({
  id,
  profile,
  profileId,
  timestamp,
  duration,
  volume = 32,
  cpSwing = 1.0,
  rating = null,
  notes = null,
  incomplete = false,
}) {
  const row = {
    id,
    profile,
    profileId: profileId ?? `pid-${id}`,
    timestamp,
    duration,
    volume,
    samples: samples(cpSwing),
    rating,
    incomplete,
    notes: notes
      ? {
          id,
          rating: notes.rating,
          beanType: notes.beanType ?? "",
          doseIn: "",
          doseOut: "",
          ratio: "",
          grindSetting: notes.grindSetting ?? "",
          balanceTaste: notes.balanceTaste ?? "unknown",
          notes: notes.text ?? "",
        }
      : null,
    loaded: true,
    version: 5,
    sampleInterval: 500,
  };
  return row;
}

const shots = [];
let seq = 0;
function push(s) {
  shots.push(s);
  seq += 1;
}

/* --- Dial-in marathon: same bean, many sub-4★ then a 4★ --- */
const dialBase = utcTs(2025, 5, 3, 9, 0, 0);
for (let i = 0; i < 8; i++) {
  push(
    makeShot({
      id: `fx-dial-${i}`,
      profile: "Dial-in victim",
      profileId: "dial-1",
      timestamp: dialBase + i * 120,
      duration: 8000 + i * 400,
      volume: 28 + i,
      cpSwing: 1.5 + i * 0.1,
      rating: null,
      notes: {
        rating: i < 7 ? 3 : 4,
        beanType: "Kenya Nyeri",
        balanceTaste: i % 2 === 0 ? "sour" : "bitter",
      },
    }),
  );
}

/* --- Mostly unrated + sparse ratings (star hygiene slide) --- */
const unBase = utcTs(2025, 5, 4, 11, 0, 0);
for (let i = 0; i < 14; i++) {
  const rated = i === 3 || i === 10;
  push(
    makeShot({
      id: `fx-un-${i}`,
      profile: "Default",
      profileId: "lQrIZpB3iG",
      timestamp: unBase + i * 600,
      duration: 12000,
      cpSwing: 1.0,
      rating: null,
      notes: rated
        ? { rating: 4, beanType: "House blend", balanceTaste: "balanced" }
        : { beanType: "House blend", balanceTaste: "unknown" },
    }),
  );
}

/* --- Objectively rough pulls (≤2★), bitter-heavy --- */
const badBase = utcTs(2025, 5, 5, 14, 30, 0);
for (let i = 0; i < 10; i++) {
  push(
    makeShot({
      id: `fx-bad-${i}`,
      profile: "Bad day",
      profileId: "bad-1",
      timestamp: badBase + i * 900,
      duration: 9000,
      cpSwing: 3.5 + (i % 3),
      rating: i % 3 === 0 ? 1 : 2,
      notes: {
        rating: i % 3 === 0 ? 1 : 2,
        beanType: "Dark roast blend",
        balanceTaste: "bitter",
      },
    }),
  );
}

/* --- High averages, ONA profile, good ratings --- */
const goodBase = utcTs(2025, 5, 6, 8, 15, 0);
for (let i = 0; i < 12; i++) {
  push(
    makeShot({
      id: `fx-good-${i}`,
      profile: "ONA Coffee",
      profileId: "EP8lCKmhrp",
      timestamp: goodBase + i * 480,
      duration: 28000 + i * 500,
      volume: 34 + (i % 4),
      cpSwing: 0.9,
      rating: 5 - (i % 2),
      notes: {
        rating: 5 - (i % 2),
        beanType: "Ethiopia Guji",
        balanceTaste: "balanced",
      },
    }),
  );
}

/* --- Peak hour clustering + night-owl timestamps (UTC); local TZ may shift hours --- */
for (let i = 0; i < 14; i++) {
  let ts;
  if (i < 10) ts = utcTs(2025, 5, 10, 10, i * 3, 0);
  else if (i < 12) ts = utcTs(2025, 5, 11, 22, (i - 10) * 6, 0);
  else ts = utcTs(2025, 5, 12, 3, (i - 12) * 6, 0);
  push(
    makeShot({
      id: `fx-peak-${i}`,
      profile: i % 2 === 0 ? "Default" : "Lelit preset",
      profileId: i % 2 === 0 ? "lQrIZpB3iG" : "lelit-2",
      timestamp: ts,
      duration: 14000,
      cpSwing: 2.0,
      rating: 4,
      notes: {
        rating: 4,
        beanType: "Colombia Huila",
        balanceTaste: "balanced",
      },
    }),
  );
}

/* --- Duration extremes + pressure drama --- */
push(
  makeShot({
    id: "fx-short",
    profile: "Turbo",
    profileId: "turbo-1",
    timestamp: utcTs(2025, 5, 12, 16, 0, 0),
    duration: 2200,
    volume: 22,
    cpSwing: 0.5,
    rating: 3,
    notes: { rating: 3, beanType: "Brazil Santos", balanceTaste: "sour" },
  }),
);
push(
  makeShot({
    id: "fx-long",
    profile: "ONA Coffee",
    profileId: "EP8lCKmhrp",
    timestamp: utcTs(2025, 5, 12, 16, 20, 0),
    duration: 62000,
    volume: 41,
    cpSwing: 11.2,
    rating: 2,
    notes: { rating: 2, beanType: "Brazil Santos", balanceTaste: "bitter" },
  }),
);

/* --- Sour-forward balance stats --- */
const sourBase = utcTs(2025, 5, 14, 7, 0, 0);
for (let i = 0; i < 8; i++) {
  push(
    makeShot({
      id: `fx-sour-${i}`,
      profile: "Light roast lab",
      profileId: "light-1",
      timestamp: sourBase + i * 700,
      duration: 18000,
      cpSwing: 2.2,
      rating: 3,
      notes: {
        rating: 3,
        beanType: "Panama Geisha",
        balanceTaste: "sour",
      },
    }),
  );
}

/* --- Unknown bean (tests bean slide skip) --- */
push(
  makeShot({
    id: "fx-unknown-bean",
    profile: "Default",
    profileId: "lQrIZpB3iG",
    timestamp: utcTs(2025, 5, 18, 12, 0, 0),
    duration: 15000,
    rating: 4,
    notes: { rating: 4, beanType: "", balanceTaste: "balanced" },
  }),
);

/* --- Incomplete flag --- */
push(
  makeShot({
    id: "fx-incomplete",
    profile: "Default",
    profileId: "lQrIZpB3iG",
    timestamp: utcTs(2025, 5, 19, 13, 0, 0),
    duration: 5000,
    incomplete: true,
    rating: null,
    notes: null,
  }),
);

const outPath = join(__dirname, "wrapped-scenarios-2025.json");
writeFileSync(outPath, JSON.stringify(shots, null, 2), "utf8");
console.log(`Wrote ${shots.length} shots -> ${outPath}`);
