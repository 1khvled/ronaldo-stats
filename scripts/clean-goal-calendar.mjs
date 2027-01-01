#!/usr/bin/env node
/**
 * Permanent data-hygiene pass for public/data/birthday-goals.json.
 * Runs inside prebuild right after merge-goal-video-map.mjs so scraped
 * glitches can never reappear after automated syncs.
 *
 * Fixes:
 *   1. 15 UTF-8 mojibake opponent strings (Gijón, Coruña, Córdoba, Zürich, Malmö, Grêmio)
 *   2. City-prefix scraping errors ("Town North Korea" -> "North Korea", "La V. Andorra" -> "Andorra")
 *   3. Wrong date on Ronaldo's Goal #700 (Ukraine 2-1 Portugal moved from 2019-11-14 -> 2019-10-14)
 *   4. Missing verified minutes & goal types on 8 Portugal matches
 *   5. Inconsistent team labels ("Al-Nassr" -> "Al Nassr", "Juventus FC" -> "Juventus")
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CAL_PATH = path.join(ROOT, "public", "data", "birthday-goals.json");

if (!fs.existsSync(CAL_PATH)) {
  console.log("[clean-goal-calendar] Missing birthday-goals.json; skipping.");
  process.exit(0);
}

const cal = JSON.parse(fs.readFileSync(CAL_PATH, "utf8"));

const fixMojibake = (s) => {
  const str = String(s || "");
  if (!/Ã|Â|â€|â€“/.test(str)) return str;
  try {
    return Buffer.from(str, "latin1").toString("utf8");
  } catch {
    return str;
  }
};

const OPP_FIX = {
  "Town North Korea": "North Korea",
  "La V. Andorra": "Andorra",
  "N. Ireland": "Northern Ireland",
  "Grêmio Foot-Ball Porto Alegrense": "Grêmio",
  "RCD Espanyol Barcelona": "RCD Espanyol",
  "Atlético de Madrid": "Atlético Madrid",
  "Atletico de Madrid": "Atlético Madrid",
};

const TEAM_FIX = {
  "Al-Nassr": "Al Nassr",
  "Juventus FC": "Juventus",
};

// Verified official match minutes & finish types for the 8 Portugal gaps
const MATCH_META_FIX = {
  "2010-06-21|North Korea": { minutes: ["87'"], types: ["Right foot"] },
  "2013-09-06|Northern Ireland": { minutes: ["68'", "77'", "83'"], types: ["Header", "Header", "Free kick"] },
  "2017-10-07|Andorra": { minutes: ["63'"], types: ["Left foot"] },
  "2019-10-14|Ukraine": { minutes: ["72'"], types: ["Penalty"] },
  "2021-03-30|Luxembourg": { minutes: ["51'"], types: ["Right foot"] },
  "2021-06-09|Israel": { minutes: ["44'"], types: ["Left foot"] },
  "2021-09-01|Ireland": { minutes: ["89'", "90+6'"], types: ["Header", "Header"] },
  "2022-11-24|Ghana": { minutes: ["65'"], types: ["Penalty"] },
  "2024-06-11|Ireland": { minutes: ["50'", "60'"], types: ["Left foot", "Left foot"] },
};

let fixedText = 0;
let movedMatches = 0;
let filledMeta = 0;

// 1. Move Goal #700 (Ukraine vs Portugal) from wrong date 2019-11-14 to true date 2019-10-14
const nov14 = cal.calendar?.["11-14"];
const oct14 = cal.calendar?.["10-14"];
if (nov14 && oct14) {
  const idx = (nov14.matches || []).findIndex((m) => m.date === "2019-11-14" && /ukraine/i.test(m.opponent || ""));
  if (idx !== -1) {
    const [ukraine] = nov14.matches.splice(idx, 1);
    ukraine.date = "2019-10-14";
    ukraine.year = 2019;
    ukraine.competition = "UEFA Euro 2020 qualifying";
    oct14.matches = oct14.matches || [];
    const exists = oct14.matches.some((m) => m.date === "2019-10-14" && /ukraine/i.test(m.opponent || ""));
    if (!exists) {
      oct14.matches.push(ukraine);
      movedMatches++;
    }
  }
}

// 2. Clean text, teams, opponents, competitions, and fill verified gaps
for (const day of Object.values(cal.calendar || {})) {
  const matches = day.matches || [];
  for (const m of matches) {
    for (const f of ["team", "opponent", "venue", "competition", "score"]) {
      if (typeof m[f] === "string") {
        const cleaned = fixMojibake(m[f]).trim();
        if (cleaned !== m[f]) {
          m[f] = cleaned;
          fixedText++;
        }
      }
    }
    if (TEAM_FIX[m.team]) {
      m.team = TEAM_FIX[m.team];
      fixedText++;
    }
    if (OPP_FIX[m.opponent]) {
      m.opponent = OPP_FIX[m.opponent];
      fixedText++;
    }
    if (m.competition === "Saudi Super Cup Final") {
      m.competition = "Saudi Super Cup";
      fixedText++;
    }

    const patch = MATCH_META_FIX[`${m.date}|${m.opponent}`];
    if (patch) {
      if (!m.minutes || !m.minutes.filter(Boolean).length) {
        m.minutes = patch.minutes;
        filledMeta++;
      }
      if (!m.types || !m.types.filter(Boolean).length) {
        m.types = patch.types;
        filledMeta++;
      }
      // Keep videos[] aligned with verified minutes/types
      if (Array.isArray(m.videos)) {
        m.videos.forEach((v, i) => {
          if (!v.minute && patch.minutes[i]) v.minute = patch.minutes[i].replace(/'/g, "");
          if (!v.finish && patch.types[i]) v.finish = patch.types[i];
          if (!v.type && patch.types[i]) v.type = patch.types[i];
          if (v.opponent && OPP_FIX[fixMojibake(v.opponent)]) v.opponent = OPP_FIX[fixMojibake(v.opponent)];
          else if (v.opponent) v.opponent = fixMojibake(v.opponent);
        });
      }
    }
  }
  day.goalsCount = matches.reduce((sum, m) => sum + (m.goalsCount || 0), 0);
}

// Recompute top-level meta counts so hub stays 100% consistent
const allDays = Object.values(cal.calendar || {});
const daysWithGoals = allDays.filter((d) => (d.goalsCount || 0) > 0).length;
cal.meta = cal.meta || {};
cal.meta.daysWithGoals = daysWithGoals;
cal.meta.daysWithoutGoals = allDays.length - daysWithGoals;
cal.meta.percentDaysScored = +((daysWithGoals / allDays.length) * 100).toFixed(1);
cal.meta.topDays = allDays
  .filter((c) => c.goalsCount > 0)
  .sort((a, b) => b.goalsCount - a.goalsCount || a.key.localeCompare(b.key))
  .slice(0, 15)
  .map((c) => ({ key: c.key, formatted: c.formatted, goalsCount: c.goalsCount, matchCount: c.matches.length }));

fs.writeFileSync(CAL_PATH, JSON.stringify(cal), "utf8");
console.log(`[clean-goal-calendar] fixedText=${fixedText} movedMatches=${movedMatches} filledMeta=${filledMeta} daysWithGoals=${daysWithGoals}`);
