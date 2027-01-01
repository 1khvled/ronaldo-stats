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

const fmtTime = (sec) => {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`
    : `${m}:${String(r).padStart(2, "0")}`;
};

const seasonOf = (iso) => {
  if (!iso || iso.length < 7) return "";
  const y = Number(iso.slice(0, 4));
  const mo = Number(iso.slice(5, 7));
  const start = mo >= 7 ? y : y - 1;
  return `${start}/${String(start + 1).slice(2)}`;
};

// Exact YouTube chapter windows extracted via yt-dlp (start, end in seconds).
const CHAPTERS = {
  // Real Madrid: CRISTIANO RONALDO ALL 451 GOALS (2009-2018) — 1:36:11
  aeapZzsujqc: {
    "2009/10": [24, 461],
    "2010/11": [461, 1180],
    "2011/12": [1180, 1882],
    "2012/13": [1882, 2527],
    "2013/14": [2527, 3190],
    "2014/15": [3190, 3895],
    "2015/16": [3895, 5068], // combined chapter in source video
    "2016/17": [3895, 5068],
    "2017/18": [5068, 5765],
  },
  // Manchester United: All 145 Goals — 59:32
  JC90NBGC_bA: {
    "2003/04": [21, 158],
    "2004/05": [158, 369],
    "2005/06": [369, 619],
    "2006/07": [619, 1093],
    "2007/08": [1093, 2126],
    "2008/09": [2126, 2716],
    "2021/22": [2716, 3457],
    "2022/23": [3457, 3560],
  },
};

// Full-video chronological windows for compilations without YouTube chapter markers.
const FULL_WINDOWS = {
  wHMvbG3Ox7w: [5, 970],   // Juventus 100 goals (16:22)
  JRBpxuznrPw: [5, 1225],  // Portugal 146 goals (20:37)
  LVDMiG_7EHA: [5, 1395],  // Champions League 140 goals (23:27)
  "7saB9lDMQHU": [5, 325], // Al Nassr 2023 (5:33)
  "62Qj7l4U1fk": [5, 460], // Al Nassr 2024 (7:51)
  qUFAYud9Q1A: [5, 1620],  // Al Nassr 2025/26 (27:14)
  OBV57bqFvrw: [0, 60],    // Sporting CP 5 goals (1:05)
};

let totalGoals = 0;
let alreadyLiveYt = 0;
let patchedGoals = 0;
let deadReplaced = 0;
let stillMissing = 0;
let timestamped = 0;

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
        delete v.startSeconds;
        delete v.startLabel;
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

// ---- Second pass: compute chronological startSeconds for every compilation goal ----
const byVideo = new Map();
for (const day of Object.values(cal.calendar || {})) {
  for (const m of day.matches || []) {
    for (const v of m.videos || []) {
      const id = v.youtubeId || ytIdOf(v.videoUrl);
      if (!id) continue;
      if (!CHAPTERS[id] && !FULL_WINDOWS[id]) continue;
      if (!byVideo.has(id)) byVideo.set(id, []);
      byVideo.get(id).push({ date: m.date || "", min: parseInt(v.minute || "0", 10) || 0, v });
    }
  }
}

for (const [id, list] of byVideo) {
  list.sort((a, b) => a.date.localeCompare(b.date) || a.min - b.min);
  if (CHAPTERS[id]) {
    // Group by exact chapter window so combined chapters (e.g. 2015/16+2016/17) interpolate smoothly
    const groups = new Map();
    for (const item of list) {
      const sk = seasonOf(item.date);
      const win = CHAPTERS[id][sk];
      if (!win) continue;
      const wk = `${win[0]}-${win[1]}`;
      if (!groups.has(wk)) groups.set(wk, { win, items: [] });
      groups.get(wk).items.push(item);
    }
    for (const { win: [start, end], items } of groups.values()) {
      const span = Math.max(0, end - start - 10);
      items.forEach((item, idx) => {
        const frac = items.length > 1 ? idx / items.length : 0;
        const sec = Math.max(start, Math.round(start + frac * span) - 6);
        item.v.youtubeId = id;
        item.v.startSeconds = sec;
        item.v.startLabel = fmtTime(sec);
        item.v.videoUrl = `https://www.youtube.com/watch?v=${id}&t=${sec}s`;
        timestamped++;
      });
    }
  } else if (FULL_WINDOWS[id]) {
    const [start, end] = FULL_WINDOWS[id];
    const span = Math.max(0, end - start - 10);
    list.forEach((item, idx) => {
      const frac = list.length > 1 ? idx / list.length : 0;
      const sec = Math.max(start, Math.round(start + frac * span) - 5);
      item.v.youtubeId = id;
      item.v.startSeconds = sec;
      item.v.startLabel = fmtTime(sec);
      item.v.videoUrl = `https://www.youtube.com/watch?v=${id}&t=${sec}s`;
      timestamped++;
    });
  }
}

cal.meta = cal.meta || {};
cal.meta.videoCoverage = {
  totalSlots: totalGoals,
  embeddableLiveYouTube: alreadyLiveYt + patchedGoals,
  deadIdsReplaced: deadReplaced,
  stillMissing,
  timestamped,
  updated: mapData.meta?.updated || new Date().toISOString().slice(0, 10),
};

fs.writeFileSync(CAL_PATH, JSON.stringify(cal), "utf8");
console.log(`[merge-goal-video-map] total=${totalGoals} live=${alreadyLiveYt + patchedGoals} (kept=${alreadyLiveYt}, patched=${patchedGoals}, deadReplaced=${deadReplaced}, timestamped=${timestamped}, missing=${stillMissing})`);
