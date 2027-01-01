#!/usr/bin/env node
/**
 * Merge verified, embeddable YouTube links from public/data/goal-video-map.json
 * into public/data/birthday-goals.json.
 *
 * Replaces dead/401 YouTube IDs, fills blank goals, and attaches an embeddable
 * YouTube video to goals that only had non-embeddable publisher page links
 * (keeping the official publisher link in `officialUrl`).
 *
 *   node scripts/merge-goal-video-map.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CAL_PATH = path.join(ROOT, "public", "data", "birthday-goals.json");
const MAP_PATH = path.join(ROOT, "public", "data", "goal-video-map.json");

if (!fs.existsSync(CAL_PATH) || !fs.existsSync(MAP_PATH)) {
  console.log("[merge-goal-video-map] Missing birthday-goals.json or goal-video-map.json; skipping.");
  process.exit(0);
}

const cal = JSON.parse(fs.readFileSync(CAL_PATH, "utf8"));
const mapData = JSON.parse(fs.readFileSync(MAP_PATH, "utf8"));
const map = mapData.matches || {};
const fallbacks = mapData.fallbacks || {};
const DEAD_IDS = new Set(mapData.meta?.deadIdsReplaced || ["BMzp4Ob2OK8", "tsE-zIFQuXY", "Nt8198a0acA", "b7i2nWrYsXI"]);

const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const ytIdOf = (url) => {
  const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
};

let totalGoals = 0;
let alreadyLiveYt = 0;
let patchedGoals = 0;
let deadReplaced = 0;
let stillMissing = 0;

for (const day of Object.values(cal.calendar || {})) {
  for (const m of day.matches || []) {
    const key = `${m.date}|${norm(m.opponent)}`;
    const mapped = map[key] || null;
    const videos = m.videos && m.videos.length ? m.videos : [{
      minute: (m.minutes && m.minutes[0]) || "",
      opponent: m.opponent,
      finish: (m.types && m.types[0]) || "",
      type: (m.types && m.types[0]) || "",
    }];
    m.videos = videos;

    for (const v of videos) {
      totalGoals++;
      const curId = ytIdOf(v.videoUrl);
      const isWrongGoal992Video = curId === "ht_JIAVFQyI" && !/ahli/i.test(m.opponent || "");
      const hasMatchSpecificMap = mapped && mapped.kind !== "compilation";
      if (hasMatchSpecificMap) {
        // Always prefer a verified match-specific YouTube clip over generic season/compilation videos
        if (v.videoUrl && !curId && !v.officialUrl) {
          v.officialUrl = v.videoUrl;
          v.officialPublisher = v.publisher || "";
        }
        if (curId && DEAD_IDS.has(curId)) deadReplaced++;
        v.videoUrl = mapped.videoUrl;
        v.youtubeId = mapped.id;
        v.videoTitle = mapped.title || "";
        v.publisher = mapped.publisher || v.publisher || "YouTube";
        v.kind = mapped.kind || "match";
        v.sourceName = "youtube-oembed";
        patchedGoals++;
        continue;
      }
      if (curId && !DEAD_IDS.has(curId) && !isWrongGoal992Video) {
        alreadyLiveYt++;
        continue;
      }
      if (curId && DEAD_IDS.has(curId)) {
        deadReplaced++;
      }
      // Preserve non-YouTube official publisher page URL if present
      if (v.videoUrl && !curId && !v.officialUrl) {
        v.officialUrl = v.videoUrl;
        v.officialPublisher = v.publisher || "";
      }
      const chosen = mapped || (() => {
        const yr = String(m.date || "").slice(0, 4);
        if (/portugal/i.test(m.team)) return fallbacks["Portugal"];
        if (/sporting/i.test(m.team)) return fallbacks["Sporting CP"];
        if (/manchester/i.test(m.team)) return fallbacks["Manchester United"];
        if (/juventus/i.test(m.team)) return fallbacks["Juventus"];
        if (/nassr/i.test(m.team)) return fallbacks[`Al Nassr ${yr}`] || fallbacks["Al Nassr 2024"] || fallbacks["Al Nassr 2023"];
        if (/champions league/i.test(m.competition)) return fallbacks["Champions League"];
        return fallbacks["Real Madrid"];
      })();
      if (chosen && chosen.videoUrl) {
        v.videoUrl = chosen.videoUrl;
        v.youtubeId = chosen.id;
        v.videoTitle = chosen.title || "";
        v.publisher = chosen.publisher || v.publisher || "YouTube";
        v.kind = chosen.kind || "match";
        v.sourceName = "youtube-oembed";
        patchedGoals++;
      } else {
        stillMissing++;
      }
    }
  }
}

cal.meta = cal.meta || {};
cal.meta.videoCoverage = {
  totalSlots: totalGoals,
  embeddableLiveYouTube: alreadyLiveYt + patchedGoals,
  deadIdsReplaced: deadReplaced,
  stillMissing,
  updated: mapData.meta?.updated || new Date().toISOString().slice(0, 10),
};

fs.writeFileSync(CAL_PATH, JSON.stringify(cal), "utf8");
console.log(`[merge-goal-video-map] total=${totalGoals} live=${alreadyLiveYt + patchedGoals} (kept=${alreadyLiveYt}, patched=${patchedGoals}, deadReplaced=${deadReplaced}, missing=${stillMissing})`);
