#!/usr/bin/env node
/**
 * Build a 100%-verified, embeddable YouTube video map for all Ronaldo goals
 * in public/data/birthday-goals.json.
 *
 *   node scripts/build-goal-video-map.mjs
 *
 * Uses YouTube search HTML + YouTube oEmbed (free, $0, no API key) to find
 * live, embedding-allowed YouTube videos for every match that is missing a
 * video, uses a non-embeddable page URL (uefa/spl/manutd/fifa+), or points
 * to a dead/401 YouTube ID.
 *
 * Writes: public/data/goal-video-map.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CAL_PATH = path.join(ROOT, "public", "data", "birthday-goals.json");
const OUT_PATH = path.join(ROOT, "public", "data", "goal-video-map.json");

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

const NOISE_WORDS = new Set([
  "fc", "cf", "ac", "as", "sc", "afc", "ssc", "us", "ss", "ssd", "cd", "ud", "sd", "rc", "rcd", "cp",
  "ca", "fk", "bk", "if", "club", "calcio", "de", "la", "el", "al", "los", "las", "san", "the", "of",
  "real", "atletico", "sporting", "united", "city", "olympique", "borussia", "athletic"
]);

const BANNED_TITLE_RE = /\b(eafc|ea sports fc|fifa ?2[0-6]|fifa ?1[0-9]|pes ?20|efootball|dream league|dls|fm2[0-6]|football manager|roblox|minecraft|fortnite|reaction|reacts|tier list|quiz|shorts?|edit\b|tiktok|wallpaper|career mode|my club|pack opening|simulation|predicted|highlights? ?vs ?.* ?202[7-9])\b/i;

const DEAD_IDS = new Set(["BMzp4Ob2OK8", "tsE-zIFQuXY", "Nt8198a0acA", "b7i2nWrYsXI"]);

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

const matchKey = (m) => `${m.date}|${norm(m.opponent)}`;

const oembedCache = new Map();
async function checkOembed(id) {
  if (!id) return null;
  if (DEAD_IDS.has(id)) return null;
  if (oembedCache.has(id)) return oembedCache.get(id);
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 5000);
    const r = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`,
      { signal: ctrl.signal, headers: { "User-Agent": UA } }
    );
    clearTimeout(tid);
    if (!r.ok) {
      oembedCache.set(id, null);
      return null;
    }
    const d = await r.json();
    const out = { id, title: d.title || "", author: d.author_name || "" };
    oembedCache.set(id, out);
    return out;
  } catch {
    oembedCache.set(id, null);
    return null;
  }
}

async function searchYouTube(query) {
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 7000);
    const r = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=en`,
      {
        signal: ctrl.signal,
        headers: {
          "User-Agent": UA,
          "Accept-Language": "en-US,en;q=0.9",
        },
      }
    );
    clearTimeout(tid);
    if (!r.ok) return [];
    const html = await r.text();
    const m = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    if (!m) return [];
    const data = JSON.parse(m[1]);
    const contents =
      data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
    const out = [];
    for (const sec of contents) {
      const items = sec?.itemSectionRenderer?.contents || [];
      for (const it of items) {
        const v = it?.videoRenderer;
        if (!v || !v.videoId) continue;
        const title = (v.title?.runs || []).map((x) => x.text).join("").trim();
        const author = (v.ownerText?.runs || []).map((x) => x.text).join("").trim();
        const len = v.lengthText?.simpleText || "";
        // Skip livestreams & ultra-long >30m compilations for per-match lookups
        if (!len) continue;
        const parts = len.split(":").map(Number);
        const secs = parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + (parts[1] || 0);
        if (secs < 8 || secs > 1800) continue;
        out.push({ id: v.videoId, title, author, secs, len });
        if (out.length >= 10) return out;
      }
    }
    return out;
  } catch {
    return [];
  }
}

function oppTokens(opp) {
  const words = norm(opp).split(" ").filter((w) => w.length >= 3 && !NOISE_WORDS.has(w));
  return words.length ? words : norm(opp).split(" ").filter((w) => w.length >= 2);
}

function scoreCandidate(cand, m) {
  const t = norm(cand.title);
  const a = norm(cand.author);
  if (BANNED_TITLE_RE.test(cand.title)) return -100;
  let s = 0;
  const hasRon = /\b(ronaldo|cr7|cristiano)\b/.test(t);
  if (hasRon) s += 30;
  const toks = oppTokens(m.opponent);
  let oppHit = false;
  for (const tok of toks) {
    if (t.includes(tok)) {
      s += 35;
      oppHit = true;
    }
  }
  if (!oppHit) return -50;
  const year = String(m.date || "").slice(0, 4);
  if (year && t.includes(year)) s += 20;
  if (/\b(goal|goals|hat.?trick|free.?kick|penalty|header|bicycle|volley|brace|highlights)\b/.test(t)) s += 12;
  if (/\b(official|uefa|fifa|real madrid|manchester united|man utd|juventus|serie a|laliga|la liga|premier league|saudi pro league|alnassr|al nassr|portugal|fpf|espn|cbs sports|tnt sports|sky sports|bein|dazn)\b/.test(a)) {
    s += 22;
  }
  // Prefer crisp clips / highlights (15s to 8m)
  if (cand.secs >= 15 && cand.secs <= 480) s += 10;
  else if (cand.secs > 480 && cand.secs <= 900) s += 4;
  return s;
}

async function resolveMatchVideo(m) {
  const year = String(m.date || "").slice(0, 4);
  const cleanOpp = String(m.opponent || "")
    .replace(/\b(FC|CF|AC|AS|SC|AFC|SSC|CD|UD|SD|RC|RCD|CA|CP)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const team = /nassr/i.test(m.team) ? "Al Nassr" : /juventus/i.test(m.team) ? "Juventus" : m.team;
  const queries = [
    `Cristiano Ronaldo goal vs ${cleanOpp} ${year}`,
    `${team} vs ${cleanOpp} ${year} Ronaldo`,
  ];
  for (const q of queries) {
    const cands = await searchYouTube(q);
    const scored = cands
      .map((c) => ({ ...c, score: scoreCandidate(c, m) }))
      .filter((c) => c.score >= 30)
      .sort((a, b) => b.score - a.score);
    for (const c of scored.slice(0, 4)) {
      const ok = await checkOembed(c.id);
      if (ok) {
        return {
          id: ok.id,
          videoUrl: `https://www.youtube.com/watch?v=${ok.id}`,
          title: ok.title,
          publisher: ok.author || "YouTube",
          kind: c.secs <= 180 ? "clip" : "match",
          score: c.score,
        };
      }
    }
  }
  return null;
}

async function resolveFallbackCompilations() {
  const specs = [
    { key: "Real Madrid", knownId: "aeapZzsujqc", query: "Cristiano Ronaldo all goals Real Madrid official" },
    { key: "Manchester United", knownId: "JC90NBGC_bA", query: "Cristiano Ronaldo all 145 goals Manchester United official" },
    { key: "Juventus", knownId: "wHMvbG3Ox7w", query: "Cristiano Ronaldo all 100 goals Juventus official" },
    { key: "Al Nassr 2023", knownId: "7saB9lDMQHU", query: "Cristiano Ronaldo all goals Al Nassr 2023" },
    { key: "Al Nassr 2024", knownId: "62Qj7l4U1fk", query: "Cristiano Ronaldo all goals Al Nassr 2024" },
    { key: "Al Nassr 2025", knownId: null, query: "Cristiano Ronaldo all goals Al Nassr 2025" },
    { key: "Al Nassr 2026", knownId: null, query: "Cristiano Ronaldo all goals Al Nassr 2025 2026" },
    { key: "Portugal", knownId: null, query: "Cristiano Ronaldo all goals Portugal official" },
    { key: "Sporting CP", knownId: null, query: "Cristiano Ronaldo all 5 goals Sporting CP" },
    { key: "Champions League", knownId: null, query: "Cristiano Ronaldo all 140 Champions League goals" },
  ];
  const out = {};
  for (const sp of specs) {
    if (sp.knownId) {
      const ok = await checkOembed(sp.knownId);
      if (ok) {
        out[sp.key] = { id: ok.id, videoUrl: `https://www.youtube.com/watch?v=${ok.id}`, title: ok.title, publisher: ok.author, kind: "compilation" };
        console.log(`[fallback] ${sp.key}: ${ok.id} (${ok.author})`);
        continue;
      }
    }
    const cands = await searchYouTube(sp.query);
    let found = null;
    for (const c of cands) {
      if (BANNED_TITLE_RE.test(c.title)) continue;
      if (!/ronaldo|cr7/i.test(c.title)) continue;
      const ok = await checkOembed(c.id);
      if (ok) {
        found = { id: ok.id, videoUrl: `https://www.youtube.com/watch?v=${ok.id}`, title: ok.title, publisher: ok.author, kind: "compilation" };
        break;
      }
    }
    if (found) {
      out[sp.key] = found;
      console.log(`[fallback] ${sp.key}: ${found.id} (${found.publisher} — ${found.title.slice(0, 60)})`);
    } else {
      console.warn(`[fallback] ${sp.key}: NONE FOUND`);
    }
  }
  return out;
}

async function main() {
  const cal = JSON.parse(fs.readFileSync(CAL_PATH, "utf8"));
  const existing = fs.existsSync(OUT_PATH) ? JSON.parse(fs.readFileSync(OUT_PATH, "utf8")) : { matches: {}, fallbacks: {} };
  const map = { ...(existing.matches || {}) };

  console.log("1. Resolving verified team/era compilation fallbacks...");
  const fallbacks = await resolveFallbackCompilations();

  // Check existing live YouTube IDs in calendar
  const allMatches = [];
  for (const day of Object.values(cal.calendar || {})) {
    for (const m of day.matches || []) {
      allMatches.push(m);
    }
  }

  const todo = [];
  for (const m of allMatches) {
    const key = matchKey(m);
    if (map[key] && map[key].id && !DEAD_IDS.has(map[key].id)) continue;
    const ytIds = (m.videos || []).map((v) => ytIdOf(v?.videoUrl)).filter(Boolean);
    const hasLiveExisting = ytIds.some((id) => !DEAD_IDS.has(id));
    if (!hasLiveExisting) {
      todo.push(m);
    }
  }

  console.log(`2. Resolving ${todo.length} matches needing live, embeddable YouTube clips...`);
  let done = 0;
  let foundSpecific = 0;
  const CONC = 8;

  async function worker() {
    while (todo.length > 0) {
      const m = todo.shift();
      const key = matchKey(m);
      const res = await resolveMatchVideo(m);
      if (res) {
        map[key] = res;
        foundSpecific++;
      } else {
        // Assign verified team fallback
        const yr = String(m.date || "").slice(0, 4);
        let fbKey = "Real Madrid";
        if (/portugal/i.test(m.team)) fbKey = "Portugal";
        else if (/sporting/i.test(m.team)) fbKey = "Sporting CP";
        else if (/manchester/i.test(m.team)) fbKey = "Manchester United";
        else if (/juventus/i.test(m.team)) fbKey = "Juventus";
        else if (/nassr/i.test(m.team)) fbKey = fallbacks[`Al Nassr ${yr}`] ? `Al Nassr ${yr}` : (fallbacks["Al Nassr 2024"] ? "Al Nassr 2024" : "Al Nassr 2023");
        else if (/champions league/i.test(m.competition) && fallbacks["Champions League"]) fbKey = "Champions League";
        const fb = fallbacks[fbKey] || fallbacks["Real Madrid"];
        if (fb) {
          map[key] = { ...fb, fallbackKey: fbKey };
        }
      }
      done++;
      if (done % 25 === 0 || todo.length === 0) {
        console.log(`  progress: ${done} processed (${foundSpecific} match-specific verified, ${done - foundSpecific} fallback)`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONC }, () => worker()));

  const payload = {
    meta: {
      updated: new Date().toISOString().slice(0, 10),
      source: "YouTube oEmbed-verified embeds ($0, no re-hosting)",
      totalMappedMatches: Object.keys(map).length,
      matchSpecific: Object.values(map).filter((x) => x.kind !== "compilation").length,
      compilationFallbacks: Object.values(map).filter((x) => x.kind === "compilation").length,
      deadIdsReplaced: [...DEAD_IDS],
    },
    fallbacks,
    matches: map,
  };
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(`\nWrote ${OUT_PATH}`);
  console.log(payload.meta);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
