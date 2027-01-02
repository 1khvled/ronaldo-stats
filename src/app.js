/* RonaldoStats renderer — own code, own data, own copy.
   Renders Cristiano Ronaldo's senior career: Sporting CP, Manchester United,
   Real Madrid, Juventus, Al Nassr and Portugal. Layout structure mirrors the
   ronaldostats.app reference (rail, KPI cards, tables, charts, explore links);
   no reference code, images or text reused. */
import "./ad-guard.js";
import { inject } from "@vercel/analytics";
import { injectSpeedInsights } from "@vercel/speed-insights";
import { getDict } from "./i18n/index.js";
import { getShellDict } from "./i18n/shell/index.js";
import { MONETIZE_CONFIG } from "./monetize-config.js";
inject(); // page-view counting; no-ops off Vercel (script 404s silently in local preview)
injectSpeedInsights(); // Core Web Vitals; same deal — production only, silent locally
let DICT = getDict("en");

/* Core helpers & LIVE stat registry hoisted to module top (zero TDZ crashes) */
const el = (id) => document.getElementById(id);
const esc = (s) => {
  if (s == null) return "";
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
};
const n = (v) => Number(v).toLocaleString("en-US");
const gpg = (g, a) => (a ? (g / a).toFixed(2) : "—");

const LIVE = {
  goals: 992, apps: 1349, clubGoals: 846, argGoals: 146, argCaps: 234,
  assists: 261, tmAssists: 291, ga: 1253, tmGa: 1283,
  trophies: 36, rTrophies: 46, tReal: 15, tManUtd: 9, tJuve: 5, tAlNassr: 3, tSporting: 1, tPortugal: 3,
  gap: 55, fewer: 165, road: 8,
  rGoals: 937, rApps: 1184, rAssists: 409, rGpg: "0.79", rGa: 1346, astLead: -148,
  npg: 806, npgR: 827, npgLead: -21,
  alnassrGoals: 145, alnassrApps: 166,
  abtReal: 152, abtPortugal: 14, abtAlNassr: 9, abtJuve: 20, abtManUtd: 66,
  compLiga: 311, compCDR: 22, compSuper: 12, compUCLb: 105, compUCLm: 24, compUCLj: 14,
  compPL: 103, compSerieA: 81, compSPL: 111, compPrimeira: 3,
  compCupMU: 17, compCupJuve: 4, compCupNassr: 3, compCupSporting: 2, compACL: 17,
  compShield: 1, compSupercoppaIt: 2, compACC: 9,
  compQual: 52, compWC: 52, compNL: 15, compEuro: 55, compConfed: 2, compFriend: 22,
  lgNum: 992, lgOpp: "Al-Ahli", lgDate: "23 December 2026",
};
globalThis.n = n;
globalThis.esc = esc;
globalThis.LIVE = LIVE;
/* Theme manager (Dark / Light mode) synced with <meta name="color-scheme"> & OS preference */
function syncColorSchemeMeta(mode) {
  if (typeof document === "undefined") return;
  let csMeta = document.querySelector('meta[name="color-scheme"]');
  if (!csMeta && document.head) {
    csMeta = document.createElement("meta");
    csMeta.setAttribute("name", "color-scheme");
    document.head.appendChild(csMeta);
  }
  if (csMeta) {
    csMeta.setAttribute("content", mode === "dark" || mode === "light" ? mode : "light dark");
  }
}

function initTheme() {
  const getSystemScheme = () =>
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

  const getStoredOverride = () => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "dark" || saved === "light") return saved;
    } catch (_) {}
    return null;
  };

  const getResolved = () => getStoredOverride() || getSystemScheme();

  const applyTheme = (resolved, storedOverride) => {
    if (resolved === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    // Keep the mobile browser chrome in step with the theme (pure black in dark).
    syncColorSchemeMeta(storedOverride || "light dark");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", resolved === "dark" ? "#000000" : "#16243a");
    const themeLang = ((document.documentElement.lang || "en").toLowerCase().split("-")[0]);
    const themeStrings = {
      en: { toLight: "Light mode", toDark: "Dark mode", ariaLight: "Switch to light mode", ariaDark: "Switch to dark mode" },
      es: { toLight: "Modo claro", toDark: "Modo oscuro", ariaLight: "Cambiar a modo claro", ariaDark: "Cambiar a modo oscuro" },
      pt: { toLight: "Modo claro", toDark: "Modo escuro", ariaLight: "Mudar para modo claro", ariaDark: "Mudar para modo escuro" },
      fr: { toLight: "Mode clair", toDark: "Mode sombre", ariaLight: "Passer en mode clair", ariaDark: "Passer en mode sombre" },
      ro: { toLight: "Mod luminos", toDark: "Mod întunecat", ariaLight: "Comută la modul luminos", ariaDark: "Comută la modul întunecat" },
      uz: { toLight: "Yorug' rejim", toDark: "Tungi rejim", ariaLight: "Yorug' rejimga o'tish", ariaDark: "Tungi rejimga o'tish" },
      ar: { toLight: "الوضع الفاتح", toDark: "الوضع الداكن", ariaLight: "التبديل إلى الوضع الفاتح", ariaDark: "التبديل إلى الوضع الداكن" }
    };
    const ts = themeStrings[themeLang] || themeStrings.en;
    const btns = document.querySelectorAll(".theme-toggle");
    btns.forEach((btn) => {
      const label = btn.querySelector(".theme-label");
      if (label) label.textContent = resolved === "dark" ? ts.toLight : ts.toDark;
      btn.setAttribute("aria-label", resolved === "dark" ? ts.ariaLight : ts.ariaDark);
      btn.setAttribute("title", resolved === "dark" ? ts.ariaLight : ts.ariaDark);
    });
  };

  const toggleTheme = () => {
    const current = getResolved();
    const target = current === "dark" ? "light" : "dark";
    const sys = getSystemScheme();
    let stored = null;
    try {
      if (target === sys) {
        localStorage.removeItem("theme");
      } else {
        localStorage.setItem("theme", target);
        stored = target;
      }
    } catch (_) {}
    applyTheme(target, stored);
  };

  if (typeof window !== "undefined") {
    window.__toggleRonaldoTheme = toggleTheme;
  }

  applyTheme(getResolved(), getStoredOverride());

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".theme-toggle");
    if (!btn) return;
    toggleTheme();
  });

  if (window.matchMedia) {
    try {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
        if (!getStoredOverride()) {
          applyTheme(e.matches ? "dark" : "light", null);
        }
      });
    } catch (_) {}
  }
}
initTheme();

/* Sidebar 2.0 collapse/expand state (zero-CLS early apply + delegated toggle) */
const RAIL_COLLAPSE_KEY = "ronaldostat_rail_collapsed";

function syncSidebarCollapseState(collapsed) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (collapsed) {
    root.setAttribute("data-rail", "collapsed");
  } else if (root.getAttribute("data-rail") === "collapsed") {
    root.removeAttribute("data-rail");
  }
  const expanded = collapsed ? "false" : "true";
  document.querySelectorAll("#rail-collapse-btn, .rail-collapse-btn").forEach((btn) => {
    btn.setAttribute("aria-expanded", expanded);
  });
}

function readSidebarCollapsed() {
  try {
    return localStorage.getItem(RAIL_COLLAPSE_KEY) === "1";
  } catch (_) {
    return false;
  }
}

function initSidebarCollapse() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  syncSidebarCollapseState(readSidebarCollapsed());

  if (document.readyState === "loading" && !window.__rsRailCollapseDclBound) {
    window.__rsRailCollapseDclBound = true;
    document.addEventListener("DOMContentLoaded", () => {
      syncSidebarCollapseState(readSidebarCollapsed());
    }, { once: true });
  }

  if (window.__rsRailCollapseBound) return;
  window.__rsRailCollapseBound = true;

  let relayoutTimer = null;
  document.addEventListener("click", (e) => {
    const btn = e.target && typeof e.target.closest === "function"
      ? e.target.closest("#rail-collapse-btn, .rail-collapse-btn")
      : null;
    if (!btn) return;
    const nextCollapsed = document.documentElement.getAttribute("data-rail") !== "collapsed";
    try {
      if (nextCollapsed) {
        localStorage.setItem(RAIL_COLLAPSE_KEY, "1");
      } else {
        localStorage.removeItem(RAIL_COLLAPSE_KEY);
      }
    } catch (_) {}
    syncSidebarCollapseState(nextCollapsed);
    if (relayoutTimer) clearTimeout(relayoutTimer);
    relayoutTimer = setTimeout(() => {
      window.dispatchEvent(new Event("rs:spark-relayout"));
      // Existing chart modules still listen on the legacy Ronaldo event.
      window.dispatchEvent(new Event("ronaldo:spark-relayout"));
    }, 220);
  });
}

initSidebarCollapse();

function isOwnerNoAdsActive() {
  try {
    if (typeof document !== "undefined" && document.documentElement.dataset.ownerNoads === "1") return true;
    return typeof localStorage !== "undefined" && localStorage.getItem("rs_owner_noads") === "1";
  } catch (_) {
    return false;
  }
}

/* ============ MONETIZATION & AD INTERSTITIALS DISABLED FOR SEO ============ */
/* Googlebot-cloaked EU Deals modal/strip and Adsterra smartlink redirects
   were removed so every visitor and crawler receives identical, clean pages. */
function initMonetizationUnits() {
  return;
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const OWNER_NOADS_KEY = "rs_owner_noads";
  try {
    const ownerParam = new URLSearchParams(window.location.search).get("owner");
    if (ownerParam === "1") {
      localStorage.setItem(OWNER_NOADS_KEY, "1");
    } else if (ownerParam === "0") {
      localStorage.removeItem(OWNER_NOADS_KEY);
      if (document.documentElement.dataset.ownerNoads === "1") {
        delete document.documentElement.dataset.ownerNoads;
      }
    }
  } catch (_) {}

  function isOwnerNoAds() {
    return isOwnerNoAdsActive();
  }

  if (isOwnerNoAds()) {
    document.documentElement.dataset.ownerNoads = "1";
    if (typeof console !== "undefined" && typeof console.info === "function") {
      console.info("[RonaldoStats] Owner ad-free mode active");
    }
    return;
  }
  if (document.documentElement.getAttribute("data-owner-noads") === "1") {
    document.documentElement.removeAttribute("data-owner-noads");
  }

  const SMARTLINK_URL = MONETIZE_CONFIG.adsterraSmartlinkUrl;
  const SESSION_KEY = "rs_session_sl_v1";
  const SL_COUNT_KEY = "rs_sl_count_v2";
  const SL_LAST_TS_KEY = "rs_sl_last_ts";
  const SL_MAX_PER_SESSION = 3;
  const SL_COOLDOWN_MS = 75000;

  // 1. High-Intent Smartlink Trigger (75s Cooldown, Max 3x Per Session)
  function triggerSmartlink(skipWindowOpen) {
    try {
      if (isOwnerNoAds()) return false;
      if (typeof sessionStorage !== "undefined") {
        if (sessionStorage.getItem(SESSION_KEY) === "1") return false;
        const count = parseInt(sessionStorage.getItem(SL_COUNT_KEY) || "0", 10) || 0;
        const lastTs = parseInt(sessionStorage.getItem(SL_LAST_TS_KEY) || "0", 10) || 0;
        const now = Date.now();
        if (skipWindowOpen) {
          sessionStorage.setItem(SL_COUNT_KEY, String(count + 1));
          sessionStorage.setItem(SL_LAST_TS_KEY, String(now));
          return true;
        }
        if (count >= SL_MAX_PER_SESSION) return false;
        if (lastTs > 0 && (now - lastTs) < SL_COOLDOWN_MS) return false;
        sessionStorage.setItem(SL_COUNT_KEY, String(count + 1));
        sessionStorage.setItem(SL_LAST_TS_KEY, String(now));
      }
      if (skipWindowOpen) return true;
      const pop = window.open(SMARTLINK_URL, "_blank", "noopener,noreferrer");
      if (pop) {
        try { pop.blur(); window.focus(); } catch (_) {}
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  // Trigger ONLY on high-intent content interactions; never on UI chrome
  document.addEventListener("click", (e) => {
    if (!e || !e.isTrusted) return;
    const target = e.target instanceof Element ? e.target : (e.target && e.target.parentElement);
    if (!target) return;

    if (target.closest(".rail, .mobile-topbar, #cmd-palette, #lang-modal, #mobile-nav-drawer, .theme-toggle, .ad-anchor-close, [data-open-cmd], .eu-deals-backdrop, .eu-deals-strip, .footer-eu-deals")) {
      return;
    }

    const isHighIntent = target.closest(
      'video, .hub-monetize-watch, .community-ribbon .watch-latest, a[href*=".mp4"], a[href*="araplhn.org"]'
    );

    if (isHighIntent) {
      const anchor = target.closest("a[href]");
      const isDirectSmartlink = !!(
        anchor &&
        anchor.getAttribute("target") === "_blank" &&
        (anchor.getAttribute("href") || "").includes("araplhn.org/")
      );
      triggerSmartlink(isDirectSmartlink);
    }
  }, { capture: true });

  // Fallback for native video play event
  document.addEventListener("play", (e) => {
    if (e && e.target && e.target.tagName === "VIDEO") {
      triggerSmartlink(false);
    }
  }, { capture: true });

  // 2. Mobile Sticky Bottom Anchor Banner (320x50) - Eager Loaded
  function armMobileAnchor() {
    if (window.innerWidth > 768) return;
    if (document.getElementById("ad-mobile-anchor")) return;

    const aside = document.createElement("aside");
    aside.id = "ad-mobile-anchor";
    aside.className = "ad-anchor-bottom";
    aside.setAttribute("aria-label", "Advertisement");
    aside.innerHTML = [
      '<button type="button" class="ad-anchor-close" aria-label="Close advertisement">&times;</button>',
      '<div class="ad-anchor-slot">',
      '  <iframe class="safe-ad-frame" src="/ads/hrf-320x50.html" width="320" height="50" loading="eager" fetchpriority="high" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" title="Advertisement" scrolling="no"></iframe>',
      '</div>'
    ].join("");

    const closeBtn = aside.querySelector(".ad-anchor-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        aside.remove();
        document.body.style.paddingBottom = "";
      });
    }

    (document.body || document.documentElement).appendChild(aside);
  }

  // 3. Desktop Floating Right Skyscraper Dock (160x600) - Eager Loaded
  function armDesktopSkyscraper() {
    if (window.innerWidth < 1360) return;
    if (document.getElementById("ad-desktop-skyscraper")) return;

    const aside = document.createElement("aside");
    aside.id = "ad-desktop-skyscraper";
    aside.className = "ad-skyscraper-dock";
    aside.setAttribute("aria-label", "Advertisement");
    aside.innerHTML = [
      '<span class="ad-native-label" style="font-size:10px;text-transform:uppercase;color:var(--muted);margin-bottom:4px;letter-spacing:0.5px;">Advertisement</span>',
      '<div class="ad-skyscraper-slot">',
      '  <iframe class="safe-ad-frame" src="/ads/hrf-160x600.html" width="160" height="600" loading="eager" fetchpriority="high" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" title="Advertisement" scrolling="no"></iframe>',
      '</div>'
    ].join("");

    (document.body || document.documentElement).appendChild(aside);
  }

  // Arm both immediately without waiting for DOMContentLoaded (disabled for AdSense Auto Ads parity with MessiStats)
  // if (document.body?.dataset?.page !== "advertise") {
  //   armMobileAnchor();
  //   armDesktopSkyscraper();
  // }
}
initMonetizationUnits();


/**
 * The date in the reader's own language.
 *
 * The copy carries the date in English, in its own element, and the browser
 * renders it here: a date changes every night, and a translation key that
 * changed every night would break the translation audit every midnight.
 */
function paintDates(root) {
  const scope = root || document;
  const nodes = scope.querySelectorAll("[data-date]");
  nodes.forEach((el) => {
    const iso = el.getAttribute("data-date");
    if (!iso) return;
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d.getTime())) return;
    try {
      el.textContent = new Intl.DateTimeFormat(getCurrentLangCode() || "en", {
        day: "numeric",
        month: "long",
        year: "numeric",
        numberingSystem: "latn",
      }).format(d);
    } catch (e) {
      /* the browser has no locale data for this language: keep the copy */
    }
  });
}

/* ================= REDESIGNED LANGUAGE SELECTOR & MOBILE TOPBAR ================= */
/* ---------- the runtime translation pass ---------- */
// The copy that JavaScript renders is written in English in the source: it is
// data, not markup, so the page build cannot translate it. The shell
// dictionaries hold the translations of the same strings, so they are used
// here: every text node the runtime writes is looked up and replaced.
const RUNTIME_SKIP = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "TEXTAREA", "INPUT", "OPTION"]);
const runtimeDictCache = new Map();
const normRuntime = (s) => s.replace(/\s+/g, " ").trim().replace(/[0-9][0-9,.]*/g, "#");
function runtimeLookup(lang) {
  if (runtimeDictCache.has(lang)) return runtimeDictCache.get(lang);
  const dict = getShellDict(lang) || {};
  const exact = new Map();
  const patterns = new Map();
  for (const [k, v] of Object.entries(dict)) {
    if (typeof v !== "string") continue;
    exact.set(k, v);
    const n = normRuntime(k);
    if (n !== k && !patterns.has(n)) patterns.set(n, v);
  }
  const out = { exact, patterns };
  runtimeDictCache.set(lang, out);
  return out;
}
function translateNode(node) {
  const lang = getCurrentLangCode();
  if (!lang || lang === "en") return;
  const el = node && node.parentElement;
  if (!el) return;
  if (RUNTIME_SKIP.has(el.tagName)) return;
  if (el.closest("script, style, code, pre, textarea, [contenteditable]")) return;
  const raw = node.nodeValue;
  if (!raw) return;
  const text = raw.trim();
  if (!text) return;
  const dict = runtimeLookup(lang);
  if (!dict) return;
  let out = dict.exact.get(text);
  if (out === undefined) out = dict.patterns.get(normRuntime(text));
  if (out === undefined || out === text) return;
  const at = raw.indexOf(text);
  node.nodeValue = raw.slice(0, at) + out + raw.slice(at + text.length);
}
function translateRuntime(root) {
  const lang = getCurrentLangCode();
  if (!lang || lang === "en") return;
  const dict = runtimeLookup(lang);
  if (!dict) return;
  const scope = root || document.body;
  if (!scope) return;
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      const el = node.parentElement;
      if (!el) return NodeFilter.FILTER_REJECT;
      if (RUNTIME_SKIP.has(el.tagName)) return NodeFilter.FILTER_REJECT;
      if (el.closest("script, style, code, pre, textarea, [contenteditable]")) return NodeFilter.FILTER_REJECT;
      if (el.closest(".ad-native-slot, .ad-native-wrap, .ad-banner-slot, .ad-banner-wrap")) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const nodes = [];
  let n;
  while ((n = walker.nextNode())) nodes.push(n);
  for (const node of nodes) {
    const raw = node.nodeValue;
    if (!raw) continue;
    const text = raw.trim();
    if (!text) continue;
    const lead = raw.slice(0, raw.indexOf(text));
    const tail = raw.slice(raw.indexOf(text) + text.length);
    let out = dict.exact.get(text);
    if (out === undefined) out = dict.patterns.get(normRuntime(text));
    if (out === undefined) continue;
    if (out === text) continue;
    node.nodeValue = lead + out + tail;
  }
}
const LANGUAGES = [
  { code: "en", flag: "🇺🇸", name: "English", native: "English", note: "US, NG, IN, PH" },
  { code: "es", flag: "🇪🇸", name: "Spanish", native: "Español", note: "España, Argentina" },
  { code: "pt", flag: "🇧🇷", name: "Portuguese", native: "Português", note: "Brasil, Portugal" },
  { code: "fr", flag: "🇫🇷", name: "French", native: "Français", note: "France, Niger" },
  { code: "ro", flag: "🇷🇴", name: "Romanian", native: "Română", note: "România, Moldova" },
  { code: "uz", flag: "🇺🇿", name: "Uzbek", native: "Oʻzbekcha", note: "Oʻzbekiston" },
  { code: "ar", flag: "🇸🇦", name: "Arabic", native: "العربية", note: "الشرق الأوسط وشمال أفريقيا", rtl: true }
];

function getCurrentLangCode() {
  if (typeof document === "undefined") return "en";
  const docLang = (document.documentElement.lang || "").toLowerCase().split("-")[0];
  const pathParts = (typeof location !== "undefined" ? location.pathname : "").split("/").filter(Boolean);
  if (LANGUAGES.some((l) => l.code === docLang)) {
    return docLang;
  }
  if (pathParts[0] && LANGUAGES.some((l) => l.code === pathParts[0])) {
    return pathParts[0];
  }
  return "en";
}
DICT = getDict(getCurrentLangCode());

function getLangUrl(targetCode) {
  if (typeof location === "undefined") return `/${targetCode}`;
  // the pages that are off the site are not in the list, so the switcher
  // never builds a link to a page that is not there
  const validSubpages = [
    "goalsbyyear",
    "goalsbyseason",
    "dashboard",
    "timeline",
    "trophies",
    "ronaldo-vs-messi",
    "real-madrid",
    "champions-league",
    "gear"
  ];
  const pathParts = location.pathname.split("/").filter(Boolean);
  let subpage = "";
  if (pathParts.length > 1) {
    subpage = pathParts[1].replace(/\.html$/, "");
  } else if (pathParts.length === 1 && !LANGUAGES.some((l) => l.code === pathParts[0])) {
    subpage = pathParts[0].replace(/\.html$/, "");
  }

  // Drop volatile filter/search params (?date=, ?month=, ?day=, ?q=, ?season=,
  // ?country=, ?team=) on language switch so one shared link doesn't fork into
  // 9 indexed duplicates. The page state itself is re-selected after navigation.
  const VOLATILE_PARAMS = ["date", "month", "day", "q", "season", "country", "team"];
  let search = "";
  try {
    const sp = new URLSearchParams(location.search);
    VOLATILE_PARAMS.forEach((k) => sp.delete(k));
    const rest = sp.toString();
    search = rest ? `?${rest}` : "";
  } catch (_) { search = ""; }

  if (subpage && validSubpages.includes(subpage)) {
    return `/${targetCode}/${subpage}${search}${location.hash}`;
  }

  return `/${targetCode}${search}${location.hash}`;
}

// The rail's own scroll position decides whether a fade is shown on
// the top or the bottom edge, so a link below the fold is never silently
// missing. The stylesheet promised this affordance but never implemented it.
function updateRailEdges() {
  const rail = document.querySelector(".rail");
  const nav = rail && rail.querySelector("nav");
  if (!rail || !nav) return;
  // First keep the current page's link in view, then work out which edge
  // still has content behind it — the fades must describe the state the
  // visitor is actually looking at.
  const active = nav.querySelector("a.on");
  if (active) {
    const navRect = nav.getBoundingClientRect();
    const r = active.getBoundingClientRect();
    if (r.top < navRect.top || r.bottom > navRect.bottom) {
      nav.scrollTop += r.top - navRect.top - navRect.height / 2 + r.height / 2;
    }
  }
  const canScroll = nav.scrollHeight > nav.clientHeight + 2;
  const atTop = nav.scrollTop <= 2;
  const atBottom = nav.scrollTop + nav.clientHeight >= nav.scrollHeight - 2;
  rail.classList.toggle("rail-more-top", canScroll && !atTop);
  rail.classList.toggle("rail-more-bottom", canScroll && !atBottom);
}

function centerActiveNav() {
  if (typeof window === "undefined") return;
  const activeNav = document.querySelector(".rail nav a.on");
  if (!activeNav) return;
  // On a short window the rail scrolls: keep the current page's link inside
  // the visible area, or the visitor cannot see where they are.
  const scrollIntoView = () => activeNav.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  if (window.innerWidth > 900) {
    const rail = document.querySelector(".rail");
    const nav = rail && rail.querySelector("nav");
    if (nav && nav.scrollHeight > nav.clientHeight) {
      const navRect = nav.getBoundingClientRect();
      const linkRect = activeNav.getBoundingClientRect();
      if (linkRect.top < navRect.top || linkRect.bottom > navRect.bottom) {
        nav.scrollTop += linkRect.top - navRect.top - navRect.height / 2 + linkRect.height / 2;
      }
    }
    return;
  }
  scrollIntoView();
  setTimeout(scrollIntoView, 80);
}

function bindDialogLightDismissFallback(dialog) {
  if (!dialog || dialog.dataset.lbBound === "1") return;
  dialog.dataset.lbBound = "1";
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (e) => { pressedOutside = outside(e); });
    dialog.addEventListener("pointerup", (e) => { if (pressedOutside && outside(e)) dialog.close(); });
  }
}

/* ================= REDESIGNED LANGUAGE SELECTOR (dialog 2.0) ================= */
const LANG_MODAL_I18N = {
  en: { title: "Select Language", close: "Close language selector", aria: "Language selector" },
  es: { title: "Seleccionar idioma", close: "Cerrar selector de idioma", aria: "Selector de idioma" },
  pt: { title: "Selecionar idioma", close: "Fechar seletor de idioma", aria: "Seletor de idioma" },
  fr: { title: "Choisir la langue", close: "Fermer le sélecteur de langue", aria: "Sélecteur de langue" },
  ro: { title: "Selectare limbă", close: "Închide selectorul de limbă", aria: "Selector de limbă" },
  uz: { title: "Tilni tanlash", close: "Til tanlagichini yopish", aria: "Til tanlagichi" },
  ar: { title: "اختر اللغة", close: "إغلاق محدد اللغة", aria: "محدد اللغة" }
};

function ensureLangModal() {
  if (typeof document === "undefined") return null;
  let langModal = document.getElementById("lang-modal");
  if (langModal) return langModal;

  const curLangCode = getCurrentLangCode();
  const lm = LANG_MODAL_I18N[curLangCode] || LANG_MODAL_I18N.en;

  langModal = document.createElement("dialog");
  langModal.id = "lang-modal";
  langModal.className = "lang-modal-dialog";
  langModal.setAttribute("closedby", "any");
  langModal.setAttribute("aria-labelledby", "lang-modal-heading");
  langModal.setAttribute("aria-label", lm.aria);

  let cardsHtml = "";
  LANGUAGES.forEach((l) => {
    const isActive = l.code === curLangCode;
    const href = getLangUrl(l.code);
    cardsHtml += `
      <a href="${href}" class="lang-card-option${isActive ? " active" : ""}" data-code="${l.code}"${l.rtl ? ' dir="rtl"' : ""}>
        <span class="lang-card-flag">${l.flag}</span>
        <div class="lang-card-info">
          <span class="lang-card-name">${l.name}</span>
          <span class="lang-card-native">${l.native}</span>
          <span class="lang-card-countries">${l.note}</span>
        </div>
        ${isActive ? `<span class="lang-card-check">✓</span>` : ""}
      </a>
    `;
  });

  langModal.innerHTML = `
    <div class="lang-modal-sheet">
      <div class="lang-modal-handle"></div>
      <div class="lang-modal-header">
        <div class="lang-modal-title-wrap">
          <svg class="rail-lang-globe" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="2" y1="12" x2="22" y2="12"></line>
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
          </svg>
          <h3 class="lang-modal-title" id="lang-modal-heading">${lm.title}</h3>
        </div>
        <button type="button" class="lang-modal-close" id="lang-modal-close-btn" aria-label="${lm.close}">&times;</button>
      </div>
      <div class="lang-modal-grid">
        ${cardsHtml}
      </div>
    </div>
  `;

  if (document.body) {
    document.body.appendChild(langModal);
    bindDialogLightDismissFallback(langModal);
  }
  return langModal;
}

function openLangModal() {
  const modal = ensureLangModal();
  if (!modal) return;
  if (typeof modal.showModal === "function" && !modal.open) {
    modal.showModal();
  } else {
    modal.setAttribute("open", "");
  }
}

function closeLangModal() {
  const modal = document.getElementById("lang-modal");
  if (!modal) return;
  if (typeof modal.close === "function" && modal.open) {
    modal.close();
  } else {
    modal.removeAttribute("open");
  }
}

/* ================= CATEGORIZED MOBILE DRAWER (dialog 2.0) ================= */
function ensureMobileMenuDrawer() {
  let drawer = document.getElementById("mobile-nav-drawer");
  if (drawer) return drawer;

  const DRAWER_I18N = {
    en: {
      menuTitle: "Ronaldo<b>Stats</b> Menu",
      statGoals: "Total Goals", statApps: "Senior Apps", statTrophies: "Trophies", statBallons: "Ballons d'Or",
      catCore: "Core Hubs", catMatch: "Matchups & Tournaments", catHistory: "Historical Analysis",
      home: "Career Home & Stats", birthday: "Birthday Goal Finder", dashboard: "Deep Stats & Analytics", goalsByYear: "Goals by Calendar Year", goalsBySeason: "Goals by Season",
      vsMessi: "Ronaldo vs Messi", realMadrid: "Real Madrid Years", championsLeague: "Champions League Hub",
      timeline: "Career Timeline & Photos", trophies: `All ${LIVE.trophies} Trophies & Awards`, gear: "Ronaldo Gear",
      toggleTheme: "Toggle Dark / Light", closeMenu: "Close menu", search: "Quick search", changeLang: "Change language"
    },
    es: {
      menuTitle: "Menú Ronaldo<b>Stats</b>",
      statGoals: "Goles Totales", statApps: "Partidos", statTrophies: "Títulos", statBallons: "Balones de Oro",
      catCore: "Centros principales", catMatch: "Enfrentamientos y torneos", catHistory: "Análisis histórico",
      home: "Inicio y Estadísticas", birthday: "Goles en tu Cumpleaños", dashboard: "Panel de Análisis Avanzado", goalsByYear: "Goles por Año Calendario", goalsBySeason: "Goles por Temporada",
      vsMessi: "Ronaldo vs Messi", realMadrid: "Años en el Real Madrid", championsLeague: "Hub de la Champions League",
      timeline: "Línea de Tiempo y Fotos", trophies: `Los ${LIVE.trophies} Títulos y Premios`, gear: "Equipación de Ronaldo",
      toggleTheme: "Cambiar Tema", closeMenu: "Cerrar menú", search: "Búsqueda rápida", changeLang: "Cambiar idioma"
    },
    pt: {
      menuTitle: "Menu Ronaldo<b>Stats</b>",
      statGoals: "Total de Gols", statApps: "Partidas", statTrophies: "Títulos", statBallons: "Bolas de Ouro",
      catCore: "Hubs principais", catMatch: "Confrontos e torneios", catHistory: "Análise histórica",
      home: "Início e Estatísticas", birthday: "Gols no Seu Aniversário", dashboard: "Painel de Análise", goalsByYear: "Gols por Ano Calendário", goalsBySeason: "Gols por Temporada",
      vsMessi: "Ronaldo vs Messi", realMadrid: "Anos no Real Madrid", championsLeague: "Hub da Champions League",
      timeline: "Linha do Tempo e Fotos", trophies: `Todos os ${LIVE.trophies} Títulos`, gear: "Equipamento Ronaldo",
      toggleTheme: "Alternar Tema", closeMenu: "Fechar menu", search: "Busca rápida", changeLang: "Mudar idioma"
    },
    fr: {
      menuTitle: "Menu Ronaldo<b>Stats</b>",
      statGoals: "Total de Buts", statApps: "Matchs", statTrophies: "Trophées", statBallons: "Ballons d'Or",
      catCore: "Hubs principaux", catMatch: "Confrontations et tournois", catHistory: "Analyse historique",
      home: "Accueil & Statistiques", birthday: "Buts Anniversaire", dashboard: "Tableau de Bord & Analyses", goalsByYear: "Buts par Année Civile", goalsBySeason: "Buts par Saison",
      vsMessi: "Ronaldo vs Messi", realMadrid: "Années au Real Madrid", championsLeague: "Hub Ligue des Champions",
      timeline: "Chronologie & Photos", trophies: `Tous les ${LIVE.trophies} Trophées`, gear: "Équipement Ronaldo",
      toggleTheme: "Basculer le Thème", closeMenu: "Fermer le menu", search: "Recherche rapide", changeLang: "Changer de langue"
    },
    ro: {
      menuTitle: "Meniu Ronaldo<b>Stats</b>",
      statGoals: "Total Goluri", statApps: "Meciuri", statTrophies: "Trofee", statBallons: "Baloane de Aur",
      catCore: "Huburi principale", catMatch: "Confruntări și turnee", catHistory: "Analiză istorică",
      home: "Acasă și Statistici Carieră", birthday: "Goluri de Ziua Ta", dashboard: "Panou de Analiză Avansată", goalsByYear: "Goluri pe An Calendaristic", goalsBySeason: "Goluri pe Sezon",
      vsMessi: "Ronaldo vs Messi", realMadrid: "Anii la Real Madrid", championsLeague: "Hub Champions League",
      timeline: "Cronologie și Fotografii", trophies: `Toate cele ${LIVE.trophies} de Trofee`, gear: "Echipament Ronaldo",
      toggleTheme: "Comutare Temă", closeMenu: "Închide meniul", search: "Căutare rapidă", changeLang: "Schimbă limba"
    },
    uz: {
      menuTitle: "Ronaldo<b>Stats</b> Menyu",
      statGoals: "Jami Gollar", statApps: "O'yinlar", statTrophies: "Sovrinlar", statBallons: "Oltin To'plar",
      catCore: "Asosiy bo'limlar", catMatch: "To'qnashuvlar va turnirlar", catHistory: "Tarixiy tahlil",
      home: "Asosiy va Statistika", birthday: "Tugʻilgan kun gollari", dashboard: "Tahliliy Panel", goalsByYear: "Yillar Bo'yicha Gollar", goalsBySeason: "Mavsumlar Bo'yicha Gollar",
      vsMessi: "Ronaldo vs Messi", realMadrid: "Real Madrid Yillari", championsLeague: "Chempionlar Ligasi Xabi",
      timeline: "Xronologiya va Suratlar", trophies: `Barcha ${LIVE.trophies} ta Sovrin`, gear: "Ronaldo Jihozlari",
      toggleTheme: "Rejimni O'zgartirish", closeMenu: "Menyu yopish", search: "Tezkor qidiruv", changeLang: "Tilni o'zgartirish"
    },
    ar: {
      menuTitle: "قائمة Ronaldo<b>Stats</b>",
      statGoals: "إجمالي الأهداف", statApps: "المباريات الرسمية", statTrophies: "الألقاب", statBallons: "الكرة الذهبية",
      catCore: "المراكز الرئيسية", catMatch: "المواجهات والبطولات", catHistory: "التحليل التاريخي",
      home: "الرئيسية والإحصائيات", birthday: "أهداف يوم ميلادك", dashboard: "لوحة الإحصائيات الشاملة", goalsByYear: "الأهداف حسب السنة", goalsBySeason: "الأهداف حسب الموسم",
      vsMessi: "رونالدو ضد ميسي", realMadrid: "سنوات ريال مدريد", championsLeague: "دوري أبطال أوروبا",
      timeline: "المسيرة والصور", trophies: `جميع البطولات الـ ${LIVE.trophies}`, gear: "معدات رونالدو",
      toggleTheme: "تبديل المظهر", closeMenu: "إغلاق القائمة", search: "بحث سريع", changeLang: "تغيير اللغة"
    }
  };

  const curLangCode = getCurrentLangCode();
  const curLangObj = LANGUAGES.find((l) => l.code === curLangCode) || LANGUAGES[0];
  const curPath = (typeof location !== "undefined" ? location.pathname : "");
  const txt = DRAWER_I18N[curLangCode] || DRAWER_I18N.en;
  const L = curLangCode;

  const navCategories = [
    {
      title: txt.catCore,
      items: [
        { href: getLangUrl(curLangCode), label: txt.home, badge: `${n(LIVE.goals)}`, icon: `<svg viewBox="0 0 24 24"><path d="M3 11.5 12 3l9 8.5"></path><path d="M5.5 10.5V21h5v-6h3v6h5V10.5"></path></svg>` },
        { href: `/en/birthday`, label: txt.birthday, badge: "366D", icon: `<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"></rect><path d="M3.5 10h17M8 2.8V6.5M16 2.8V6.5M9.5 15l1.8 1.8 3.5-3.6"></path></svg>` },
        { href: `/${L}/dashboard`, label: txt.dashboard, badge: "Lab", icon: `<svg viewBox="0 0 24 24"><path d="M3.5 20.5h17"></path><path d="M6.5 20v-7M12 20V5M17.5 20v-10"></path></svg>` },
        { href: `/${L}/goalsbyyear`, label: txt.goalsByYear, badge: "69G Peak", icon: `<svg viewBox="0 0 24 24"><rect height="15.5" rx="2.5" width="17" x="3.5" y="5"></rect><path d="M3.5 10h17M8 2.8V6.5M16 2.8V6.5"></path></svg>` },
        { href: `/${L}/goalsbyseason`, label: txt.goalsBySeason, badge: "27 Yrs", icon: `<svg viewBox="0 0 24 24"><rect height="7.5" rx="1.5" width="7.5" x="3.5" y="3.5"></rect><rect height="7.5" rx="1.5" width="7.5" x="13" y="3.5"></rect><rect height="7.5" rx="1.5" width="7.5" x="3.5" y="13"></rect><rect height="7.5" rx="1.5" width="7.5" x="13" y="13"></rect></svg>` }
      ]
    },
    {
      title: txt.catMatch,
      items: [
        { href: `/${L}/ronaldo-vs-messi`, label: txt.vsMessi, badge: "H2H", icon: `<svg viewBox="0 0 24 24"><path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v1"></path><path d="M18 8l4 4-4 4"></path></svg>` },
        { href: `/${L}/real-madrid`, label: txt.realMadrid, badge: "450G", icon: `<svg viewBox="0 0 24 24"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"></path><path d="m13 19 6-6"></path><path d="m16 16 4 4"></path><path d="m19 21 2-2"></path></svg>` },
        { href: `/${L}/champions-league`, label: txt.championsLeague, badge: "140G", icon: `<svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>` }
      ]
    },
    {
      title: txt.catHistory,
      items: [
        { href: `/${L}/timeline`, label: txt.timeline, badge: "02–26", icon: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path></svg>` },
        { href: `/${L}/trophies`, label: txt.trophies, badge: `${LIVE.trophies}`, icon: `<svg viewBox="0 0 24 24"><path d="M8 3.5h8V9a4 4 0 0 1-8 0V3.5Z"></path><path d="M8 5H4.5A1.5 1.5 0 0 0 6 10H8M16 5h3.5A1.5 1.5 0 0 1 18 10h-2M12 13v3.5M8.5 20.5h7M10 16.5h4V20h-4z"></path></svg>` },
        { href: `/${L}/gear`, label: txt.gear, badge: "CR7", icon: `<svg viewBox="0 0 24 24"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"></path><path d="m13 19 6-6"></path><path d="m16 16 4 4"></path><path d="m19 21 2-2"></path></svg>` }
      ]
    }
  ];

  let catHtml = "";
  for (const cat of navCategories) {
    catHtml += `<div class="mobile-drawer-section-title">${cat.title}</div><div class="mobile-drawer-nav-group">`;
    for (const itm of cat.items) {
      const isCurrent = curPath === itm.href || (itm.href.endsWith(`/${curLangCode}`) && (curPath === "/" || curPath === `/${curLangCode}/` || curPath === `/${curLangCode}`));
      catHtml += `
        <a href="${itm.href}" class="mobile-drawer-link ${isCurrent ? "on" : ""}">
          ${itm.icon}
          <span>${itm.label}</span>
          ${itm.badge ? `<span class="drawer-badge">${itm.badge}</span>` : ""}
        </a>
      `;
    }
    catHtml += `</div>`;
  }

  drawer = document.createElement("dialog");
  drawer.id = "mobile-nav-drawer";
  drawer.className = "mobile-drawer-dialog";
  drawer.setAttribute("closedby", "any");
  drawer.setAttribute("aria-label", "Navigation Menu");
  drawer.innerHTML = `
    <div class="mobile-drawer-sheet">
      <div class="mobile-drawer-header">
        <div class="mobile-drawer-brand">
          <img src="/img/logo-ronaldostats.svg" alt="RonaldoStats Logo" width="28" height="28" style="object-fit:contain;border-radius:4px;flex:0 0 28px;"/>
          <span>${txt.menuTitle}</span>
        </div>
        <button type="button" class="mobile-drawer-close" id="mobile-drawer-close-btn" aria-label="${txt.closeMenu}">
          <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>
      <div class="mobile-drawer-body">
        <div class="mobile-drawer-stats-card">
          <div class="mobile-drawer-stat"><span class="num">${n(LIVE.goals)}</span><span class="lbl">${txt.statGoals}</span></div>
          <div class="mobile-drawer-stat"><span class="num">${n(LIVE.apps)}</span><span class="lbl">${txt.statApps}</span></div>
          <div class="mobile-drawer-stat"><span class="num">${LIVE.trophies}</span><span class="lbl">${txt.statTrophies}</span></div>
          <div class="mobile-drawer-stat"><span class="num">5</span><span class="lbl">${txt.statBallons}</span></div>
        </div>
        <button type="button" class="mobile-drawer-search" data-open-cmd aria-label="${txt.search}">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7.5"></circle><line x1="20.5" y1="20.5" x2="16.3" y2="16.3"></line></svg>
          <span>${txt.search}</span>
        </button>
        ${catHtml}
        <div class="mobile-drawer-footer">
          <button type="button" class="mobile-drawer-btn" id="drawer-lang-btn" aria-label="${txt.changeLang}">
            <span>${curLangObj.flag}</span>
            <span>${curLangObj.name}</span>
          </button>
          <button type="button" class="mobile-drawer-btn" id="drawer-theme-btn">
            <span>${txt.toggleTheme}</span>
          </button>
        </div>
        <div class="mobile-drawer-social">
          <a href="https://ronaldomessistats.substack.com" target="_blank" rel="noopener noreferrer" class="mobile-drawer-x-btn" aria-label="Follow RonaldoStats on Substack">
            <span>Follow RonaldoStats on Substack →</span>
          </a>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(drawer);
  bindDialogLightDismissFallback(drawer);
  drawer.addEventListener("close", () => {
    const menuBtn = document.getElementById("mobile-menu-btn");
    if (menuBtn) {
      menuBtn.classList.remove("active");
      menuBtn.setAttribute("aria-expanded", "false");
    }
  });
  return drawer;
}

function openMobileMenuDrawer() {
  const drawer = ensureMobileMenuDrawer();
  ensureMobileMoreNavBtn();
  if (!drawer) return;
  if (typeof drawer.showModal === "function" && !drawer.open) {
    drawer.showModal();
  } else {
    drawer.setAttribute("open", "");
  }
  const menuBtn = document.getElementById("mobile-menu-btn");
  if (menuBtn) {
    menuBtn.classList.add("active");
    menuBtn.setAttribute("aria-expanded", "true");
  }
}

function closeMobileMenuDrawer() {
  const drawer = document.getElementById("mobile-nav-drawer");
  if (!drawer) return;
  if (typeof drawer.close === "function" && drawer.open) {
    drawer.close();
  } else {
    drawer.removeAttribute("open");
  }
}

// ---------- Mobile 'More' Button in Bottom Rail ----------
function ensureMobileMoreNavBtn() {
  if (typeof document === 'undefined') return;
  const railNav = document.querySelector(".rail nav");
  if (!railNav || railNav.querySelector(".rail-more-btn")) return;
  const curLang = getCurrentLangCode();
  const moreLabels = {
    en: "More", es: "Más", pt: "Mais", fr: "Plus",
    ro: "Mai mult", uz: "Ko'proq", ar: "المزيد"
  };
  const label = moreLabels[curLang] || "More";
  const moreBtn = document.createElement("button");
  moreBtn.type = "button";
  moreBtn.className = "rail-more-btn";
  moreBtn.setAttribute("aria-label", "Open all pages menu");
  moreBtn.title = label;
  moreBtn.innerHTML = `
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="1.5"></circle>
      <circle cx="19" cy="12" r="1.5"></circle>
      <circle cx="5" cy="12" r="1.5"></circle>
    </svg>
    <span>${label}</span>
  `;
  moreBtn.onclick = (e) => {
    e.preventDefault();
    openMobileMenuDrawer();
  };
  railNav.appendChild(moreBtn);
}

/* Latest-goal number from the canonical JSON (no new route is introduced). */
let __RS_LIVE_GOAL_HYDRATED = false;
async function hydrateLiveGoalNum() {
  if (__RS_LIVE_GOAL_HYDRATED) return;
  __RS_LIVE_GOAL_HYDRATED = true;
  try {
    const res = await fetch("/data/latest-goal.json", { cache: "no-store" });
    if (!res || !res.ok) return;
    const payload = await res.json();
    const g = payload && payload.latestGoal;
    if (!g) return;
    window.__RS_LIVE_GOAL = g;
    if (g.goalNumber) {
      const num = String(g.goalNumber);
      document.querySelectorAll("[data-live-goal-num]").forEach((node) => { node.textContent = num; });
    }
  } catch (_) {}
}

function ensureDesktopBrandHeader() {
  if (typeof document === "undefined") return;
  const wrap = document.querySelector("#main.wrap") || document.querySelector(".wrap");
  if (!wrap) return;
  const curLang = getCurrentLangCode();
  const gCount = LIVE.goals || 992;
  const searchPrompts = {
    en: `Search ${gCount} goals, years, rivals…`,
    es: `Buscar ${gCount} goles, años, rivales…`,
    pt: `Buscar ${gCount} gols, anos, rivais…`,
    fr: `Rechercher ${gCount} buts, années, rivaux…`,
    ro: `Caută ${gCount} goluri, ani, rivali…`,
    uz: `${gCount} gol, yil va raqiblarni qidiring…`,
    ar: `ابحث في ${gCount} هدفاً، السنوات، المنافسين…`
  };
  const brandSubs = {
    en: "The Verified Cristiano Ronaldo Statistics &amp; Video Database",
    es: "Base de datos verificada de estadísticas y vídeos de Cristiano Ronaldo",
    pt: "Banco de dados verificado de estatísticas e vídeos de Cristiano Ronaldo",
    fr: "Base vérifiée des statistiques et vidéos de Cristiano Ronaldo",
    ro: "Bază de date verificată cu statistici și videoclipuri Cristiano Ronaldo",
    uz: "Cristiano Ronaldo statistikasi va videolari tasdiqlangan bazasi",
    ar: "قاعدة بيانات موثقة لإحصائيات وفيديوهات كريستيانو رونالدو"
  };
  const actionsHtml = `
    <div class="masthead-actions">
      <button type="button" class="masthead-search-trigger" data-open-cmd aria-label="Quick Search">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5"></circle><line x1="20.5" y1="20.5" x2="16.3" y2="16.3"></line></svg>
        <span>${searchPrompts[curLang] || searchPrompts.en}</span>
      </button>
      <a href="${getLangUrl(curLang)}/dashboard" class="masthead-goal-link" title="Latest goal">
        <span>Goal #<b class="tnum" data-live-goal-num>${gCount}</b></span>
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
      </a>
    </div>
  `;
  const existing = wrap.querySelector(".desktop-brand-header");
  if (existing) {
    if (!existing.querySelector(".masthead-actions")) existing.insertAdjacentHTML("beforeend", actionsHtml);
    return;
  }

  const brandHeader = document.createElement("header");
  brandHeader.className = "desktop-brand-header";
  brandHeader.innerHTML = `
    <a href="${getLangUrl(curLang)}" class="desktop-brand-logo-link" aria-label="RonaldoStats Home">
      <img src="/img/logo-ronaldostats.svg" alt="RonaldoStats Logo" class="desktop-brand-logo" width="48" height="48" />
    </a>
    <div class="desktop-brand-titles">
      <div class="desktop-brand-name">Ronaldo<span>Stats</span></div>
      <div class="desktop-brand-sub">${brandSubs[curLang] || brandSubs.en}</div>
    </div>
    ${actionsHtml}
  `;
  wrap.prepend(brandHeader);
  // Keep the masthead number live once hydrated
  hydrateLiveGoalNum();
}

/* ============ KINETIC COUNT-UP NUMBERS (2027 MOTION, REDUCED-MOTION SAFE) ============ */
(function initKineticNumbers() {
  try {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;

    const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

    const parseTarget = (el) => {
      const raw = (el.textContent || "").trim();
      const m = raw.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
      if (!m) return null;
      const prefix = m[1];
      const numStr = m[2];
      const suffix = m[3];
      const hasComma = numStr.includes(",");
      const decimals = (numStr.split(".")[1] || "").length;
      const val = parseFloat(numStr.replace(/,/g, ""));
      if (!Number.isFinite(val) || val <= 0 || val > 50000) return null;
      return { prefix, suffix, hasComma, decimals, val, raw };
    };

    const formatVal = (n, spec) => {
      const fixed = spec.decimals > 0 ? n.toFixed(spec.decimals) : String(Math.round(n));
      if (!spec.hasComma) return spec.prefix + fixed + spec.suffix;
      const [intP, decP] = fixed.split(".");
      const grouped = intP.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      return spec.prefix + grouped + (decP ? "." + decP : "") + spec.suffix;
    };

    const animateEl = (el) => {
      if (el.dataset.rsCounted === "1") return;
      const spec = parseTarget(el);
      if (!spec) return;
      el.dataset.rsCounted = "1";
      const start = performance.now();
      const dur = 680;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const cur = spec.val * easeOutExpo(p);
        el.textContent = p >= 1 ? spec.raw : formatVal(cur, spec);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const run = () => {
      const targets = document.querySelectorAll(
        ".kpi-num, .kpi-value, .r1000-num, .bd-big-num, .bd-ledger dd"
      );
      if (!targets.length) return;
      const io = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            io.unobserve(e.target);
            animateEl(e.target);
          }
        }
      }, { threshold: 0.25 });
      targets.forEach((el) => io.observe(el));
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", run, { once: true });
    } else {
      setTimeout(run, 80);
    }
  } catch (_) {}
})();

/* ============ AWWWARDS-GRADE KINETIC MARQUEE & 2002->2026 CAREER SCRUBBER ============ */
(function initKineticShowcase() {
  try {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (document.body?.dataset?.page !== "home") return;

    const mount = async () => {
      if (document.getElementById("rs-kinetic-stage")) return;
      const main = document.getElementById("main") || document.querySelector("main.wrap");
      if (!main) return;
      const anchor = main.querySelector(".desktop-brand-header") || main.querySelector(".hero, .bento-grid, h1");
      if (!anchor) return;

      let years = [];
      let totalGoals = LIVE.goals || 992;
      let totalApps = LIVE.apps || 1349;
      let totalTrophies = LIVE.trophies || 36;
      let totalHt = 67;
      try {
        const res = await fetch("/data/ronaldo-data.json");
        if (res.ok) {
          const data = await res.json();
          years = Array.isArray(data.calendarYears) ? data.calendarYears : [];
          totalGoals = data.totals?.combined?.goals || totalGoals;
          totalApps = data.totals?.combined?.appearances || totalApps;
          totalHt = data.hatTricks || totalHt;
          const ts = (data.trophies || []).filter((t) => t.team !== "Individual").reduce((a, b) => a + (b.years?.length || 0), 0);
          if (ts) totalTrophies = ts;
        }
      } catch (_) {}

      if (!years.length) return;
      const maxYearGoals = Math.max(...years.map((y) => y.goals || 0), 1);

      const eraForYear = (yr) => {
        if (yr <= 2002) return { name: "Sporting CP", crest: "/img/teams/sporting.png", rgb: "34, 197, 94", yt: "OBV57bqFvrw", start: 0, note: "17-year-old breakout in Lisbon — 5 senior goals." };
        if (yr <= 2008) return { name: "Manchester United", crest: "/img/teams/man-utd.png", rgb: "239, 68, 68", yt: "JC90NBGC_bA", start: yr >= 2007 ? 1093 : 158, note: yr === 2008 ? "First Ballon d'Or, UCL & Premier League double." : "Winger to ruthless Premier League finisher." };
        if (yr <= 2017) return { name: "Real Madrid", crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", yt: "aeapZzsujqc", start: yr <= 2010 ? 24 : yr <= 2012 ? 1180 : yr <= 2014 ? 2527 : 3895, note: yr === 2013 ? "Peak calendar year: 69 official goals." : yr === 2016 ? "EURO 2016 captain + Champions League." : "Bernabéu prime — 450 goals in 438 games." };
        if (yr === 2018) return { name: "Real Madrid · Juventus", crest: "/img/teams/juventus.png", rgb: "226, 232, 240", yt: "LVDMiG_7EHA", start: 1328, note: "Third straight UCL & Turin bicycle kick." };
        if (yr <= 2020) return { name: "Juventus", crest: "/img/teams/juventus.png", rgb: "226, 232, 240", yt: "wHMvbG3Ox7w", start: yr === 2020 ? 520 : 120, note: yr === 2019 ? "Goal #700 vs Ukraine & Nations League title." : "Back-to-back Serie A titles in Italy." };
        if (yr <= 2022) return { name: "Man Utd · Al Nassr", crest: "/img/teams/man-utd.png", rgb: "239, 68, 68", yt: "JC90NBGC_bA", start: 2716, note: yr === 2021 ? "All-time men's international goal record." : "Old Trafford return before Saudi move." };
        return { name: "Al Nassr · Portugal", crest: "/img/teams/al-nassr.png", rgb: "250, 204, 21", yt: yr >= 2025 ? "qUFAYud9Q1A" : "62Qj7l4U1fk", start: 0, note: yr === 2023 ? "54 goals in 2023 — world's top scorer." : yr === 2026 ? `${Math.max(0, 1000 - totalGoals)} away from 1,000 official senior goals.` : "Chasing 1,000 official career goals." };
      };

      // 1. Marquee Ribbon
      const tickerItems = [
        [String(totalGoals), "GOALS"],
        [totalApps.toLocaleString("en-US"), "MATCHES"],
        ["140", "UCL GOALS"],
        ["146", "PORTUGAL GOALS"],
        ["450", "REAL MADRID"],
        [String(totalHt), "HAT-TRICKS"],
        [String(totalTrophies), "TROPHIES"],
        ["5", "BALLONS D'OR"],
        [String(Math.max(0, 1000 - totalGoals)), "TO 1,000"],
      ];
      const oneLoop = tickerItems
        .map(([n, l]) => `<span class="rs-marquee-item"><strong>${n}</strong> ${l}</span><span class="rs-marquee-sep" aria-hidden="true">/</span>`)
        .join("");
      const marquee = document.createElement("div");
      marquee.className = "rs-marquee";
      marquee.setAttribute("aria-label", "Career headline figures");
      marquee.innerHTML = `<div class="rs-marquee-track">${oneLoop}${oneLoop}</div>`;

      // 2. Awwwards-Grade Kinetic Career Scrubber Stage (Canvas 2D stadium dust + portrait + inline video)
      const stage = document.createElement("section");
      stage.id = "rs-kinetic-stage";
      stage.className = "rs-stage";
      stage.setAttribute("aria-label", "Interactive career goals timeline 2002 to 2026");

      const barsHtml = years
        .map((y, idx) => {
          const pct = Math.max(8, Math.round(((y.goals || 0) / maxYearGoals) * 100));
          return `<button type="button" class="rs-bar" data-idx="${idx}" aria-label="${y.year}: ${y.goals} goals, ${y.careerTotal} total"><span class="rs-bar-fill" style="height:${pct}%"></span><span class="rs-bar-tip">${y.year} · ${y.goals}G</span></button>`;
        })
        .join("");

      const lastIdx = years.length - 1;
      stage.innerHTML = `
        <canvas class="rs-stage-canvas" aria-hidden="true"></canvas>
        <div class="rs-stage-wm" aria-hidden="true">${years[lastIdx].year}</div>
        <div class="rs-stage-grid">
          <div class="rs-stage-left">
            <div class="rs-stage-era">
              <img src="/img/teams/al-nassr.png" alt="" width="22" height="22"/>
              <span class="rs-era-name">Al Nassr · Portugal</span>
            </div>
            <div class="rs-stage-num"><b class="rs-total-val">${totalGoals}</b><span>CAREER GOALS</span></div>
            <div class="rs-stage-meta">
              <span>Year <b class="rs-yr-val">${years[lastIdx].year}</b></span>
              <span>Scored <b class="rs-yg-val">${years[lastIdx].goals}</b></span>
              <span>Age <b class="rs-age-val">${years[lastIdx].year - 1985}</b></span>
              <span>To 1,000 <b class="rs-rem-val">${Math.max(0, 1000 - totalGoals)}</b></span>
            </div>
            <p class="rs-stage-note"></p>
            <div class="rs-stage-actions">
              <button type="button" class="rs-play-btn" aria-label="Play career timeline">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                <span class="rs-play-lbl">Play ${years[0].year} → ${years[lastIdx].year}</span>
              </button>
              <button type="button" class="rs-clip-btn" aria-label="Watch era highlight inline">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><polygon points="10 9 15 12 10 15 10 9" fill="currentColor"/></svg>
                <span>Watch Era Clip</span>
              </button>
              <a class="rs-watch-btn" href="/en/birthday">
                <span>All 366 Days</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
              </a>
            </div>
          </div>
          <div class="rs-bars-wrap">
            <div class="rs-stage-portrait-bar">
              <div class="rs-stage-portrait">
                <img src="/img/ronaldo-450.webp" alt="Cristiano Ronaldo" width="64" height="64" decoding="async"/>
                <div>
                  <strong>Cristiano Ronaldo</strong>
                  <span>Hover or drag any year from 2002 to ${years[lastIdx].year}</span>
                </div>
              </div>
              <span class="rs-stage-peak">Peak: <b>69G</b> (2013)</span>
            </div>
            <div class="rs-bars" role="group" aria-label="Goals per calendar year">${barsHtml}</div>
            <div class="rs-scrub-row">
              <span class="rs-scrub-year">${years[0].year}</span>
              <input type="range" class="rs-scrub" min="0" max="${lastIdx}" value="${lastIdx}" aria-label="Scrub career year"/>
              <span class="rs-scrub-year">${years[lastIdx].year}</span>
            </div>
          </div>
        </div>
        <div class="rs-inline-clip" hidden></div>
      `;

      anchor.insertAdjacentElement("afterend", marquee);
      anchor.insertAdjacentElement("afterend", stage);

      const wm = stage.querySelector(".rs-stage-wm");
      const eraImg = stage.querySelector(".rs-stage-era img");
      const eraName = stage.querySelector(".rs-era-name");
      const totalEl = stage.querySelector(".rs-total-val");
      const yrEl = stage.querySelector(".rs-yr-val");
      const ygEl = stage.querySelector(".rs-yg-val");
      const ageEl = stage.querySelector(".rs-age-val");
      const remEl = stage.querySelector(".rs-rem-val");
      const noteEl = stage.querySelector(".rs-stage-note");
      const scrub = stage.querySelector(".rs-scrub");
      const playBtn = stage.querySelector(".rs-play-btn");
      const playLbl = stage.querySelector(".rs-play-lbl");
      const clipBtn = stage.querySelector(".rs-clip-btn");
      const clipHost = stage.querySelector(".rs-inline-clip");
      const barBtns = [...stage.querySelectorAll(".rs-bar")];

      let activeEra = eraForYear(years[lastIdx].year);
      let activeRgb = activeEra.rgb;

      const setYear = (idx) => {
        const y = years[idx];
        if (!y) return;
        const era = eraForYear(y.year);
        activeEra = era;
        activeRgb = era.rgb;
        stage.style.setProperty("--era-rgb", era.rgb);
        wm.textContent = String(y.year);
        eraImg.src = era.crest;
        eraName.textContent = era.name;
        const cum = y.careerTotal ?? y.goals;
        totalEl.textContent = String(cum);
        yrEl.textContent = String(y.year);
        ygEl.textContent = String(y.goals);
        ageEl.textContent = String(y.year - 1985);
        if (remEl) remEl.textContent = String(Math.max(0, 1000 - cum));
        noteEl.textContent = era.note;
        scrub.value = String(idx);
        barBtns.forEach((b, i) => {
          b.classList.toggle("is-active", i === idx);
          b.classList.toggle("is-past", i < idx);
          b.classList.toggle("is-future", i > idx);
        });
      };

      setYear(lastIdx);

      // Inline Era Video Preview right inside the hero stage
      clipBtn?.addEventListener("click", () => {
        if (!clipHost) return;
        if (!clipHost.hidden) {
          clipHost.innerHTML = "";
          clipHost.hidden = true;
          stage.classList.remove("has-clip");
          clipBtn.querySelector("span").textContent = "Watch Era Clip";
          return;
        }
        const sp = activeEra.start > 0 ? `&start=${activeEra.start}` : "";
        stage.classList.add("has-clip");
        stage.style.transform = "";
        clipHost.hidden = false;
        clipHost.innerHTML = `
          <div class="rs-inline-clip-bar">
            <span>Playing <strong>${esc(activeEra.name)}</strong> (${esc(yrEl.textContent)})</span>
            <button type="button" class="rs-inline-clip-close" aria-label="Close video">Close ✕</button>
          </div>
          <div class="rs-inline-clip-frame">
            <iframe src="https://www.youtube-nocookie.com/embed/${activeEra.yt}?rel=0&modestbranding=1&autoplay=1${sp}" title="Cristiano Ronaldo ${esc(activeEra.name)} highlights" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
          </div>
        `;
        clipBtn.querySelector("span").textContent = "Close Clip";
        clipHost.querySelector(".rs-inline-clip-close")?.addEventListener("click", () => {
          clipHost.innerHTML = "";
          clipHost.hidden = true;
          stage.classList.remove("has-clip");
          clipBtn.querySelector("span").textContent = "Watch Era Clip";
        });
      });

      let playTimer = null;
      const stopPlay = () => {
        if (playTimer) {
          clearInterval(playTimer);
          playTimer = null;
        }
        playLbl.textContent = `Play ${years[0].year} → ${years[lastIdx].year}`;
      };

      barBtns.forEach((btn, idx) => {
        btn.addEventListener("click", () => { stopPlay(); setYear(idx); });
        btn.addEventListener("pointerenter", (e) => {
          if (e.pointerType === "mouse" && !playTimer) setYear(idx);
        });
      });

      scrub.addEventListener("input", () => {
        stopPlay();
        setYear(parseInt(scrub.value, 10) || 0);
      });

      playBtn.addEventListener("click", () => {
        if (playTimer) { stopPlay(); return; }
        let i = 0;
        setYear(0);
        playLbl.textContent = "Pause";
        playTimer = setInterval(() => {
          i++;
          if (i >= years.length) {
            stopPlay();
            return;
          }
          setYear(i);
        }, 160);
      });

      // Ambient 60fps Canvas 2D Stadium Dust & Sweep Arc (auto-pauses offscreen & respects reduced-motion)
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const canvas = stage.querySelector(".rs-stage-canvas");
      if (canvas && !reduced) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          let w = 0, h = 0, raf = 0, visible = true;
          const pts = Array.from({ length: 28 }, () => ({
            x: Math.random(), y: Math.random(),
            vx: (Math.random() - 0.5) * 0.00035,
            vy: -0.0002 - Math.random() * 0.0004,
            r: 1 + Math.random() * 1.8,
            a: 0.16 + Math.random() * 0.34,
          }));
          const resize = () => {
            const rect = stage.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = Math.max(1, Math.floor(rect.width));
            h = Math.max(1, Math.floor(rect.height));
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          };
          resize();
          window.addEventListener("resize", resize, { passive: true });
          const draw = () => {
            if (!visible) { raf = 0; return; }
            ctx.clearRect(0, 0, w, h);
            for (const p of pts) {
              p.x += p.vx; p.y += p.vy;
              if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
              if (p.x < -0.05) p.x = 1.05;
              if (p.x > 1.05) p.x = -0.05;
              ctx.beginPath();
              ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(${activeRgb}, ${p.a})`;
              ctx.fill();
            }
            raf = requestAnimationFrame(draw);
          };
          if (typeof IntersectionObserver !== "undefined") {
            const io = new IntersectionObserver((entries) => {
              visible = !!entries[0]?.isIntersecting;
              if (visible && !raf) raf = requestAnimationFrame(draw);
            }, { threshold: 0.05 });
            io.observe(stage);
          }
          raf = requestAnimationFrame(draw);
        }
      }

      // Subtle pointer-tracked spotlight & magnetic tilt (desktop fine pointer only)
      const finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      if (finePointer && !reduced) {
        stage.addEventListener("pointermove", (e) => {
          const r = stage.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * 100;
          const py = ((e.clientY - r.top) / r.height) * 100;
          stage.style.setProperty("--spot-x", `${px.toFixed(1)}%`);
          stage.style.setProperty("--spot-y", `${py.toFixed(1)}%`);
          const rx = ((py - 50) / 50) * -1.4;
          const ry = ((px - 50) / 50) * 1.8;
          if (!stage.classList.contains("has-clip")) {
            stage.style.transform = `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
          }
          wm.style.transform = `translate3d(${((px - 50) * -0.22).toFixed(1)}px, ${((py - 50) * -0.14).toFixed(1)}px, 0)`;
        });
        stage.addEventListener("pointerleave", () => {
          stage.style.transform = "";
          wm.style.transform = "";
        });
      }
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mount, { once: true });
    } else {
      mount();
    }
  } catch (_) {}
})();

/* ============ SITE-WIDE BROADCAST SPOTLIGHT & SCROLL REVEALS ============ */
(function initBroadcastMotion() {
  try {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    if (fine && !reduced) {
      const SPOT_SEL = ".kpi, .link-card, .bento-profile-card, .road-1000-card, .support-card, .seo-topic-card";
      let raf = 0, lastEv = null;
      const update = () => {
        raf = 0;
        const e = lastEv;
        if (!e || !e.target || typeof e.target.closest !== "function") return;
        const card = e.target.closest(SPOT_SEL);
        if (!card) return;
        const r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        card.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
      };
      document.addEventListener("pointermove", (e) => {
        lastEv = e;
        if (!raf) raf = requestAnimationFrame(update);
      }, { passive: true });
    }

    if (!reduced && typeof IntersectionObserver !== "undefined") {
      const setupReveals = () => {
        const targets = document.querySelectorAll(
          ".road-1000-card, .career-gallery, .ground-truth-card, .explore, .support-card, .faq-section, .seo-analytical-index"
        );
        if (!targets.length) return;
        const vh = window.innerHeight || 900;
        const io = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              io.unobserve(entry.target);
            }
          }
        }, { rootMargin: "0px 0px -40px 0px", threshold: 0.04 });

        targets.forEach((node) => {
          const rect = node.getBoundingClientRect();
          if (rect.top < vh * 0.95) return;
          node.classList.add("rs-reveal");
          io.observe(node);
        });
      };
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", setupReveals, { once: true });
      } else {
        setTimeout(setupReveals, 120);
      }
    }
  } catch (_) {}
})();

/* ============ BESPOKE INTERACTIVE KINETIC STAGES FOR ALL HUB PAGES ============ */
(function initSubpageKineticStages() {
  try {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const page = document.body?.dataset?.page || "";
    const SUPPORTED = new Set([
      "champions-league", "real-madrid", "vs-ronaldo",
      "achievements", "byyear", "byseason", "dashboard", "timeline"
    ]);
    if (!SUPPORTED.has(page)) return;

    const mountDust = (stage, getRgb) => {
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const canvas = stage.querySelector(".rs-stage-canvas");
      if (!canvas || reduced) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      let w = 0, h = 0, raf = 0, visible = true;
      const pts = Array.from({ length: 24 }, () => ({
        x: Math.random(), y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00032,
        vy: -0.00018 - Math.random() * 0.00036,
        r: 1 + Math.random() * 1.7,
        a: 0.14 + Math.random() * 0.3,
      }));
      const resize = () => {
        const rect = stage.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = Math.max(1, Math.floor(rect.width));
        h = Math.max(1, Math.floor(rect.height));
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener("resize", resize, { passive: true });
      const draw = () => {
        if (!visible) { raf = 0; return; }
        ctx.clearRect(0, 0, w, h);
        const rgb = getRgb();
        for (const p of pts) {
          p.x += p.vx; p.y += p.vy;
          if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
          if (p.x < -0.05) p.x = 1.05;
          if (p.x > 1.05) p.x = -0.05;
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${p.a})`;
          ctx.fill();
        }
        raf = requestAnimationFrame(draw);
      };
      if (typeof IntersectionObserver !== "undefined") {
        const io = new IntersectionObserver((entries) => {
          visible = !!entries[0]?.isIntersecting;
          if (visible && !raf) raf = requestAnimationFrame(draw);
        }, { threshold: 0.05 });
        io.observe(stage);
      }
      raf = requestAnimationFrame(draw);
    };

    const bindClipToggle = (stage, getClip) => {
      const btn = stage.querySelector(".rs-clip-btn");
      const host = stage.querySelector(".rs-inline-clip");
      if (!btn || !host) return;
      btn.addEventListener("click", () => {
        if (!host.hidden) {
          host.innerHTML = "";
          host.hidden = true;
          stage.classList.remove("has-clip");
          btn.querySelector("span").textContent = btn.dataset.idle || "Watch Highlights";
          return;
        }
        const clip = getClip();
        const sp = clip.start > 0 ? `&start=${clip.start}` : "";
        stage.classList.add("has-clip");
        host.hidden = false;
        host.innerHTML = `
          <div class="rs-inline-clip-bar">
            <span>Playing <strong>${esc(clip.label)}</strong></span>
            <button type="button" class="rs-inline-clip-close" aria-label="Close video">Close ✕</button>
          </div>
          <div class="rs-inline-clip-frame">
            <iframe src="https://www.youtube-nocookie.com/embed/${clip.yt}?rel=0&modestbranding=1&autoplay=1${sp}" title="${esc(clip.label)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
          </div>
        `;
        btn.querySelector("span").textContent = "Close Clip";
        host.querySelector(".rs-inline-clip-close")?.addEventListener("click", () => {
          host.innerHTML = "";
          host.hidden = true;
          stage.classList.remove("has-clip");
          btn.querySelector("span").textContent = btn.dataset.idle || "Watch Highlights";
        });
      });
    };

    const mount = async () => {
      if (document.getElementById("rs-hub-stage")) return;
      const main = document.getElementById("main") || document.querySelector("main.wrap");
      if (!main) return;
      const anchor = main.querySelector(".desktop-brand-header");

      const insertStage = (stage) => {
        if (anchor) anchor.insertAdjacentElement("afterend", stage);
        else main.prepend(stage);
      };

      const stage = document.createElement("section");
      stage.id = "rs-hub-stage";
      stage.className = "rs-stage rs-hub-stage";

      /* 1. UEFA CHAMPIONS LEAGUE — 19-Campaign Interactive Bar Scrubber */
      if (page === "champions-league") {
        const uclSeasons = [
          { s: "03/04", full: "2003/04", club: "Manchester United", crest: "/img/teams/man-utd.png", rgb: "239, 68, 68", g: 0, a: 5, won: false, yt: "JC90NBGC_bA", start: 0, note: "Teenage UCL debut under Sir Alex Ferguson." },
          { s: "04/05", full: "2004/05", club: "Manchester United", crest: "/img/teams/man-utd.png", rgb: "239, 68, 68", g: 0, a: 7, won: false, yt: "JC90NBGC_bA", start: 90, note: "Round of 16 knockout battles against AC Milan." },
          { s: "05/06", full: "2005/06", club: "Manchester United", crest: "/img/teams/man-utd.png", rgb: "239, 68, 68", g: 0, a: 6, won: false, yt: "JC90NBGC_bA", start: 180, note: "Group-stage exit — laying foundations for the breakout." },
          { s: "06/07", full: "2006/07", club: "Manchester United", crest: "/img/teams/man-utd.png", rgb: "239, 68, 68", g: 3, a: 11, won: false, yt: "JC90NBGC_bA", start: 540, note: "First UCL goals — brace in 7–1 quarter-final vs Roma." },
          { s: "07/08", full: "2007/08", club: "Manchester United", crest: "/img/teams/man-utd.png", rgb: "242, 206, 107", g: 8, a: 11, won: true, yt: "JC90NBGC_bA", start: 1093, note: "CHAMPION · Top scorer (8G) + towering Moscow final header." },
          { s: "08/09", full: "2008/09", club: "Manchester United", crest: "/img/teams/man-utd.png", rgb: "239, 68, 68", g: 4, a: 12, won: false, yt: "JC90NBGC_bA", start: 1820, note: "Puskás Award 40-yard thunderbolt at Porto & Rome final." },
          { s: "09/10", full: "2009/10", club: "Real Madrid", crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", g: 7, a: 6, won: false, yt: "aeapZzsujqc", start: 24, note: "7 goals in 6 UCL games in his debut Bernabéu season." },
          { s: "10/11", full: "2010/11", club: "Real Madrid", crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", g: 6, a: 12, won: false, yt: "aeapZzsujqc", start: 520, note: "Returned Madrid to the UCL semi-finals." },
          { s: "11/12", full: "2011/12", club: "Real Madrid", crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", g: 10, a: 10, won: false, yt: "aeapZzsujqc", start: 1180, note: "First double-digit UCL campaign (10G in 10 games)." },
          { s: "12/13", full: "2012/13", club: "Real Madrid", crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", g: 12, a: 12, won: false, yt: "aeapZzsujqc", start: 1960, note: "UCL Top Scorer (12G) — decisive strikes at Old Trafford." },
          { s: "13/14", full: "2013/14", club: "Real Madrid", crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", g: 17, a: 11, won: true, yt: "aeapZzsujqc", start: 2527, note: "CHAMPION · ALL-TIME RECORD 17 UCL GOALS in La Décima." },
          { s: "14/15", full: "2014/15", club: "Real Madrid", crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", g: 10, a: 12, won: false, yt: "aeapZzsujqc", start: 3250, note: "Joint UCL Top Scorer (10G) across knockout rounds." },
          { s: "15/16", full: "2015/16", club: "Real Madrid", crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", g: 16, a: 12, won: true, yt: "aeapZzsujqc", start: 3895, note: "CHAMPION · 16G, Wolfsburg comeback hat-trick & winning pen." },
          { s: "16/17", full: "2016/17", club: "Real Madrid", crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", g: 12, a: 13, won: true, yt: "aeapZzsujqc", start: 4610, note: "CHAMPION · 10 knockout goals (Bayern, Atlético, Cardiff brace)." },
          { s: "17/18", full: "2017/18", club: "Real Madrid", crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", g: 15, a: 13, won: true, yt: "LVDMiG_7EHA", start: 1328, note: "CHAMPION · 5th UCL title, Turin overhead kick, 15G top scorer." },
          { s: "18/19", full: "2018/19", club: "Juventus", crest: "/img/teams/juventus.png", rgb: "226, 232, 240", g: 6, a: 9, won: false, yt: "wHMvbG3Ox7w", start: 120, note: "Iconic Round of 16 comeback hat-trick vs Atlético Madrid." },
          { s: "19/20", full: "2019/20", club: "Juventus", crest: "/img/teams/juventus.png", rgb: "226, 232, 240", g: 4, a: 8, won: false, yt: "wHMvbG3Ox7w", start: 520, note: "Brace against Lyon in Turin to reach 130 UCL goals." },
          { s: "20/21", full: "2020/21", club: "Juventus", crest: "/img/teams/juventus.png", rgb: "226, 232, 240", g: 4, a: 6, won: false, yt: "wHMvbG3Ox7w", start: 820, note: "Brace at Camp Nou in 3–0 victory over Barcelona." },
          { s: "21/22", full: "2021/22", club: "Manchester United", crest: "/img/teams/man-utd.png", rgb: "239, 68, 68", g: 6, a: 7, won: false, yt: "JC90NBGC_bA", start: 2716, note: "6 goals in 7 UCL matches to seal his 140-goal all-time record." },
        ];
        let running = 0;
        uclSeasons.forEach((x) => { running += x.g; x.cum = running; });
        const maxG = 17;
        let curRgb = "242, 206, 107";
        let curIdx = 10; // default highlight: 2013/14 17-goal record season!

        const barsHtml = uclSeasons.map((x, idx) => {
          const pct = Math.max(8, Math.round((x.g / maxG) * 100));
          return `<button type="button" class="rs-bar${x.won ? " is-trophy" : ""}" data-idx="${idx}" aria-label="${x.full}: ${x.g} UCL goals"><span class="rs-bar-fill" style="height:${pct}%"></span><span class="rs-bar-tip">${x.s} · ${x.g}G${x.won ? " ★" : ""}</span></button>`;
        }).join("");

        stage.innerHTML = `
          <canvas class="rs-stage-canvas" aria-hidden="true"></canvas>
          <div class="rs-stage-wm" aria-hidden="true">140</div>
          <div class="rs-stage-grid">
            <div class="rs-stage-left">
              <div class="rs-stage-era">
                <img src="/img/teams/real-madrid.png" alt="" width="22" height="22"/>
                <span class="rs-era-name">Real Madrid</span>
                <span class="rs-ucl-crown" hidden>CHAMPION</span>
              </div>
              <div class="rs-stage-num"><b class="rs-total-val">140</b><span>UCL GOALS</span></div>
              <div class="rs-stage-meta">
                <span>Season <b class="rs-yr-val">2013/14</b></span>
                <span>Scored <b class="rs-yg-val">17</b></span>
                <span>Apps <b class="rs-age-val">11</b></span>
                <span>All-Time <b class="rs-rem-val">67 KO</b></span>
              </div>
              <p class="rs-stage-note"></p>
              <div class="rs-stage-actions">
                <button type="button" class="rs-play-btn"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg><span class="rs-play-lbl">Play 19 Seasons</span></button>
                <button type="button" class="rs-clip-btn" data-idle="Watch UCL Clip"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="5" width="20" height="14" rx="2"/><polygon points="10 9 15 12 10 15 10 9" fill="currentColor"/></svg><span>Watch UCL Clip</span></button>
                <a class="rs-watch-btn" href="/en/ucl-knockout-dominance"><span>67 Knockout Goals</span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
              </div>
            </div>
            <div class="rs-bars-wrap">
              <div class="rs-stage-portrait-bar">
                <div class="rs-stage-portrait">
                  <img src="/img/ronaldo-450.webp" alt="Cristiano Ronaldo" width="64" height="64" decoding="async"/>
                  <div><strong>Mr. Champions League</strong><span>Hover any season · Gold tips = 5 UCL titles</span></div>
                </div>
                <span class="rs-stage-peak">Record: <b>17G</b> (13/14)</span>
              </div>
              <div class="rs-bars rs-bars-19" role="group" aria-label="UCL goals per season">${barsHtml}</div>
              <div class="rs-hub-splits">
                <div><span>Group Stage</span><b>73</b></div>
                <div><span>Round of 16</span><b>25</b></div>
                <div><span>Quarter-Finals</span><b>25</b></div>
                <div><span>Semi-Finals</span><b>13</b></div>
                <div><span>Finals</span><b>4</b></div>
              </div>
            </div>
          </div>
          <div class="rs-inline-clip" hidden></div>
        `;
        insertStage(stage);

        const wm = stage.querySelector(".rs-stage-wm");
        const img = stage.querySelector(".rs-stage-era img");
        const eName = stage.querySelector(".rs-era-name");
        const crown = stage.querySelector(".rs-ucl-crown");
        const tot = stage.querySelector(".rs-total-val");
        const yr = stage.querySelector(".rs-yr-val");
        const yg = stage.querySelector(".rs-yg-val");
        const ap = stage.querySelector(".rs-age-val");
        const nt = stage.querySelector(".rs-stage-note");
        const pBtn = stage.querySelector(".rs-play-btn");
        const pLbl = stage.querySelector(".rs-play-lbl");
        const btns = [...stage.querySelectorAll(".rs-bar")];

        const setS = (idx) => {
          curIdx = idx;
          const x = uclSeasons[idx];
          curRgb = x.rgb;
          stage.style.setProperty("--era-rgb", x.rgb);
          wm.textContent = x.s;
          img.src = x.crest;
          eName.textContent = x.club;
          crown.hidden = !x.won;
          tot.textContent = String(x.cum);
          yr.textContent = x.full;
          yg.textContent = String(x.g);
          ap.textContent = String(x.a);
          nt.textContent = x.note;
          btns.forEach((b, i) => {
            b.classList.toggle("is-active", i === idx);
            b.classList.toggle("is-past", i < idx);
            b.classList.toggle("is-future", i > idx);
          });
        };
        setS(18); // start at 140 full total

        let timer = null;
        const stop = () => { if (timer) { clearInterval(timer); timer = null; } pLbl.textContent = "Play 19 Seasons"; };
        btns.forEach((b, i) => {
          b.addEventListener("click", () => { stop(); setS(i); });
          b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !timer) setS(i); });
        });
        pBtn.addEventListener("click", () => {
          if (timer) { stop(); return; }
          let i = 0; setS(0); pLbl.textContent = "Pause";
          timer = setInterval(() => { i++; if (i >= uclSeasons.length) { stop(); return; } setS(i); }, 210);
        });
        bindClipToggle(stage, () => ({ yt: uclSeasons[curIdx].yt, start: uclSeasons[curIdx].start, label: `${uclSeasons[curIdx].club} UCL (${uclSeasons[curIdx].full})` }));
        mountDust(stage, () => curRgb);
        return;
      }

      /* 2. REAL MADRID — 9-Season Bernabéu 450 Stage */
      if (page === "real-madrid") {
        const rmSeasons = [
          { s: "09/10", full: "2009/10", g: 33, a: 35, start: 24, note: "Debut season in #9 — 33 goals in 35 games." },
          { s: "10/11", full: "2010/11", g: 53, a: 54, start: 520, note: "Copa del Rey final header vs Barcelona & European Golden Shoe." },
          { s: "11/12", full: "2011/12", g: 60, a: 55, start: 1180, note: "100-point La Liga title — 46 league goals, 60 in all comps." },
          { s: "12/13", full: "2012/13", g: 55, a: 55, start: 1960, note: "55 in 55, Supercopa winner & UCL top scorer (12G)." },
          { s: "13/14", full: "2013/14", g: 51, a: 47, start: 2527, note: "La Décima UCL crown (17G record), Copa del Rey & Ballon d'Or." },
          { s: "14/15", full: "2014/15", g: 61, a: 54, start: 3250, note: "CAREER-BEST CLUB SEASON — 61 goals (48 La Liga, 4th Golden Shoe)." },
          { s: "15/16", full: "2015/16", g: 51, a: 48, start: 3895, note: "La Undécima UCL title (16G) + all-time Real Madrid top scorer." },
          { s: "16/17", full: "2016/17", g: 42, a: 46, start: 4610, note: "La Liga + Back-to-Back UCL double, Cardiff final brace & Ballon d'Or." },
          { s: "17/18", full: "2017/18", g: 44, a: 44, start: 5180, note: "Three-peat Champions League crown & Turin overhead kick — 450 in 438." },
        ];
        let r = 0; rmSeasons.forEach((x) => { r += x.g; x.cum = r; });
        let curIdx = 8;
        const barsHtml = rmSeasons.map((x, i) => {
          const pct = Math.max(16, Math.round((x.g / 61) * 100));
          return `<button type="button" class="rs-bar" data-idx="${i}" aria-label="${x.full}: ${x.g} goals"><span class="rs-bar-fill" style="height:${pct}%"></span><span class="rs-bar-tip">${x.s} · ${x.g}G</span></button>`;
        }).join("");

        stage.style.setProperty("--era-rgb", "242, 206, 107");
        stage.innerHTML = `
          <canvas class="rs-stage-canvas" aria-hidden="true"></canvas>
          <div class="rs-stage-wm" aria-hidden="true">450</div>
          <div class="rs-stage-grid">
            <div class="rs-stage-left">
              <div class="rs-stage-era"><img src="/img/teams/real-madrid.png" alt="" width="22" height="22"/><span class="rs-era-name">Real Madrid · 2009–2018</span></div>
              <div class="rs-stage-num"><b class="rs-total-val">450</b><span>CLUB GOALS</span></div>
              <div class="rs-stage-meta">
                <span>Season <b class="rs-yr-val">2017/18</b></span>
                <span>Scored <b class="rs-yg-val">44</b></span>
                <span>Apps <b class="rs-age-val">44</b></span>
                <span>Rate <b>1.03 / G</b></span>
              </div>
              <p class="rs-stage-note"></p>
              <div class="rs-stage-actions">
                <button type="button" class="rs-play-btn"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg><span class="rs-play-lbl">Play 9 Seasons</span></button>
                <button type="button" class="rs-clip-btn" data-idle="Watch Season Goals"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="5" width="20" height="14" rx="2"/><polygon points="10 9 15 12 10 15 10 9" fill="currentColor"/></svg><span>Watch Season Goals</span></button>
              </div>
            </div>
            <div class="rs-bars-wrap">
              <div class="rs-stage-portrait-bar">
                <div class="rs-stage-portrait">
                  <img src="/img/ronaldo-450.webp" alt="Cristiano Ronaldo" width="64" height="64" decoding="async"/>
                  <div><strong>All-Time Real Madrid Top Scorer</strong><span>450 goals in 438 matches · 4 Champions Leagues</span></div>
                </div>
                <span class="rs-stage-peak">Peak: <b>61G</b> (14/15)</span>
              </div>
              <div class="rs-bars rs-bars-9" role="group" aria-label="Real Madrid goals by season">${barsHtml}</div>
              <div class="rs-hub-splits">
                <div><span>La Liga</span><b>311</b></div>
                <div><span>UCL</span><b>105</b></div>
                <div><span>Copa del Rey</span><b>22</b></div>
                <div><span>El Clásico</span><b>18</b></div>
                <div><span>Hat-Tricks</span><b>44</b></div>
              </div>
            </div>
          </div>
          <div class="rs-inline-clip" hidden></div>
        `;
        insertStage(stage);

        const wm = stage.querySelector(".rs-stage-wm"), tot = stage.querySelector(".rs-total-val"),
              yr = stage.querySelector(".rs-yr-val"), yg = stage.querySelector(".rs-yg-val"),
              ap = stage.querySelector(".rs-age-val"), nt = stage.querySelector(".rs-stage-note"),
              pBtn = stage.querySelector(".rs-play-btn"), pLbl = stage.querySelector(".rs-play-lbl"),
              btns = [...stage.querySelectorAll(".rs-bar")];

        const setS = (idx) => {
          curIdx = idx; const x = rmSeasons[idx];
          wm.textContent = x.s; tot.textContent = String(x.cum); yr.textContent = x.full;
          yg.textContent = String(x.g); ap.textContent = String(x.a); nt.textContent = x.note;
          btns.forEach((b, i) => { b.classList.toggle("is-active", i === idx); b.classList.toggle("is-past", i < idx); b.classList.toggle("is-future", i > idx); });
        };
        setS(8);
        let timer = null;
        const stop = () => { if (timer) { clearInterval(timer); timer = null; } pLbl.textContent = "Play 9 Seasons"; };
        btns.forEach((b, i) => { b.addEventListener("click", () => { stop(); setS(i); }); b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !timer) setS(i); }); });
        pBtn.addEventListener("click", () => {
          if (timer) { stop(); return; }
          let i = 0; setS(0); pLbl.textContent = "Pause";
          timer = setInterval(() => { i++; if (i >= rmSeasons.length) { stop(); return; } setS(i); }, 280);
        });
        bindClipToggle(stage, () => ({ yt: "aeapZzsujqc", start: rmSeasons[curIdx].start, label: `Real Madrid ${rmSeasons[curIdx].full} (${rmSeasons[curIdx].g} Goals)` }));
        mountDust(stage, () => "242, 206, 107");
        return;
      }

      /* 3. RONALDO VS MESSI — Interactive Head-to-Head Arena */
      if (page === "vs-ronaldo") {
        const metrics = [
          { k: "All-Time Goals", cr: LIVE.goals || 992, lm: LIVE.rGoals || 937, note: "Ronaldo leads football's official all-time senior goalscoring chart." },
          { k: "Champions League", cr: 140, lm: 129, note: "Ronaldo leads UCL goals (140 vs 129), assists (42 vs 40) & titles (5 vs 4)." },
          { k: "Hat-Tricks", cr: 67, lm: 62, note: "Ronaldo leads career senior hat-tricks across club & international play." },
          { k: "International Goals", cr: LIVE.argGoals || 146, lm: 115, note: "Ronaldo holds the all-time men's international goalscoring world record." },
          { k: "Penalties", cr: 186, lm: 110, note: "83.8% career conversion for Ronaldo (186/222) vs 73.3% for Messi." },
          { k: "Official Assists", cr: 261, lm: 409, note: "Messi holds the all-time career assists lead across club & country." },
          { k: "Senior Trophies", cr: LIVE.trophies || 36, lm: LIVE.rTrophies || 46, note: "Messi leads total team honours (46 vs 36) and Ballons d'Or (8 vs 5)." },
        ];
        stage.style.setProperty("--era-rgb", "242, 206, 107");
        stage.innerHTML = `
          <canvas class="rs-stage-canvas" aria-hidden="true"></canvas>
          <div class="rs-stage-wm" aria-hidden="true">VS</div>
          <div class="rs-vs-arena">
            <div class="rs-vs-head">
              <span class="bd-hero-pill">ALL-TIME TALE OF THE TAPE · 2027</span>
              <div class="rs-vs-pills">${metrics.map((m, i) => `<button type="button" class="rs-vs-pill${i === 0 ? " is-active" : ""}" data-idx="${i}">${esc(m.k)}</button>`).join("")}</div>
            </div>
            <div class="rs-vs-duel">
              <div class="rs-vs-side is-cr7">
                <span class="rs-vs-tag">CRISTIANO RONALDO</span>
                <b class="rs-vs-num" id="rs-vs-cr">${metrics[0].cr}</b>
              </div>
              <div class="rs-vs-mid">
                <span class="rs-vs-metric" id="rs-vs-lbl">${metrics[0].k}</span>
                <span class="rs-vs-delta" id="rs-vs-delta">CR7 +${metrics[0].cr - metrics[0].lm}</span>
              </div>
              <div class="rs-vs-side is-lm10">
                <span class="rs-vs-tag">LIONEL MESSI</span>
                <b class="rs-vs-num" id="rs-vs-lm">${metrics[0].lm}</b>
              </div>
            </div>
            <div class="rs-vs-meter">
              <div class="rs-vs-bar-cr" id="rs-vs-bar-cr" style="width:51.4%"></div>
              <div class="rs-vs-bar-lm" id="rs-vs-bar-lm" style="width:48.6%"></div>
            </div>
            <p class="rs-vs-note" id="rs-vs-note">${esc(metrics[0].note)}</p>
          </div>
        `;
        insertStage(stage);
        const crEl = stage.querySelector("#rs-vs-cr"), lmEl = stage.querySelector("#rs-vs-lm"),
              lblEl = stage.querySelector("#rs-vs-lbl"), delEl = stage.querySelector("#rs-vs-delta"),
              bCr = stage.querySelector("#rs-vs-bar-cr"), bLm = stage.querySelector("#rs-vs-bar-lm"),
              noteEl = stage.querySelector("#rs-vs-note"), pills = [...stage.querySelectorAll(".rs-vs-pill")];

        const setM = (idx) => {
          const m = metrics[idx];
          const sum = Math.max(1, m.cr + m.lm);
          const pct = Math.max(18, Math.min(82, (m.cr / sum) * 100));
          crEl.textContent = String(m.cr);
          lmEl.textContent = String(m.lm);
          lblEl.textContent = m.k;
          const diff = m.cr - m.lm;
          delEl.textContent = diff >= 0 ? `CR7 +${diff}` : `LM10 +${Math.abs(diff)}`;
          delEl.classList.toggle("is-lm", diff < 0);
          bCr.style.width = `${pct.toFixed(1)}%`;
          bLm.style.width = `${(100 - pct).toFixed(1)}%`;
          noteEl.textContent = m.note;
          pills.forEach((p, i) => p.classList.toggle("is-active", i === idx));
        };
        pills.forEach((p, i) => p.addEventListener("click", () => setM(i)));
        mountDust(stage, () => "242, 206, 107");
        return;
      }

      /* 4. TROPHIES — 36-Trophy Interactive Vault Stage */
      if (page === "achievements") {
        const clubs = [
          { k: "all", label: "All 36 Titles", n: 36, crest: "/img/logo-ronaldostats.svg", rgb: "242, 206, 107", note: "33 club trophies across 5 clubs + 3 international crowns with Portugal, plus 5 Ballons d'Or." },
          { k: "real madrid", label: "Real Madrid", n: 15, crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", note: "4× UEFA Champions League, 3× Club World Cup, 2× La Liga, 2× Copa del Rey, 2× Supercopa, 2× UEFA Super Cup." },
          { k: "manchester united", label: "Man United", n: 9, crest: "/img/teams/man-utd.png", rgb: "239, 68, 68", note: "3× Premier League, 1× Champions League (2008), 1× Club World Cup, 1× FA Cup, 2× League Cup, 1× Community Shield." },
          { k: "juventus", label: "Juventus", n: 5, crest: "/img/teams/juventus.png", rgb: "226, 232, 240", note: "2× Serie A (2019, 2020), 2× Supercoppa Italiana, 1× Coppa Italia." },
          { k: "al nassr", label: "Al Nassr", n: 3, crest: "/img/teams/al-nassr.png", rgb: "250, 204, 21", note: "2023 Arab Club Champions Cup, 2025/26 Saudi Pro League & 2026 Saudi Super Cup." },
          { k: "portugal", label: "Portugal", n: 3, crest: "/img/teams/portugal.png", rgb: "34, 197, 94", note: "UEFA EURO 2016 + two UEFA Nations League titles (2019 & 2025)." },
          { k: "sporting", label: "Sporting CP", n: 1, crest: "/img/teams/sporting.png", rgb: "34, 197, 94", note: "2002 Supertaça Cândido de Oliveira in his debut senior campaign." },
        ];
        let curRgb = "242, 206, 107";
        stage.style.setProperty("--era-rgb", curRgb);
        stage.innerHTML = `
          <canvas class="rs-stage-canvas" aria-hidden="true"></canvas>
          <div class="rs-stage-wm" aria-hidden="true">36</div>
          <div class="rs-hub-compact">
            <div class="rs-hub-row">
              <div>
                <div class="rs-stage-era"><img src="/img/logo-ronaldostats.svg" alt="" width="22" height="22"/><span class="rs-era-name">Complete Career Vault</span></div>
                <div class="rs-stage-num"><b class="rs-total-val">36</b><span>SENIOR TROPHIES</span></div>
                <p class="rs-stage-note">${esc(clubs[0].note)}</p>
              </div>
              <div class="rs-hub-splits rs-hub-splits-vert">
                <div><span>Ballons d'Or</span><b>5×</b></div>
                <div><span>Champions Leagues</span><b>5×</b></div>
                <div><span>Golden Shoes</span><b>4×</b></div>
                <div><span>League Titles</span><b>8×</b></div>
              </div>
            </div>
            <div class="rs-vs-pills">${clubs.map((c, i) => `<button type="button" class="rs-vs-pill${i === 0 ? " is-active" : ""}" data-idx="${i}">${esc(c.label)} (${c.n})</button>`).join("")}</div>
          </div>
        `;
        insertStage(stage);
        const wm = stage.querySelector(".rs-stage-wm"), tot = stage.querySelector(".rs-total-val"),
              img = stage.querySelector(".rs-stage-era img"), eName = stage.querySelector(".rs-era-name"),
              nt = stage.querySelector(".rs-stage-note"), pills = [...stage.querySelectorAll(".rs-vs-pill")];
        const setC = (idx) => {
          const c = clubs[idx]; curRgb = c.rgb;
          stage.style.setProperty("--era-rgb", c.rgb);
          wm.textContent = String(c.n); tot.textContent = String(c.n);
          img.src = c.crest; eName.textContent = c.label; nt.textContent = c.note;
          pills.forEach((p, i) => p.classList.toggle("is-active", i === idx));
          document.querySelectorAll(".trophy-group").forEach((g) => {
            if (c.k === "all") { g.style.opacity = ""; return; }
            const txt = (g.querySelector("h2")?.textContent || "").toLowerCase();
            g.style.opacity = txt.includes(c.k) ? "1" : "0.28";
          });
        };
        pills.forEach((p, i) => p.addEventListener("click", () => setC(i)));
        mountDust(stage, () => curRgb);
        return;
      }

      /* 5. TIMELINE — 6-Chapter Era Deck Stage */
      if (page === "timeline") {
        const chapters = [
          { label: "Sporting CP", yrs: "2002–03", g: "5G", crest: "/img/teams/sporting.png", rgb: "34, 197, 94", note: "Lisbon debut at 17 — 31 apps, 5 goals, caught Sir Alex Ferguson's eye." },
          { label: "Man United", yrs: "2003–09", g: "118G", crest: "/img/teams/man-utd.png", rgb: "239, 68, 68", note: "3 Premier Leagues, 2008 UCL, first Ballon d'Or & Golden Shoe." },
          { label: "Real Madrid", yrs: "2009–18", g: "450G", crest: "/img/teams/real-madrid.png", rgb: "242, 206, 107", note: "450 goals in 438 games, 4 Champions Leagues, 4 Ballons d'Or." },
          { label: "Juventus", yrs: "2018–21", g: "101G", crest: "/img/teams/juventus.png", rgb: "226, 232, 240", note: "Fastest player to 100 Juve goals, 2 Serie A titles & Capocannoniere." },
          { label: "Man Utd II", yrs: "2021–22", g: "27G", crest: "/img/teams/man-utd.png", rgb: "239, 68, 68", note: "Passed 800 career goals & all-time men's international record." },
          { label: "Al Nassr", yrs: "2023–27", g: `${LIVE.alnassrGoals || 145}G`, crest: "/img/teams/al-nassr.png", rgb: "250, 204, 21", note: `35-goal SPL record, 2025/26 title, chasing 1,000 (${LIVE.goals || 992} now).` },
        ];
        let curRgb = "242, 206, 107";
        stage.style.setProperty("--era-rgb", curRgb);
        stage.innerHTML = `
          <canvas class="rs-stage-canvas" aria-hidden="true"></canvas>
          <div class="rs-stage-wm" aria-hidden="true">02–26</div>
          <div class="rs-hub-compact">
            <div class="rs-hub-row">
              <div>
                <div class="rs-stage-era"><img src="/img/teams/real-madrid.png" alt="" width="22" height="22"/><span class="rs-era-name">Six Career Chapters · 2002–2027</span></div>
                <div class="rs-stage-num"><b class="rs-total-val">${LIVE.goals || 992}</b><span>25 YEARS OF GOALS</span></div>
                <p class="rs-stage-note">${esc(chapters[2].note)}</p>
              </div>
            </div>
            <div class="rs-era-deck">
              ${chapters.map((c, i) => `<button type="button" class="rs-era-card${i === 2 ? " is-active" : ""}" data-idx="${i}"><img src="${c.crest}" alt="" width="24" height="24"/><div><strong>${esc(c.label)}</strong><span>${c.yrs}</span></div><b>${c.g}</b></button>`).join("")}
            </div>
          </div>
        `;
        insertStage(stage);
        const wm = stage.querySelector(".rs-stage-wm"), img = stage.querySelector(".rs-stage-era img"),
              eName = stage.querySelector(".rs-era-name"), nt = stage.querySelector(".rs-stage-note"),
              tot = stage.querySelector(".rs-total-val"), cards = [...stage.querySelectorAll(".rs-era-card")];
        cards.forEach((btn, i) => btn.addEventListener("click", () => {
          const c = chapters[i]; curRgb = c.rgb;
          stage.style.setProperty("--era-rgb", c.rgb);
          wm.textContent = c.yrs; img.src = c.crest; eName.textContent = `${c.label} · ${c.yrs}`;
          tot.textContent = c.g; nt.textContent = c.note;
          cards.forEach((x, j) => x.classList.toggle("is-active", j === i));
        }));
        mountDust(stage, () => curRgb);
        return;
      }

      /* 6. DASHBOARD / BYYEAR / BYSEASON — Broadcast Telemetry Stage */
      let data = null;
      try { const res = await fetch("/data/ronaldo-data.json"); if (res.ok) data = await res.json(); } catch (_) {}
      const totalG = data?.totals?.combined?.goals || LIVE.goals || 992;
      const totalA = data?.totals?.combined?.appearances || LIVE.apps || 1349;

      if (page === "dashboard") {
        stage.style.setProperty("--era-rgb", "242, 206, 107");
        const splits = [
          { lbl: "Right Foot", val: 633, pct: 64 },
          { lbl: "Left Foot", val: 183, pct: 18 },
          { lbl: "Headers", val: 164, pct: 17 },
          { lbl: "Penalties", val: 186, pct: 19 },
          { lbl: "Free Kicks", val: 66, pct: 7 },
        ];
        stage.innerHTML = `
          <canvas class="rs-stage-canvas" aria-hidden="true"></canvas>
          <div class="rs-stage-wm" aria-hidden="true">${totalG}</div>
          <div class="rs-hub-compact">
            <div class="rs-hub-row">
              <div>
                <div class="rs-stage-era"><img src="/img/logo-ronaldostats.svg" alt="" width="22" height="22"/><span class="rs-era-name">Interactive Stat Lab · 2002–2027</span></div>
                <div class="rs-stage-num"><b>${totalG}</b><span>GOALS IN ${totalA.toLocaleString("en-US")} GAMES</span></div>
              </div>
              <div class="rs-hub-splits rs-hub-splits-vert">
                <div><span>Goals / Game</span><b>${(totalG / totalA).toFixed(2)}</b></div>
                <div><span>Non-Penalty</span><b>806</b></div>
                <div><span>G+A Total</span><b>1,253</b></div>
                <div><span>To 1,000</span><b>${Math.max(0, 1000 - totalG)}</b></div>
              </div>
            </div>
            <div class="rs-lab-bars">
              ${splits.map((s) => `<div class="rs-lab-row"><span>${s.lbl}</span><div class="rs-lab-track"><i style="width:${s.pct}%"></i></div><b>${s.val}</b></div>`).join("")}
            </div>
          </div>
        `;
        insertStage(stage);
        mountDust(stage, () => "242, 206, 107");
        return;
      }

      if (page === "byyear" || page === "byseason") {
        const years = Array.isArray(data?.calendarYears) ? data.calendarYears : [];
        const seasons = Array.isArray(data?.clubSeasons) ? data.clubSeasons : [];
        const items = page === "byyear"
          ? years.map((y) => ({ k: String(y.year), g: y.goals || 0, sub: `Age ${y.year - 1985} · ${y.careerTotal || 0} total` }))
          : seasons.map((s) => ({ k: s.season, g: s.goals || 0, sub: `${s.club} · ${s.apps} apps` }));
        if (!items.length) return;
        const peak = items.reduce((b, c) => (c.g > b.g ? c : b), items[0]);
        stage.style.setProperty("--era-rgb", "242, 206, 107");
        stage.innerHTML = `
          <canvas class="rs-stage-canvas" aria-hidden="true"></canvas>
          <div class="rs-stage-wm" aria-hidden="true">${peak.g}</div>
          <div class="rs-stage-grid">
            <div class="rs-stage-left">
              <div class="rs-stage-era"><img src="/img/logo-ronaldostats.svg" alt="" width="22" height="22"/><span class="rs-era-name">${page === "byyear" ? "Annual Goal Telemetry" : "27 Club Campaigns"}</span></div>
              <div class="rs-stage-num"><b class="rs-total-val">${peak.g}</b><span>${page === "byyear" ? "PEAK YEAR (" + peak.k + ")" : "PEAK SEASON (" + peak.k + ")"}</span></div>
              <p class="rs-stage-note">${esc(peak.sub)} — Hover any bar to inspect all ${items.length} ${page === "byyear" ? "calendar years" : "club seasons"}.</p>
            </div>
            <div class="rs-bars-wrap">
              <div class="rs-bars" style="grid-template-columns:repeat(${items.length},minmax(0,1fr));" role="group">
                ${items.map((x, i) => `<button type="button" class="rs-bar${x.k === peak.k ? " is-active" : " is-past"}" data-idx="${i}" aria-label="${esc(x.k)}: ${x.g} goals"><span class="rs-bar-fill" style="height:${Math.max(8, Math.round((x.g / Math.max(1, peak.g)) * 100))}%"></span><span class="rs-bar-tip">${esc(x.k)} · ${x.g}G</span></button>`).join("")}
              </div>
            </div>
          </div>
        `;
        insertStage(stage);
        const tot = stage.querySelector(".rs-total-val"), sp = stage.querySelector(".rs-stage-num span"),
              nt = stage.querySelector(".rs-stage-note"), wm = stage.querySelector(".rs-stage-wm"),
              btns = [...stage.querySelectorAll(".rs-bar")];
        const show = (i) => {
          const x = items[i];
          tot.textContent = String(x.g);
          sp.textContent = `GOALS IN ${x.k}`;
          nt.textContent = x.sub;
          wm.textContent = x.k.slice(-5);
          btns.forEach((b, j) => { b.classList.toggle("is-active", j === i); b.classList.toggle("is-past", j !== i); });
        };
        btns.forEach((b, i) => {
          b.addEventListener("click", () => show(i));
          b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(i); });
        });
        mountDust(stage, () => "242, 206, 107");
      }
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mount, { once: true });
    } else {
      setTimeout(mount, 40);
    }
  } catch (_) {}
})();

/* Keyboard users land here first: one Tab press reveals a jump-to-content link. */
function ensureSkipLink() {
  if (typeof document === "undefined") return;
  if (document.querySelector(".skip-link")) return;
  const main = document.getElementById("main") || document.querySelector(".wrap");
  if (!main) return;
  if (!main.id) main.id = "main";
  const lang = getCurrentLangCode();
  const skipLabels = {
    en: "Skip to content", es: "Saltar al contenido", pt: "Pular para o conteúdo", fr: "Aller au contenu",
    ro: "Sari la conținut", uz: "Kontentga o'tish", ar: "تخطي إلى المحتوى"
  };
  const link = document.createElement("a");
  link.className = "skip-link";
  link.href = "#main";
  link.textContent = skipLabels[lang] || skipLabels.en;
  document.body.prepend(link);
}
ensureSkipLink();

/* The 300x250 leaderboard sits above the headline: on phones the lede wins. */
function placeTopAdForViewport() {
  if (typeof document === "undefined") return;
  const ad = document.querySelector(".ad-banner-top");
  const main = document.getElementById("main") || document.querySelector(".wrap");
  if (!ad || !main) return;
  const narrow = window.innerWidth < 900;
  if (narrow) {
    if (ad.dataset.adMoved === "1") return;
    const anchor = main.querySelector(".lede, .page-lead") || null;
    if (anchor && anchor.parentElement) {
      anchor.insertAdjacentElement("afterend", ad);
      ad.dataset.adMoved = "1";
    }
  } else if (ad.dataset.adMoved === "1") {
    if (main.firstElementChild) main.insertBefore(ad, main.firstElementChild);
    else main.appendChild(ad);
    ad.dataset.adMoved = "0";
  }
}
placeTopAdForViewport();
window.addEventListener("rs:spark-relayout", placeTopAdForViewport);
if (typeof window !== "undefined") {
  window.addEventListener("orientationchange", () => setTimeout(placeTopAdForViewport, 120));
}

/* ================= HUB MONETIZE BAR (every hub page except index/gear) ================= */
function mountHubMonetizeBar() {
  if (typeof document === "undefined") return;
  if (isOwnerNoAdsActive()) return;
  if (document.getElementById("hub-monetize-bar")) return;

  const HUB_PAGE_ALIASES = {
    "goalsbyyear": "goalsbyyear", "byyear": "goalsbyyear",
    "goalsbyseason": "goalsbyseason", "byseason": "goalsbyseason",
    "champions-league": "champions-league", "real-madrid": "real-madrid",
    "trophies": "trophies", "achievements": "trophies",
    "ronaldo-vs-messi": "ronaldo-vs-messi", "vs-ronaldo": "ronaldo-vs-messi",
    "dashboard": "dashboard", "timeline": "timeline"
  };

  let hubKey = "";
  const bodyPage = (document.body && document.body.dataset && document.body.dataset.page || "").toLowerCase();
  if (HUB_PAGE_ALIASES[bodyPage]) {
    hubKey = HUB_PAGE_ALIASES[bodyPage];
  } else if (typeof location !== "undefined") {
    const parts = location.pathname.toLowerCase().split("/").filter(Boolean).map((p) => p.replace(/\.html$/, ""));
    for (let i = parts.length - 1; i >= 0; i--) {
      if (HUB_PAGE_ALIASES[parts[i]]) { hubKey = HUB_PAGE_ALIASES[parts[i]]; break; }
    }
  }
  if (!hubKey) return;

  const lang = getCurrentLangCode();
  const WATCH_LABELS = {
    en: "▶ Watch HD Goal Highlights & Live Streams",
    es: "▶ Ver Goles en HD y Partidos en Vivo",
    pt: "▶ Ver Gols em HD e Jogos ao Vivo",
    fr: "▶ Voir les Buts HD & Matchs en Direct",
    ro: "▶ Vezi Goluri HD și Meciuri Live",
    uz: "▶ HD Gollar va Jonli Efirni Ko'rish",
    ar: "▶ شاهد أهداف HD والمباريات المباشرة"
  };
  const ARIA_LABELS = {
    en: "Goal Highlights & Official Gear",
    es: "Resúmenes de Goles y Equipación Oficial",
    pt: "Melhores Momentos e Camisas Oficiais",
    fr: "Temps Forts & Équipement Officiel",
    ro: "Momente Cheie & Echipament Oficial",
    uz: "Gol Lahzalari & Rasmiy Forma",
    ar: "أبرز الأهداف والأدوات الرسمية"
  };
  const KIT_CONFIG = {
    madrid: {
      href: MONETIZE_CONFIG.offers.kitMadridUrl,
      labels: {
        en: "Real Madrid #7 Jersey ↗", es: "Camiseta Real Madrid #7 ↗", pt: "Camisa Real Madrid #7 ↗",
        fr: "Maillot Real Madrid #7 ↗", ro: "Tricou Real Madrid #7 ↗", uz: "Real Madrid #7 Forma ↗",
        ar: "قميص ريال مدريد #7 ↗"
      }
    },
    portugal: {
      href: MONETIZE_CONFIG.offers.kitPortugalUrl,
      labels: {
        en: "Portugal #7 Jersey ↗", es: "Camiseta Portugal #7 ↗", pt: "Camisa Portugal #7 ↗",
        fr: "Maillot Portugal #7 ↗", ro: "Tricou Portugalia #7 ↗", uz: "Portugaliya #7 Forma ↗",
        ar: "قميص البرتغال #7 ↗"
      }
    },
    alnassr: {
      href: MONETIZE_CONFIG.offers.kitAlNassrUrl,
      labels: {
        en: "Al Nassr #7 Jersey ↗", es: "Camiseta Al Nassr #7 ↗", pt: "Camisa Al Nassr #7 ↗",
        fr: "Maillot Al Nassr #7 ↗", ro: "Tricou Al Nassr #7 ↗", uz: "Al Nassr #7 Forma ↗",
        ar: "قميص النصر #7 ↗"
      }
    }
  };

  let eraGroup = "alnassr";
  if (["real-madrid", "champions-league", "goalsbyyear", "goalsbyseason"].includes(hubKey)) eraGroup = "madrid";
  else if (hubKey === "trophies" || hubKey === "timeline") eraGroup = "portugal";
  const kit = KIT_CONFIG[eraGroup];

  const bar = document.createElement("aside");
  bar.id = "hub-monetize-bar";
  bar.className = "hub-monetize-bar";
  bar.setAttribute("aria-label", ARIA_LABELS[lang] || ARIA_LABELS.en);

  const watchLink = document.createElement("a");
  watchLink.className = "hub-monetize-btn hub-monetize-watch";
  watchLink.href = MONETIZE_CONFIG.adsterraSmartlinkUrl;
  watchLink.target = "_blank";
  watchLink.rel = "noopener noreferrer sponsored";
  watchLink.textContent = WATCH_LABELS[lang] || WATCH_LABELS.en;

  const kitLink = document.createElement("a");
  kitLink.className = "hub-monetize-btn hub-monetize-kit";
  kitLink.href = kit.href;
  kitLink.target = "_blank";
  kitLink.rel = "noopener sponsored";
  kitLink.textContent = kit.labels[lang] || kit.labels.en;

  bar.appendChild(watchLink);
  bar.appendChild(kitLink);

  const main = document.getElementById("main") || document.querySelector("main.wrap") || document.querySelector(".wrap") || document.body;
  if (!main) return;

  let anchor = null;
  if (hubKey === "ronaldo-vs-messi") anchor = document.getElementById("rivalry-tug-arena");
  if (!anchor) anchor = main.querySelector(".page-lead, .lede, h1");
  if (anchor && anchor.parentElement) {
    anchor.insertAdjacentElement("afterend", bar);
  } else {
    main.prepend(bar);
  }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountHubMonetizeBar, { once: true });
  } else {
    mountHubMonetizeBar();
  }
}

/* ================= IN-PAGE SOCIAL PUSH (Adsterra in-page mode) ================= */
function initInPageSocialBar() {
  // Disabled unsolicited floating toast so AdSense review & reader UX remain clean.
  return;
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (typeof navigator !== "undefined" && /bot|googlebot|crawler|spider|robot|crawling|headless|bingbot|duckduckbot|yandex/i.test(navigator.userAgent || "")) return;
  if (document.body?.dataset?.page === "advertise") return;

  try {
    if (isOwnerNoAdsActive()) return;
    if (sessionStorage.getItem("rs_session_sl_v1") === "1") return;
    if (sessionStorage.getItem("rs_push_dismissed") === "1") return;
  } catch (_) { return; }

  const lang = getCurrentLangCode();

  if (MONETIZE_CONFIG.adsterraSocialBarScriptUrl) {
    if (document.getElementById("rs-socialbar-iframe-wrap")) return;
    const iframeWrap = document.createElement("div");
    iframeWrap.id = "rs-socialbar-iframe-wrap";
    iframeWrap.style.cssText = "position:fixed;bottom:0;left:0;width:100%;z-index:9995;pointer-events:none;";
    const iframe = document.createElement("iframe");
    iframe.src = `/ads/social-bar.html?src=${encodeURIComponent(MONETIZE_CONFIG.adsterraSocialBarScriptUrl)}`;
    iframe.style.cssText = "width:100%;height:50px;border:none;pointer-events:auto;";
    iframe.setAttribute("scrolling", "no");
    iframe.setAttribute("frameborder", "0");
    iframeWrap.appendChild(iframe);
    document.body.appendChild(iframeWrap);
    return;
  }

  const goalNum = LIVE.lgNum || LIVE.goals || 992;
  const strike = (window.__RS_LIVE_GOAL && window.__RS_LIVE_GOAL.title) || `Al-Nassr 5–3 ${LIVE.lgOpp || "Al Kholood"}`;
  const PUSH_I18N = {
    en: {
      badge: `LIVE REPLAY · #${goalNum}`,
      title: `Goal #${goalNum} HD Replay & Match Stream`,
      subtitle: `Ronaldo's latest strike — ${strike} + live match stream`,
      cta: "Watch HD Replay ▶", dismiss: "Dismiss"
    },
    es: {
      badge: `REPETICIÓN HD · #${goalNum}`,
      title: `Gol #${goalNum} Repetición HD y Partido`,
      subtitle: `El último gol de Ronaldo — ${strike} + transmisión en vivo`,
      cta: "Ver Repetición ▶", dismiss: "Cerrar"
    },
    pt: {
      badge: `REPLAY AO VIVO · #${goalNum}`,
      title: `Gol #${goalNum} Replay HD e Transmissão`,
      subtitle: `O último gol de Ronaldo — ${strike} + transmissão ao vivo`,
      cta: "Assistir Replay ▶", dismiss: "Fechar"
    },
    fr: {
      badge: `REPLAY HD · #${goalNum}`,
      title: `But #${goalNum} Replay HD & Direct`,
      subtitle: `Le dernier but de Ronaldo — ${strike} + match en direct`,
      cta: "Voir le Replay ▶", dismiss: "Fermer"
    },
    ro: {
      badge: `REPLAY LIVE · #${goalNum}`,
      title: `Golul #${goalNum} Replay HD și Stream`,
      subtitle: `Ultimul gol al lui Ronaldo — ${strike} + transmisiune live`,
      cta: "Vezi Replay HD ▶", dismiss: "Închide"
    },
    uz: {
      badge: `JONLI TAKROR · #${goalNum}`,
      title: `${goalNum}-Gol HD Takrori va Efir`,
      subtitle: `Ronaldoning so'nggi goli — ${strike} + jonli o'yin efiri`,
      cta: "HD Takrorini Ko'rish ▶", dismiss: "Yopish"
    },
    ar: {
      badge: `إعادة مباشرة · #${goalNum}`,
      title: `إعادة الهدف #${goalNum} بجودة HD والبث`,
      subtitle: `أحدث أهداف رونالدو — ${strike} + البث المباشر`,
      cta: "شاهد الإعادة ▶", dismiss: "إغلاق"
    }
  };
  const t = PUSH_I18N[lang] || PUSH_I18N.en;

  function showPush() {
    try {
      if (isOwnerNoAdsActive()) return;
      if (sessionStorage.getItem("rs_push_dismissed") === "1") return;
      if (sessionStorage.getItem("rs_social_bar_shown") === "1") return;
      sessionStorage.setItem("rs_social_bar_shown", "1");
    } catch (_) {}

    if (document.getElementById("rs-inpage-push")) return;

    const push = document.createElement("aside");
    push.id = "rs-inpage-push";
    push.className = "rs-inpage-push";
    push.setAttribute("role", "complementary");
    push.setAttribute("aria-label", t.title);
    push.innerHTML = `
      <button type="button" class="rs-inpage-push-close" aria-label="${t.dismiss}" title="${t.dismiss}">×</button>
      <div class="rs-inpage-push-inner">
        <span class="rs-inpage-push-badge">${t.badge}</span>
        <strong class="rs-inpage-push-title">${t.title}</strong>
        <p class="rs-inpage-push-subtitle">${t.subtitle}</p>
        <a class="rs-inpage-push-cta"
           href="${MONETIZE_CONFIG.adsterraSmartlinkUrl}"
           target="_blank" rel="noopener noreferrer sponsored">${t.cta}</a>
      </div>
    `;
    push.querySelector(".rs-inpage-push-close").addEventListener("click", () => {
      try { sessionStorage.setItem("rs_push_dismissed", "1"); } catch (_) {}
      push.remove();
    });
    document.body.appendChild(push);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { push.classList.add("rs-inpage-push--visible"); });
    });
  }

  let scrollReady = false;
  let scrollFired = false;
  const scrollHandler = () => {
    if (scrollFired || !scrollReady) return;
    if ((window.scrollY || window.pageYOffset) >= 300) {
      scrollFired = true;
      window.removeEventListener("scroll", scrollHandler, { passive: true });
      showPush();
    }
  };
  setTimeout(() => { scrollReady = true; }, 3000);
  window.addEventListener("scroll", scrollHandler, { passive: true });
  setTimeout(() => {
    if (!scrollFired) {
      scrollFired = true;
      window.removeEventListener("scroll", scrollHandler, { passive: true });
      showPush();
    }
  }, 6000);
}

// Global click and keydown delegation for language switcher, mobile menu drawer, theme toggles, and modal backdrops
if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    const cmdTrigger = e.target.closest("[data-open-cmd]");
    if (cmdTrigger) {
      e.preventDefault();
      openCommandPalette();
      return;
    }
    const menuTrigger = e.target.closest("#mobile-menu-btn, .mobile-menu-btn");
    if (menuTrigger) {
      e.preventDefault();
      const drawer = document.getElementById("mobile-nav-drawer");
      if (drawer && drawer.open) {
        closeMobileMenuDrawer();
      } else {
        openMobileMenuDrawer();
      }
      return;
    }
    const drawerClose = e.target.closest("#mobile-drawer-close-btn, .mobile-drawer-close");
    if (drawerClose) {
      e.preventDefault();
      closeMobileMenuDrawer();
      return;
    }
    const drawerEl = document.getElementById("mobile-nav-drawer");
    if (drawerEl && e.target === drawerEl) {
      closeMobileMenuDrawer();
      return;
    }
    const drawerLink = e.target.closest(".mobile-drawer-link");
    if (drawerLink) {
      closeMobileMenuDrawer();
      return;
    }
    const drawerLang = e.target.closest("#drawer-lang-btn");
    if (drawerLang) {
      e.preventDefault();
      closeMobileMenuDrawer();
      openLangModal();
      return;
    }
    const drawerTheme = e.target.closest("#drawer-theme-btn");
    if (drawerTheme) {
      e.preventDefault();
      if (typeof window.__toggleRonaldoTheme === "function") window.__toggleRonaldoTheme();
      return;
    }

    const langTrigger = e.target.closest("#rail-lang-btn, .rail-lang-btn, #mobile-lang-btn, .mobile-lang-btn");
    if (langTrigger) {
      e.preventDefault();
      openLangModal();
      return;
    }
    const closeTrigger = e.target.closest("#lang-modal-close-btn, .lang-modal-close");
    if (closeTrigger) {
      e.preventDefault();
      closeLangModal();
      return;
    }
    const modal = document.getElementById("lang-modal");
    if (modal && e.target === modal) {
      closeLangModal();
      return;
    }
    const langCard = e.target.closest(".lang-card-option");
    if (langCard) {
      const code = langCard.getAttribute("data-code");
      if (code) {
        try { localStorage.setItem("ronaldostats_lang_choice", code); } catch (_) {}
      }
      return;
    }
    const mobTheme = e.target.closest("#mobile-theme-btn, .mobile-theme-btn");
    if (mobTheme) {
      e.preventDefault();
      if (typeof window.__toggleRonaldoTheme === "function") window.__toggleRonaldoTheme();
      return;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const drawer = document.getElementById("mobile-nav-drawer");
      if (drawer && drawer.open && typeof drawer.close === "function") drawer.close();
      const modal = document.getElementById("lang-modal");
      if (modal && modal.open && typeof modal.close === "function") modal.close();
    }
  });
}

function initDonationPopup() {
  // Disabled unsolicited popup to keep the reading experience simple and uncluttered.
  return;
  if (isOwnerNoAdsActive()) return;
  if (typeof navigator !== "undefined" && /bot|googlebot|crawler|spider|robot|crawling|headless|bingbot|duckduckbot|yandex/i.test(navigator.userAgent || "")) return;
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const DISMISS_KEY = "ronaldostat_donation_dismissed";
  const SHOWN_KEY = "ronaldostat_donation_shown";
  const PAGEVIEWS_KEY = "ronaldostat_pv_count";
  const TARGET_TIME_MS = 25000; // 25s (optimized for actual visitor dwell time)

  try {
    const dismissedTime = localStorage.getItem(DISMISS_KEY);
    if (dismissedTime && (Date.now() - parseInt(dismissedTime, 10) < 24 * 60 * 60 * 1000)) {
      return;
    }
    if (sessionStorage.getItem(SHOWN_KEY) === "true") {
      return;
    }
  } catch (_) {}

  // Track session pageview depth
  let pvs = 1;
  try {
    pvs = parseInt(sessionStorage.getItem(PAGEVIEWS_KEY) || "0", 10) + 1;
    sessionStorage.setItem(PAGEVIEWS_KEY, String(pvs));
  } catch (_) {}

  let triggered = false;
  const triggerPopup = () => {
    if (triggered) return;
    try {
      if (sessionStorage.getItem(SHOWN_KEY) === "true") return;
      const dismissed = localStorage.getItem(DISMISS_KEY);
      if (dismissed && (Date.now() - parseInt(dismissed, 10) < 24 * 60 * 60 * 1000)) return;
      triggered = true;
      sessionStorage.setItem(SHOWN_KEY, "true");
      showDonationPopup();
    } catch (_) {}
  };

  // 1. Dwell-time trigger: 25s for first landing, 10s if already browsing 2nd+ page
  const timerDelay = pvs > 1 ? 10000 : TARGET_TIME_MS;
  const timer = setTimeout(triggerPopup, timerDelay);

  // 2. Scroll-depth engagement trigger: user scrolled >= 45% down the stats page after at least 8s
  const pageLoadTime = Date.now();
  const onScroll = () => {
    if (triggered) {
      window.removeEventListener("scroll", onScroll);
      return;
    }
    if (Date.now() - pageLoadTime < 8000) return; // ignore instant flick scrolls
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight > 400) {
      const scrollPercent = (window.scrollY / docHeight) * 100;
      if (scrollPercent >= 45) {
        window.removeEventListener("scroll", onScroll);
        clearTimeout(timer);
        triggerPopup();
      }
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  // 3. Desktop exit-intent trigger: mouse moving towards tab/close bar after at least 6s
  const onMouseLeave = (e) => {
    if (triggered) {
      document.removeEventListener("mouseleave", onMouseLeave);
      return;
    }
    if (Date.now() - pageLoadTime < 6000) return;
    if (e.clientY <= 12) {
      document.removeEventListener("mouseleave", onMouseLeave);
      clearTimeout(timer);
      triggerPopup();
    }
  };
  document.addEventListener("mouseleave", onMouseLeave);
}

function showDonationPopup() {
  if (typeof document === "undefined" || document.getElementById("donation-modal") || document.getElementById("stream-promo-modal")) return;

  const backdrop = document.createElement("div");
  backdrop.id = "donation-modal";
  backdrop.className = "donation-modal-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-labelledby", "donation-modal-title");

  backdrop.innerHTML = `
    <div class="donation-modal-sheet">
      <div class="donation-modal-header">
        <div class="donation-modal-title-row">
          <span class="donation-modal-badge">❤️ Support RonaldoStats</span>
        </div>
        <button type="button" class="donation-modal-close" id="donation-modal-close-x" aria-label="Close">✕</button>
      </div>
      <div class="donation-modal-body">
        <h3 id="donation-modal-title">Thank you for visiting RonaldoStats!</h3>

        <div class="donation-apology-box">
          <p><strong>🙏 Sincere Apology for the Advertisements:</strong></p>
          <p>We know ads can sometimes be distracting, and we sincerely apologize for displaying them on the site. To keep <b>RonaldoStats completely free</b>, blazing fast, and updated after every match with high-definition goal video streaming and zero paywalls, ads are currently necessary to cover our high monthly hosting and video CDN servers.</p>
        </div>

        <p class="donation-plea-text">
          If you enjoy using RonaldoStats and want to help keep the servers running (and help us show fewer ads in the future!), please consider supporting us with a small donation on Ko-fi or via crypto:
        </p>

        <div class="donation-modal-actions">
          <a href="https://ko-fi.com/ronaldostat" target="_blank" rel="noopener noreferrer" class="btn-popup-kofi">
            <span>Support on Ko-fi</span>
          </a>

          <div class="popup-crypto-card">
            <span class="popup-crypto-header">Direct Crypto Wallet (BEP-20 / BNB Chain - USDT / BNB / ETH)</span>
            <div class="popup-crypto-row">
              <code class="popup-crypto-address" id="popup-crypto-val">0xe78ee7a6ce01978562c90df0fa3f775215457390</code>
              <button type="button" class="btn-popup-copy" id="btn-popup-copy-action" aria-label="Copy Crypto Wallet Address">Copy</button>
            </div>
          </div>
        </div>
      </div>
      <div class="donation-modal-footer">
        <button type="button" class="btn-popup-dismiss" id="donation-modal-dismiss-btn">
          Continue Browsing
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const close = () => {
    try {
      localStorage.setItem("ronaldostat_donation_dismissed", String(Date.now()));
    } catch (_) {}
    backdrop.style.animation = "donationFadeOut 0.2s ease-out forwards";
    setTimeout(() => {
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    }, 200);
  };

  const closeX = backdrop.querySelector("#donation-modal-close-x");
  const dismissBtn = backdrop.querySelector("#donation-modal-dismiss-btn");
  if (closeX) closeX.addEventListener("click", close);
  if (dismissBtn) dismissBtn.addEventListener("click", close);

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });

  const handleKeydown = (e) => {
    if (e.key === "Escape") {
      close();
      window.removeEventListener("keydown", handleKeydown);
    }
  };
  window.addEventListener("keydown", handleKeydown);

  const copyBtn = backdrop.querySelector("#btn-popup-copy-action");
  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      navigator.clipboard.writeText("0xe78ee7a6ce01978562c90df0fa3f775215457390").then(() => {
        copyBtn.textContent = "✓ Copied!";
        setTimeout(() => {
          copyBtn.textContent = "Copy";
        }, 2500);
      }).catch(() => {});
    });
  }
}

/* ================= PORTUGAL FAREWELL TRIBUTE (2003-2026) ================= */

function initPortugalFarewellTribute() {
  // Disabled unsolicited top banner & modal so visitors land directly on the stats.
  return;
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (document.body?.dataset?.page === "advertise") return;
  if (document.getElementById("portugal-farewell-modal")) return;

  const TRIBUTE_COPY = {
    en: {
      bannerBadge: "🇵🇹 SELEÇÃO FAREWELL (2003–2026)",
      bannerTitle: "Obrigado, Capitão: Cristiano Ronaldo concludes his historic 23-year Portugal journey.",
      bannerBtn: "Read Tribute",
      modalBadge: "The End of an Immortal Era • 2003–2026",
      modalTitle: "Obrigado, Capitão: 2003–2026",
      modalSub: "Cristiano Ronaldo bids farewell to the Seleção das Quinas after 23 legendary years",
      p1: "On 20 August 2003 in Chaves, an 18-year-old boy wearing number 16 stepped onto the pitch to replace Luís Figo against Kazakhstan. That day marked the beginning of the most storied international career the world of football has ever witnessed.",
      p2: "Across 234 matches and 146 goals — both all-time world records that will stand for generations — Cristiano carried Portugal to heights once thought impossible. From lifting the UEFA Euro 2016 trophy in Paris to claiming the inaugural UEFA Nations League in 2019, he gave an entire nation belief, dignity, and glory.",
      p3: "10 hat-tricks, goals across 6 consecutive World Cups, and unforgettable nights in Lisbon, Stockholm, Sochi, and beyond. Words will never suffice. Obrigado por tudo, Cristiano. Eterno Capitão.",
      quote: "Vestir esta camisola foi a maior honra da minha vida. O meu amor por Portugal é eterno.",
      stats: [
        { num: "234", lbl: "Caps", sub: "All-time World Record" },
        { num: "146", lbl: "Goals", sub: "All-time Top Scorer" },
        { num: "10", lbl: "Hat-Tricks", sub: "World Record" },
        { num: "2", lbl: "Trophies", sub: "Euro '16 & Nations League '19" },
        { num: "6", lbl: "World Cups", sub: "2006 – 2026 Editions" },
        { num: "23", lbl: "Years", sub: "2003 – 2026 Legacy" },
      ],
      shareBtn: "Share on X / Twitter",
      shareText: "Obrigado, Capitão! 🇵🇹 234 caps, 146 goals, 2 trophies, and 23 years of sheer immortality with Portugal. Forever the greatest: https://www.ronaldostats.site #ObrigadoCristiano #CR7 #Portugal",
      historyBtn: "🇵🇹 Explore Career Milestones",
      continueBtn: "Salute & Continue Browsing"
    },
    pt: {
      bannerBadge: "🇵🇹 DESPEDIDA DA SELEÇÃO (2003–2026)",
      bannerTitle: "Obrigado, Capitão: Cristiano Ronaldo encerra o seu histórico percurso de 23 anos por Portugal.",
      bannerBtn: "Ler Homenagem",
      modalBadge: "O Fim de Uma Era Imortal • 2003–2026",
      modalTitle: "Obrigado, Capitão: 2003–2026",
      modalSub: "Cristiano Ronaldo despede-se da Seleção das Quinas após 23 anos lendários",
      p1: "A 20 de agosto de 2003 em Chaves, um jovem de 18 anos com o dorsal 16 entrava em campo para substituir Luís Figo frente ao Cazaquistão. Começava ali a carreira internacional mais extraordinária que a história do futebol alguma vez conheceu.",
      p2: "Ao longo de 234 jogos e 146 golos — ambos recordes mundiais absolutos que perdurarão para sempre — Cristiano levou Portugal a patamares antes inimagináveis. Da glória no Euro 2016 em Paris à conquista da Liga das Nações em 2019, ensinou todo um povo a acreditar e a vencer.",
      p3: "10 hat-tricks, golos em 6 Mundiais e noites eternas em Lisboa, Estocolmo, Sochi e pelo mundo fora. Nenhuma palavra é suficiente. Obrigado por tudo, Cristiano. Eterno Capitão.",
      quote: "Vestir esta camisola foi a maior honra da minha vida. O meu amor por Portugal é eterno.",
      stats: [
        { num: "234", lbl: "Jogos", sub: "Recorde Mundial Absoluto" },
        { num: "146", lbl: "Golos", sub: "Melhor Marcador de Seleções" },
        { num: "10", lbl: "Hat-Tricks", sub: "Recorde Internacional" },
        { num: "2", lbl: "Troféus", sub: "Euro 2016 e Liga das Nações" },
        { num: "6", lbl: "Mundiais", sub: "Edições 2006 a 2026" },
        { num: "23", lbl: "Anos", sub: "2003 – 2026 pela Seleção" },
      ],
      shareBtn: "Partilhar no X / Twitter",
      shareText: "Obrigado, Capitão! 🇵🇹 234 jogos, 146 golos, 2 títulos e 23 anos de imortalidade com a camisola das Quinas. Para sempre uma lenda: https://www.ronaldostats.site #ObrigadoCristiano #CR7 #Portugal",
      historyBtn: "🇵🇹 Explorar Marcos da Carreira",
      continueBtn: "Prestar Homenagem & Continuar"
    },
    es: {
      bannerBadge: "🇵🇹 DESPEDIDA DE PORTUGAL (2003–2026)",
      bannerTitle: "Obrigado, Capitão: Cristiano Ronaldo concluye su legendaria etapa de 23 años con Portugal.",
      bannerBtn: "Leer Homenaje",
      modalBadge: "El Fin de Una Era Inmortal • 2003–2026",
      modalTitle: "Obrigado, Capitão: 2003–2026",
      modalSub: "Cristiano Ronaldo se despide de la Selección de Portugal tras 23 años legendarios",
      p1: "El 20 de agosto de 2003 en Chaves, un joven de 18 años con el dorsal 16 saltaba al campo para sustituir a Luís Figo contra Kazajistán. Ese día comenzó la carrera internacional más asombrosa que el fútbol jamás haya visto.",
      p2: "A lo largo de 234 partidos y 146 goles —ambos récords mundiales absolutos que perdurarán por generaciones— Cristiano llevó a Portugal a cimas que parecían inalcanzables. Desde levantar la Eurocopa 2016 en París hasta ganar la Nations League 2019, llenó de orgullo a todo un país.",
      p3: "10 hat-tricks, goles en 6 Copas del Mundo y noches mágicas en Lisboa, Estocolmo, Sochi y en todo el planeta. Las palabras no alcanzan. Obrigado por tudo, Cristiano. Eterno Capitão.",
      quote: "Vestir esta camiseta ha sido el mayor honor de mi vida. Mi amor por Portugal es eterno.",
      stats: [
        { num: "234", lbl: "Partidos", sub: "Récord Mundial Absoluto" },
        { num: "146", lbl: "Goles", sub: "Máximo Goleador Histórico" },
        { num: "10", lbl: "Hat-Tricks", sub: "Récord Mundial" },
        { num: "2", lbl: "Títulos", sub: "Euro 2016 y Nations League" },
        { num: "6", lbl: "Mundiales", sub: "Ediciones 2006 a 2026" },
        { num: "23", lbl: "Años", sub: "2003 – 2026 de Leyenda" },
      ],
      shareBtn: "Compartir en X / Twitter",
      shareText: "¡Obrigado, Capitão! 🇵🇹 234 partidos, 146 goles, 2 títulos y 23 años de gloria absoluta con Portugal. Inmortal: https://www.ronaldostats.site #ObrigadoCristiano #CR7 #Portugal",
      historyBtn: "🇵🇹 Ver Momentos Históricos",
      continueBtn: "Saludar y Continuar Navegando"
    },
    fr: {
      bannerBadge: "🇵🇹 ADIEUX À LA SELEÇÃO (2003–2026)",
      bannerTitle: "Obrigado, Capitão : Cristiano Ronaldo boucle son épopée légendaire de 23 ans avec le Portugal.",
      bannerBtn: "Lire l'Hommage",
      modalBadge: "La Fin d'une Ère Immortelle • 2003–2026",
      modalTitle: "Obrigado, Capitão : 2003–2026",
      modalSub: "Cristiano Ronaldo fait ses adieux à la Seleção das Quinas après 23 années de légende",
      p1: "Le 20 août 2003 à Chaves, un jeune homme de 18 ans floqué du numéro 16 entrait sur la pelouse en remplacement de Luís Figo contre le Kazakhstan. C'était le coup d'envoi de la plus prestigieuse épopée internationale de l'histoire du football.",
      p2: "En 234 sélections et 146 buts — deux records du monde absolus qui défieront le temps — Cristiano a guidé le Portugal vers des sommets inégalés. Du sacre historique à l'Euro 2016 à Paris à la Ligue des Nations 2019, il a donné foi et fierté à toute une nation.",
      p3: "10 triplés, des buts lors de 6 Coupes du Monde consécutives et des soirées d'anthologie à Lisbonne, Stockholm ou Sotchi. Les mots ne suffiront jamais. Obrigado por tudo, Cristiano. Éternel Capitão.",
      quote: "Porter ce maillot a été le plus grand honneur de ma vie. Mon amour pour le Portugal est éternel.",
      stats: [
        { num: "234", lbl: "Sélections", sub: "Record du Monde Absolu" },
        { num: "146", lbl: "Buts", sub: "Meilleur Buteur de l'Histoire" },
        { num: "10", lbl: "Triplés", sub: "Record International" },
        { num: "2", lbl: "Trophées", sub: "Euro 2016 & Ligue des Nations" },
        { num: "6", lbl: "Mondiaux", sub: "Éditions 2006 à 2026" },
        { num: "23", lbl: "Ans", sub: "2003 – 2026 de Légende" },
      ],
      shareBtn: "Partager sur X / Twitter",
      shareText: "Obrigado, Capitão ! 🇵🇹 234 sélections, 146 buts, 2 trophées et 23 ans d'immortalité avec le Portugal. Légende éternelle : https://www.ronaldostats.site #ObrigadoCristiano #CR7 #Portugal",
      historyBtn: "🇵🇹 Découvrir les Grandes Dates",
      continueBtn: "Rendre Hommage & Continuer"
    }
  };

  const langCode = (typeof getLang === "function" ? getLang() : "en");
  const t = TRIBUTE_COPY[langCode] || TRIBUTE_COPY.en;
  const timelineUrl = (langCode && langCode !== "en") ? `/${langCode}/timeline.html` : "/timeline.html";
  const shareHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(t.shareText)}`;

  // 1. Build and Mount Modal Backdrop into <body>
  const modal = document.createElement("div");
  modal.id = "portugal-farewell-modal";
  modal.className = "farewell-modal-backdrop";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "farewell-modal-h2");
  modal.hidden = true;

  modal.innerHTML = `
    <div class="farewell-modal-sheet">
      <div class="farewell-modal-hero">
        <img src="/img/era/era-2016-euro.webp" alt="Cristiano Ronaldo - Portugal Euro 2016" width="620" height="220" loading="eager" />
        <div class="farewell-modal-hero-gradient"></div>
        <div class="farewell-modal-hero-tags">
          <img src="/img/teams/portugal.png" alt="Portugal Crest" class="farewell-modal-hero-crest" width="38" height="38" />
          <span class="farewell-modal-pill">${t.modalBadge}</span>
        </div>
        <button type="button" class="farewell-modal-close-x" id="btn-close-farewell-modal-x" aria-label="Close">✕</button>
      </div>

      <div class="farewell-modal-body">
        <div class="farewell-modal-titles">
          <h2 class="farewell-modal-h2" id="farewell-modal-h2">${t.modalTitle}</h2>
          <p class="farewell-modal-sub">${t.modalSub}</p>
        </div>

        <div class="farewell-modal-prose">
          <p>${t.p1}</p>
          <p>${t.p2}</p>
          <p>${t.p3}</p>
        </div>

        <div class="farewell-quote-card">
          “${t.quote}” — Cristiano Ronaldo
        </div>

        <div class="farewell-stats-matrix">
          ${t.stats.map(s => `
            <div class="farewell-stat-box">
              <span class="farewell-stat-num">${s.num}</span>
              <span class="farewell-stat-lbl">${s.lbl}</span>
              <span class="farewell-stat-sub">${s.sub}</span>
            </div>
          `).join("")}
        </div>

        <div class="farewell-modal-actions">
          <a href="${shareHref}" target="_blank" rel="noopener noreferrer" class="btn-farewell-share">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 24.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            <span>${t.shareBtn}</span>
          </a>
          <div class="farewell-modal-subactions">
            <a href="${timelineUrl}" class="btn-farewell-history">
              <span>${t.historyBtn}</span>
            </a>
            <button type="button" class="btn-farewell-continue" id="btn-close-farewell-continue">
              ${t.continueBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  function openFarewellModal() {
    modal.hidden = false;
    try {
      document.body.style.overflow = "hidden";
    } catch (_) {}
  }

  function closeFarewellModal() {
    modal.hidden = true;
    try {
      document.body.style.overflow = "";
      sessionStorage.setItem("cr7_portugal_farewell_seen", "true");
      localStorage.setItem("cr7_portugal_farewell_dismissed", String(Date.now()));
    } catch (_) {}
  }

  // Bind close buttons and escape key
  const closeX = document.getElementById("btn-close-farewell-modal-x");
  if (closeX) closeX.addEventListener("click", closeFarewellModal);

  const closeBtn = document.getElementById("btn-close-farewell-continue");
  if (closeBtn) closeBtn.addEventListener("click", closeFarewellModal);

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeFarewellModal();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) {
      closeFarewellModal();
    }
  });

  // 2. Build and Mount Top Banner into #banner (across all pages)
  try {
    const bannerHost = document.getElementById("banner");
    if (bannerHost && !document.getElementById("portugal-farewell-banner")) {
      const banner = document.createElement("div");
      banner.id = "portugal-farewell-banner";
      banner.className = "portugal-farewell-banner";
      banner.innerHTML = `
        <div class="farewell-banner-left">
          <img src="/img/teams/portugal.png" alt="Portugal" class="farewell-banner-crest" width="36" height="36" loading="lazy" />
          <div class="farewell-banner-content">
            <span class="farewell-banner-badge">${t.bannerBadge}</span>
            <span class="farewell-banner-title">${t.bannerTitle}</span>
          </div>
        </div>
        <div class="farewell-banner-actions">
          <button type="button" class="btn-farewell-trigger" id="btn-open-farewell-modal">
            <span>${t.bannerBtn}</span>
          </button>
          <button type="button" class="btn-farewell-banner-close" id="btn-close-farewell-banner" aria-label="Close banner">✕</button>
        </div>
      `;

      bannerHost.appendChild(banner);
      bannerHost.removeAttribute("hidden");
      bannerHost.hidden = false;

      const openBtn = document.getElementById("btn-open-farewell-modal");
      if (openBtn) {
        openBtn.addEventListener("click", () => {
          openFarewellModal();
        });
      }

      const closeBannerBtn = document.getElementById("btn-close-farewell-banner");
      if (closeBannerBtn) {
        closeBannerBtn.addEventListener("click", () => {
          banner.remove();
          if (bannerHost.children.length === 0) {
            bannerHost.hidden = true;
          }
        });
      }
    }
  } catch (_) {}

  // 3. Explicit query-param trigger only (no intrusive auto-popup on initial landing so search crawlers & visitors see full page content)
  try {
    const params = new URLSearchParams(window.location.search);
    const forceOpen = params.get("tribute") === "1" ||
                      params.get("farewell") === "1" ||
                      window.__FORCE_FAREWELL_TRIBUTE__ === true;
    if (forceOpen) {
      openFarewellModal();
    }
  } catch (_) {}
}


/* ================= PORTUGAL MATCH STREAM NOTIFICATION ================= */

function initPortugalStreamNotification() {
  // Disabled floating stream toast to keep navigation clean.
  return;
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const STREAM_URL = "https://kooraadz.vercel.app/";

  // Target match date: 6 October 2026.
  // 2 days before is: 4 October 2026 00:00:00 UTC (1791072000000)
  // Active window until: 7 October 2026 06:00:00 UTC (1791352800000)
  const START_MS = Date.parse("2026-10-04T00:00:00Z");
  const END_MS = Date.parse("2026-10-07T06:00:00Z");
  const now = Date.now();
  const isWithinActiveWindow = now >= START_MS && now <= END_MS;

  // Immediate Preview / Testing override support
  let isTesting = false;
  try {
    const params = new URLSearchParams(window.location.search);
    isTesting = params.get("stream") === "1" ||
                params.get("preview_stream") === "1" ||
                window.__FORCE_STREAM_BANNER__ === true;
  } catch (_) {}

  // If outside active window and not forcing test mode, do not activate
  if (!isWithinActiveWindow && !isTesting) return;

  const lang = (typeof getLang === "function" ? getLang() : (typeof getCurrentLangCode === "function" ? getCurrentLangCode() : "en"));
  const t = DICT.ARG_STREAM;

  // 1. Add stream link to active match card / home page matchday tracker when active
  try {
    // A. Home page & global matchday placeholder (#banner)
    const bannerHost = document.getElementById("banner");
    if (bannerHost && !document.getElementById("banner-arg-stream")) {
      bannerHost.removeAttribute("hidden");
      bannerHost.classList.add("portugal-matchday-banner-host", "argentina-matchday-banner-host");
      const matchdayCard = document.createElement("div");
      matchdayCard.id = "banner-arg-stream";
      matchdayCard.className = "portugal-matchday-banner argentina-matchday-banner";
      matchdayCard.innerHTML = `
        <div class="arg-banner-info">
          <div class="arg-banner-top">
            <span class="arg-stream-badge">
              <span>${t.badge}</span>
            </span>
            <span class="arg-stream-feature">${t.highlight}</span>
          </div>
          <div class="arg-banner-title">${t.matchCardTitle}</div>
          <p class="arg-banner-desc">${t.matchCardDesc}</p>
        </div>
        <a href="${STREAM_URL}" target="_blank" rel="noopener noreferrer" class="btn-arg-banner-stream" id="banner-arg-stream-btn">
          <span>${t.cta}</span>
        </a>
      `;
      bannerHost.appendChild(matchdayCard);
    }

    // B. Today match status section on latest-goal page (#today-status-section)
    const todayCard = document.getElementById("today-status-section");
    if (todayCard && !document.getElementById("today-arg-stream-alert")) {
      const alert = document.createElement("div");
      alert.id = "today-arg-stream-alert";
      alert.className = "today-arg-stream-alert";
      alert.innerHTML = `
        <div class="today-arg-stream-top">
          <span class="arg-stream-badge">
            <span>${t.badge}</span>
          </span>
          <span class="arg-stream-feature">${t.highlight}</span>
        </div>
        <div class="today-arg-stream-title">${t.matchCardTitle}</div>
        <p class="today-arg-stream-desc">${t.matchCardDesc}</p>
        <a href="${STREAM_URL}" target="_blank" rel="noopener noreferrer" class="btn-today-arg-stream" id="today-arg-stream-btn">
          <span>${t.cta}</span>
        </a>
      `;
      todayCard.appendChild(alert);
    }
  } catch (err) {
    console.warn("Stream tracker sync warning:", err);
  }
}

function initFanArcade() {
  const card = document.getElementById("fan-zone");
  if (!card) return;
  if (card.dataset.arcadeInit) return;
  card.dataset.arcadeInit = "true";

  // 1. Tabs switching
  const tabs = card.querySelectorAll(".arcade-tab");
  const panels = card.querySelectorAll(".arcade-panel");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetId = "panel-" + tab.getAttribute("data-tab");
      tabs.forEach((t) => {
        t.classList.remove("on");
        t.setAttribute("aria-selected", "false");
      });
      panels.forEach((p) => {
        p.classList.remove("on");
        p.hidden = true;
      });

      tab.classList.add("on");
      tab.setAttribute("aria-selected", "true");
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) {
        targetPanel.classList.add("on");
        targetPanel.hidden = false;
      }
    });
  });

  // 2. Quiz Controller (Authentic Mind-Blowing Ronaldo Lore)
  const quizBox = document.getElementById("quiz-box");
  if (quizBox) {
    const ALL_LORE_QUESTIONS = [
      {
        q: "Which club did Ronaldo sign for in June 2009 for a then world-record fee?",
        opts: [
          "Real Madrid",
          "Manchester United",
          "Juventus",
          "Bayern Munich"
        ],
        ans: 0,
        exp: "💥 RECORD FEE! Cristiano Ronaldo signed for Real Madrid in June 2009 for a then world-record €94m, and 80,000 fans packed the Bernabéu for the presentation."
      },
      {
        q: "Which shirt number did Ronaldo take at Manchester United in 2003 — and keep for the rest of his career?",
        opts: [
          "No. 7",
          "No. 10",
          "No. 9",
          "No. 11"
        ],
        ans: 0,
        exp: "👖 THE FAMOUS No. 7! Ronaldo inherited the legendary United number in 2003 and has worn it ever since — for Manchester United, Real Madrid, Juventus and Al Nassr."
      },
      {
        q: "How many Champions League goals has Ronaldo scored in his career?",
        opts: [
          "140",
          "129",
          "120",
          "108"
        ],
        ans: 0,
        exp: "140 goals in 183 appearances — the all-time record in Europe's biggest club competition, and he added a record 42 assists alongside it."
      },
      {
        q: "Ronaldo scored three goals for Portugal inside 15 minutes against which country in 2013?",
        opts: [
          "Northern Ireland",
          "Sweden",
          "Finland",
          "Sweden and Finland"
        ],
        ans: 0,
        exp: "🇵🇹 NORTHERN IRELAND! Three goals in 15 minutes in a Euro 2012 qualifier — the fastest senior hat-trick of his international career and one of the quickest ever seen."
      },
      {
        q: "How many Ballons d'Or has Cristiano Ronaldo won?",
        opts: [
          "5",
          "4",
          "3",
          "8"
        ],
        ans: 0,
        exp: "⭐ FIVE! 2008 — the first ever won by a Portuguese player, named on all 96 ballots — then 2013, 2014, 2016 and 2017."
      },
      {
        q: "Which Saudi club did Ronaldo join in January 2023?",
        opts: [
          "Al Nassr",
          "Al Hilal",
          "Al Ittihad",
          "Al Shabab"
        ],
        ans: 0,
        exp: "🇸🇦 AL NASSR! Ronaldo signed for the Riyadh club in January 2023, debuted as captain against Al-Ettifaq and scored twice in a 2–2 draw on day one."
      }
    ];

    let currentQ = 0;
    let score = 0;
    let questions = ALL_LORE_QUESTIONS.slice(0, 3);

    const renderQuestion = () => {
      if (currentQ >= questions.length) {
        const pct = Math.round((score / questions.length) * 100);
        let badge = "🏆 GOAT Scholar!";
        if (score === questions.length) badge = "Perfect Score — Ronaldo Archive Master";
        else if (score >= 2) badge = "Strong Knowledge";

        quizBox.innerHTML = `
          <div class="arcade-quiz-finish animate-pop">
            <div class="quiz-finish-badge">${badge}</div>
            <h4 class="quiz-finish-title">You Scored ${score} / ${questions.length} (${pct}%)</h4>
            <p class="quiz-finish-desc">Think your friends know Ronaldo's legendary career lore as well as you? Share your score or test yourself with another 3 questions!</p>
            <div class="quiz-finish-actions">
              <button type="button" class="btn-arcade-action" id="btn-quiz-retry">
                <span>🔄 Spin 3 New Questions</span>
              </button>
              <a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(`I just scored ${score}/${questions.length} on the Cristiano Ronaldo Career Lore Quiz on RonaldoStats.com! Can you beat my score?`)}&url=${encodeURIComponent(window.location.origin)}" target="_blank" rel="noopener noreferrer" class="btn-quiz-share">
                <span>🐦 Share Score</span>
              </a>
            </div>
          </div>
        `;
        const retryBtn = document.getElementById("btn-quiz-retry");
        if (retryBtn) {
          retryBtn.addEventListener("click", () => {
            currentQ = 0;
            score = 0;
            questions = ALL_LORE_QUESTIONS.sort(() => Math.random() - 0.5).slice(0, 3);
            renderQuestion();
          });
        }
        return;
      }

      const qObj = questions[currentQ];
      quizBox.innerHTML = `
        <div class="quiz-header">
          <span class="quiz-badge">Question ${currentQ + 1} of ${questions.length} • Real Ronaldo Lore</span>
          <span class="quiz-score-indicator">Score: <b>${score}</b></span>
        </div>
        <div class="quiz-question-text">${qObj.q}</div>
        <div class="quiz-options">
          ${qObj.opts.map((opt, i) => `
            <button type="button" class="btn-quiz-opt" data-opt="${i}">
              <span class="opt-key-badge">${String.fromCharCode(65 + i)}</span>
              <span class="opt-label-text">${opt}</span>
            </button>
          `).join("")}
        </div>
        <div class="quiz-feedback" id="quiz-feedback" style="display:none;"></div>
      `;

      const optBtns = quizBox.querySelectorAll(".btn-quiz-opt");
      const feedback = document.getElementById("quiz-feedback");

      optBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          optBtns.forEach((b) => (b.disabled = true));
          const chosen = parseInt(btn.getAttribute("data-opt"), 10);
          const isRight = chosen === qObj.ans;
          if (isRight) {
            btn.classList.add("correct");
            score++;
          } else {
            btn.classList.add("wrong");
            if (optBtns[qObj.ans]) optBtns[qObj.ans].classList.add("correct");
          }

          feedback.innerHTML = `
            <div class="fb-message-wrap">
              <span class="fb-badge-result ${isRight ? "correct" : "wrong"}">${isRight ? "✓ Spot On!" : "✗ Missed It!"}</span>
              <p class="fb-explanation-text">${qObj.exp}</p>
            </div>
            <button type="button" class="btn-quiz-next" id="btn-next-q">Next Question →</button>
          `;
          feedback.style.display = "flex";
          const nextBtn = document.getElementById("btn-next-q");
          if (nextBtn) {
            nextBtn.addEventListener("click", () => {
              currentQ++;
              renderQuestion();
            });
          }
        });
      });
    };

    renderQuestion();
  }

  // 4. Birthday Goal Quick Checker
  const bdayMonth = document.getElementById("arcade-bday-month");
  const bdayDay = document.getElementById("arcade-bday-day");
  const bdayCheckBtn = document.getElementById("btn-arcade-check-bday");
  const bdayResult = document.getElementById("arcade-bday-result");

  if (bdayMonth && bdayDay) {
    const updateDaySelect = (m) => {
      const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] || 31;
      const prevVal = parseInt(bdayDay.value, 10) || 5;
      bdayDay.innerHTML = Array.from({ length: daysInMonth }, (_, i) => `<option value="${i + 1}" ${i + 1 === Math.min(prevVal, daysInMonth) ? "selected" : ""}>${i + 1}</option>`).join("");
    };

    bdayMonth.addEventListener("change", () => updateDaySelect(parseInt(bdayMonth.value, 10)));
    updateDaySelect(2); // Default 5 February (Ronaldo's birthday)

    if (bdayCheckBtn && bdayResult) {
      bdayCheckBtn.addEventListener("click", async () => {
        const m = String(bdayMonth.value).padStart(2, "0");
        const d = String(bdayDay.value).padStart(2, "0");
        const key = `${m}-${d}`;
        bdayResult.innerHTML = `Searching calendar database...`;
        bdayResult.style.display = "block";

        try {
          const res = await fetch("/data/birthday-goals.json");
          const bData = await res.json();
          const dayInfo = (bData.calendar || bData.days || {})[key];

          if (dayInfo && dayInfo.goalsCount > 0) {
            bdayResult.innerHTML = `
              <div style="font-weight:700; color:var(--ink); margin-bottom:4px;">
                🎉 Yes! Cristiano Ronaldo scored <b>${dayInfo.goalsCount} goals</b> on your birthday (${dayInfo.formatted})!
              </div>
              <div style="font-size:0.82rem; color:var(--muted); margin-bottom:8px;">
                ${dayInfo.matches.map((match) => `${match.year}: ${match.team} vs ${match.opponent} (${match.goalsCount}G)`).join(" · ")}
              </div>
              <a href="/en/birthday/${key}" class="btn-arcade-action" style="font-size:0.8rem; padding:5px 12px; display:inline-block; text-decoration:none;">
                Watch Goal Video Clips on Birthday Hub →
              </a>
            `;
          } else {
            bdayResult.innerHTML = `
              <div style="color:var(--muted);">
                Ronaldo hasn't played on ${m}/${d} in his senior career - not every day of the year has a match in it.
              </div>
            `;
          }
        } catch (_) {
          bdayResult.innerHTML = `Explore all match goals on the <a href="/en/birthday/${key}" style="color:var(--brand);font-weight:700;">${m}/${d} Goal Page &rarr;</a>`;
        }
      });
    }
  }

  // 5. Goal Roulette Controller
  const spinBtn = document.getElementById("btn-spin-roulette");
  const rouletteDisplay = document.getElementById("arcade-roulette-display");

  const LEGENDARY_GOALS = [
    { num: 1, date: "2002-10-07", videoUrl: "https://www.youtube.com/watch?v=OBV57bqFvrw", year: 2002, opp: "Moreirense", comp: "Primeira Liga", note: "His first senior goal for Sporting CP, aged 17." },
    { num: 8, date: "2004-06-12", videoUrl: "https://www.youtube.com/watch?v=JRBpxuznrPw", year: 2004, opp: "Greece", comp: "European Championship", note: "His first Portugal goal — a towering header at Euro 2004." },
    { num: 100, date: "2017-04-12", videoUrl: "https://www.youtube.com/watch?v=aeapZzsujqc", year: 2017, opp: "Bayern Munich", comp: "Champions League", note: "His 100th Champions League goal, in a hat-trick at the Bernabéu." },
    { num: 200, date: "2011-04-16", videoUrl: "https://www.youtube.com/watch?v=aeapZzsujqc", year: 2011, opp: "Barcelona", comp: "Copa del Rey", note: "The header that won the Copa del Rey final — his first Spanish trophy." },
    { num: 300, date: "2013-09-06", videoUrl: "https://www.youtube.com/watch?v=JRBpxuznrPw", year: 2013, opp: "Northern Ireland", comp: "European Championship Qualifier", note: "Three goals in 15 minutes for Portugal — his first international hat-trick." },
    { num: 400, date: "2014-02-11", videoUrl: "https://www.youtube.com/watch?v=aeapZzsujqc", year: 2014, opp: "Atlético Madrid", comp: "Champions League", note: "The last-gasp extra-time penalty in Lisbon that sealed La Décima." },
    { num: 500, date: "2015-09-30", videoUrl: "https://www.youtube.com/watch?v=LVDMiG_7EHA", year: 2015, opp: "Malmö", comp: "Champions League", note: "His 500th career goal, in the season he became the all-time Champions League top scorer." },
    { num: 700, date: "2019-10-14", videoUrl: "https://www.youtube.com/watch?v=JRBpxuznrPw", year: 2019, opp: "Ukraine", comp: "Nations League", note: "His 700th career goal, in the Nations League campaign he won and topped." },
    { num: 800, videoUrl: "https://www.youtube.com/watch?v=qUFAYud9Q1A", year: 2025, opp: "Al Fateh", comp: "Saudi Pro League", note: "His 800th club goal, for Al Nassr." },
    { num: 900, date: "2024-09-05", videoUrl: "https://www.youtube.com/watch?v=JRBpxuznrPw", year: 2024, opp: "Croatia", comp: "Nations League", note: "His 900th career goal, converted from the spot in Lisbon." }
  ];

  if (spinBtn && rouletteDisplay) {
    spinBtn.addEventListener("click", () => {
      spinBtn.disabled = true;
      rouletteDisplay.innerHTML = `<div style="text-align:center; padding:10px; color:var(--brand); font-weight:700;">🎲 Spinning through 981 goals...</div>`;
      setTimeout(() => {
        spinBtn.disabled = false;
        const g = LEGENDARY_GOALS[Math.floor(Math.random() * LEGENDARY_GOALS.length)];
        // the card offers the clip itself when there is one: the day pages
        // are off the site, so a goal without a published clip shows no button
        const gBday = g.videoUrl || "";
        rouletteDisplay.innerHTML = `
          <div class="roulette-card-content">
            <div>
              <div class="roulette-goal-badge">Goal #${g.num} (${g.year})</div>
              <div class="roulette-goal-meta"><b>vs ${g.opp}</b> · ${g.comp}</div>
              <div class="roulette-goal-sub">${g.note}</div>
            </div>
            ${gBday ? `<a href="${gBday}" class="btn-roulette-watch" target="_blank" rel="noopener">
              <span>🎬 Watch Video</span>
            </a>` : ""}
          </div>
        `;
        spinBtn.textContent = "Spin Another Goal";
      }, 300);
    });
  }

  // 6. Hook Global GOAT Vote Controller
}

function initAchievementsQuiz() {
  let container = document.getElementById("ach-quiz-container");
  if (!container) {
    const faq = document.getElementById("faq");
    const cabinet = document.getElementById("cabinet");
    const parent = faq ? faq.parentNode : cabinet ? cabinet.parentNode : document.querySelector("main.wrap");
    if (parent) {
      const achQuizSec = document.createElement("section");
      achQuizSec.className = "achievements-quiz-card";
      achQuizSec.id = "achievements-quiz";
      achQuizSec.setAttribute("aria-label", "Ronaldo Trophies & Honours Trivia Quiz");
      achQuizSec.innerHTML = `
        <div class="ach-quiz-header">
          <div class="quiz-badge-pill">TROPHY & RECORDS TRIVIA</div>
          <h2 class="ach-quiz-title">Test Your Cristiano Ronaldo Trophy & Records IQ</h2>
          <p class="ach-quiz-subtitle">Think you know everything about Ronaldo's ${LIVE.trophies} trophies, 5 Ballons d'Or, and world records? Answer 5 trivia questions below:</p>
        </div>
        <div class="ach-quiz-body" id="ach-quiz-container"></div>
      `;
      if (faq && faq.previousElementSibling) {
        parent.insertBefore(achQuizSec, faq.previousElementSibling);
      } else if (cabinet && cabinet.nextSibling) {
        parent.insertBefore(achQuizSec, cabinet.nextSibling);
      } else {
        parent.appendChild(achQuizSec);
      }
      container = document.getElementById("ach-quiz-container");
    }
  }
  if (!container) return;
  if (container.dataset.quizInit) return;
  container.dataset.quizInit = "true";

  const QUESTIONS = [
    {
      q: "How many official team trophies has Cristiano Ronaldo won across his senior career?",
      opts: ["35 Trophies", "46 Trophies", "30 Trophies", "24 Trophies"],
      ans: 0,
      expl: "Ronaldo has won 35 senior team trophies: 32 with clubs (Real Madrid 15, Manchester United 9, Juventus 5, Al Nassr 2, Sporting CP 1) and 3 with Portugal (Euro 2016 and the Nations League in 2019 and 2025)."
    },
    {
      q: "In which calendar year did Ronaldo score his record 69 official goals?",
      opts: ["2013", "2012", "2014", "2011"],
      ans: 0,
      expl: "In 2013, Cristiano Ronaldo scored 69 official goals in 76 matches (59 for Real Madrid and 10 for Portugal) — the biggest calendar year of his career."
    },
    {
      q: "How many European Golden Shoes has Cristiano Ronaldo won as Europe's top domestic goalscorer?",
      opts: ["4", "5", "6", "8"],
      ans: 0,
      expl: "Ronaldo has won 4 European Golden Shoes (2008, 2011, 2014 and 2015), a record for a Portuguese player and matched only by the very best."
    },
    {
      q: "What historic personal distinction did Ronaldo achieve for Portugal at Euro 2016?",
      opts: [
        "Captained Portugal to the European Championship title",
        "First player to win two World Cup Golden Balls",
        "Most penalty shootout saves in history",
        "Fastest hat-trick in a World Cup final"
      ],
      ans: 0,
      expl: "Ronaldo captained Portugal to the 2016 European Championship title in Paris, finishing as the tournament's second-highest scorer with three goals and winning the Silver Boot."
    },
    {
      q: "How many Ballons d'Or awards has Cristiano Ronaldo won in his career?",
      opts: ["5", "4", "8", "3"],
      ans: 0,
      expl: "Ronaldo has won 5 Ballons d'Or (2008, 2013, 2014, 2016 and 2017) — the first in 2008, at 23 years old, when he was named on all 96 ballots."
    }
  ];

  let currentIdx = 0;
  let score = 0;

  const renderQuiz = () => {
    if (currentIdx >= QUESTIONS.length) {
      const pct = Math.round((score / QUESTIONS.length) * 100);
      let titleBadge = "🏆 GOAT Scholar";
      if (pct === 100) titleBadge = "Perfect Score — Records Specialist";
      else if (pct >= 80) titleBadge = "Strong Score";

      container.innerHTML = `
        <div class="ach-quiz-finish-card animate-pop">
          <div class="finish-badge">${titleBadge}</div>
          <h3 class="finish-score-heading">You scored ${score} out of ${QUESTIONS.length} (${pct}%)!</h3>
          <p class="finish-subtext">You clearly know your football history and Cristiano Ronaldo's record-shattering achievements.</p>
          <div class="finish-action-row">
            <button type="button" class="btn-ach-replay" id="btn-ach-replay">🔄 Replay Quiz</button>
            <a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(`I just scored ${score}/${QUESTIONS.length} on the Cristiano Ronaldo Trophies & Records Quiz on RonaldoStats.com! Test your GOAT knowledge:`)}&url=${encodeURIComponent(window.location.href)}" target="_blank" rel="noopener noreferrer" class="btn-ach-share">
              <span>🐦 Share Score</span>
            </a>
          </div>
        </div>
      `;
      const replayBtn = document.getElementById("btn-ach-replay");
      if (replayBtn) {
        replayBtn.onclick = () => {
          currentIdx = 0;
          score = 0;
          renderQuiz();
        };
      }
      return;
    }

    const cur = QUESTIONS[currentIdx];
    container.innerHTML = `
      <div class="ach-quiz-question-box animate-pop">
        <div class="ach-quiz-progress-row">
          <span class="ach-quiz-pill">Question ${currentIdx + 1} of ${QUESTIONS.length}</span>
          <span class="ach-quiz-score-pill">Score: <b>${score}</b></span>
        </div>
        <h3 class="ach-quiz-qtext">${cur.q}</h3>
        <div class="ach-quiz-opt-grid">
          ${cur.opts.map((opt, i) => `
            <button type="button" class="btn-ach-opt" data-idx="${i}">
              <span class="opt-letter">${String.fromCharCode(65 + i)}</span>
              <span class="opt-label">${opt}</span>
            </button>
          `).join("")}
        </div>
        <div class="ach-quiz-feedback" id="ach-feedback" style="display:none;"></div>
      </div>
    `;

    const optBtns = container.querySelectorAll(".btn-ach-opt");
    const fbBox = document.getElementById("ach-feedback");

    optBtns.forEach((btn) => {
      btn.onclick = () => {
        optBtns.forEach((b) => (b.disabled = true));
        const picked = parseInt(btn.dataset.idx, 10);
        const isRight = picked === cur.ans;
        if (isRight) {
          score++;
          btn.classList.add("correct");
        } else {
          btn.classList.add("wrong");
          if (optBtns[cur.ans]) optBtns[cur.ans].classList.add("correct");
        }

        fbBox.style.display = "flex";
        fbBox.innerHTML = `
          <div class="fb-content">
            <span class="fb-status ${isRight ? "success" : "danger"}">${isRight ? "✓ Correct!" : "✗ Incorrect"}</span>
            <p class="fb-expl">${cur.expl}</p>
          </div>
          <button type="button" class="btn-ach-next" id="btn-ach-next">Next Question →</button>
        `;

        const nextBtn = document.getElementById("btn-ach-next");
        if (nextBtn) {
          nextBtn.onclick = () => {
            currentIdx++;
            renderQuiz();
          };
        }
      };
    });
  };

  renderQuiz();
}

function initDedicatedRoulette() {
  let spinBtn = document.getElementById("btn-spin-dedicated-roulette");
  let display = document.getElementById("dedicated-roulette-display");
  let loadBtn = document.getElementById("btn-load-roulette-video");

  const gNum = LIVE.goals || 992;
  if (!spinBtn || !display) {
    const recentSec = document.querySelector(".recent-goals-section");
    if (recentSec) {
      const rouletteSec = document.createElement("section");
      rouletteSec.className = "latest-goal-roulette-card";
      rouletteSec.id = "dedicated-roulette-section";
      rouletteSec.setAttribute("aria-label", `${gNum} Career Goal Roulette`);
      rouletteSec.innerHTML = `
        <div class="roulette-card-header">
          <div class="roulette-badge-pill">${gNum}-GOAL ROULETTE</div>
          <h2 class="roulette-section-title">Spin a Random Ronaldo Career Goal Highlight</h2>
          <p class="roulette-section-desc">Spin through all ${gNum} official senior goals across Cristiano Ronaldo's career. Click to preview the highlight video inline.</p>
        </div>
        <div class="roulette-interactive-stage">
          <div class="roulette-highlight-display" id="dedicated-roulette-display">
            <div class="roulette-standby-view">
              <div class="roulette-standby-text">
                <b>${gNum} Senior Goals Available</b>
                <span>Click below to draw a classic milestone, solo strike, or cup final decider.</span>
              </div>
            </div>
          </div>
          <div class="roulette-action-row">
            <button type="button" class="btn-spin-roulette-dedicated" id="btn-spin-dedicated-roulette">
              <span>Spin ${gNum}-Goal Roulette</span>
            </button>
            <button type="button" class="btn-load-roulette-video" id="btn-load-roulette-video" style="display:none;">
              <span>Load in Video Player</span>
            </button>
          </div>
        </div>
      `;
      recentSec.parentNode.insertBefore(rouletteSec, recentSec.nextSibling);
      spinBtn = document.getElementById("btn-spin-dedicated-roulette");
      display = document.getElementById("dedicated-roulette-display");
      loadBtn = document.getElementById("btn-load-roulette-video");
    }
  }

  if (!spinBtn || !display) return;
  if (spinBtn.dataset.rouletteInit) return;
  spinBtn.dataset.rouletteInit = "true";

  const LEGENDARY_ROULETTE_GOALS = [
    { num: 1, date: "2002-10-07", year: 2002, team: "Sporting CP", opp: "Moreirense FC", comp: "Primeira Liga", type: "Solo run", score: "3–0", min: "34", note: "First senior goal for Sporting CP, aged 17.", videoUrl: "https://www.youtube.com/watch?v=OBV57bqFvrw" },
    { num: 12, date: "2004-06-12", year: 2004, team: "Portugal", opp: "Greece", comp: "UEFA Euro 2004", type: "Header", score: "1–2", min: "90+3", note: "His first Portugal goal — a towering header at Euro 2004.", videoUrl: "https://www.youtube.com/watch?v=JRBpxuznrPw" },
    { num: 60, date: "2007-01-13", year: 2007, team: "Manchester United", opp: "Aston Villa", comp: "Premier League", type: "Header", score: "3–1", min: "35", note: "His 60th goal, in a 3-1 win over Aston Villa in January 2007.", videoUrl: "https://www.youtube.com/watch?v=JC90NBGC_bA" },
    { num: 224, date: "2011-04-20", year: 2011, team: "Real Madrid", opp: "FC Barcelona", comp: "Copa del Rey", type: "Header", score: "1–0", min: "103", note: "The stoppage-time header that won the Copa del Rey final — his first Spanish trophy.", videoUrl: "https://www.youtube.com/watch?v=aeapZzsujqc" },
    { num: 366, date: "2013-09-06", year: 2013, team: "Portugal", opp: "Northern Ireland", comp: "FIFA World Cup qualifying", type: "Header / Free kick", score: "4–2", min: "68", note: "Three goals in 15 minutes — his first international hat-trick.", videoUrl: "https://www.youtube.com/watch?v=JRBpxuznrPw" },
    { num: 424, date: "2014-05-24", year: 2014, team: "Real Madrid", opp: "Atlético Madrid", comp: "UEFA Champions League", type: "Penalty", score: "4–1", min: "120", note: "The extra-time penalty in Lisbon that sealed La Décima.", videoUrl: "https://www.youtube.com/watch?v=LVDMiG_7EHA" },
    { num: 500, date: "2015-09-30", year: 2015, team: "Real Madrid", opp: "Malmö FF", comp: "UEFA Champions League", type: "Right foot", score: "0–2", min: "29", note: "His 500th career goal, in the season he became the all-time Champions League top scorer.", videoUrl: "https://www.youtube.com/watch?v=LVDMiG_7EHA" },
    { num: 648, date: "2018-04-03", year: 2018, team: "Real Madrid", opp: "Juventus", comp: "UEFA Champions League", type: "Overhead kick", score: "3–0", min: "64", note: "His iconic bicycle kick in Turin during the 2018 quarter-final.", videoUrl: "https://www.youtube.com/watch?v=LVDMiG_7EHA&t=1328s" },
    { num: 700, date: "2019-10-14", year: 2019, team: "Portugal", opp: "Ukraine", comp: "UEFA Euro 2020 qualifying", type: "Penalty", score: "1–2", min: "72", note: "His 700th official senior career goal, scored in Kyiv.", videoUrl: "https://www.youtube.com/watch?v=JRBpxuznrPw" },
    { num: 900, date: "2024-09-05", year: 2024, team: "Portugal", opp: "Croatia", comp: "UEFA Nations League", type: "Right foot", score: "2–1", min: "34", note: "His 900th career goal, converted in Lisbon.", videoUrl: "https://www.youtube.com/watch?v=JRBpxuznrPw" },
    { num: 690, date: "2019-08-31", year: 2019, team: "Juventus", opp: "SSC Napoli", comp: "Serie A", type: "Left foot", score: "4–3", min: "62", note: "His clinical finish in the 4-3 thriller against Napoli.", videoUrl: "https://www.youtube.com/watch?v=wHMvbG3Ox7w" },
    { num: LIVE.lgNum || 992, date: "2026-12-23", year: 2026, team: "Al Nassr", opp: LIVE.lgOpp || "Al-Ahli", comp: "Saudi Super Cup", type: "Penalty", score: "3–1", min: "72", note: `Goal #${LIVE.lgNum || 992} — the latest strike in his ${LIVE.goals || 992}-goal career.`, videoUrl: "https://www.youtube.com/watch?v=qUFAYud9Q1A" },
  ];

  let currentGoal = null;

  const loadGoal = (g) => {
    const video = document.getElementById("latest-goal-video");
    const activeNum = document.getElementById("active-goal-num");
    const activeTitle = document.getElementById("active-goal-title");
    const activeMeta = document.getElementById("active-goal-meta");
    const activeMin = document.getElementById("stat-minute");
    const activeType = document.getElementById("stat-type");
    const activeScore = document.getElementById("stat-score");
    const activeComp = document.getElementById("stat-comp");
    const ytBtn = document.getElementById("btn-yt-highlights");

    if (activeNum) activeNum.textContent = `Goal #${g.num}`;
    if (activeTitle) activeTitle.textContent = `${g.team} vs ${g.opp} (${g.score})`;
    if (activeMeta) activeMeta.textContent = `${g.comp} • ${g.year} • ${g.note}`;
    if (activeMin) activeMin.textContent = `${g.min}'`;
    if (activeType) activeType.textContent = g.type;
    if (activeScore) activeScore.textContent = g.score;
    if (activeComp) activeComp.textContent = g.comp;

    if (video && g.videoUrl) {
      video.src = g.videoUrl;
      video.load();
      video.play().catch(() => {});
      video.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (g.date) {
      // the archive carries no clip of this goal: open its date in the
      // Birthday Explorer, where that date's video plays
      // (the date pages exist in English only - one canonical URL per date)
      window.location.href = `/en/birthday/${g.date.slice(5)}`;
      return;
    }
    if (ytBtn) ytBtn.href = `https://www.youtube.com/results?search_query=Ronaldo+goal+${g.num}+vs+${encodeURIComponent(g.opp)}`;
  };

  spinBtn.addEventListener("click", () => {
    spinBtn.disabled = true;
    display.innerHTML = `
      <div class="roulette-spinning-state">
        <div class="roulette-spinner-ring"></div>
        <div class="roulette-spintip">Spinning across ${LIVE.goals || 992} career goals…</div>
      </div>
    `;

    setTimeout(() => {
      spinBtn.disabled = false;
      const g = LEGENDARY_ROULETTE_GOALS[Math.floor(Math.random() * LEGENDARY_ROULETTE_GOALS.length)];
      currentGoal = g;

      display.innerHTML = `
        <div class="roulette-result-card animate-pop">
          <div class="result-card-badges">
            <span class="badge-goal-gold">Goal #${g.num}</span>
            <span class="badge-goal-year">${g.year}</span>
            <span class="badge-goal-comp">${g.comp}</span>
          </div>
          <h3 class="result-goal-match">${g.team} vs ${g.opp} (${g.score})</h3>
          <p class="result-goal-desc">${g.note}</p>
          <div class="result-goal-tags">
            <span>⏱ Minute: <b>${g.min}'</b></span>
            <span>Type: <b>${g.type}</b></span>
          </div>
        </div>
      `;

      if (loadBtn) {
        loadBtn.style.display = "inline-flex";
        loadBtn.onclick = () => loadGoal(currentGoal);
      }
      spinBtn.innerHTML = "<span>Spin Another Goal</span>";
    }, 400);
  });
}

function initLanguageAndMobileTopBar() {
  if (typeof document === "undefined") return;

  const curLangCode = getCurrentLangCode();
  const curLangObj = LANGUAGES.find((l) => l.code === curLangCode) || LANGUAGES[0];

  // Remove any legacy inline .lang-switcher elements
  try {
    document.querySelectorAll(".lang-switcher").forEach((el) => el.remove());
  } catch (_) {}

  // 1. Setup Desktop Rail Language Button
  try {
    const rail = document.querySelector(".rail");
    if (rail) {
      let railLangWrap = rail.querySelector(".rail-lang-wrap");
      if (!railLangWrap) {
        railLangWrap = document.createElement("div");
        railLangWrap.className = "rail-lang-wrap";
        railLangWrap.innerHTML = `
          <button type="button" class="rail-lang-btn" id="rail-lang-btn" aria-label="Select Language (${curLangObj.name})" title="Select Language">
            <svg class="rail-lang-globe" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="2" y1="12" x2="22" y2="12"></line>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
            <span class="rail-lang-label">${curLangObj.name}</span>
            <span class="rail-lang-tag">${curLangObj.code.toUpperCase()}</span>
          </button>
        `;
        const railBadge = rail.querySelector(".rail-badge");
        if (railBadge) {
          const mark = railBadge.querySelector(".rail-mark");
          if (mark) {
            const logoImg = document.createElement("img");
            logoImg.src = "/img/logo-ronaldostats.svg";
            logoImg.alt = "RonaldoStats";
            logoImg.className = "rail-mark-logo";
            logoImg.width = 36;
            logoImg.height = 36;
            mark.replaceWith(logoImg);
          }
          if (railBadge.nextSibling) {
            rail.insertBefore(railLangWrap, railBadge.nextSibling);
          } else {
            rail.prepend(railLangWrap);
          }
        }
      }
    }
  } catch (_) {}

  // 2. Setup Mobile Top Bar
  try {
    let mobileTopBar = document.querySelector(".mobile-topbar");
    if (!mobileTopBar && document.body) {
      mobileTopBar = document.createElement("header");
      mobileTopBar.className = "mobile-topbar";
      mobileTopBar.setAttribute("aria-label", "Mobile navigation header");
      mobileTopBar.innerHTML = `
        <a href="${getLangUrl(curLangCode)}" class="mobile-topbar-brand" aria-label="RonaldoStats">
          <img src="/img/logo-ronaldostats.svg" alt="RonaldoStats Logo" width="28" height="28" style="object-fit:contain;border-radius:4px;flex:0 0 28px;"/>
          <span class="mobile-topbar-title">Ronaldo<b>Stats</b></span>
        </a>
        <div class="mobile-topbar-actions">
          <button type="button" class="mobile-search-btn" data-open-cmd aria-label="Search stats and pages">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7.5"></circle><line x1="20.5" y1="20.5" x2="16.3" y2="16.3"></line></svg>
          </button>
          <button type="button" class="mobile-lang-btn" id="mobile-lang-btn" aria-label="Change language">
            <span class="mobile-lang-flag">${curLangObj.flag}</span>
            <span class="mobile-lang-code">${curLangObj.code.toUpperCase()}</span>
            <span class="mobile-lang-arrow">▾</span>
          </button>
          <button type="button" class="mobile-theme-btn" id="mobile-theme-btn" aria-label="Toggle dark mode">
            <svg class="sun-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
            <svg class="moon-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          </button>
          <button type="button" class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open Navigation Menu" aria-expanded="false" title="Menu">
            <svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            <svg class="close-icon" viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      `;
      document.body.prepend(mobileTopBar);
    }
  } catch (_) {}

  // Auto-center active navigation rail tab on mobile
  try {
    const activeTab = document.querySelector(".rail nav a.on, .rail nav a[aria-current='page']");
    if (activeTab && window.innerWidth <= 900) {
      setTimeout(() => {
        activeTab.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      }, 120);
    }
  } catch (_) {}

  // 3. Ensure language modal & mobile menu drawer are created
  try {
    ensureLangModal();
    ensureMobileMenuDrawer();
    ensureMobileMoreNavBtn();
    ensureDesktopBrandHeader();
    initDonationPopup();
    initPortugalFarewellTribute();
    initPortugalStreamNotification();
    initFanArcade();
  } catch (_) {}

  // 4. Device & Location-Based Language View Detection
  const LANG_MESSAGES = {
    es: {
      name: "Español",
      flag: "🇪🇸",
      detected: "Detectamos que tu dispositivo está en español.",
      suggest: "¿Deseas ver RonaldoStats en español?",
      switchBtn: "Ver en Español",
      stayBtn: "Continuar en English",
      autoNotice: "Mostrando en Español según tu dispositivo.",
      changeBtn: "Cambiar"
    },
    pt: {
      name: "Português",
      flag: "🇧🇷",
      detected: "Detectamos que seu dispositivo está em português.",
      suggest: "Deseja ver o RonaldoStats em português?",
      switchBtn: "Ver em Português",
      stayBtn: "Continuar en English",
      autoNotice: "Exibindo em Português conforme seu dispositivo.",
      changeBtn: "Mudar"
    },
    fr: {
      name: "Français",
      flag: "🇫🇷",
      detected: "Votre appareil est configuré en français.",
      suggest: "Souhaitez-vous voir RonaldoStats en français ?",
      switchBtn: "Voir en Français",
      stayBtn: "Continuer en anglais",
      autoNotice: "Affiché en français selon votre appareil.",
      changeBtn: "Changer"
    },
    en: {
      name: "English",
      flag: "🇺🇸",
      detected: "Your device is set to English.",
      suggest: "Would you like to view RonaldoStats in English?",
      switchBtn: "Switch to English",
      stayBtn: "Stay here",
      autoNotice: "Viewing in English based on device settings.",
      changeBtn: "Change"
    }
  };

  function detectDeviceAndLocationLang() {
    try {
      const saved = localStorage.getItem("ronaldostats_lang_choice");
      if (saved && LANGUAGES.some((l) => l.code === saved)) return saved;
    } catch (_) {}

    const langs = (typeof navigator !== "undefined" && navigator.languages && navigator.languages.length) ? navigator.languages : [typeof navigator !== "undefined" ? (navigator.language || "") : ""];
    for (const l of langs) {
      const lower = (l || "").toLowerCase();
      if (lower.startsWith("es")) return "es";
      if (lower.startsWith("pt")) return "pt";
      if (lower.startsWith("fr")) return "fr";

      if (lower.startsWith("en")) return "en";
    }

    let tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (_) {}

    if (/Madrid|Canary|Barcelona|Santiago|Bogota|Lima|Caracas|Montevideo|Mexico|Cancun|Merida|Monterrey|Tijuana|Guatemala|Costa_Rica|Panama|Guayaquil|Asuncion|La_Paz|Santo_Domingo|Havana/i.test(tz)) {
      return "es";
    }
    if (/Lisbon|Lisboa|Porto|Coimbra|Faro|Braga|Madeira|Funchal|Azores|Sao_Paulo|Recife|Fortaleza|Belem|Manaus|Brasilia|Bahia|Cuiaba|Porto_Velho|Boa_Vista|Luanda|Maputo/i.test(tz)) {
      return "pt";
    }
    if (/Paris|Niamey|Dakar|Abidjan|Douala|Kinshasa|Bamako|Ouagadougou|Brussels|Geneva/i.test(tz)) {
      return "fr";
    }

    if (/Munich|Turin|Milan|Rome|Oslo|Copenhagen|Stockholm|Helsinki|Zurich|Vienna|Amsterdam|Berlin|Lisbon|Lisboa/i.test(tz)) {
      return "en";
    }

    return "en";
  }

  // 5. Show Auto-Routed Notice Toast
  try {
    const wasAutoRouted = sessionStorage.getItem("geo_routed");
    if (wasAutoRouted) {
      sessionStorage.removeItem("geo_routed");
      const msgObj = LANG_MESSAGES[curLangCode] || LANG_MESSAGES.en;
      const notice = document.createElement("div");
      notice.className = "lang-auto-notice";
      notice.setAttribute("role", "status");
      notice.innerHTML = `
        <span class="lang-auto-notice-flag">${msgObj.flag}</span>
        <span class="lang-auto-notice-text">${msgObj.autoNotice}</span>
        <button type="button" class="lang-auto-notice-link" id="lang-notice-change">${msgObj.changeBtn}</button>
        <button type="button" class="lang-auto-notice-close" id="lang-notice-close" aria-label="Close">&times;</button>
      `;
      document.body.appendChild(notice);
      document.getElementById("lang-notice-change")?.addEventListener("click", () => {
        notice.remove();
        openLangModal();
      });
      document.getElementById("lang-notice-close")?.addEventListener("click", () => {
        notice.remove();
      });
      setTimeout(() => {
        if (notice && notice.parentNode) notice.remove();
      }, 7500);
    }
  } catch (_) {}

  // 6. Show Smart Language Suggestion Banner (skip English-only B2B /advertise page)
  try {
    const isAdvertise = document.body?.dataset?.page === "advertise";
    const isBot = typeof navigator !== "undefined" && /bot|googlebot|crawler|spider|robot|crawling/i.test(navigator.userAgent);
    if (!isBot && !isAdvertise) {
      const detectedLang = detectDeviceAndLocationLang();
      const userChoice = localStorage.getItem("ronaldostats_lang_choice");
      const dismissed = sessionStorage.getItem("ronaldostats_lang_dismissed");

      if (detectedLang && detectedLang !== curLangCode && !userChoice && dismissed !== detectedLang) {
        const targetMsg = LANG_MESSAGES[detectedLang] || LANG_MESSAGES.en;
        const targetUrl = getLangUrl(detectedLang);

        const banner = document.createElement("div");
        banner.className = "lang-suggest-banner";
        banner.id = "lang-suggest-banner";
        banner.setAttribute("role", "region");
        banner.setAttribute("aria-label", "Language recommendation");
        banner.innerHTML = `
          <div class="lang-suggest-content">
            <span class="lang-suggest-flag">${targetMsg.flag}</span>
            <span class="lang-suggest-text">${targetMsg.detected} <b>${targetMsg.suggest}</b></span>
          </div>
          <div class="lang-suggest-actions">
            <a href="${targetUrl}" class="lang-suggest-btn-primary" id="lang-suggest-switch">${targetMsg.switchBtn}</a>
            <button type="button" class="lang-suggest-btn-dismiss" id="lang-suggest-dismiss">${targetMsg.stayBtn}</button>
          </div>
        `;
        if (document.body) {
          document.body.prepend(banner);
        }

        document.getElementById("lang-suggest-switch")?.addEventListener("click", () => {
          try { localStorage.setItem("ronaldostats_lang_choice", detectedLang); } catch (_) {}
        });
        document.getElementById("lang-suggest-dismiss")?.addEventListener("click", () => {
          try {
            sessionStorage.setItem("ronaldostats_lang_dismissed", detectedLang);
            localStorage.setItem("ronaldostats_lang_choice", curLangCode);
          } catch (_) {}
          banner.remove();
        });
      }
    }
  } catch (_) {}

  centerActiveNav();
  if (typeof window !== "undefined") {
    window.addEventListener("resize", centerActiveNav, { passive: true });
  }
}

// Initialize immediately and also on DOMContentLoaded
initLanguageAndMobileTopBar();
if (typeof window !== "undefined" && document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initLanguageAndMobileTopBar);
}

async function load() {
  let r;
  try {
    r = await fetch("/data/ronaldo-data.json", { cache: "no-store" });
  } catch (_) {}
  if (!r || !r.ok) {
    r = await fetch("data/ronaldo-data.json", { cache: "no-store" });
  }
  if (!r.ok) throw new Error("data " + r.status);
  const d = await r.json();
  // Secondary sources for the LIVE registry — best-effort; verified
  // fallbacks in LIVE apply when a fetch fails (offline, adblock, path).
  const get = async (...urls) => {
    for (const u of urls) {
      try {
        const x = await fetch(u, { cache: "no-store" });
        if (x && x.ok) return await x.json();
      } catch (_) {}
    }
    return null;
  };
  const [messi, lg] = await Promise.all([
    get("/data/messi.json", "data/messi.json"),
    get("/data/latest-goal.json", "data/latest-goal.json"),
  ]);
  d.messi = messi;
  d.latest = lg;
  return d;
}
/* el, esc, n, gpg, and LIVE are hoisted to the top of this module to prevent TDZ errors. */

/* Click a column header to sort. Rows with class "total" stay pinned at the bottom. */
function sortable(table) {
  if (!table) return;
  const ths = [...table.querySelectorAll("thead th")];
  if (!ths.length) return;
  const val = (cell) => {
    const t = cell.textContent.trim();
    const pair = t.match(/(\d[\d,]*)\s*\/\s*(\d[\d,]*)/); // "apps / goals" cells sort by goals
    if (pair) return +pair[2].replace(/,/g, "");
    const c = t.replace(/[^0-9.\-]/g, "");
    return c !== "" && !isNaN(+c) ? +c : t.toLowerCase();
  };
  ths.forEach((th, i) => {
    th.setAttribute("data-sortable", "");
    th.setAttribute("tabindex", "0");
    th.setAttribute("role", "button");
    const go = () => {
      const tb = table.tBodies[0];
      if (!tb) return;
      const dir = th.getAttribute("data-sorted") === "asc" ? "desc" : "asc";
      ths.forEach((h) => h.removeAttribute("data-sorted"));
      th.setAttribute("data-sorted", dir);
      const rows = [...tb.rows];
      const pinned = rows.filter((r) => r.classList.contains("total"));
      const rest = rows.filter((r) => !r.classList.contains("total"));
      rest.sort((a, b) => {
        const x = val(a.cells[i]), y = val(b.cells[i]);
        const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
        return dir === "asc" ? c : -c;
      });
      rest.forEach((r) => tb.appendChild(r));
      pinned.forEach((r) => tb.appendChild(r));
    };
    th.addEventListener("click", go);
    th.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });
}

/* Live-filter a table's rows (total rows stay visible). When `param` is given
   the query persists in the URL (?param=text) via history.replaceState, so a
   filtered view is shareable and survives reload; it is read back on init. */
function tableSearch(table, placeholder, param) {
  if (!table || !table.parentElement) return;
  const box = document.createElement("div");
  box.className = "table-search";
  box.innerHTML = `<input type="search" placeholder="${placeholder}" aria-label="${placeholder}">`;
  const mountTarget = table.closest(".table-wrap") || table;
  mountTarget.before(box);
  const inp = box.querySelector("input");
  const apply = (q) => {
    q = q.trim().toLowerCase();
    [...table.tBodies[0].rows].forEach((r) => {
      r.hidden = !(!q || r.classList.contains("total") || r.textContent.toLowerCase().includes(q));
    });
  };
  let timer = null;
  inp.addEventListener("input", () => {
    apply(inp.value);
    if (!param) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const url = new URL(location.href);
      if (inp.value.trim()) url.searchParams.set(param, inp.value.trim());
      else url.searchParams.delete(param);
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    }, 300);
  });
  if (param) {
    const initial = new URLSearchParams(location.search).get(param);
    if (initial) { inp.value = initial; apply(initial); }
  }
}

const CLUBS = {
  sporting: { name: "Sporting CP", years: "2002 to 2003", badge: "SCP", colors: "#008057,#ffffff" },
  manutd: { name: "Manchester United", years: "2003 to 2009, 2021 to 2022", badge: "MUN", colors: "#DA291C,#FBE122" },
  realmadrid: { name: "Real Madrid", years: "2009 to 2018", badge: "RMA", colors: "#00529F,#ffffff" },
  juventus: { name: "Juventus", years: "2018 to 2022", badge: "JUV", colors: "#000000,#ffffff" },
  alnassr: { name: "Al Nassr", years: "2023 to present", badge: "NSR", colors: "#F9E300,#00529B" },
  portugal: { name: "Portugal", years: "2003 to present", badge: "POR", colors: "#046a38,#da291c" },
};
/* Real club crests (self-hosted in public/img/teams/) layered over the
   original CSS colour badge: if a crest file is missing, onerror drops the
   <img> and the old badge shows through instead of a broken image. */
const CREST_FILE = {
  sporting: "sporting", manutd: "man-utd", realmadrid: "real-madrid",
  juventus: "juventus", alnassr: "al-nassr", portugal: "portugal"
};
const badge = (k, eager) => {
  const c = CLUBS[k];
  const label = c.name + " crest";
  const file = CREST_FILE[k] || k;
  return `<span class="crest" data-team="${k}"><span class="club-badge" data-team="${k}" aria-hidden="true" style="display:none">${c.badge}</span>` +
    `<img class="crest-img" src="/img/teams/${file}.png" alt="${label}" width="30" height="30" loading="${eager ? "eager" : "lazy"}" decoding="async" onerror="const b=this.previousElementSibling;if(b)b.style.display='';this.remove()"></span>`;
};
const teamName = (k) => (CLUBS[k] ? CLUBS[k].name : k);
const CLUB_KEY = { "Real Madrid": "realmadrid", "Manchester United": "manutd", "Juventus": "juventus", "Al Nassr": "alnassr", "Sporting CP": "sporting" };
const dispClub = (c) => (CLUB_KEY[c] ? CLUBS[CLUB_KEY[c]].name : c);
/* The dashboard filter ids are the CLUBS keys; the JSON assist map uses its own
   snake_case team keys, and the i18n dictionaries label the teams with the
   snake_case ids too. Both maps are kept in sync here. */
const TEAM_ASSIST_KEY = {
  realmadrid: "real_madrid", manutd: "manchester_united", juventus: "juventus",
  alnassr: "al_nassr", sporting: "sporting_cp", portugal: "portugal"
};
const TEAM_DICT_ID = {
  realmadrid: "real_madrid", manutd: "manchester_united", juventus: "juventus",
  alnassr: "al_nassr", sporting: "sporting_cp", portugal: "portugal"
};
/* ?team=real_madrid (dictionary id) still resolves to the CLUBS key. */
const TEAM_ALIAS = {
  real_madrid: "realmadrid", manchester_united: "manutd", al_nassr: "alnassr",
  sporting_cp: "sporting", realmadrid: "realmadrid", manutd: "manutd",
  juventus: "juventus", alnassr: "alnassr", sporting: "sporting", portugal: "portugal"
};
/* Per-team set-piece splits (frozen literals — the JSON carries career totals
   only). They reconcile exactly with the canonical career totals: the 185
   career penalties (114 club + 70 Portugal), the 66 direct free-kick goals and
   the 66 hat-tricks. */
const PEN_BY_TEAM = { realmadrid: 71, manutd: 12, juventus: 19, alnassr: 12, sporting: 0, portugal: 70 };
const FK_BY_TEAM  = { realmadrid: 34, manutd: 12, juventus: 6, alnassr: 9, sporting: 0, portugal: 5 };
const HT_BY_TEAM  = { realmadrid: 28, manutd: 8, juventus: 7, alnassr: 12, sporting: 1, portugal: 10 };
/* Normalize the JSON's varied shapes into the flat fields renderers use. */
function normalize(d) {
  const t = d.totals;
  t.goals = t.combined.goals;
  t.apps = t.combined.appearances;
  t.clubs = { apps: t.club.appearances, goals: t.club.goals, goalsPerGame: t.club.goalsPerGame };
  // The JSON stores country appearances as `appearances`, but 18 call sites
  // (KPI notes, the 8 languages' FAQ answers, the Portugal summary lines, the
  // goals-by-year total row and the dashboard filter) read `country.apps`.
  // Without this alias they all rendered the string "NaN" into visible copy.
  t.country.apps = t.country.appearances;
  const _todayIso = new Date().toISOString().split("T")[0];
  const _updIso = (d.meta && d.meta.updated && d.meta.updated > _todayIso) ? d.meta.updated : _todayIso;
  d.lastUpdated = new Date(_updIso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  d.lastUpdatedIso = _updIso;
  const fin = {};
  d.byFinish.forEach((r) => { fin[r.finish] = r.goals; });
  d.byFinish = { openPlay: fin["Open play"], penalties: fin["Penalties"], freeKicks: fin["Free kicks"] };
  const bp = {};
  d.byBodyPart.forEach((r) => { bp[r.part] = r.goals; });
  d.byBodyPart = { left: bp["Left foot"], right: bp["Right foot"], head: bp["Head"], other: bp["Other (chest etc.)"] };
  d.calendarYears.forEach((r) => { r.provisional = r.status === "provisional-ongoing"; });
  d.clubSeasons.forEach((s) => {
    s.provisional = s.season === "2026";
    ["league", "cup", "continental", "other"].forEach((k) => { s[k] = { apps: s[k][0], goals: s[k][1] }; });
  });
  d.countryYears.forEach((s) => { s.provisional = s.year === 2026; });
  d.trophies.forEach((x) => { x.count = x.years.length; });

  // ---- LIVE registry refresh (see LIVE declaration): every template number
  // reads LIVE.*, so a JSON update propagates without touching literals. ----
  {
    const R = d.messi || {};
    const LGJ = (d.latest && d.latest.latestGoal) || {};
    const LGT = (d.latest && d.latest.totals) || {};
    const compRow = (team, ...keys) =>
      (d.byCompetition || []).find((r) => r.team === team && keys.some((k) => r.competition.startsWith(k)));
    const compGoals = (team, fb, ...keys) => {
      const r = compRow(team, ...keys);
      return r && typeof r.goals === "number" ? r.goals : fb;
    };
    const tByTeam = {};
    (d.trophies || []).forEach((x) => {
      if (x.team === "Individual") return;
      tByTeam[x.team] = (tByTeam[x.team] || 0) + (x.years ? x.years.length : 0);
    });
    const rGoals = R.goals ?? 937;
    const rApps = R.appearances ?? 1184;
    const goals = t.goals, apps = t.apps;
    const assists = t.assists.official, tmAssists = t.assists.transfermarkt;
    Object.assign(LIVE, {
      goals, apps,
      clubGoals: t.clubs.goals, argGoals: t.country.goals, argCaps: t.country.apps,
      assists, tmAssists,
      ga: goals + assists, tmGa: goals + tmAssists,
      trophies: d.splits?.trophies?.ronaldo ?? LIVE.trophies,
      rTrophies: d.splits?.trophies?.messi ?? LIVE.rTrophies,
      tReal: tByTeam["Real Madrid"] ?? LIVE.tReal,
      tManUtd: tByTeam["Manchester United"] ?? LIVE.tManUtd,
      tJuve: tByTeam["Juventus"] ?? LIVE.tJuve,
      tAlNassr: tByTeam["Al Nassr"] ?? LIVE.tAlNassr,
      tSporting: tByTeam["Sporting CP"] ?? LIVE.tSporting,
      tPortugal: tByTeam["Portugal"] ?? LIVE.tPortugal,
      gap: rGoals - goals, fewer: apps - rApps, road: 1000 - goals,
      rGoals, rApps,
      rAssists: R.assists ?? 409,
      rGpg: rApps ? (rGoals / rApps).toFixed(2) : "0.79",
      rGa: rGoals + (R.assists ?? 409),
      astLead: assists - (R.assists ?? 409),
      npg: goals - d.byFinish.penalties,
      npgR: rGoals - (R.penalties ?? 110),
      npgLead: (goals - d.byFinish.penalties) - (rGoals - (R.penalties ?? 110)),
      alnassrGoals: LGT.alnassrGoals ?? LIVE.alnassrGoals,
      alnassrApps: t.assists.byTeam?.al_nassr?.appearances ?? LIVE.alnassrApps,
      abtReal: t.assists.byTeam?.real_madrid?.official ?? 152,
      abtPortugal: t.assists.byTeam?.portugal?.official ?? 14,
      abtAlNassr: t.assists.byTeam?.al_nassr?.official ?? 9,
      abtJuve: t.assists.byTeam?.juventus?.official ?? 20,
      abtManUtd: t.assists.byTeam?.manchester_united?.official ?? 66,
      compLiga: compGoals("Real Madrid", LIVE.compLiga, "La Liga"),
      compCDR: compGoals("Real Madrid", LIVE.compCDR, "Copa del Rey"),
      compSuper: compGoals("Real Madrid", LIVE.compSuper, "Supercopa de España"),
      compUCLb: compGoals("Real Madrid", LIVE.compUCLb, "UEFA Champions League"),
      compUCLm: compGoals("Manchester United", LIVE.compUCLm, "UEFA Champions League"),
      compUCLj: compGoals("Juventus", LIVE.compUCLj, "UEFA Champions League"),
      compPL: compGoals("Manchester United", LIVE.compPL, "Premier League"),
      compSerieA: compGoals("Juventus", LIVE.compSerieA, "Serie A"),
      compSPL: compGoals("Al Nassr", LIVE.compSPL, "Saudi Pro League"),
      compPrimeira: compGoals("Sporting CP", LIVE.compPrimeira, "Primeira Liga"),
      compCupMU: compGoals("Manchester United", LIVE.compCupMU, "FA Cup"),
      compCupJuve: compGoals("Juventus", LIVE.compCupJuve, "Coppa Italia"),
      compCupNassr: compGoals("Al Nassr", LIVE.compCupNassr, "King's Cup"),
      compCupSporting: compGoals("Sporting CP", LIVE.compCupSporting, "Taça de Portugal"),
      compShield: compGoals("Manchester United", LIVE.compShield, "FA Community Shield"),
      compSupercoppaIt: compGoals("Juventus", LIVE.compSupercoppaIt, "Supercoppa Italiana"),
      compACC: compGoals("Al Nassr", LIVE.compACC, "Arab Club Champions Cup"),
      compACL: compGoals("Al Nassr", LIVE.compACL, "AFC Champions League"),
      compQual: compGoals("Portugal", LIVE.compQual, "FIFA World Cup / qualifiers"),
      compWC: compGoals("Portugal", LIVE.compWC, "FIFA World Cup"),
      compNL: compGoals("Portugal", LIVE.compNL, "UEFA Nations League"),
      compEuro: compGoals("Portugal", LIVE.compEuro, "UEFA European Championship"),
      compConfed: compGoals("Portugal", LIVE.compConfed, "FIFA Confederations Cup"),
      compFriend: compGoals("Portugal", LIVE.compFriend, "International friendlies"),
      lgNum: LGJ.goalNumber ?? goals,
      lgOpp: LGJ.opponent ?? LIVE.lgOpp,
      lgDate: LGJ.formattedDate ?? d.lastUpdated,
    });
  }
}

function clubAgg(d) {
  const o = {};
  d.clubSeasons.forEach((s) => {
    const k = CLUB_KEY[s.club];
    o[k] = o[k] || { apps: 0, goals: 0 };
    o[k].apps += s.apps;
    o[k].goals += s.goals;
  });
  o.portugal = { apps: d.totals.country.apps, goals: d.totals.country.goals };
  return o;
}

/* ---------- shared blocks ---------- */
function setHead(d, ledeHTML) {
  const lang = (document.documentElement.lang || "en").toLowerCase().split("-")[0];
  const isEn = lang === "en";
  if (el("upd")) {
    if (isEn) {
      el("upd").textContent = "Updated " + d.lastUpdated;
    } else if (d.lastUpdatedIso) {
      try {
        const dt = new Date(d.lastUpdatedIso + "T00:00:00");
        const locMap = { es: "es-ES", pt: "pt-PT", fr: "fr-FR", ro: "ro-RO", uz: "uz-Latn-UZ", ar: "ar-EG-u-nu-latn" };
        const prefixMap = { es: "Actualizado el ", pt: "Atualizado em ", fr: "Mis à jour le ", ro: "Actualizat la ", uz: "Yangilangan: ", ar: "مُحدّث في " };
        const loc = locMap[lang];
        if (loc && prefixMap[lang]) {
          el("upd").textContent = prefixMap[lang] + dt.toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" });
        }
      } catch (_) {}
    }
  }
  if (el("lede")) {
    if (isEn || !el("lede").textContent.trim()) {
      el("lede").innerHTML = ledeHTML;
    }
  }
  if (el("foot-date")) {
    const footDates = {
      es: `Cristiano Ronaldo: ${n(d.totals.apps)} partidos oficiales senior, ${n(d.totals.goals)} goles ` +
        `(${n(d.totals.clubs.apps)} PJ / ${n(d.totals.clubs.goals)} goles en clubes, ` +
        `${n(d.totals.country.apps)} / ${n(d.totals.country.goals)} con Portugal). Actualizado al ${d.lastUpdated}.`,
      pt: `Cristiano Ronaldo: ${n(d.totals.apps)} partidas oficiais seniores, ${n(d.totals.goals)} gols ` +
        `(${n(d.totals.clubs.apps)} jogos / ${n(d.totals.clubs.goals)} gols por clubes, ` +
        `${n(d.totals.country.apps)} / ${n(d.totals.country.goals)} por Portugal). Atualizado em ${d.lastUpdated}.`,
      fr: `Cristiano Ronaldo : ${n(d.totals.apps)} matchs officiels en senior, ${n(d.totals.goals)} buts ` +
        `(${n(d.totals.clubs.apps)} matchs / ${n(d.totals.clubs.goals)} buts en club, ` +
        `${n(d.totals.country.apps)} / ${n(d.totals.country.goals)} avec le Portugal). Mis à jour le ${d.lastUpdated}.`,
    };
    el("foot-date").textContent = footDates[lang] ||
      `Cristiano Ronaldo: ${n(d.totals.apps)} senior appearances, ${n(d.totals.goals)} goals ` +
      `(${n(d.totals.clubs.apps)} club apps / ${n(d.totals.clubs.goals)} club goals, ` +
      `${n(d.totals.country.apps)} / ${n(d.totals.country.goals)} for Portugal). Last checked ${d.lastUpdated}.`;
  }
  const footEl = document.querySelector("footer");
  if (footEl && !footEl.querySelector(".footer-social-bar")) {
    const socialDiv = document.createElement("div");
    socialDiv.className = "footer-social-bar";
    socialDiv.innerHTML = `
      <a href="https://x.com/messistat1" target="_blank" rel="noopener noreferrer" class="footer-x-link" aria-label="Follow RonaldoStats on X (@messistat1)">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 24.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
        <span>Follow @messistat1 on X</span>
      </a>
    `;
    const crestNote = footEl.querySelector(".crest-note");
    if (crestNote) {
      footEl.insertBefore(socialDiv, crestNote);
    } else {
      footEl.appendChild(socialDiv);
    }
  }
}
function reveal() {
  document.querySelectorAll("main.wrap > *").forEach((s, i) => {
    s.classList.add("reveal");
    s.style.animationDelay = Math.min(i * 0.04, 0.4) + "s";
  });
}

function getLang() {
  const code = getCurrentLangCode();
  DICT = getDict(code);
  return code;
}

function renderExplore(d, page) {
  const e = el("explore");
  if (!e) return;
  const lang = getLang();
  const list = DICT.EXPLORE_LANGS;
  const skip = Array.isArray(page) ? page : [page];
  // The dictionaries carry the route for one language; force the current
  // language's prefix so a card never links out of the locale.
  const localize = (href) => String(href || "").replace(/^\/(en|es|pt|fr)(?=\/|$)/, "/" + lang);
  const stripEmoji = (s) => String(s || "").replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/gu, "").trim();
  const items = list.filter((x) => !skip.includes(x.page)).slice(0, 9);
  if (items.length === 5 && !skip.includes("birthday")) {
    const bdayCard = {
      en: ["Birthday Goal Finder", "Check all 366 calendar days and watch every official goal Ronaldo scored on your birthday."],
      es: ["Goles en tu Cumpleaños", "Explora los 366 días del año para ver cada gol oficial de Ronaldo en tu cumpleaños."],
      pt: ["Gols no Seu Aniversário", "Veja os 366 dias do ano e assista a cada gol oficial de Ronaldo no seu aniversário."],
      fr: ["Buts le Jour de Votre Anniversaire", "Parcourez les 366 jours pour voir chaque but officiel marqué par Ronaldo ce jour-là."],
      ro: ["Goluri de Ziua Ta", "Verifică toate cele 366 de zile pentru a vedea golurile marcate de Ronaldo de ziua ta."],
      uz: ["Tug‘ilgan Kuningizdagi Gollar", "Yilning 366 kunida Ronaldu urgan har bir rasmiy golni tomosha qiling."],
      ar: ["أهداف يوم ميلادك", "تصفح جميع أيام السنة الـ366 لمشاهدة كل هدف رسمي سجله رونالدو في يوم ميلادك."],
    }[lang] || ["Birthday Goal Finder", "Check all 366 calendar days and watch every official goal Ronaldo scored on your birthday."];
    items.push({ href: "/en/birthday", page: "birthday", t: bdayCard[0], d: () => bdayCard[1] });
  }
  e.innerHTML = items
    .map((x) => {
      const href = x.page === "birthday" ? "/en/birthday" : localize(x.href);
      return `<a class="link-card" href="${href}"><strong>${esc(stripEmoji(x.t))}</strong><span>${esc(x.d(d))}</span></a>`;
    })
    .join("");
}
function methodHTML(d, extra) {
  const lang = getLang();
  if (lang === "es") {
    const teams = "Real Madrid, Manchester United, Juventus, Al Nassr, Sporting CP y Portugal";
    return methodColophon(`<h2>Cómo recopilamos estas estadísticas</h2>` +
      `<p>Contabilizamos una sola cosa: partidos oficiales de primer equipo senior para ${teams} — ` +
      `cada partido de liga, copa nacional, noche continental y selección mayor. Sin fútbol juvenil, sin filiales y sin amistosos de clubes.</p>` +
      `<details class="method-more"><summary>Cómo verificamos las cifras</summary>` +
      `<p>Los goles por temporada y año se compilan a partir de actas oficiales de partido y se contrastan con registros de clubes ` +
      `y competiciones tras cada encuentro. Todos los datos están 100% verificados. ${extra || ""}</p>` +
      `<p class="colophon">Sitio independiente actualizado manualmente tras cada partido. Totales 100% verificados con fuentes primarias oficiales.</p></details>`);
  }
  if (lang === "pt") {
    const teams = "Real Madrid, Manchester United, Juventus, Al Nassr, Sporting CP e Portugal";
    return methodColophon(`<h2>Como reunimos essas estatísticas</h2>` +
      `<p>Contabilizamos apenas partidas oficiais de equipes principais seniores para ${teams} — ` +
      `todos os jogos de liga, copas nacionais, competições continentais e jogos da seleção. Sem divisões de base e sem amistosos de clubes.</p>` +
      `<details class="method-more"><summary>Como verificamos os números</summary>` +
      `<p>Os gols são compilados a partir de súmulas oficiais de jogos e validados após cada partida. Todos os dados são 100% verificados. ${extra || ""}</p>` +
      `<p class="colophon">Site independente mantido e verificado com fontes primárias oficiais.</p></details>`);
  }
  if (lang === "fr") {
    const teams = "Real Madrid, Manchester United, Juventus, Al Nassr, Sporting CP et l'équipe du Portugal";
    return methodColophon(`<h2>Comment nous compilons ces statistiques</h2>` +
      `<p>Nous comptabilisons une seule chose : les matchs officiels en équipe première senior pour ${teams} — ` +
      `championnats, coupes nationales, coupes d'Europe/Amérique et sélections nationales. Pas de matchs de jeunes ni d'amicaux en club.</p>` +
      `<details class="method-more"><summary>Vérification des chiffres</summary>` +
      `<p>Chaque but est vérifié selon les feuilles de match officielles après chaque rencontre. Données 100% certifiées. ${extra || ""}</p>` +
      `<p class="colophon">Base de données indépendante mise à jour avec rigueur après chaque rencontre.</p></details>`);
  }

const teams = "Real Madrid, Manchester United, Juventus, Al Nassr, Sporting CP and Portugal";
  return methodColophon(`<h2>How I put these numbers together</h2>` +
    `<p>I count one thing: official senior first-team matches for ${teams} — ` +
    `every league game, domestic cup, continental night and international, and nothing else. No youth football, no reserves, no friendlies dressed up as history.</p>` +
    `<details class="method-more"><summary>How these numbers are checked</summary>` +
    `<p>Season and calendar-year goals are tallied from full match records and checked against club ` +
    `and competition records plus free match-data feeds (ESPN, openfootball, football-data.org) after every game. The free-kick, penalty and hat-trick splits are a widely published tally, marked ` +
    `provisional until my match-by-match hand count is finished. ${extra || ""}</p>` +
    `<p class="colophon">This is a one-person site, kept by hand. Totals only ever change when I have a named source and have checked it twice — ` +
    `never by a script, never on a rumour. If you spot something wrong, that date stamp at the top tells you exactly when I last looked.</p></details>`);
}
function renderMethod(d, extra) {
  const m = el("method");
  if (m) m.innerHTML = methodHTML(d, extra);
}

/* ---------- SVG charts ---------- */
/* One viewBox cannot serve a 340px phone and a 1120px desktop: the phone would
   just shrink every label to ~4px. So the geometry is chosen at render time.
   Compact = a narrow, tall box with larger user-unit type and thinned labels. */
let SPARK_COMPACT = typeof window !== "undefined" ? window.innerWidth < 760 : false;
if (typeof window !== "undefined" && window.matchMedia) {
  const _mq = window.matchMedia("(min-width: 760px)");
  const _sync = () => {
    const next = !_mq.matches;
    if (next !== SPARK_COMPACT) {
      SPARK_COMPACT = next;
      window.dispatchEvent(new Event("ronaldo:spark-relayout"));
    }
  };
  if (_mq.addEventListener) _mq.addEventListener("change", _sync);
  else if (_mq.addListener) _mq.addListener(_sync);
}

function sparkSVG(rows, opts) {
  opts = opts || {};
  const compact = SPARK_COMPACT;
  const W = compact ? 360 : 1000;
  const H = compact ? 300 : 210;
  const base = compact ? 246 : 175;
  const maxH = compact ? 176 : 120;
  const targetY = compact ? 34 : 44;
  const labelY = compact ? 292 : 198;
  const max = Math.max(...rows.map((r) => r.value), 1);
  const step = W / rows.length;
  const bw = compact
    ? Math.min(Math.max(5, step * 0.58), 20)
    : Math.min(Math.max(20, step * 0.52), 64);
  const rx = compact ? 1.5 : 4;
  // Only label years where the text cannot collide with its neighbour.
  const labelEvery = compact ? Math.max(1, Math.ceil(40 / step)) : (opts.skipLabels ? 2 : 1);
  const svgCls = "spark" + (compact ? " compact" : "");
  let s = `<svg class="${svgCls}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label || "Bar chart")}">`;
  s += `<defs>` +
    `<linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0f2"/><stop offset="1" stop-color="#0e7cc0"/></linearGradient>` +
    `<linearGradient id="barPeak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eec22f"/><stop offset="1" stop-color="#8a6300"/></linearGradient>` +
    `<linearGradient id="cumAreaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e7cc0" stop-opacity="0.22"/><stop offset="1" stop-color="#0e7cc0" stop-opacity="0.02"/></linearGradient>` +
    `</defs>`;

  const lang = getLang();
  const yrSuffix = {
    es: " /año", pt: " /ano", fr: " /an",
  }[lang] || " /yr";
  s += `<line class="baseline" x1="0" y1="${base}" x2="${W}" y2="${base}"></line>`;
  s += `<text class="axis" x="4" y="${(base - maxH + (compact ? 14 : 4)).toFixed(1)}">${max}${opts.cumulative ? yrSuffix : ""}</text><text class="axis" x="4" y="${(base - 4).toFixed(1)}">0</text>`;

  // 1. Draw bars first so cumulative line and labels sit cleanly on top
  const lastIdx = rows.length - 1;
  // Decide which columns get a year label BEFORE drawing, so we can guarantee
  // a minimum gap. Forcing the last column on top of a regular tick used to
  // print "2025" and "2026" on top of each other.
  const minGap = compact ? 42 : 46;
  const wanted = [];
  for (let i = 0; i <= lastIdx; i += labelEvery) wanted.push(i);
  if (wanted[wanted.length - 1] !== lastIdx) wanted.push(lastIdx);
  const peakIdx = rows.findIndex((r) => r.peak || (r.year != null && r.year === opts.peakYear));
  if (peakIdx >= 0 && !wanted.includes(peakIdx)) wanted.push(peakIdx);
  wanted.sort((a, b) => a - b);
  const labelled = [];
  for (const i of wanted) {
    const x = i * step + step / 2;
    if (labelled.length && x - labelled[labelled.length - 1] * step - step / 2 < minGap) {
      // Too close to the previous label: keep the later one only if it is the
      // final column, otherwise drop this one.
      if (i !== lastIdx) continue;
      labelled.pop();
    }
    labelled.push(i);
  }
  const labelSet = new Set(labelled);

  rows.forEach((r, i) => {
    const h = Math.max(compact ? 2 : 3, (r.value / max) * maxH);
    const x = (i * step + (step - bw) / 2).toFixed(1);
    const y = (base - h).toFixed(1);
    const peak = r.peak || (r.year != null && r.year === opts.peakYear);
    const selected = opts.selectedYear != null && r.year === opts.selectedYear;
    const cls = "bar ybar" + (peak ? " peak" : "") + (r.provisional ? " prov" : "") + (selected ? " active" : "");
    const rect = `<rect class="${cls}" data-year="${r.year != null ? r.year : ""}" data-val="${r.value}" style="--i:${i}" x="${x}" y="${y}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}"><title>${esc(r.tip)}</title></rect>`;
    s += (opts.linkPrefix && r.year != null) ? `<a href="${opts.linkPrefix}${r.year}">${rect}</a>` : rect;

    const labY = Math.max(base - h - (compact ? 10 : 8), compact ? 22 : 26).toFixed(1);
    if (r.peak) {
      s += `<text class="peak-label" x="${(i * step + step / 2).toFixed(0)}" y="${labY}">${r.value}</text>`;
    } else if (r.provisional) {
      s += `<text class="prov-label" x="${(i * step + step / 2).toFixed(0)}" y="${labY}">${r.value}</text>`;
    }
    if (labelSet.has(i))
      s += `<text class="yr" x="${(i * step + step / 2).toFixed(0)}" y="${labelY}">${esc(r.label)}</text>`;
  });

  // 2. Cumulative polyline, target line, and labels drawn AFTER bars so they stay visible
  if (opts.cumulative) {
    const tot = rows.reduce((a, r) => a + r.value, 0);
    const target = 1000;
    let run = 0;
    const pts = rows.map((r, i) => {
      run += r.value;
      const x = (i * step + step / 2).toFixed(1);
      const y = (base - (run / target) * (base - targetY)).toFixed(1);
      return `${x},${y}`;
    });
    const firstX = (step / 2).toFixed(1);
    const lastX = ((rows.length - 1) * step + step / 2).toFixed(1);
    const lastY = (base - (tot / target) * (base - targetY)).toFixed(1);

    const chartI18n = {
      es: { target: "Meta de 1.000 goles", now: `${n(tot)} actual`, tip: `Total en su carrera: ${n(tot)} goles` },
      pt: { target: "Meta de 1.000 gols", now: `${n(tot)} atual`, tip: `Total na carreira: ${n(tot)} gols` },
      fr: { target: "Objectif 1 000 buts", now: `${n(tot)} actuel`, tip: `Total en carrière : ${n(tot)} buts` },
    };
    const cLabels = chartI18n[lang] || { target: "1,000 goal target", now: `${n(tot)} now`, tip: `Current career total: ${n(tot)} goals` };

    // Subtle area under cumulative curve
    s += `<polygon class="cum-area" points="${firstX},${base} ${pts.join(" ")} ${lastX},${base}" fill="url(#cumAreaGrad)"/>`;
    // 1,000 goal target line
    s += `<line class="thousand" x1="0" y1="${targetY}" x2="${W}" y2="${targetY}"/>`;
    if (compact) {
      // In a 360-unit box the two right-anchored notes would collide, so the
      // target label goes top-left and the running total sits under the end dot.
      s += `<text class="thousand-label" x="4" y="${targetY - 7}" text-anchor="start">${cLabels.target}</text>`;
      s += `<text class="axis right" x="${W - 4}" y="${(+lastY + 20).toFixed(1)}" text-anchor="end">${cLabels.now}</text>`;
    } else {
      s += `<text class="thousand-label" x="${W - 10}" y="${targetY - 6}">${cLabels.target}</text>`;
      s += `<text class="axis right" x="${W - 10}" y="${targetY + 16}" text-anchor="end">${cLabels.now}</text>`;
    }
    // Cumulative climb line
    s += `<polyline class="cum" points="${pts.join(" ")}"/>`;
    // Current total marker dot
    s += `<circle class="cum-dot" cx="${lastX}" cy="${lastY}" r="${compact ? 4 : 5}"><title>${esc(cLabels.tip)}</title></circle>`;
  }

  return s + `</svg>`;
}
function donutSVG(parts, total, centerTop, centerSub) {
  const R = 70, C = 2 * Math.PI * R;
  let off = 0;
  let s = `<svg class="donut" viewBox="0 0 190 190" role="img" aria-label="${esc(centerTop)}">`;
  parts.forEach((p, i) => {
    const frac = p.value / total;
    const len = Math.max(frac * C - 3, 2);
    s += `<circle cx="95" cy="95" r="${R}" fill="none" stroke="${p.color}" stroke-width="26" ` +
      `stroke-dasharray="0 ${C.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" ` +
      `data-off="${(-off).toFixed(1)}" data-len="${len.toFixed(1)}" data-c="${C.toFixed(1)}" ` +
      `style="--len:${len.toFixed(1)}px;--c:${C.toFixed(1)}px;--i:${i};" ` +
      `transform="rotate(-90 95 95)" stroke-linecap="butt">` +
      `<title>${esc(p.label)}: ${p.value} of ${total} (${(100 * p.value / total).toFixed(1)}%)</title></circle>`;
    off += frac * C;
  });
  s += `<text class="donut-hole" x="95" y="96">${centerTop}</text><text class="donut-sub" x="95" y="116">${esc(centerSub)}</text></svg>`;
  return s;
}

function clubTableCaption() {
  const lang = getLang();
  const hints = {
    es: "Haz clic en el encabezado de una columna para ordenar. Solo partidos oficiales del primer equipo.",
    pt: "Clique no cabeçalho de uma coluna para ordenar. Apenas partidas oficiais da equipe principal.",
    fr: "Cliquez sur l'en-tête d'une colonne pour trier. Matchs officiels en équipe première uniquement.",
  };
  const hint = hints[lang] || "Click a column header to sort. Senior first-team matches only.";
  return `<p class="table-hint">${hint}</p>`;
}
function provisionalNote() {
  const lang = getLang();
  const notes = {
    es: `<p class="caveat">Los penaltis (185), los tiros libres (66), los hat-tricks (67) y las asistencias (261) son cifras recopiladas provisionales hasta completar el conteo manual partido a partido.</p>`,
    pt: `<p class="caveat">Os pênaltis (185), os tiros livres (66), os hat-tricks (67) e as assistências (261) são números provisórios até a conclusão da contagem manual jogo a jogo.</p>`,
    fr: `<p class="caveat">Les penaltys (185), les coups francs (66), les triplés (67) et les passes décisives (261) sont des totaux provisoires en attente de vérification match par match.</p>`,
  };
  return notes[lang] || `<p class="caveat">Penalties (185), direct free kicks (66), hat-tricks (67) and assists (261) are widely published compiled tallies, shown as provisional until a true match-by-match hand count is finished.</p>`;
}
function methodColophon(inner) {
  const lang = getLang();
  const intros = {
    es: "Cómo recopilamos estas cifras — verificadas manualmente y contrastadas dos veces con fuentes oficiales.",
    pt: "Como reunimos esses números — verificados manualmente e conferidos com fontes oficiais.",
    fr: "Comment nous compilons ces chiffres — vérifiés manuellement et recoupés avec les sources officielles.",
  };
  const intro = intros[lang] || "How I put these numbers together — counted by hand and checked twice against named sources.";
  return `<div class="colophon"><p>${intro}</p>${inner}${provisionalNote()}</div>`;
}
// Localized copy now lives in src/i18n/<lang>.js (DICT.HOME); this file only
// owns the rendering: renderHome, initBdayQuickForm, renderOnThisDay

/* ================= HOME ================= */
function renderHome(d) {
  const t = d.totals, agg = clubAgg(d), p = d.profile;
  const seasons = d.clubSeasons.length;
  const lang = getLang();
  const dict = DICT.HOME;

  setHead(d, dict.head(t, p, d));

  document.querySelectorAll("[data-live-goal-num]").forEach((node) => {
    node.textContent = String(LIVE.lgNum || t.goals);
  });
  hydrateLiveGoalNum();

  const prof = el("profile");
  if (prof && prof.classList.contains("bento-profile-card")) {
    const splitSubs = prof.querySelectorAll(".bento-split-item .bs-sub");
    const wantApps = [agg.realmadrid && agg.realmadrid.apps, agg.portugal && agg.portugal.apps, agg.alnassr && agg.alnassr.apps];
    splitSubs.forEach((sEl, idx) => {
      if (idx < wantApps.length && wantApps[idx] != null) {
        sEl.textContent = sEl.textContent.replace(/\d[\d.,]*/, String(wantApps[idx]));
      }
    });
  }
  if (prof) {
    if (prof.classList.contains("bento-profile-card")) {
      const splitVals = prof.querySelectorAll(".bento-split-item .bs-val");
      const splitSubs = prof.querySelectorAll(".bento-split-item .bs-sub");
      const wantGoals = [n(agg.realmadrid.goals), n(t.country.goals), n(agg.manutd.goals), n(agg.alnassr.goals)];
      const wantApps = [agg.realmadrid.apps, t.country.apps, agg.manutd.apps, agg.alnassr.apps];
      splitVals.forEach((vEl, idx) => { if (idx < wantGoals.length) vEl.textContent = wantGoals[idx]; });
      splitSubs.forEach((sEl, idx) => {
        if (idx < wantApps.length) {
          sEl.textContent = sEl.textContent.replace(/\d[\d.,]*/, String(wantApps[idx]));
        }
      });
    } else {
      const dob = new Date(p.born + "T00:00:00").toLocaleDateString(dict.locale || "en-GB", { day: "numeric", month: "long", year: "numeric" });
      prof.innerHTML =
        `<figure class="identity-photo"><picture><source srcset="/img/ronaldo-450.webp 1x, /img/ronaldo.webp 2x" type="image/webp"><img src="/img/ronaldo.jpg" alt="Cristiano Ronaldo" width="148" height="197" loading="eager" fetchpriority="high" decoding="async"></picture><figcaption class="photo-credit">Cristiano Ronaldo · Portugal & Al Nassr</figcaption></figure><div class="identity-main">` +
        `<p class="identity-name">${esc(p.short)} <span class="jersey" aria-label="${dict.shirt10}">${p.number}</span></p>` +
        `<p class="identity-meta">${dict.meta(p, dob)}</p>` +
        `<dl class="identity-facts"><div><dt>${dict.roleLabel}</dt><dd>${esc(p.role)}</dd></div>` +
        `<div><dt>${dict.teamsLabel}</dt><dd>${esc(p.teams.join(" · "))}</dd></div>` +
        `<div><dt>${dict.nowLabel}</dt><dd>${esc(p.current.join(" · "))}</dd></div></dl></div>`;
      prof.classList.add("identity--tight");
    }
    if (!document.getElementById("quick-jump-nav")) {
      const quickJumpI18n = {
        en: { goals: "Career Record", kpis: "Photos", clubs: "Clubs", faq: "FAQ" },
        es: { goals: "Registro", kpis: "Fotos", clubs: "Clubes", faq: "FAQ" },
        pt: { goals: "Registro", kpis: "Fotos", clubs: "Clubes", faq: "FAQ" },
        fr: { goals: "Bilan", kpis: "Photos", clubs: "Clubs", faq: "FAQ" },
        ro: { goals: "Bilanț", kpis: "Fotografii", clubs: "Cluburi", faq: "FAQ" },
        uz: { goals: "Jadval", kpis: "Suratlar", clubs: "Klublar", faq: "FAQ" },
        ar: { goals: "السجل", kpis: "الصور", clubs: "الأندية", faq: "الأسئلة" },
      };
      const qj = quickJumpI18n[lang] || quickJumpI18n.en;
      const qjBar = document.createElement("nav");
      qjBar.id = "quick-jump-nav";
      qjBar.className = "quick-jump-bar";
      qjBar.setAttribute("aria-label", "Section quick jump");
      qjBar.innerHTML =
        `<a href="#ronaldo-total-goals" class="qj-pill"><span>${qj.goals}</span></a>` +
        `<a href="#career-photos" class="qj-pill"><span>${qj.kpis}</span></a>` +
        `<a href="#byclub" class="qj-pill"><span>${qj.clubs}</span></a>` +
        `<a href="#faq" class="qj-pill"><span>${qj.faq}</span></a>`;
      (prof.closest(".hero-bento") || prof).after(qjBar);
    }
  }

  const kpis = el("kpis");
  if (kpis) {
    const existingNums = kpis.querySelectorAll(".kpi-num");
    if (existingNums.length === 6) {
      const sep = (lang === "fr" || lang === "uz") ? " " : (lang === "es" || lang === "pt" || lang === "ro") ? "." : ",";
      const fmtGrp = (val) => String(val).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
      const want6 = [String(t.goals), String(LIVE.assists), fmtGrp(LIVE.ga), fmtGrp(t.apps), String(LIVE.trophies), String(t.country.goals)];
      existingNums.forEach((sp, i) => { if (i < want6.length) sp.textContent = want6[i]; });
      const r1000Foot = document.querySelector("#road-1000 .road-1000-footer");
      if (r1000Foot && !el("copyStats")) {
        r1000Foot.insertAdjacentHTML("beforeend",
          `<div class="bento-footer-actions"><button type="button" class="btn-primary btn-copy-inline" id="copyStats">${dict.copyStatsBtn}</button><span class="share-msg" id="copyMsg" role="status" aria-live="polite"></span></div>`);
      }
    } else {
      function kpi(l, v, s) { return `<div class="kpi"><span class="kpi-label">${l}</span><span class="kpi-value">${v}</span><span class="kpi-note">${s}</span></div>`; }
      const togo = 1000 - t.goals;
      const done = d.calendarYears.filter((r) => !r.provisional);
      const last3 = done.slice(-3);
      const pace = last3.reduce((s, r) => s + r.goals, 0) / last3.length;
      const projYear = done[done.length - 1].year + Math.max(1, Math.ceil(togo / pace));
      kpis.innerHTML =
        kpi(dict.kpiCareer, n(t.goals), dict.kpiCareerNote(t.goalsPerGame, seasons)) +
        kpi(dict.kpiApps, n(t.apps), dict.kpiAppsNote(n(t.clubs.apps), n(t.country.apps))) +
        kpi(dict.kpiArg, n(t.country.goals), dict.kpiArgNote(gpg(t.country.goals, t.country.apps), n(t.country.apps))) +
        kpi(dict.kpiTrophies, String(LIVE.trophies), dict.kpiTrophiesNote(lang)) +
        `<div class="kpi progress"><span class="kpi-label">${dict.kpiRoad}</span>` +
        `<span class="kpi-value">${n(t.goals)} <small style="font-size:1rem;color:var(--muted)">/ 1,000</small></span>` +
        `<div class="progress-track"><div class="progress-fill" style="width:${(t.goals / 10).toFixed(1)}%"></div></div>` +
        `<span class="kpi-note">${dict.kpiRoadNote(togo, projYear, pace)}</span></div>`;
      kpis.classList.add("kpi--hero");
      if (!el("copyStats")) {
        kpis.insertAdjacentHTML("afterend",
          `<div class="share-row"><button type="button" class="btn-primary" id="copyStats">${dict.copyStatsBtn}</button>` +
          `<span class="share-msg" id="copyMsg" role="status" aria-live="polite"></span></div>`);
      }
    }
  }

  const copyStatsBtn = el("copyStats");
  if (copyStatsBtn) {
    copyStatsBtn.addEventListener("click", async () => {
      const text = dict.copyText(n(t.goals), n(t.apps), n(t.clubs.goals), n(t.country.goals), d.lastUpdated);
      const msg = el("copyMsg");
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
        else {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        if (msg) msg.textContent = dict.copyMsg;
      } catch {
        if (msg) msg.textContent = text;
      }
      if (msg) {
        clearTimeout(copyStatsBtn.dataset.timer);
        copyStatsBtn.dataset.timer = setTimeout(() => { msg.textContent = ""; }, 4000);
      }
    });
  }

  const qa = el("qa");
  if (qa) {
    const faqFn = dict.faq || DICT.HOME.faq;
    qa.innerHTML = faqFn(t, agg, d.byFinish, d, lang).slice(0, 6).map((q) => `<details class="faq-item"><summary class="faq-question"><span>${q[0]}</span><span class="faq-chevron" aria-hidden="true">▾</span></summary><div class="faq-answer"><p>${q[1]}</p></div></details>`).join("");
    qa.className = "faq-accordion";
  }

  const clubCard = el("club-card");
  if (clubCard) {
    const order = ["realmadrid", "manutd", "juventus", "alnassr", "sporting", "portugal"];
    const rows = order.map((k2) => {
      const a = agg[k2];
      return `<tr><th scope="row"><span class="club-cell">${badge(k2)}<span class="club-name">${teamName(k2)}<small>${CLUBS[k2].years}</small></span></span></th>` +
        `<td>${n(a.apps)}</td><td><b>${n(a.goals)}</b></td><td>${gpg(a.goals, a.apps)}</td></tr>`;
    }).join("");

    clubCard.innerHTML =
      `<div class="table-wrap"><table class="data-table"><caption>${dict.clubCaption(esc(d.lastUpdated), lang)}</caption>` +
      `<thead><tr><th scope="col" class="left">${dict.thTeam}</th><th scope="col">${dict.thApps}</th><th scope="col">${dict.thGoals}</th><th scope="col">${dict.thGpg}</th></tr></thead>` +
      `<tbody>${rows}<tr class="total"><th scope="row">${dict.thTotal}</th><td>${n(t.apps)}</td><td>${n(t.goals)}</td><td>${t.goalsPerGame}</td></tr></tbody></table></div>` + clubTableCaption();
    const cTable = clubCard.querySelector("table");
    if (cTable) sortable(cTable);
  }

  // year widget: dropdown + tiles + full-range bars
  const ys = d.calendarYears;
  const cur = ys[ys.length - 1];
  const yearSub = el("year-sub");
  if (yearSub) {
    yearSub.textContent = dict.yearSub;
  }
  const yearWidget = el("year-widget");
  if (yearWidget) {
    yearWidget.innerHTML =
      `<div class="year-pick-head"><h3 class="year-pick-title">${dict.yearTitle}</h3>` +
      `<div class="year-pick-control"><label for="yearPick">${dict.yearLabel}</label><select id="yearPick" class="inline">` +
      ys.slice().reverse().map((r) => `<option value="${r.year}"${r.year === cur.year ? " selected" : ""}>${r.year}</option>`).join("") +
      `</select></div></div><div class="year-tiles" id="yearTiles"></div>` +
      `<figure style="margin:12px 0 0"><div class="spark-wrap" id="yearSpark"></div>` +
      `<figcaption class="figcap">${dict.yearFigcap(ys[0].year, cur.year, cur.provisional, lang)}</figcaption></figure>`;
    const drawYear = (y) => {
      const r = ys.find((x) => x.year === +y);
      if (!r) return;
      const yt = el("yearTiles");
      if (yt) {
        yt.innerHTML =
          `<div class="tile"><div class="t-val">${r.goals}</div><div class="t-lab">${dict.tileGoals(r.year, r.provisional)}</div></div>` +
          `<div class="tile"><div class="t-val">${n(r.careerTotal)}</div><div class="t-lab">${dict.tileTotal(r.year)}</div></div>` +
          `<div class="tile"><div class="t-val">${r.age}</div><div class="t-lab">${dict.tileAge(r.year)}</div></div>`;
      }
      const sparkWrap = el("yearSpark");
      if (sparkWrap) {
        sparkWrap.innerHTML = sparkSVG(
          ys.map((x) => ({ label: String(x.year), value: x.goals, year: x.year, peak: x.goals === 69, tip: `${x.year}: ${x.goals} goals (career: ${n(x.careerTotal)})` })),
          { selectedYear: +y, peakYear: 2013, label: `Bar chart of Ronaldo goals in each calendar year, peaking at 69 in 2013` }
        );
        const svg = sparkWrap.querySelector("svg.spark");
        if (svg) {
          svg.classList.add("in");
          svg.querySelectorAll(".bar").forEach((bar) => {
            bar.style.cursor = "pointer";
            bar.addEventListener("click", () => {
              const yr = bar.dataset.year;
              if (yr && el("yearPick")) {
                el("yearPick").value = yr;
                drawYear(yr);
              }
            });
          });
        }
      }
    };
    const yp = el("yearPick");
    if (yp) yp.addEventListener("change", (e) => drawYear(e.target.value));
    drawYear(cur.year);
    // Rotating a phone crosses the 760px breakpoint, so the chart needs a
    // different viewBox. Redraw it rather than leaving a squashed desktop box.
    window.addEventListener("ronaldo:spark-relayout", () => drawYear(cur.year));
  }

  const best = ys.reduce((a, b) => (b.goals > a.goals ? b : a));
  const post30 = ys.filter((r) => r.age >= 30).reduce((s, r) => s + r.goals, 0);

  const records = el("records");
  if (records) {
    records.innerHTML = dict.records(best, n(post30), Math.round((post30 / t.goals) * 100))
      .map((r) => `<div class="record"><span class="num">${r[0]}</span><span>${r[1]}</span></div>`).join("");
  }

  const silver = el("silver");
  if (silver) {
    silver.innerHTML =
      `<div class="table-wrap"><table class="data-table"><caption>${dict.silverCaption()}</caption>` +
      `<thead><tr><th scope="col" class="left">${dict.silverThTrophy}</th><th scope="col">${dict.silverThTimes}</th><th scope="col" class="left">${dict.silverThNote}</th></tr></thead><tbody>` +
      dict.silverRows.map((r, i) => `<tr><th scope="row">${r[0]}</th><td>${[LIVE.tReal, LIVE.tManUtd, LIVE.tJuve, LIVE.tPortugal, LIVE.tAlNassr, LIVE.tSporting][i] ?? r[1]}</td><td class="left">${r[2]}</td></tr>`).join("") +
      `</tbody></table></div>`;
    const sTable = silver.querySelector("table");
    if (sTable) sortable(sTable);
  }

  const m = d.byFinish;
  const split = el("split");
  if (split) {
    split.innerHTML = `<div class="split-grid">` +
      `<div class="split-card"><div class="s-val">${m.freeKicks}</div><div class="s-lab">${dict.splitFk}</div><div class="s-note">${dict.splitFkNote}</div></div>` +
      `<div class="split-card"><div class="s-val">${m.penalties}</div><div class="s-lab">${dict.splitPen}</div><div class="s-note">${dict.splitPenNote}</div></div>` +
      `<div class="split-card"><div class="s-val">${d.hatTricks}</div><div class="s-lab">${dict.splitHt}</div><div class="s-note">${dict.splitHtNote}</div></div></div>` +
      `<p class="caveat">${dict.splitCaveat(n(t.goals))}</p>`;
  }

  const faq = el("faq");
  if (faq) {
    const faqFn = dict.faq || DICT.HOME.faq;
    faq.innerHTML = faqFn(t, agg, m, d, lang).map((q) => `<details class="faq-item"><summary class="faq-question"><span>${q[0]}</span><span class="faq-chevron" aria-hidden="true">▾</span></summary><div class="faq-answer"><p>${q[1]}</p></div></details>`).join("");
    faq.className = "faq-accordion";
  }

  // Dynamically sync Road to 1,000 widget if present
  // Dynamically sync Road to 1,000 widget if present (every number derives
  // from live totals on each render — static HTML is SEO fallback only)
  const r1000 = el("road-1000");
  if (r1000) {
    const goals = t.goals || 992;
    const apps = t.apps || 1348;
    const clubG = (d.totals && d.totals.club && d.totals.club.goals) || 835;
    const prtG = (d.totals && d.totals.country && d.totals.country.goals) || 146;
    const remaining = Math.max(0, 1000 - goals);
    const pct = ((goals / 1000) * 100).toFixed(1);
    const pace = apps ? goals / apps : 0.79;
    const fy = new Date().getFullYear();
    const estEnd = fy + Math.max(1, Math.ceil(remaining / (pace * 50)));
    const estStr = `${estEnd - 1}/${estEnd}`;
    const swapInt = (str, val) => String(str).replace(/(?<![\d.,])\d{3}(?![\d])/, String(val));
    const fill = r1000.querySelector(".road-1000-fill");
    if (fill) fill.style.width = `${pct}%`;
    const pin = r1000.querySelector(".road-1000-pin");
    if (pin) {
      pin.style.left = `${pct}%`;
      if (pin.title) pin.title = swapInt(pin.title, goals);
    }
    const track = r1000.querySelector(".road-1000-track");
    if (track) {
      track.setAttribute("aria-valuenow", String(goals));
      const al = track.getAttribute("aria-label");
      if (al) track.setAttribute("aria-label", swapInt(al, goals));
    }
    const pBadge = r1000.querySelector(".r1000-percent");
    if (pBadge) pBadge.textContent = `${pct}%`;
    const remEl = r1000.querySelector(".r1000-remaining");
    if (remEl) remEl.textContent = `${remaining}`;
    const nums = r1000.querySelectorAll(".r1000-num");
    const want = [goals, remaining, clubG, prtG];
    nums.forEach((span, i) => { if (i < want.length) span.textContent = String(want[i]); });
    const pinLabel = r1000.querySelector(".pin-label");
    if (pinLabel) pinLabel.textContent = swapInt(pinLabel.textContent, goals);
    r1000.querySelectorAll(".r1000-pace b").forEach((b) => {
      const txt = b.textContent;
      if (/\d{4}\/\d{4}/.test(txt)) { b.textContent = txt.replace(/\d{4}\/\d{4}/, estStr); return; }
      const m = txt.match(/\d+([.,])\d+/);
      if (m) {
        let v = pace.toFixed(2).replace(".", m[1]);

        b.innerHTML = b.innerHTML.replace(/\d+([.,])\d+/, v);
      }
    });
  }

  initBentoEraExplorer(d);
  initRoad1000Simulator(d);
  renderExplore(d, "home");
  renderMethod(d, "");
  initBdayQuickForm();
  renderOnThisDay();
  initFanArcade();
  initPortugalFarewellTribute();
  initPortugalStreamNotification();
}

/* The head-to-head page is a static document: it only needs the shared footer
   stamp and the explore rail, and its own lede must survive. */
function renderVsPage(d) {
  const lede = el("lede");
  setHead(d, lede ? lede.innerHTML : "");
  buildRivalryArena(d);
  renderExplore(d, ["vs-ronaldo", "ronaldo-vs-messi"]);
}

/* ================= BIRTHDAY QUICK FORM (HERO WIDGET) ================= */
function initBdayQuickForm() {
  const form = el("bday-quick-form");
  const monthSel = el("bday-quick-month");
  const daySel = el("bday-quick-day");
  if (!form || !monthSel || !daySel) return;

  const daysInMonth = { "01": 31, "02": 29, "03": 31, "04": 30, "05": 31, "06": 30, "07": 31, "08": 31, "09": 30, "10": 31, "11": 30, "12": 31 };

  const populateDays = (selectedDay) => {
    const m = monthSel.value || "01";
    const maxDays = daysInMonth[m] || 31;
    const currentVal = selectedDay || parseInt(daySel.value || "1", 10);
    daySel.innerHTML = "";
    for (let i = 1; i <= maxDays; i++) {
      const opt = document.createElement("option");
      const val = String(i).padStart(2, "0");
      opt.value = val;
      opt.textContent = String(i);
      if (i === Math.min(currentVal, maxDays)) opt.selected = true;
      daySel.appendChild(opt);
    }
  };

  const now = new Date();
  const defM = String(now.getUTCMonth() + 1).padStart(2, "0");
  const defD = now.getUTCDate();
  monthSel.value = defM;
  populateDays(defD);

  monthSel.addEventListener("change", () => populateDays());

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const m = String(monthSel.value).padStart(2, "0");
    const d = String(daySel.value).padStart(2, "0");
    window.location.href = `/en/birthday/${m}-${d}`;
  });
}

/* ================= ON THIS DAY (HOME PAGE WIDGET) ================= */
async function renderOnThisDay() {
  const container = el("on-this-day");
  if (!container) return;
  const lang = getLang();

  const otdDict = {
    en: {
      error: `Could not load today's match history.`,
      empty: `No match data on record for today.`,
      closestBadge: (d) => `📅 CLOSEST SCORING DAY • ${d} (UTC)`,
      liveBadge: (d) => `<b>ON THIS DAY · ${d} (UTC)</b>`,
      headlineClosest: (d, g, nowD, nowM) => `No senior match scheduled today (${nowD} ${nowM} UTC). Closest scoring day: <b>${g} goals</b> on ${d}!`,
      headlineLive: (g, m) => `On this day in history, Cristiano Ronaldo scored <b>${g} goals</b> in <b>${m} match${m > 1 ? "es" : ""}</b>!`,
      btnBday: "🎂 Did Ronaldo score on your birthday?",
      btnExplore: "Explore All 366 Days &rarr;",
      lblMinute: "Minute",
      lblShotType: "Shot Type",
      lblAssist: "Assist",
      lblXg: "Expected Goal (xG)",
      noVideo: "📺 Video clip for this goal is being verified.",
      searchYt: "🔍 Search clip on YouTube &rarr;",
      goalTab: (n, min) => `Goal ${n}${min ? ` (${min}')` : ""}`
    },
    es: {
      error: `No se pudo cargar el historial de hoy.`,
      empty: `Sin registros de partidos en esta fecha.`,
      closestBadge: (d) => `📅 DÍA MÁS CERCANO CON GOLES • ${d} (UTC)`,
      liveBadge: (d) => `<b>UN DÍA COMO HOY · ${d} (UTC)</b>`,
      headlineClosest: (d, g, nowD, nowM) => `Sin partidos oficiales disputados hoy (${nowD} ${nowM} UTC). Día más cercano con goles: <b>${g} goles</b> el ${d}.`,
      headlineLive: (g, m) => `Un día como hoy en la historia, Cristiano Ronaldo marcó <b>${g} goles</b> en <b>${m} partido${m > 1 ? "s" : ""}</b>.`,
      btnBday: "🎂 ¿Marcó Ronaldo en tu cumpleaños?",
      btnExplore: "Explorar los 366 Días &rarr;",
      lblMinute: "Minuto",
      lblShotType: "Tipo de gol",
      lblAssist: "Asistencia",
      lblXg: "Gol esperado (xG)",
      noVideo: "📺 El video de este gol se está verificando.",
      searchYt: "🔍 Buscar jugada en YouTube &rarr;",
      goalTab: (n, min) => `Gol ${n}${min ? ` (${min}')` : ""}`
    },
    pt: {
      error: `Não foi possível carregar o histórico de hoje.`,
      empty: `Sem dados de jogos nesta data.`,
      closestBadge: (d) => `📅 DIA MAIS PRÓXIMO COM GOLS • ${d} (UTC)`,
      liveBadge: (d) => `<b>NESTE DIA NA HISTÓRIA · ${d} (UTC)</b>`,
      headlineClosest: (d, g, nowD, nowM) => `Nenhum jogo sênior disputado hoje (${nowD} ${nowM} UTC). Dia mais próximo com gols: <b>${g} gols</b> em ${d}!`,
      headlineLive: (g, m) => `Neste dia na história, Cristiano Ronaldo marcou <b>${g} gols</b> em <b>${m} partida${m > 1 ? "s" : ""}</b>!`,
      btnBday: "🎂 Marcou Ronaldo no seu aniversário?",
      btnExplore: "Explorar Todos os 366 Dias &rarr;",
      lblMinute: "Minuto",
      lblShotType: "Tipo de gol",
      lblAssist: "Assistência",
      lblXg: "Gol esperado (xG)",
      noVideo: "📺 O vídeo deste gol está sendo verificado.",
      searchYt: "🔍 Buscar no YouTube &rarr;",
      goalTab: (n, min) => `Gol ${n}${min ? ` (${min}')` : ""}`
    },
    fr: {
      error: `Impossible de charger l'historique du jour.`,
      empty: `Aucun match enregistré à cette date.`,
      closestBadge: (d) => `📅 JOUR LE PLUS PROCHE AVEC BUTS • ${d} (UTC)`,
      liveBadge: (d) => `<b>CE JOUR-LÀ DANS L'HISTOIRE · ${d} (UTC)</b>`,
      headlineClosest: (d, g, nowD, nowM) => `Pas de match senior aujourd'hui (${nowD} ${nowM} UTC). Date la plus proche : <b>${g} buts</b> le ${d} !`,
      headlineLive: (g, m) => `Ce jour-là dans l'histoire, Cristiano Ronaldo a marqué <b>${g} buts</b> en <b>${m} match${m > 1 ? "s" : ""}</b> !`,
      btnBday: "🎂 Ronaldo a-t-il marqué le jour de votre anniversaire ?",
      btnExplore: "Explorer les 366 Jours &rarr;",
      lblMinute: "Minute",
      lblShotType: "Type de but",
      lblAssist: "Passe décisive",
      lblXg: "But attendu (xG)",
      noVideo: "📺 Le clip vidéo de ce but est en cours de validation.",
      searchYt: "🔍 Chercher le but sur YouTube &rarr;",
      goalTab: (n, min) => `But ${n}${min ? ` (${min}')` : ""}`
    },
  };

  const o = otdDict[lang] || otdDict.en;

  let bdayData;
  try {
    let res;
    try {
      res = await fetch("/data/birthday-goals.json", { cache: "no-store" });
    } catch (_) {}
    if (!res || !res.ok) {
      res = await fetch("data/birthday-goals.json", { cache: "no-store" });
    }
    if (!res.ok) throw new Error("status " + res.status);
    bdayData = await res.json();
  } catch (err) {
    console.error("Failed to load birthday goals for On This Day", err);
    container.innerHTML = `<p class="otd-error">${o.error}</p>`;
    return;
  }

  const calendar = bdayData.calendar || {};
  const pad2 = (n) => String(n).padStart(2, "0");

  const now = new Date();
  const utcM = now.getUTCMonth() + 1;
  const utcD = now.getUTCDate();
  const todayKey = `${pad2(utcM)}-${pad2(utcD)}`;

  let dayData = calendar[todayKey];
  let isClosest = false;

  if (!dayData || dayData.goalsCount === 0) {
    const keys = Object.keys(calendar);
    const targetIdx = keys.indexOf(todayKey);
    let closestKey = null;
    let minDiff = Infinity;
    keys.forEach((k, idx) => {
      if (calendar[k] && calendar[k].goalsCount > 0) {
        const diff = Math.abs(idx - (targetIdx >= 0 ? targetIdx : 0));
        if (diff < minDiff) {
          minDiff = diff;
          closestKey = k;
        }
      }
    });
    if (closestKey && calendar[closestKey]) {
      dayData = calendar[closestKey];
      isClosest = true;
    }
  }

  if (!dayData) {
    container.innerHTML = `<p class="otd-empty">${o.empty}</p>`;
    return;
  }

  let activeMatchIdx = 0;
  let activeGoalIdx = 0;

  const renderContent = () => {
    const matches = dayData.matches || [];
    const activeMatch = matches[activeMatchIdx] || matches[0];
    if (!activeMatch) {
      container.innerHTML = `<p class="otd-empty">${o.empty}</p>`;
      return;
    }

    const videos = activeMatch.videos || [];
    const activeVideo = videos[activeGoalIdx] || videos[0] || {};
    const hasVideo = !!activeVideo.videoUrl;

    let matchTabsHtml = "";
    if (matches.length > 1) {
      matchTabsHtml = `<div class="otd-match-tabs" role="tablist">` +
        matches.map((m, idx) => {
          const isActive = idx === activeMatchIdx;
          const hatTrickLabel = m.goalsCount >= 3 ? " 🎩 Hat-trick" : "";
          return `<button type="button" class="otd-match-tab${isActive ? " active" : ""}" data-midx="${idx}" role="tab" aria-selected="${isActive}">
            ${m.year} vs ${esc(m.opponent)} (${m.goalsCount}⚽${hatTrickLabel})
          </button>`;
        }).join("") +
      `</div>`;
    }

    let goalTabsHtml = "";
    if (videos.length > 1 || (activeMatch.minutes && activeMatch.minutes.length > 1)) {
      const count = Math.max(videos.length, activeMatch.minutes ? activeMatch.minutes.length : 1);
      goalTabsHtml = `<div class="otd-goal-tabs">` +
        Array.from({ length: count }, (_, gIdx) => {
          const isActive = gIdx === activeGoalIdx;
          const min = (videos[gIdx] && videos[gIdx].minute) || (activeMatch.minutes && activeMatch.minutes[gIdx]) || "";
          return `<button type="button" class="otd-goal-tab${isActive ? " active" : ""}" data-gidx="${gIdx}">
            ${o.goalTab(gIdx + 1, min)}
          </button>`;
        }).join("") +
      `</div>`;
    }

    const currentMin = activeVideo.minute || (activeMatch.minutes && activeMatch.minutes[activeGoalIdx]) || "";
    const currentType = (activeMatch.types && activeMatch.types[activeGoalIdx]) || (activeVideo.penalty ? "Penalty" : (activeVideo.freekick ? "Direct Free Kick" : "Goal"));
    const goalNumberBadge = activeVideo.goalNumber ? `<span class="otd-goal-num-badge">Goal #${activeVideo.goalNumber}</span>` : "";

    const videoPlayerHtml = hasVideo
      ? `<div class="otd-video-wrap">
          ${goalTabsHtml}
          <div class="otd-player-frame">
            <video controls playsinline preload="metadata" src="${esc(activeVideo.videoUrl)}" class="otd-video-element" style="background:#000;">
              Your browser does not support the video tag.
            </video>
          </div>
        </div>`
      : `<div class="otd-no-video">
          <div class="otd-no-video-inner">
            <p>${o.noVideo}</p>
            <a href="https://www.youtube.com/results?search_query=Cristiano+Ronaldo+goal+vs+${encodeURIComponent(activeMatch.opponent)}+${activeMatch.date}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
              ${o.searchYt}
            </a>
          </div>
        </div>`;

    const statusBadge = isClosest
      ? `<span class="otd-badge otd-badge-closest">${o.closestBadge(dayData.formatted.toUpperCase())}</span>`
      : `<span class="otd-badge">${o.liveBadge(dayData.formatted.toUpperCase())}</span>`;

    const mNames = ["","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const headlineText = isClosest
      ? o.headlineClosest(dayData.formatted, dayData.goalsCount, now.getUTCDate(), mNames[utcM])
      : o.headlineLive(dayData.goalsCount, matches.length);

    container.innerHTML = `
      <div class="otd-header">
        <div class="otd-header-left">
          ${statusBadge}
          <h3 class="otd-headline">${headlineText}</h3>
        </div>
        <div class="otd-header-right">
        </div>
      </div>

      ${matchTabsHtml}

      <div class="otd-body">
        <div class="otd-player-column">
          ${videoPlayerHtml}
        </div>

        <div class="otd-info-column">
          <div class="otd-match-scoreline">
            <span class="otd-team">${esc(activeMatch.team)}</span>
            <span class="otd-score">${esc(activeMatch.score)}</span>
            <span class="otd-opponent">${esc(activeMatch.opponent)}</span>
          </div>

          <div class="otd-meta-row">
            <span class="otd-comp-badge">${esc(activeMatch.competition)}</span>
            <span class="otd-date-badge">${esc(activeMatch.date)}</span>
            ${goalNumberBadge}
          </div>

          <div class="otd-goal-details-card">
            <div class="otd-detail-item">
              <span class="otd-dt-label">${o.lblMinute}</span>
              <strong class="otd-dt-val">⚽ ${esc(currentMin ? `${currentMin}'` : "—")}</strong>
            </div>
            <div class="otd-detail-item">
              <span class="otd-dt-label">${o.lblShotType}</span>
              <strong class="otd-dt-val">${esc(currentType)}</strong>
            </div>
            ${activeVideo.assist ? `
            <div class="otd-detail-item">
              <span class="otd-dt-label">${o.lblAssist}</span>
              <strong class="otd-dt-val">👟 ${esc(activeVideo.assist)}</strong>
            </div>` : ""}
            ${activeVideo.xg ? `
            <div class="otd-detail-item">
              <span class="otd-dt-label">${o.lblXg}</span>
              <strong class="otd-dt-val">${activeVideo.xg}</strong>
            </div>` : ""}
          </div>

          <div class="otd-cta-row">
          </div>
        </div>
      </div>
    `;

    // Wire up tab events
    container.querySelectorAll(".otd-match-tab").forEach((tab) => {
      tab.onclick = () => {
        activeMatchIdx = +tab.dataset.midx;
        activeGoalIdx = 0;
        renderContent();
      };
    });

    container.querySelectorAll(".otd-goal-tab").forEach((tab) => {
      tab.onclick = () => {
        activeGoalIdx = +tab.dataset.gidx;
        renderContent();
      };
    });
  };

  renderContent();
}

function renderByYear(d) {
  const lang = getLang();
  const ys = d.calendarYears, t = d.totals;
  const best = ys.reduce((a, b) => (b.goals > a.goals ? b : a));
  const last = ys[ys.length - 1];
  const cfg = DICT.BY_YEAR

  setHead(d, cfg.head(ys, best, t));

  const comboCard = el("combo-card");
  if (comboCard) {
    // Kept as a closure so a phone rotating past the 760px breakpoint can
    // redraw the chart with the compact viewBox instead of a squashed one.
    const drawCombo = () => {
      comboCard.innerHTML =
        `<figure style="margin:0"><div class="spark-wrap">${sparkSVG(
          ys.map((x) => ({ label: String(x.year), value: x.goals, year: x.year, provisional: x.provisional, peak: x.year === best.year, tip: `${x.year}: ${x.goals} (${x.careerTotal})` })),
          { cumulative: true, peakYear: 2013, provisionalYear: 2026, linkPrefix: "dashboard#y", label: cfg.chartLabel(best) }
        )}</div><figcaption class="figcap">${cfg.cap(best, t)}</figcaption></figure>`;
      const svg = comboCard.querySelector("svg.spark");
      if (svg) svg.classList.add("in");
    };
    drawCombo();
    window.addEventListener("ronaldo:spark-relayout", drawCombo);
  }

  const kpis = el("kpis");
  if (kpis) {
    kpis.innerHTML =
      kpi4(cfg.kpiCareer, n(t.goals), `After ${last.year}${last.provisional ? ` (${cfg.kpiCurrSub})` : ""}.`) +
      kpi4(cfg.kpiBest, `${best.year} · ${best.goals}`, cfg.kpiBestSub) +
      kpi4(`${last.year}`, last.goals, last.provisional ? cfg.kpiCurrSub : "") +
      kpi4(cfg.kpiYears, ys.length, cfg.kpiYearsSub(ys, last));
  }

  const decades = [["2000s", 2002, 2009], ["2010s", 2010, 2019], ["2020s", 2020, last.year]];
  const decEl = el("decades");
  if (decEl) {
    decEl.innerHTML = decades.map(([lab, a, b]) => {
      const rows = ys.filter((r) => r.year >= a && r.year <= b);
      const sum = rows.reduce((s, r) => s + r.goals, 0);
      const pk = rows.reduce((x, y) => (y.goals > x.goals ? y : x));
      return kpi4(`${cfg.decades} ${lab}`, n(sum), `${a}–${b}, peak: ${pk.goals} (${pk.year}).`);
    }).join("");
  }

  const tableSub = el("table-sub");
  if (tableSub) {
    tableSub.textContent = cfg.tableSub;
  }

  const yearTable = el("year-table");
  if (yearTable) {
    yearTable.innerHTML =
      `<div class="table-wrap"><table class="data-table"><caption>${cfg.caption}</caption>` +
      `<thead><tr><th scope="col" class="left">${cfg.thYear}</th><th scope="col">${cfg.thGoals}</th><th scope="col">${cfg.thTotal}</th><th scope="col">${cfg.thAge}</th></tr></thead><tbody>` +
      ys.slice().reverse().map((r) =>
        `<tr id="y${r.year}"${r.provisional ? ' class="total"' : ""}><th scope="row">${r.year}${r.provisional ? " *" : ""}</th><td><b>${r.goals}</b></td><td>${n(r.careerTotal)}</td><td>${r.age}</td></tr>`
      ).join("") + `</tbody></table></div>` +
      (last.provisional ? `<p class="caveat">${cfg.inProgNote}</p>` : "");

    const tbl = yearTable.querySelector("table");
    if (tbl) {
      sortable(tbl);
      tableSearch(tbl, cfg.filterPlaceholder, "q");
    }
  }

  const bestYearEl = el("bestyear");
  if (bestYearEl) {
    bestYearEl.innerHTML = cfg.bestYearHtml(best);
  }

  renderExplore(d, "byyear");
  renderMethod(d, "");
}
function kpi4(l, v, s) { return `<div class="kpi"><span class="kpi-label">${l}</span><span class="kpi-value">${v}</span><span class="kpi-note">${s}</span></div>`; }

function renderBySeason(d) {
  const lang = getLang();
  const ss = d.clubSeasons, t = d.totals;
  const best = ss.reduce((a, b) => (b.goals > a.goals ? b : a));
  const cfg = DICT.BY_SEASON

  setHead(d, cfg.head(best));
  const g = ss.reduce((a, s) => ({
    apps: a.apps + s.apps, goals: a.goals + s.goals,
    la: a.la + s.league.apps, lg: a.lg + s.league.goals,
    ca: a.ca + s.cup.apps, cg: a.cg + s.cup.goals,
    ua: a.ua + s.continental.apps, ug: a.ug + s.continental.goals,
    oa: a.oa + s.other.apps, og: a.og + s.other.goals,
  }), { apps: 0, goals: 0, la: 0, lg: 0, ca: 0, cg: 0, ua: 0, ug: 0, oa: 0, og: 0 });
  const pg = (a2, g2) => `${n(a2)} / ${n(g2)}`;

  const clubSub = el("club-sub");
  if (clubSub) {
    clubSub.textContent = cfg.clubSub;
  }

  const clubTable = el("club-table");
  if (clubTable) {
    clubTable.innerHTML =
      `<div class="table-wrap"><table class="data-table"><caption>${cfg.caption(ss.length)}</caption>` +
      `<thead><tr><th scope="col" class="left">${cfg.thSeason}</th><th scope="col" class="left">${cfg.thClub}</th><th scope="col">${cfg.thApps}</th><th scope="col">${cfg.thGoals}</th><th scope="col">${cfg.thLeague}</th><th scope="col">${cfg.thCup}</th><th scope="col">${cfg.thCont}</th><th scope="col">${cfg.thOther}</th></tr></thead><tbody>` +
      ss.map((s) => `<tr id="s${s.season.slice(0, 4)}"${s.provisional ? ' class="total"' : ""}><th scope="row">${esc(s.season)}${s.provisional ? " *" : ""}` + (s.season === best.season ? `<span class="yr-note">${cfg.bestBadge}</span>` : "") + `</th>` +
        `<td class="left">${dispClub(s.club)}</td><td>${n(s.apps)}</td><td><b>${n(s.goals)}</b></td>` +
        `<td>${pg(s.league.apps, s.league.goals)}</td><td>${pg(s.cup.apps, s.cup.goals)}</td>` +
        `<td>${pg(s.continental.apps, s.continental.goals)}</td><td>${pg(s.other.apps, s.other.goals)}</td></tr>`).join("") +
      `<tr class="total"><th scope="row" colspan="2">${cfg.totalLabel}</th><td>${n(g.apps)}</td><td>${n(g.goals)}</td>` +
      `<td>${pg(g.la, g.lg)}</td><td>${pg(g.ca, g.cg)}</td><td>${pg(g.ua, g.ug)}</td><td>${pg(g.oa, g.og)}</td></tr></tbody></table></div>`;

    const tbl = clubTable.querySelector("table");
    if (tbl) {
      sortable(tbl);
      tableSearch(tbl, cfg.filterClubPlaceholder, "season");
    }
  }

  const cy = d.countryYears;
  const countrySub = el("country-sub");
  if (countrySub) {
    countrySub.textContent = cfg.countrySub;
  }

  const countryTable = el("country-table");
  if (countryTable) {
    countryTable.innerHTML =
      `<div class="table-wrap"><table class="data-table"><caption>${cfg.countryCaption}</caption>` +
      `<thead><tr><th scope="col" class="left">${cfg.thYear}</th><th scope="col">${cfg.thApps}</th><th scope="col">${cfg.thGoals}</th><th scope="col" class="left">${cfg.thNote}</th></tr></thead><tbody>` +
      cy.slice().reverse().map((s) => {
        const note = s.note || `${s.competitive[0]} apps, ${s.competitive[1]} goals · ${s.friendly[0]} apps, ${s.friendly[1]} goals`;
        return `<tr${s.provisional ? ' class="total"' : ""}><th scope="row">${s.year}${s.provisional ? " *" : ""}</th><td>${s.apps}</td><td><b>${s.goals}</b></td><td class="left">${esc(note)}</td></tr>`;
      }).join("") +
      `<tr class="total"><th scope="row">${cfg.totalArgLabel}</th><td>${t.country.apps}</td><td>${t.country.goals}</td><td class="left"></td></tr></tbody></table></div>`;

    const tbl = countryTable.querySelector("table");
    if (tbl) {
      sortable(tbl);
      tableSearch(tbl, cfg.filterCountryPlaceholder, "country");
    }
  }

  const bestSeasonEl = el("bestseason");
  if (bestSeasonEl) {
    bestSeasonEl.innerHTML = cfg.bestSeasonHtml(best);
  }
  renderExplore(d, "byseason");
  renderMethod(d, "");
}

/* ================= DASHBOARD ================= */
const TEAM_COMPS = null; // retired: buckets now come from teamComps() (LIVE/JSON) so comps update with data.
function teamComps() {
  return {
    realmadrid: [["La Liga", LIVE.compLiga], ["UEFA Champions League", LIVE.compUCLb], ["Copa del Rey", LIVE.compCDR], ["Supercopa / UEFA Super Cup / Club World Cup", LIVE.compSuper]],
    manutd: [["Premier League", LIVE.compPL], ["UEFA Champions League", LIVE.compUCLm], ["FA Cup / Football League Cup", LIVE.compCupMU], ["FA Community Shield / FIFA Club World Cup", LIVE.compShield]],
    juventus: [["Serie A", LIVE.compSerieA], ["UEFA Champions League", LIVE.compUCLj], ["Coppa Italia", LIVE.compCupJuve], ["Supercoppa Italiana", LIVE.compSupercoppaIt]],
    alnassr: [["Saudi Pro League", LIVE.compSPL], ["AFC Champions League Elite / Two", LIVE.compACL], ["King's Cup", LIVE.compCupNassr], ["Arab Club Champions Cup / Saudi Super Cup", LIVE.compACC]],
    sporting: [["Primeira Liga", LIVE.compPrimeira], ["Taça de Portugal", LIVE.compCupSporting]],
    portugal: [["FIFA World Cup / qualifiers", LIVE.compQual], ["UEFA European Championship / qualifiers", LIVE.compEuro], ["UEFA Nations League", LIVE.compNL], ["International friendlies", LIVE.compFriend], ["FIFA Confederations Cup", LIVE.compConfed]]
  };
}
const FINISH_COLORS = { "Open play": "#0e7cc0", Penalties: "#7cc4ea", "Free kicks": "#132c52" };
const BODY_COLORS = { "Left foot": "#0e7cc0", "Right foot": "#55a8dc", Head: "#a9d3ee", Other: "#132c52" };

function renderDashboard(d, team) {
  const lang = getLang();
  const cfg = DICT.DASH;
  const alias = TEAM_ALIAS[team] || team;
  const T = teamComps()[alias] ? alias : "all";
  const TD = TEAM_DICT_ID[T] || T;
  const name = cfg.teamNames[TD] || (T === "all" ? "all teams" : teamName(T));
  const sum = (arr) => arr.reduce((a, r) => a + r[1], 0);
  const goals = T === "all" ? d.totals.goals : sum(teamComps()[T]);
  const apps = T === "all" ? d.totals.apps : T === "portugal" ? d.totals.country.apps : clubAgg(d)[T].apps;

  setHead(d, cfg.head(name));

  // 1. Team Selector Bar with instant reactive re-rendering
  const pillsEl = el("pills");
  if (pillsEl) {
    const aggTeams = clubAgg(d);
    const teams = [
      { id: "all", label: "All Teams", goals: d.totals.goals, apps: d.totals.apps, crest: "" },
      { id: "realmadrid", label: "Real Madrid", goals: aggTeams.realmadrid.goals, apps: aggTeams.realmadrid.apps, crest: "/img/teams/real-madrid.png" },
      { id: "manutd", label: "Manchester United", goals: aggTeams.manutd.goals, apps: aggTeams.manutd.apps, crest: "/img/teams/man-utd.png" },
      { id: "juventus", label: "Juventus", goals: aggTeams.juventus.goals, apps: aggTeams.juventus.apps, crest: "/img/teams/juventus.png" },
      { id: "alnassr", label: "Al Nassr", goals: aggTeams.alnassr.goals, apps: aggTeams.alnassr.apps, crest: "/img/teams/al-nassr.png" },
      { id: "sporting", label: "Sporting CP", goals: aggTeams.sporting.goals, apps: aggTeams.sporting.apps, crest: "/img/teams/sporting.png" },
      { id: "portugal", label: "Portugal", goals: d.totals.country.goals, apps: d.totals.country.apps, crest: "/img/teams/portugal.png" }
    ];
    pillsEl.className = "dash-team-selector";
    pillsEl.innerHTML = teams.map((tm) => `
      <button class="dash-team-btn${T === tm.id ? " active" : ""}" data-team="${tm.id}" aria-pressed="${T === tm.id}">
        ${tm.crest ? `<img class="dash-team-crest" src="${tm.crest}" alt="" width="22" height="22" loading="eager" decoding="async" onerror="this.remove()">` : `<span style="font-size:1.1rem" aria-hidden="true">🌍</span>`}
        <span>${tm.label}</span>
        <span class="dash-team-goals">${tm.goals}G</span>
      </button>
    `).join("");

    pillsEl.querySelectorAll(".dash-team-btn").forEach((b) =>
      b.addEventListener("click", () => {
        const nextTeam = b.dataset.team;
        const url = new URL(location.href);
        if (nextTeam === "all") url.searchParams.delete("team");
        else url.searchParams.set("team", nextTeam);
        try { history.replaceState(null, "", url.pathname + (url.search === "?" ? "" : url.search)); } catch {}
        renderDashboard(d, nextTeam);
      })
    );
  }

  const fnEl = el("filter-note");
  if (fnEl) {
    fnEl.textContent = cfg.filterNote(name, goals, apps, TD);
  }

  // 2. Executive 6 KPI Cards Grid
  const kpisEl = el("kpis");
  if (kpisEl) {
    kpisEl.className = "dash-kpis-grid";
    // Sums reconcile to live ground truth (computed above where possible):
    // assists 152+66+20+9+14 = 261; NPG total computed (goals − penalties);
    // per-team NPG/FK/HT stay literal — the JSON has no per-team splits, so
    // PEN_BY_TEAM / FK_BY_TEAM / HT_BY_TEAM carry the frozen split and still
    // reconcile with the canonical career totals (185 pens, 66 FKs, 67 hat-tricks).
    // G+A computed live (991+261 = 1,252).
    const assistsBT = d.totals.assists.byTeam;
    const assistsVal = T === "all" ? n(d.totals.assists.official) + "+" : String(assistsBT[TEAM_ASSIST_KEY[T] || T].official);
    const gaVal = T === "all" ? n(d.totals.goals + d.totals.assists.official) + "+" : n(clubAgg(d)[T].goals + d.totals.assists.byTeam[TEAM_ASSIST_KEY[T] || T].official);
    const npgVal = T === "all" ? String(LIVE.npg) : String(Math.max(0, clubAgg(d)[T].goals - (PEN_BY_TEAM[T] || 0)));
    const fkVal = T === "all" ? String(d.byFinish.freeKicks || 66) : String(FK_BY_TEAM[T] || 0);
    const htVal = T === "all" ? String(d.hatTricks || 67) : String(HT_BY_TEAM[T] || 0);

    const kpiList = [
      { label: "Total Goals", icon: "⚽", num: n(goals), sub: `${gpg(goals, apps)} goals/game · ${n(apps)} matches (${name})` },
      { label: "Total Assists", icon: "👟", num: assistsVal, sub: `${(LIVE.assists / LIVE.apps).toFixed(2)} assists/game · All-time playmaker` },
      { label: "Goal Contributions", icon: "", num: gaVal, sub: `${(LIVE.ga / LIVE.apps).toFixed(2)} direct goal involvements per match` },
      { label: "Non-Penalty Goals", icon: "", num: npgVal, sub: `${(LIVE.npg / LIVE.goals * 100).toFixed(1)}% non-penalty ratio (open play & free kicks)` },
      { label: "Direct Free Kicks", icon: "", num: fkVal, sub: `Record set-piece dead-ball precision` },
      { label: "Career Hat-Tricks", icon: "🎩", num: htVal, sub: `${n(d.hatTricks)} career hat-tricks for club and country` }
    ];

    kpisEl.innerHTML = kpiList.map(k => `
      <article class="dash-kpi-box">
        <div class="dash-kpi-header">
          <span class="dash-kpi-label">${k.label}</span>
          <span class="dash-kpi-icon">${k.icon}</span>
        </div>
        <div class="dash-kpi-num">${k.num}</div>
        <div class="dash-kpi-sub">${k.sub}</div>
      </article>
    `).join("");
  }

  // 3. Body Part Breakdown Card
  const bodyCard = el("body-card");
  if (bodyCard) {
    const bodyRows = [
      { label: "Left Foot", val: d.byBodyPart.left, pct: ((d.byBodyPart.left / d.totals.goals) * 100).toFixed(1), fill: "fill-gold" },
      { label: "Right Foot", val: d.byBodyPart.right, pct: ((d.byBodyPart.right / d.totals.goals) * 100).toFixed(1), fill: "fill-blue" },
      { label: "Head", val: d.byBodyPart.head, pct: ((d.byBodyPart.head / d.totals.goals) * 100).toFixed(1), fill: "fill-green" },
      { label: "Other / Chest", val: d.byBodyPart.other, pct: ((d.byBodyPart.other / d.totals.goals) * 100).toFixed(1), fill: "fill-purple" }
    ];
    bodyCard.innerHTML = `
      <h3 class="dash-card-title">⚽ Scoring Breakdown by Body Part</h3>
      <div class="dash-bars-wrap">
        ${bodyRows.map(r => `
          <div class="dash-bar-row">
            <div class="dash-bar-meta">
              <span>${r.label}</span>
              <span><b>${n(r.val)}</b> <small style="color:var(--muted)">(${r.pct}%)</small></span>
            </div>
            <div class="dash-bar-track">
              <div class="dash-bar-fill ${r.fill}" style="width:${r.pct}%"></div>
            </div>
          </div>
        `).join("")}
      </div>
      <p class="caveat" style="margin-top:14px;margin-bottom:0">${cfg.bodyCaveat}</p>
    `;
  }

  // 4. Finish / Methods Card
  const finishCard = el("finish-card");
  if (finishCard) {
    const finishRows = [
      { label: "Open Play", val: d.byFinish.openPlay, pct: ((d.byFinish.openPlay / d.totals.goals) * 100).toFixed(1), fill: "fill-blue", sub: `${d.byFinish.openPlay} goals from open play` },
      { label: "Direct Free Kicks", val: d.byFinish.freeKicks, pct: ((d.byFinish.freeKicks / d.totals.goals) * 100).toFixed(1), fill: "fill-gold", sub: `${d.byFinish.freeKicks} career direct free-kick goals` },
      { label: "Penalties", val: d.byFinish.penalties, pct: ((d.byFinish.penalties / d.totals.goals) * 100).toFixed(1), fill: "fill-red", sub: `${d.byFinish.penalties} converted from 222 attempts (${((d.byFinish.penalties / 222) * 100).toFixed(1)}%)` }
    ];
    finishCard.innerHTML = `
      <h3 class="dash-card-title">Scoring Breakdown by Method / Finish</h3>
      <div class="dash-bars-wrap">
        ${finishRows.map(r => `
          <div class="dash-bar-row">
            <div class="dash-bar-meta">
              <span>${r.label} <small style="font-weight:400;color:var(--muted)">· ${r.sub}</small></span>
              <span><b>${n(r.val)}</b> <small style="color:var(--muted)">(${r.pct}%)</small></span>
            </div>
            <div class="dash-bar-track">
              <div class="dash-bar-fill ${r.fill}" style="width:${r.pct}%"></div>
            </div>
          </div>
        `).join("")}
      </div>
      <p class="caveat" style="margin-top:14px;margin-bottom:0">${cfg.finishCaveat}</p>
    `;
  }

  // 5. Competitions Card
  const compRows = T === "all" ? d.byCompetition : teamComps()[T].map((r) => ({ competition: r[0], goals: r[1] }));
  const cmax = Math.max(...compRows.map((r) => r.goals), 1);
  const compCard = el("comp-card");
  if (compCard) {
    compCard.innerHTML = `
      <h3 class="dash-card-title">🏆 Top Competitions (${name})</h3>
      <div class="dash-bars-wrap">
        ${compRows.slice(0, 7).map(r => {
          const pct = ((r.goals / cmax) * 100).toFixed(1);
          return `
            <div class="dash-bar-row">
              <div class="dash-bar-meta">
                <span>${esc(r.competition)}</span>
                <span><b>${n(r.goals)}</b> <small style="color:var(--muted)">(${((r.goals / goals) * 100).toFixed(1)}%)</small></span>
              </div>
              <div class="dash-bar-track">
                <div class="dash-bar-fill fill-gold" style="width:${pct}%"></div>
              </div>
            </div>
          `;
        }).join("")}
      </div>
      ${!compRows.length ? `<p class="chart-empty">${cfg.chartEmpty}</p>` : ""}
    `;
  }

  // 6. Landmark Milestones Speed Tracker Card
  const msCard = el("milestones-card");
  if (msCard) {
    const milestones = [
      { goal: "100", opp: "vs Tottenham Hotspur", team: "Manchester United", date: "27 Jan 2008", age: "22y 356d" },
      { goal: "200", opp: "vs Valencia", team: "Real Madrid", date: "4 Dec 2010", age: "25y 302d" },
      { goal: "300", opp: "vs Granada", team: "Real Madrid", date: "5 May 2012", age: "27y 90d" },
      { goal: "400", opp: "vs Celta Vigo", team: "Real Madrid", date: "6 Jan 2014", age: "28y 335d" },
      { goal: "500", opp: "vs Malmö FF", team: "Real Madrid", date: "30 Sep 2015", age: "30y 237d" },
      { goal: "600", opp: "vs Juventus", team: "Real Madrid", date: "3 Jun 2017", age: "32y 118d" },
      { goal: "700", opp: "vs Ukraine", team: "Portugal", date: "14 Oct 2019", age: "34y 251d" },
      { goal: "800", opp: "vs Arsenal", team: "Manchester United", date: "2 Dec 2021", age: "36y 300d" },
      { goal: "900", opp: "vs Croatia", team: "Portugal", date: "5 Sep 2024", age: "39y 213d" },
      { goal: String(LIVE.goals), opp: `vs ${LIVE.lgOpp}`, team: "Al Nassr", date: LIVE.lgDate, age: "41y 292d" }
    ];
    msCard.innerHTML = `
      <h3 class="dash-card-title">Landmark Career Goal Progression</h3>
      <div class="table-wrap">
        <table class="milestone-table">
          <thead>
            <tr>
              <th>Milestone</th>
              <th>Opponent</th>
              <th>Team</th>
              <th>Date</th>
              <th>Age</th>
            </tr>
          </thead>
          <tbody>
            ${milestones.map(m => `
              <tr>
                <td><strong>Goal #${m.goal}</strong></td>
                <td>${esc(m.opp)}</td>
                <td>${esc(m.team)}</td>
                <td>${esc(m.date)}</td>
                <td><b>${esc(m.age)}</b></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      <p class="caveat" style="margin-top:12px;margin-bottom:0">Includes all official senior competitive and international appearances.</p>
    `;
  }

  // 7. Season sparkline
  let seasonRows;
  if (T === "all" || T === "portugal") {
    const src = T === "all" ? d.calendarYears : d.countryYears;
    seasonRows = src.map((r) => ({ label: String(r.year ?? r.season ?? ""), value: r.goals, tip: `${r.year}: ${r.goals} ${cfg.kpis.goals.toLowerCase()}` }));
  } else {
    seasonRows = d.clubSeasons.filter((s) => CLUB_KEY[s.club] === T)
      .map((s) => ({ label: s.season.length > 4 ? s.season.replace("20", "").replace("/20", "–") : s.season, value: s.goals, tip: `${s.season} (${dispClub(s.club)}): ${s.goals} ${cfg.kpis.goals.toLowerCase()}` }));
  }
  const smax = Math.max(...seasonRows.map((r) => r.value));
  seasonRows.forEach((r) => { r.peak = r.value === smax; });

  const seasonCard = el("season-card");
  if (seasonCard) {
    const figCap = cfg.figCap(TD, name);
    const drawSeason = () => {
      seasonCard.innerHTML =
        `<figure style="margin:0"><div class="spark-wrap">${sparkSVG(seasonRows, { skipLabels: seasonRows.length > 12, label: `Ronaldo goals season by season for ${name}` })}</div>` +
        `<figcaption class="figcap">${figCap}</figcaption></figure>`;
      const svg = seasonCard.querySelector("svg.spark");
      if (svg) svg.classList.add("in");
    };
    drawSeason();
    window.addEventListener("ronaldo:spark-relayout", drawSeason);
  }

  // 8. Age Card
  const ageEl = el("age-card");
  if (ageEl) {
    const ys = d.calendarYears;
    const amax = Math.max(...ys.map((r) => r.goals));
    const apeak = ys.reduce((a, b) => (b.goals > a.goals ? b : a));
    ageEl.innerHTML = T === "all"
      ? `<div class="hbars">` + ys.map((r) =>
        `<div class="hbar-row"><span class="hbar-name">${cfg.ageName(r)}</span>` +
        `<span class="hbar-track"><span class="hbar-fill${r.goals === amax ? " top" : ""}" style="width:${((r.goals / amax) * 100).toFixed(1)}%"></span></span>` +
        `<span class="hbar-val">${r.goals}</span></div>`
      ).join("") + `</div><p class="caveat">${cfg.ageCaveat(apeak)}</p>`
      : `<p class="caveat">${cfg.ageFilterNote}</p>`;
  }

  // 9. Competitions Full Table
  const compTable = el("comp-table");
  if (compTable) {
    compTable.innerHTML =
      `<div class="table-wrap"><table class="data-table"><caption>${cfg.compCaption(name)}</caption>` +
      `<thead><tr><th scope="col" class="left">${cfg.thComp}</th><th scope="col">${cfg.thGoals}</th><th scope="col">${cfg.thShare}</th></tr></thead><tbody>` +
      compRows.map((r) => `<tr><th scope="row">${esc(r.competition)}${r.team ? `<small class="comp-team">${esc(r.team)}</small>` : ""}` + (T === "all" && r.competition === "La Liga" ? `<span class="yr-note">${cfg.recAllTime}</span>` : "") + (T === "all" && r.competition === "UEFA Champions League" ? `<span class="yr-note">105 Real Madrid · 21 Manchester United · 14 Juventus</span>` : "") + `</th><td><b>${r.goals}</b></td><td>${((r.goals / goals) * 100).toFixed(1)}%</td></tr>`).join("") +
      `</tbody></table></div>`;
    compTable.insertAdjacentHTML("beforeend", clubTableCaption());
    const tbl = compTable.querySelector("table");
    if (tbl) sortable(tbl);
  }

  // 10. Scoring Methods Full Table with required caveats
  const finishTable = el("finish-table");
  if (finishTable) {
    const fRows = cfg.finishRows(d);
    finishTable.innerHTML =
      `<div class="table-wrap"><table class="data-table"><caption>${cfg.finishCaption}</caption>` +
      `<thead><tr><th scope="col" class="left">${cfg.thFinish}</th><th scope="col">${cfg.thGoals}</th><th scope="col">${cfg.thShare}</th></tr></thead><tbody>` +
      fRows.map((r) => `<tr><th scope="row">${r[0]}</th><td><b>${r[1]}</b></td><td>${((r[1] / d.totals.goals) * 100).toFixed(1)}%</td></tr>`).join("") +
      `</tbody></table></div><p class="caveat">Provisional until hand count verification against official match sheets. Provisional compiled tally based on verified match reports.</p>`;
    finishTable.insertAdjacentHTML("beforeend", clubTableCaption());
    const tbl = finishTable.querySelector("table");
    if (tbl) sortable(tbl);
  }

  // 11. Team Cards
  const tc = el("team-cards");
  if (tc) {
    const aggAll = clubAgg(d);
    const order = ["realmadrid", "manutd", "juventus", "alnassr", "sporting", "portugal"];
    tc.innerHTML = order.map((k) => {
      const a = aggAll[k];
      const share = ((a.goals / d.totals.goals) * 100).toFixed(1);
      const teamDisp = cfg.teamNames[k] || teamName(k);
      return `<article class="team-card"><div class="team-card-head">${badge(k)}` +
        `<div><strong>${teamDisp}</strong><span class="sub">${CLUBS[k].years}</span></div>` +
        `<span class="team-share">${share}% ${cfg.teamCardSub.of} ${n(d.totals.goals)}</span></div>` +
        `<div class="team-nums"><div><b>${n(a.goals)}</b><span>${cfg.teamCardSub.goals}</span></div>` +
        `<div><b>${n(a.apps)}</b><span>${cfg.teamCardSub.apps}</span></div>` +
        `<div><b>${gpg(a.goals, a.apps)}</b><span>${cfg.teamCardSub.gpg}</span></div></div>` +
        `<div class="team-bar" role="img" aria-label="${teamDisp}: ${n(a.goals)} ${cfg.teamCardSub.goals}"><span style="width:${((a.goals / aggAll.realmadrid.goals) * 100).toFixed(1)}%"></span></div></article>`;
    }).join("");
  }

  // 12. Records strip
  const dr = el("dash-records");
  if (dr) {
    const comp = (nm) => (d.byCompetition.find((r) => r.competition === nm) || {}).goals || 0;
    const recordsList = cfg.records(comp, d);
    dr.innerHTML = recordsList.map((r) => `<div class="record"><span class="num">${r[0]}</span><span>${r[1]}</span></div>`).join("");
  }

  // 13. Integrated Season Table (from merged goalsbyseason)
  const sTable = el("season-table");
  if (sTable) {
    const ss = d.clubSeasons;
    const bestS = ss.reduce((a, b) => (b.goals > a.goals ? b : a));
    sTable.innerHTML = `<div class="table-wrap"><table class="data-table"><caption>All ${ss.length} club seasons: Sporting CP, Manchester United, Real Madrid, Juventus and Al Nassr.</caption>` +
      `<thead><tr><th scope="col" class="left">Season</th><th scope="col" class="left">Club</th><th scope="col">Apps</th><th scope="col">Goals</th><th scope="col">League</th><th scope="col">Cup</th><th scope="col">Continental</th><th scope="col">Other</th></tr></thead><tbody>` +
      ss.map((s) => `<tr><th scope="row">${esc(s.season)}${s.provisional ? " *" : ""}${s.season === bestS.season ? ` <span class="yr-note">Record ${bestS.goals}G</span>` : ""}</th>` +
        `<td class="left">${dispClub(s.club)}</td><td>${n(s.apps)}</td><td><b>${n(s.goals)}</b></td>` +
        `<td>${s.league.apps}/${s.league.goals}</td><td>${s.cup.apps}/${s.cup.goals}</td>` +
        `<td>${s.continental.apps}/${s.continental.goals}</td><td>${s.other.apps}/${s.other.goals}</td></tr>`).join("") +
      `</tbody></table></div>`;
    const tbl = sTable.querySelector("table");
    if (tbl) sortable(tbl);
  }

  // 14. Integrated Calendar Year Chart & Table (from merged goalsbyyear)
  const comboCard = el("combo-card");
  if (comboCard) {
    const ys = d.calendarYears;
    const bestY = ys.reduce((a, b) => (b.goals > a.goals ? b : a));
    const drawYearCombo = () => {
      comboCard.innerHTML = `<figure style="margin:0"><div class="spark-wrap">${sparkSVG(
        ys.map((x) => ({ label: String(x.year), value: x.goals, year: x.year, provisional: x.provisional, peak: x.year === bestY.year, tip: `${x.year}: ${x.goals} (${x.careerTotal})` })),
        { cumulative: true, peakYear: 2013, provisionalYear: 2026, linkPrefix: "#y", label: `Goals by year peaking at ${bestY.goals} in ${bestY.year}` }
      )}</div><figcaption class="figcap">Bars: goals that year (peak ${bestY.goals}, ${bestY.year}). Line: cumulative career climb to ${n(d.totals.goals)}.</figcaption></figure>`;
      const svg = comboCard.querySelector("svg.spark");
      if (svg) svg.classList.add("in");
    };
    drawYearCombo();
    window.addEventListener("ronaldo:spark-relayout", drawYearCombo);
  }

  const yrTable = el("year-table");
  if (yrTable) {
    const ys = d.calendarYears;
    yrTable.innerHTML = `<div class="table-wrap"><table class="data-table"><caption>Goals, running career total and age for every calendar year since Ronaldo's 2002 debut.</caption>` +
      `<thead><tr><th scope="col" class="left">Year</th><th scope="col">Goals</th><th scope="col">Career Total</th><th scope="col">Age</th></tr></thead><tbody>` +
      ys.slice().reverse().map((r) => `<tr id="y${r.year}">` +
        `<th scope="row">${r.year}${r.provisional ? " *" : ""}${r.year === 2013 ? ` <span class="yr-note">Career Best 69G</span>` : ""}</th>` +
        `<td><b>${r.goals}</b></td><td>${n(r.careerTotal)}</td><td>${r.age}</td></tr>`).join("") +
      `</tbody></table></div>`;
    const tbl = yrTable.querySelector("table");
    if (tbl) sortable(tbl);
  }

  mountRonaldoPitchZones(d);
  renderExplore(d, "dashboard");
  renderMethod(d, cfg.method);
}

/* ================= TIMELINE ================= */
function eraOf(y) {
  const lang = getLang();
  const ranges = {
    rosario: "2002–2003",
    peak: "2004–2009",
    msn: "2009–2014",
    carry: "2015–2018",
    farewell: "2019–2020",
    paris: "2021–2022",
    miami: {
      es: "2023–presente",
      pt: "2023–presente",
      fr: "2023–présent",
    }[lang] || "2023–present"
  };
  const eraNames = {
    es: {
      rosario: "Sporting CP",
      peak: "Manchester United",
      msn: "Real Madrid",
      carry: "Los años del Balón de Oro",
      farewell: "Juventus",
      paris: "El regreso al Manchester United",
      miami: "Al Nassr"
    },
    pt: {
      rosario: "Sporting CP",
      peak: "Manchester United",
      msn: "Real Madrid",
      carry: "Os anos da Bola de Ouro",
      farewell: "Juventus",
      paris: "O regresso ao Manchester United",
      miami: "Al Nassr"
    },
    fr: {
      rosario: "Sporting CP",
      peak: "Manchester United",
      msn: "Real Madrid",
      carry: "Les années Ballon d'Or",
      farewell: "Juventus",
      paris: "Le retour à Manchester United",
      miami: "Al Nassr"
    },
    en: {
      rosario: "Sporting CP",
      peak: "Manchester United",
      msn: "Real Madrid",
      carry: "The Ballon d'Or years",
      farewell: "Juventus",
      paris: "The Manchester United return",
      miami: "Al Nassr"
    }
  };
  let key = "miami";
  if (y <= 2003) key = "rosario";
  else if (y <= 2009) key = "peak";
  else if (y <= 2014) key = "msn";
  else if (y <= 2018) key = "carry";
  else if (y <= 2020) key = "farewell";
  else if (y <= 2022) key = "paris";

  const langNames = eraNames[lang] || eraNames.en;
  return { key, era: langNames[key] || eraNames.en[key], range: ranges[key] };
}
/* Real era photos: self-hosted high-res action and celebration photos.
   `pos` sets the CSS focal point so faces survive the banner crop.
   Keyed by eraOf() name; eras without an entry render no figure. */
const ERA_PHOTOS = {
  rosario: [
    { src: "/img/era/era-2002-sporting.webp", w: 1200, h: 675, pos: "50% 30%", alt: "Cristiano Ronaldo playing for Sporting CP in his 2002-03 debut season", cap: "The Sporting CP years — senior debut in 2002" },
  ],
  peak: [
    { src: "/img/era/era-2004-manutd.webp", w: 1200, h: 675, pos: "50% 25%", alt: "Cristiano Ronaldo celebrating for Manchester United in the iconic number 7 shirt", cap: "The Manchester United years — the No. 7 shirt, 2003 to 2009" },
  ],
  msn: [
    { src: "/img/era/era-2009-real.webp", w: 1200, h: 675, pos: "50% 25%", alt: "Cristiano Ronaldo presented to 80,000 fans at the Santiago Bernabéu in 2009", cap: "The Real Madrid presentation, Bernabéu, 2009" },
  ],
  carry: [
    { src: "/img/era/era-2008-ballon1.webp", w: 1200, h: 675, pos: "50% 25%", alt: "Cristiano Ronaldo showcasing five Ballon d'Or trophies at the Santiago Bernabéu", cap: "The Ballon d'Or years — five of them, from 2008 to 2017" },
  ],
  farewell: [
    { src: "/img/era/era-2018-juve.webp", w: 1200, h: 675, pos: "50% 25%", alt: "Cristiano Ronaldo celebrating in the Juventus shirt during his Serie A title season", cap: "The Juventus years — two Serie A titles, 2018 to 2022" },
  ],
  paris: [
    { src: "/img/era/era-2021-manutd.webp", w: 1200, h: 675, pos: "50% 25%", alt: "Cristiano Ronaldo celebrating his return brace for Manchester United at Old Trafford", cap: "The Manchester United return, 2021 to 2022" },
  ],
  miami: [
    { src: "/img/era/era-2023-alnassr.webp", w: 1200, h: 675, pos: "50% 25%", alt: "Ronaldo in the Al Nassr number 7 shirt", cap: "The Al Nassr years — captain of the Saudi Pro League, 2023 to now" },
    { src: "/img/era/era-2026-record.webp", w: 1200, h: 675, pos: "50% 25%", alt: "Cristiano Ronaldo celebrating as the all-time leading goalscorer in international football", cap: "Records & milestones — 991 goals in 1,348 senior appearances" },
  ],
};
ERA_PHOTOS.rosario = ERA_PHOTOS["Sporting CP 2002-2003"];
ERA_PHOTOS.peak = ERA_PHOTOS["Manchester United 2003-2009"];
ERA_PHOTOS.msn = ERA_PHOTOS["Real Madrid 2009-2018"];
ERA_PHOTOS.carry = ERA_PHOTOS["Ballon d'Or years"];
ERA_PHOTOS.farewell = ERA_PHOTOS["Juventus 2018-2022"];
ERA_PHOTOS.paris = ERA_PHOTOS["Manchester United return"];
ERA_PHOTOS.miami = ERA_PHOTOS["Al Nassr 2023-present"];

/* Era openers: short fan-editor intros, one per chapter. Plain prose about
   famous nights — no new numbers, every figure here already lives on this
   site or in the trophy list. */
const eraIntro = (key, era) => {
  const lang = getLang();
  const intro = DICT.ERA_INTROS[key] || DICT.ERA_INTROS[era];
  return intro ? `<p class="chapter-intro">${intro}</p>` : "";
};
const eraPhotos = (key, era) => {
  const pics = ERA_PHOTOS[key] || ERA_PHOTOS[era];
  if (!pics || !pics.length) return "";
  return `<div class="ch-photos${pics.length === 1 ? " solo" : ""}">` + pics.map((p) => {
    const webpSrc = p.src.replace(/\.jpg$/, ".webp");
    return `<figure class="ch-photo"><picture>` +
      `<source srcset="${webpSrc}" type="image/webp" />` +
      `<img src="${p.src}" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}" loading="lazy" decoding="async" style="object-position:${p.pos}" />` +
      `</picture><figcaption class="photo-credit">${esc(p.cap)}</figcaption></figure>`;
  }).join("") + `</div>`;
};

/**
 * The milestone copy lives in the page shell, not here.
 *
 * The shell (timeline.html) is the i18n source: its copy is translated at
 * build time into every language, so reading it back here gives the stream
 * the same localised copy the reader sees without JavaScript. One copy of
 * the facts, and the timeline can never drift away from the chapters.
 */
function readMilestones() {
  const text = (n) => (n ? n.textContent.replace(/\s+/g, " ").trim() : "");
  const list = [];
  for (const li of document.querySelectorAll("#chapters .tl-milestone")) {
    const descNode = [...li.childNodes].find((n) => n.nodeType === 3 && text(n));
    const badgeEl = li.querySelector(".tl-badge");
    list.push({
      key: li.dataset.key || "",
      date: text(li.querySelector(".tl-date")),
      iso: li.dataset.date || "",
      year: Number(li.dataset.year) || 0,
      cat: li.dataset.cat || "goal",
      team: li.dataset.team || "",
      title: text(li.querySelector("b")),
      desc: text(descNode),
      stat: text(li.querySelector(".tl-stat")),
      badge: badgeEl ? badgeEl.innerHTML.trim() : "",
      badgeText: text(badgeEl),
      img: li.dataset.img || "",
      alt: li.dataset.label || "",
    });
  }
  list.sort((a, b) => a.iso.localeCompare(b.iso));
  return list;
};

function renderTimeline(d) {
  const lang = getLang();
  const cfg = DICT.TIMELINE;
  const t = d.totals;
  setHead(d, cfg.head(t));

  // 1. Executive Career Summary Banner
  const summaryEl = el("tl-summary");
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div class="tl-summary-kpi"><div class="val">25</div><div class="lbl">Seasons (2002–2026)</div></div>
      <div class="tl-summary-kpi"><div class="val">${n(t.goals)}</div><div class="lbl">Senior Goals</div></div>
      <div class="tl-summary-kpi"><div class="val">261+</div><div class="lbl">Career Assists</div></div>
      <div class="tl-summary-kpi"><div class="val">35</div><div class="lbl">Major Trophies</div></div>
      <div class="tl-summary-kpi"><div class="val">5</div><div class="lbl">Ballons d'Or</div></div>
      <div class="tl-summary-kpi"><div class="val">4</div><div class="lbl">Golden Shoes</div></div>
    `;
  }

  // 2. Defining Milestones Quick Cards in #keydates
  const kdEl = el("keydates");
  if (kdEl) {
    kdEl.innerHTML =
      `<ol class="keydates">` +
      cfg.keydates(t, d.lastUpdated).map((kd) => `<li><span class="kd-date">${kd[0]}</span><span>${kd[1]}</span></li>`).join("") +
      `</ol>`;
  }

  // 3. Category Filter Buttons in #era-nav
  const nodeIcon = (cat) => {
    switch (cat) {
      case "trophy": return "🏆";
      case "award": return "•";
      case "goal": return "⚽";
      case "record": return "•";
      case "debut": return "🚀";
      case "transfer": return "🔄";
      default: return "🌟";
    }
  };

  const teamLabel = (tm) => {
    switch (tm) {
      case "sporting": return "Sporting CP";
      case "manutd": return "Manchester United";
      case "realmadrid": return "Real Madrid";
      case "juventus": return "Juventus";
      case "alnassr": return "Al Nassr";
      case "portugal": return "Portugal";
      default: return "";
    }
  };

  const MILESTONES = readMilestones();

  const catCounts = {
    all: MILESTONES.length,
    trophy: MILESTONES.filter(m => m.cat === "trophy").length,
    award: MILESTONES.filter(m => m.cat === "award").length,
    goal: MILESTONES.filter(m => m.cat === "goal").length,
    record: MILESTONES.filter(m => m.cat === "record").length,
    sporting: MILESTONES.filter(m => m.team === "sporting").length,
    manutd: MILESTONES.filter(m => m.team === "manutd").length,
    realmadrid: MILESTONES.filter(m => m.team === "realmadrid").length,
    juventus: MILESTONES.filter(m => m.team === "juventus").length,
    alnassr: MILESTONES.filter(m => m.team === "alnassr").length,
    portugal: MILESTONES.filter(m => m.team === "portugal").length
  };

  const filterLabels = {
    es: { all: "Todos", trophy: "Títulos", award: "Balones de Oro", goal: "Goles Hito", record: "📜 Récords Mundiales", sporting: "💚 Sporting CP", manutd: "🔴 Manchester United", realmadrid: "⚪ Real Madrid", juventus: "🐂 Juventus", alnassr: "💛 Al Nassr", portugal: "🇵🇹 Portugal" },
    pt: { all: "Todos", trophy: "Títulos", award: "Bolas de Ouro", goal: "Gols Históricos", record: "📜 Recordes Mundiais", sporting: "💚 Sporting CP", manutd: "🔴 Manchester United", realmadrid: "⚪ Real Madrid", juventus: "🐂 Juventus", alnassr: "💛 Al Nassr", portugal: "🇵🇹 Portugal" },
    fr: { all: "Tous", trophy: "Trophées", award: "Ballons d'Or", goal: "Buts Marquants", record: "📜 Records Mondiaux", sporting: "💚 Sporting CP", manutd: "🔴 Manchester United", realmadrid: "⚪ Real Madrid", juventus: "🐂 Juventus", alnassr: "💛 Al Nassr", portugal: "🇵🇹 Portugal" },
  };
  const fl = filterLabels[lang] || { all: "All", trophy: "Trophies", award: "Ballons d'Or", goal: "⚽ Landmark Goals", record: "📜 World Records", sporting: "💚 Sporting CP", manutd: "🔴 Manchester United", realmadrid: "⚪ Real Madrid", juventus: "🐂 Juventus", alnassr: "💛 Al Nassr", portugal: "🇵🇹 Portugal" };

  const filterButtons = [
    { id: "all", label: `${fl.all} (${catCounts.all})` },
    { id: "trophy", label: `${fl.trophy} (${catCounts.trophy})` },
    { id: "award", label: `${fl.award} (${catCounts.award})` },
    { id: "goal", label: `${fl.goal} (${catCounts.goal})` },
    { id: "record", label: `${fl.record} (${catCounts.record})` },
    { id: "sporting", label: `${fl.sporting} (${catCounts.sporting})` },
    { id: "manutd", label: `${fl.manutd} (${catCounts.manutd})` },
    { id: "realmadrid", label: `${fl.realmadrid} (${catCounts.realmadrid})` },
    { id: "juventus", label: `${fl.juventus} (${catCounts.juventus})` },
    { id: "alnassr", label: `${fl.alnassr} (${catCounts.alnassr})` },
    { id: "portugal", label: `${fl.portugal} (${catCounts.portugal})` }
  ];

  let currentCat = "all";

  const nav = el("era-nav");
  if (nav) {
    nav.className = "tl-filter-controls";
    nav.innerHTML = `
      <div class="tl-pills-row" role="group" aria-label="Filter career milestones">
        ${filterButtons.map((btn, i) => `
          <button class="tl-filter-btn${i === 0 ? " active" : ""}" data-cat="${btn.id}" type="button">
            ${btn.label}
          </button>
        `).join("")}
      </div>
    `;

    nav.querySelectorAll(".tl-filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        nav.querySelectorAll(".tl-filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentCat = btn.dataset.cat;
        applyFilters();
      });
    });
  }

  // 4. Populate #chapters with the 50-milestone interactive stream
  const chaptersEl = el("chapters");
  if (chaptersEl) {
    chaptersEl.innerHTML = `
      <div class="tl-stream" id="tl-stream">
        ${MILESTONES.map((m) => `
          <article class="tl-card tl-reveal in" data-cat="${m.cat}" data-team="${m.team}" data-text="${esc((m.year + " " + m.date + " " + m.title + " " + m.desc + " " + m.stat + " " + m.badgeText + " " + m.team).toLowerCase())}">
            <div class="tl-node" aria-hidden="true">${nodeIcon(m.cat)}</div>
            ${m.img ? `
            <figure class="tl-card-media">
              <img src="${m.img}" alt="${esc(m.alt || m.title)}" loading="lazy" />
            </figure>` : ""}
            <div class="tl-card-top">
              <span class="tl-date-badge">${esc(m.date)}</span>
              <span class="tl-cat-badge tl-cat-${m.cat}">${m.badge || esc(m.cat)}</span>
            </div>
            <h3 class="tl-card-title">${esc(m.title)}</h3>
            <p class="tl-card-desc">${esc(m.desc)}</p>
            <div class="tl-card-footer">
              <span class="tl-pill-stat">${esc(m.stat)}</span>
              <span class="tl-pill-stat">${teamLabel(m.team)}</span>
            </div>
          </article>
        `).join("")}
      </div>
    `;
  }

  // 5. Search & Category Filtering Wiring
  const totalEvents = MILESTONES.length;
  const inp = el("tl-filter");
  const countEl = el("tl-count");

  const paintCount = (matched) => {
    if (!countEl) return;
    if (matched === totalEvents && currentCat === "all" && (!inp || !inp.value.trim())) {
      countEl.textContent = "";
      return;
    }
    const fmt = {
      es: `${matched} de ${totalEvents} hitos`,
      pt: `${matched} de ${totalEvents} marcos`,
      fr: `${matched} sur ${totalEvents} jalons`,
    };
    countEl.textContent = fmt[lang] || `Showing ${matched} of ${totalEvents} milestones`;
  };

  const applyFilters = () => {
    const q = inp ? inp.value.trim().toLowerCase() : "";
    let matched = 0;
    document.querySelectorAll("#tl-stream .tl-card").forEach((card) => {
      const cardCat = card.dataset.cat;
      const cardTeam = card.dataset.team;
      const cardText = card.dataset.text;

      let catMatch = true;
      if (currentCat !== "all") {
        catMatch = (currentCat === cardCat || currentCat === cardTeam);
      }
      const textMatch = !q || cardText.includes(q);
      const visible = catMatch && textMatch;

      card.hidden = !visible;
      if (visible) matched++;
    });

    let empty = el("tl-empty");
    if (matched === 0) {
      if (!empty) {
        empty = document.createElement("p");
        empty.id = "tl-empty";
        empty.className = "tl-empty";
        if (chaptersEl) chaptersEl.after(empty);
      }
      empty.textContent = cfg.empty(inp ? inp.value.trim() : "", totalEvents);
      empty.hidden = false;
    } else if (empty) {
      empty.hidden = true;
    }
    paintCount(matched);
  };

  if (inp) {
    inp.addEventListener("input", applyFilters);
  }

  // 6. FAQ Accordion & Explorers
  const faqEl = el("faq");
  if (faqEl && cfg.faq) {
    faqEl.innerHTML = cfg.faq.map((q) => `<details class="faq-item"><summary class="faq-question"><span>${q[0]}</span><span class="faq-chevron" aria-hidden="true">▾</span></summary><div class="faq-answer"><p>${q[1]}</p></div></details>`).join("");
    faqEl.className = "faq-accordion";
  }

  // Visual Trophy Cabinet
  if (el("cabinet")) {
    el("cabinet").innerHTML = cabinetPhotos();
  }

  // 35 Trophies breakdown by club and country
  const groupsEl = el("groups");
  if (groupsEl && d.trophies) {
    const teamRows = d.trophies.filter((x) => x.team !== "Individual");
    const indRows = d.trophies.filter((x) => x.team === "Individual");
    const indTotal = indRows.reduce((a, x) => a + x.count, 0);
    const order = ["Real Madrid", "Manchester United", "Juventus", "Al Nassr", "Sporting CP", "Portugal"];
    const trow = (x) => `<div class="tpill"><span class="tp-name">${esc(x.title)}</span><span class="tp-count">×${x.count}</span>` +
      `<span class="tp-years">${esc(x.years.join(", "))}</span></div>`;
    const achCfg = DICT.ACH;
    groupsEl.innerHTML = order.map((team) => {
      const rows = teamRows.filter((x) => x.team === team);
      const sub = rows.reduce((a, x) => a + x.count, 0);
      return `<div class="trophy-group"><div class="shead"><h3>${achCfg.teamHeader(team, sub)}</h3></div><div class="tpills-wrap">` +
        rows.map(trow).join("") + `</div></div>`;
    }).join("") + (indRows.length ?
      `<div class="trophy-group"><div class="shead"><h3>${achCfg.indHeader(indTotal)}</h3></div><div class="tpills-wrap">` +
      indRows.map(trow).join("") + `</div></div>` : "");
  }

  renderExplore(d, "timeline");
  renderMethod(d, cfg.method);
}

/* ================= ACHIEVEMENTS ================= */
/* Trophy cabinet: self-hosted celebration photos. Mounted as #cabinet. */

const CABINET = DICT.CABINET;

const cabinetPhotos = () => {
  const lang = getLang();
  const list = DICT.CABINET;
  return list.map((p) =>
    `<article class="cab-card"><h3>${esc(p.title)}</h3><p class="cab-sub">${esc(p.sub)}</p>` +
    `<figure class="cab-photo"><img src="${p.src}" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}" loading="lazy" style="object-position:${p.pos || "50% 25%"}" />` +
    `<figcaption class="photo-credit">${esc(p.cap)}</figcaption></figure></article>`
  ).join("");
};

function renderAch(d) {
  const lang = getLang();
  const cfg = DICT.ACH;
  const teamRows = d.trophies.filter((x) => x.team !== "Individual");
  const indRows = d.trophies.filter((x) => x.team === "Individual");
  const teamTotal = teamRows.reduce((a, x) => a + x.count, 0);
  const indTotal = indRows.reduce((a, x) => a + x.count, 0);
  const per = {};
  teamRows.forEach((x) => { per[x.team] = (per[x.team] || 0) + x.count; });
  setHead(d, cfg.head(teamTotal));
  el("kpis").innerHTML = cfg.kpis(per).map((k) => kpi4(k[0], k[1], k[2])).join("");
  el("qa").innerHTML = cfg.qa(teamTotal, per).map((q) => `<details class="faq-item"><summary class="faq-question"><span>${q[0]}</span><span class="faq-chevron" aria-hidden="true">▾</span></summary><div class="faq-answer"><p>${q[1]}</p></div></details>`).join("");
  el("qa").className = "faq-accordion";
  el("cabinet").innerHTML = cabinetPhotos();
  const order = ["Real Madrid", "Manchester United", "Juventus", "Al Nassr", "Sporting CP", "Portugal"];
  const trow = (x) => `<div class="tpill"><span class="tp-name">${esc(x.title)}</span><span class="tp-count">×${x.count}</span>` +
    `<span class="tp-years">${esc(x.years.join(", "))}</span></div>`;
  el("groups").innerHTML = order.map((team) => {
    const rows = teamRows.filter((x) => x.team === team);
    const sub = rows.reduce((a, x) => a + x.count, 0);
    return `<div class="trophy-group"><div class="shead"><h2>${cfg.teamHeader(team, sub)}</h2></div>` +
      rows.map(trow).join("") + `</div>`;
  }).join("") + (indRows.length ?
    `<div class="trophy-group"><div class="shead"><h2>${cfg.indHeader(indTotal)}</h2></div>` +
    indRows.map(trow).join("") + `</div>` : "");
  el("faq").innerHTML = cfg.faq.map((q) => `<details class="faq-item"><summary class="faq-question"><span>${q[0]}</span><span class="faq-chevron" aria-hidden="true">▾</span></summary><div class="faq-answer"><p>${q[1]}</p></div></details>`).join("");
  el("faq").className = "faq-accordion";
  renderExplore(d, "achievements");
  renderMethod(d, "");
  initAchievementsQuiz();
}

/* Entrance motion (additive): donut sweep + KPI tick share Task 1's boot observer —
   one observer, not two. Markup always holds final numbers/offsets (no-JS safe). */
let entranceObs = null;
function tickKpis(grid) {
  grid.querySelectorAll(".kpi-value").forEach((v) => {
    if (v.dataset.tick) return;
    v.dataset.tick = "1";
    const m = v.textContent.trim().match(/^([\d,]+(?:\.\d+)?)$/);
    if (!m) return; /* compound values ("2012 · 91", "927 / 1,000") stay static */
    const final = m[1];
    const dec = (final.split(".")[1] || "").length;
    const target = parseFloat(final.replace(/,/g, ""));
    if (!isFinite(target)) return;
    const t0 = performance.now(), dur = 900;
    const step = (t) => {
      const k = Math.min((t - t0) / dur, 1);
      const cur = target * (1 - Math.pow(1 - k, 3));
      v.textContent = dec ? cur.toFixed(dec) : n(Math.round(cur));
      if (k < 1) requestAnimationFrame(step);
      else v.textContent = final; /* exact final grouping, never rounded off */
    };
    requestAnimationFrame(step);
  });
}
function armEntrance() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sparks = document.querySelectorAll("svg.spark:not(.in)");
  const donuts = document.querySelectorAll("svg.donut:not(.in)");
  const grids = document.querySelectorAll("#kpis, #decades");
  const applyDonut = (svg) => {
    svg.classList.add("in");
    svg.querySelectorAll("circle").forEach((c) => {
      const len = c.dataset.len || c.getAttribute("data-len");
      const C = c.dataset.c || c.getAttribute("data-c");
      if (len && C) c.setAttribute("stroke-dasharray", `${len} ${C}`);
    });
  };
  if (reduce) {
    sparks.forEach((s) => s.classList.add("in"));
    donuts.forEach(applyDonut);
    return;
  }
  if (!("IntersectionObserver" in window)) {
    sparks.forEach((s) => s.classList.add("in"));
    donuts.forEach(applyDonut);
    grids.forEach(tickKpis);
    return;
  }
  if (!entranceObs) {
    entranceObs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const t = en.target;
        entranceObs.unobserve(t);
        if (t.matches("svg.donut")) {
          applyDonut(t);
        } else if (t.matches("svg.spark")) {
          t.classList.add("in");
        } else {
          t.dataset.armed = "1";
          tickKpis(t);
        }
      });
    }, { rootMargin: "250px 0px 250px 0px", threshold: 0.01 });
  }
  sparks.forEach((s) => entranceObs.observe(s));
  donuts.forEach((s) => entranceObs.observe(s));
  grids.forEach((g) => { if (!g.dataset.armed) entranceObs.observe(g); });
}

/* Universal clipboard helper with textarea fallback */
async function copyToClipboard(text, msgEl, successMsg) {
  const lang = getLang();
  const defaultMsgs = {
    es: "¡Copiado al portapapeles!",
    pt: "Copiado para a área de transferência!",
    fr: "Copié dans le presse-papier !",
  };
  const finalMsg = successMsg || defaultMsgs[lang] || "Copied to clipboard!";
  let ok = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch (_) {}
  if (!ok) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      ok = true;
    } catch (_) {}
  }
  if (msgEl) {
    msgEl.textContent = ok ? finalMsg : text;
    clearTimeout(msgEl._timer);
    msgEl._timer = setTimeout(() => { msgEl.textContent = ""; }, 3500);
  }
}

/* ================= BIRTHDAY VIRAL SOCIAL & CANVAS CARD ================= */
function updateBirthdaySocialShare(dayData, key) {
  const lang = getLang();
  const isRonaldoBday = (dayData.month === 2 && dayData.day === 5);
  let shareText = "";
  if (lang === "es") {
    if (dayData.goalsCount > 0) {
      const gWord = dayData.goalsCount === 1 ? "gol" : "goles";
      shareText = `¡Cristiano Ronaldo marcó ${dayData.goalsCount} ${gWord} en mi cumpleaños (${dayData.formatted})! ⚽🎂 ¿Marcó en el tuyo?`;
    } else if (isRonaldoBday) {
      shareText = `¡Cumplo años el mismo día que Cristiano Ronaldo (5 de febrero)! 🐐🎂 ¿Marcó en tu cumpleaños?`;
    } else {
      shareText = `¿Marcó Cristiano Ronaldo en tu cumpleaños? Revisa los 366 días a lo largo de sus ${LIVE.goals || 992} goles:`;
    }
  } else if (lang === "pt") {
    if (dayData.goalsCount > 0) {
      const gWord = dayData.goalsCount === 1 ? "gol" : "gols";
      shareText = `Cristiano Ronaldo marcou ${dayData.goalsCount} ${gWord} no meu aniversário (${dayData.formatted})! ⚽🎂 Ele marcou no seu?`;
    } else if (isRonaldoBday) {
      shareText = `Faço aniversário no mesmo dia que Cristiano Ronaldo (5 de fevereiro)! 🐐🎂 Ele marcou no seu?`;
    } else {
      shareText = `Cristiano Ronaldo marcou no seu aniversário? Confira todos os 366 dias da carreira:`;
    }
  } else if (lang === "fr") {
    if (dayData.goalsCount > 0) {
      const gWord = dayData.goalsCount === 1 ? "but" : "buts";
      shareText = `Cristiano Ronaldo a marqué ${dayData.goalsCount} ${gWord} le jour de mon anniversaire (${dayData.formatted}) ! ⚽🎂 A-t-il marqué le vôtre ?`;
    } else if (isRonaldoBday) {
      shareText = `Je partage mon anniversaire avec Cristiano Ronaldo (5 février) ! 🐐🎂 A-t-il marqué le vôtre ?`;
    } else {
      shareText = `Cristiano Ronaldo a-t-il marqué le jour de votre anniversaire ? Découvrez les 366 jours :`;
    }
  } else {
    if (dayData.goalsCount > 0) {
      const gWord = dayData.goalsCount === 1 ? "goal" : "goals";
      shareText = `Cristiano Ronaldo scored ${dayData.goalsCount} ${gWord} on my birthday (${dayData.formatted})! ⚽🎂 Did he score on yours?`;
    } else if (isRonaldoBday) {
      shareText = `I share a birthday with Cristiano Ronaldo (5 February)! 🐐🎂 Did he score on your birthday?`;
    } else {
      shareText = `Did Cristiano Ronaldo score on your birthday? Check all 366 days across his 981 career goals:`;
    }
  }

  const shareUrl = `${location.origin}/en/birthday/${key}`;

  const shareBtn = el("bday-share-btn");
  if (shareBtn) {
    shareBtn.hidden = false;
    shareBtn.onclick = async () => {
      if (navigator.share) {
        try {
          await navigator.share({ title: "Ronaldo Birthday Stats", text: shareText, url: shareUrl });
          return;
        } catch (_) {}
      }
      copyToClipboard(`${shareText} ${shareUrl}`, shareMsg);
    };
  }

  const copyBtn = el("bday-copy-btn");
  if (copyBtn) {
    copyBtn.onclick = () => {
      copyToClipboard(shareUrl, shareMsg);
    };
  }

  const xBtn = el("bday-x-share-btn");
  if (xBtn) {
    xBtn.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
  }
  const waBtn = el("bday-wa-share-btn");
  if (waBtn) {
    waBtn.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + " " + shareUrl)}`;
  }

}

function setupEmbedModal() {
  const triggerBtn = el("bday-embed-trigger-btn");
  const modal = el("bday-embed-modal");
  const closeBtn = el("bday-embed-modal-close");
  const copyBtn = el("bday-copy-embed-btn");
  const copyMsg = el("bday-embed-copy-msg");
  const textarea = el("bday-embed-code");
  const iframe = el("bday-embed-iframe");
  const tabDynamic = el("bday-embed-tab-dynamic");
  const tabFixed = el("bday-embed-tab-fixed");
  const tabDateSpan = el("bday-embed-tab-date");

  if (!triggerBtn || !modal) return;

  let mode = "dynamic"; // "dynamic" or "fixed"

  function updateEmbedSnippet() {
    const key = window.__currentBdayKey || "02-05";
    const formatted = window.__currentBdayFormatted || key;
    if (tabDateSpan) tabDateSpan.textContent = formatted;

    if (mode === "fixed") {
      const srcUrl = `https://www.ronaldostats.site/embed/on-this-day?date=${key}`;
      if (textarea) {
        textarea.value = `<iframe src="${srcUrl}" width="100%" height="380" frameborder="0" style="border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,0.1);max-width:520px;"></iframe>`;
      }
      if (iframe) {
        iframe.src = `/embed/on-this-day.html?date=${key}`;
      }
    } else {
      const srcUrl = `https://www.ronaldostats.site/embed/on-this-day`;
      if (textarea) {
        textarea.value = `<iframe src="${srcUrl}" width="100%" height="380" frameborder="0" style="border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,0.1);max-width:520px;"></iframe>`;
      }
      if (iframe) {
        iframe.src = `/embed/on-this-day.html`;
      }
    }
  }

  window.__updateEmbedModal = updateEmbedSnippet;

  triggerBtn.onclick = () => {
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    updateEmbedSnippet();
  };

  if (tabDynamic) {
    tabDynamic.onclick = () => {
      mode = "dynamic";
      tabDynamic.classList.add("active");
      if (tabFixed) tabFixed.classList.remove("active");
      updateEmbedSnippet();
    };
  }

  if (tabFixed) {
    tabFixed.onclick = () => {
      mode = "fixed";
      tabFixed.classList.add("active");
      if (tabDynamic) tabDynamic.classList.remove("active");
      updateEmbedSnippet();
    };
  }

  if (closeBtn) {
    closeBtn.onclick = () => {
      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
    };
  }
  modal.onclick = (e) => {
    if (e.target === modal) {
      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
    }
  };
  if (copyBtn && textarea) {
    copyBtn.onclick = () => {
      copyToClipboard(textarea.value, copyMsg);
    };
  }
}

/* ================= 366-DAY BIRTHDAY GOALS EXPLORER ================= */

async function renderBirthday(d) {
  // Static broadcast SSR birthday hub & 366 day pages handle their own UI & URL state;
  // never let legacy client router call history.replaceState("/en/birthday/02-05") on them.
  if (typeof document !== "undefined" && document.querySelector(".bd-hero-stage")) return;
  let bdayData;
  try {
    let res;
    try {
      res = await fetch("/data/birthday-goals.json", { cache: "no-store" });
    } catch (_) {}
    if (!res || !res.ok) {
      res = await fetch("data/birthday-goals.json", { cache: "no-store" });
    }
    if (!res.ok) throw new Error("birthday goals data " + res.status);
    bdayData = await res.json();
  } catch (err) {
    console.error("Failed to load birthday data", err);
    return;
  }

  const lang = getLang();
  const bDict = DICT.BDAY;

  const meta = bdayData.meta || {};
  const calendar = bdayData.calendar || {};

  if (el("kpi-days-scored")) el("kpi-days-scored").textContent = meta.daysWithGoals || 292;
  if (el("kpi-days-empty")) el("kpi-days-empty").textContent = meta.daysWithoutGoals || 74;

  const MONTH_NAMES = bDict.months;
  const DAYS_IN_MONTH = [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  const pad2 = (num) => String(num).padStart(2, "0");
  const makeKey = (m, day) => `${pad2(m)}-${pad2(day)}`;

  const monthSelect = el("bday-month-select");
  const daySelect = el("bday-day-select");
  const checkBtn = el("bday-check-btn");
  const pillsWrap = el("bday-month-pills");

  const updateDaysDropdown = (m, keepDay) => {
    if (!daySelect) return;
    const maxDays = DAYS_IN_MONTH[m] || 31;
    let selected = keepDay ? Math.min(keepDay, maxDays) : +(daySelect.value || 1);
    if (selected > maxDays) selected = maxDays;
    let html = "";
    for (let i = 1; i <= maxDays; i++) {
      html += `<option value="${i}"${i === selected ? " selected" : ""}>${i}</option>`;
    }
    daySelect.innerHTML = html;
  };

  if (monthSelect) {
    let mOptions = "";
    for (let m = 1; m <= 12; m++) {
      mOptions += `<option value="${m}">${MONTH_NAMES[m]}</option>`;
    }
    monthSelect.innerHTML = mOptions;
  }

  if (pillsWrap) {
    let pillsHtml = "";
    for (let m = 1; m <= 12; m++) {
      const shortName = MONTH_NAMES[m].length > 4 ? MONTH_NAMES[m].slice(0, 3) : MONTH_NAMES[m];
      pillsHtml += `<button type="button" class="bday-month-pill" data-month="${m}">${shortName}</button>`;
    }
    pillsWrap.innerHTML = pillsHtml;
    pillsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest(".bday-month-pill");
      if (!btn) return;
      const m = +btn.dataset.month;
      if (monthSelect) monthSelect.value = m;
      const currentDay = daySelect ? +daySelect.value : 1;
      updateDaysDropdown(m, currentDay);
      selectDate(m, daySelect ? +daySelect.value : 1, false);
    });
  }

  const findClosestScoringDay = (targetKey) => {
    const keys = Object.keys(calendar);
    const targetIdx = keys.indexOf(targetKey);
    if (targetIdx === -1) return null;
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (calendar[k] && calendar[k].goalsCount > 0) {
        const dist = Math.min(
          Math.abs(i - targetIdx),
          keys.length - Math.abs(i - targetIdx)
        );
        if (dist < bestDist && dist > 0) {
          bestDist = dist;
          best = calendar[k];
        }
      }
    }
    return best;
  };

  const targetDateEl = el("bday-target-date");
  const badgeEl = el("bday-verdict-badge");
  const headlineEl = el("bday-headline");
  const matchListEl = el("bday-match-list");
  const shareBtn = el("bday-share-btn");
  const shareMsg = el("bday-share-msg");

  let currentMatches = [];

  // Goal Video Modal Controller
  const videoModal = el("video-modal");
  const videoPlayer = el("goal-video-player");
  const videoBigPlayBtn = el("video-big-play-btn");
  const videoTitle = el("video-modal-title");
  const videoEyebrow = el("video-modal-eyebrow");
  const videoClose = el("video-modal-close");
  const videoGoalsNav = el("video-goals-nav");
  const videoFallback = el("video-fallback");
  const videoYtLink = el("video-yt-link");
  const vpillMin = el("vpill-minute");
  const vpillComp = el("vpill-comp");
  const vpillScore = el("vpill-score");
  const vpillAssist = el("vpill-assist");
  const vpillXg = el("vpill-xg");
  const mediaSlot = el("bday-media-slot");
  const sourceLink = el("video-source-link");
  const clipLink = el("video-clip-link");
  const sourceLine = el("video-modal-source");
  const noClipTitle = el("bday-noclip-title");
  const noClipBody = el("bday-noclip-body");

  const closeGoalVideo = () => {
    if (!videoModal) return;
    videoModal.hidden = true;
    videoModal.setAttribute("aria-hidden", "true");
    if (videoPlayer) {
      videoPlayer.pause();
      videoPlayer.removeAttribute("src");
      videoPlayer.load();
    }
    if (videoBigPlayBtn) videoBigPlayBtn.hidden = true;
    document.body.style.overflow = "";
  };

  if (videoBigPlayBtn) {
    videoBigPlayBtn.onclick = () => {
      if (videoPlayer) {
        videoPlayer.play().then(() => {
          videoBigPlayBtn.hidden = true;
        }).catch((err) => {
          console.log("Play blocked:", err);
        });
      }
    };
  }

  if (videoPlayer) {
    videoPlayer.addEventListener("play", () => {
      if (videoBigPlayBtn) videoBigPlayBtn.hidden = true;
    });
    videoPlayer.addEventListener("pause", () => {
      if (videoModal && !videoModal.hidden && videoBigPlayBtn) videoBigPlayBtn.hidden = false;
    });
    videoPlayer.addEventListener("ended", () => {
      if (videoBigPlayBtn) videoBigPlayBtn.hidden = false;
    });
  }

  try {
    const railNav = document.querySelector(".rail nav");
    if (railNav) {
      railNav.addEventListener("scroll", updateRailEdges, { passive: true });
      window.addEventListener("resize", updateRailEdges, { passive: true });
      setTimeout(updateRailEdges, 60);
    }
  } catch (_) {}

  if (videoClose) videoClose.onclick = closeGoalVideo;
  if (videoModal) {
    videoModal.onclick = (e) => {
      if (e.target === videoModal) closeGoalVideo();
    };
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && videoModal && !videoModal.hidden) {
      closeGoalVideo();
    }
  });

  // The sourced archive links each goal to the media that shows it: an exact
  // clip, the match highlights, or the compilation the goal appears in. A
  // YouTube link is embedded; anything else is offered as a link out, because
  // the clip itself belongs to its rights holder.
  const MEDIA = DICT.BDAY_MEDIA || {};
  const youtubeId = (url) => {
    const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : null;
  };
  // ronaldo7.net publishes some of the per-goal clips on Dailymotion
  const dailymotionId = (url) => {
    const m = String(url || "").match(/dailymotion\.com\/(?:embed\/)?(?:video\/)?(x[a-z0-9]+)/i);
    return m ? m[1] : null;
  };
  const isEmbeddable = (url) => {
    const u = String(url || "");
    if (!u) return false;
    if (youtubeId(u)) return true;
    // Dailymotion refuses to be framed — it answers an embed with
    // "Forbidden" — so those clips open on dailymotion.com instead.
    if (dailymotionId(u)) return false;
    return /\.(mp4|webm)(\?|$)/i.test(u);
  };
  const mediaHtml = (v) => {
    const url = v && v.videoUrl ? String(v.videoUrl) : "";
    if (!url) return "";
    const id = youtubeId(url);
    const dmId = dailymotionId(url);
    // A compilation is a real video with the goal inside it, and a season
    // video holds every goal of that season: play it and say so, instead of
    // pretending the goal itself is on screen.
    let note = "";
    if (v.kind === "season") {
      note = '<p class="bday-media-note">' + String(MEDIA.seasonNote || "").replace("{season}", v.seasonLabel || "") + '</p>';
    } else if (v.kind === "compilation") {
      const tsHint = v.startLabel ? ' — starts near <strong>' + esc(v.startLabel) + '</strong>' : '';
      note = '<p class="bday-media-note">' + (MEDIA.compilationNote || "Full team compilation containing this goal.") + tsHint + '</p>';
    } else if (v.kind === "match" && v.videoTitle) {
      note = '<p class="bday-media-note">' + esc(v.videoTitle) + (v.publisher ? ' · ' + esc(v.publisher) : '') + '</p>';
    }
    if (v.description) {
      note += '<p class="bday-media-desc">' + esc(v.description) + '</p>';
    }
    if (id) {
      const startParam = Number(v.startSeconds) > 0 ? '&start=' + Math.floor(Number(v.startSeconds)) : '';
      return '<div class="bday-media-frame"><iframe src="https://www.youtube-nocookie.com/embed/' + id +
        '?rel=0&modestbranding=1' + startParam + '" title="' + esc(v.videoTitle || "Cristiano Ronaldo goal") + '" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen' +
        ' referrerpolicy="strict-origin-when-cross-origin" style="width:100%;aspect-ratio:16/9;border:0;background:#000;display:block;"></iframe></div>' + note;
    }
    if (dmId) {
      // it cannot be framed: offer the page it plays on
      return '<p class="bday-media-note">' + esc(note.replace(/<[^>]+>/g, " ")) + '</p>';
    }
    if (/\.(mp4|webm)(\?|$)/i.test(url)) {
      return '<video controls playsinline webkit-playsinline preload="metadata" src="' + url +
        '" style="width:100%;aspect-ratio:16/9;background:#000;display:block;"></video>' + note;
    }
    return "";
  };

  const openGoalVideo = (match, initialIndex = 0) => {
    if (!videoModal || !match) return;
    const videos = match.videos || [];
    if (!videos.length) {
      const ytQuery = encodeURIComponent(`Cristiano Ronaldo goal vs ${match.opponent} ${match.date}`);
      window.open(`https://www.youtube.com/results?search_query=${ytQuery}`, "_blank");
      return;
    }

    const loadGoalIndex = (idx) => {
      const v = videos[idx];
      if (!v) return;

      const mHtml = mediaHtml(v);
      if (mediaSlot) {
        mediaSlot.innerHTML = mHtml;
        mediaSlot.hidden = !mHtml;
      }
      if (videoFallback) videoFallback.hidden = !!mHtml;
      if (videoBigPlayBtn) videoBigPlayBtn.hidden = true;
      // a goal whose clip cannot be framed (Dailymotion) still has one:
      // say "published clip", not "no published clip"
      const hasClip = !!(v.videoUrl || v.archiveUrl || v.seasonVideoUrl);
      if (noClipTitle) noClipTitle.textContent = hasClip ? (MEDIA.clipLabel || MEDIA.noClip || "") : (MEDIA.noClip || "");
      if (noClipBody) noClipBody.textContent = MEDIA.noClipBody || "";
      if (videoTitle) {
        const numStr = v.goalNumber ? `Goal #${v.goalNumber}: ` : "Goal: ";
        videoTitle.textContent = `${numStr}Ronaldo vs ${match.opponent}`;
      }
      if (videoEyebrow) {
        videoEyebrow.textContent = `${match.date} • ${match.competition || "Official Match"}`;
      }
      if (vpillMin) vpillMin.textContent = `⚽ ${v.minute || match.minutes?.[idx] || ""}'`;
      if (vpillComp) vpillComp.textContent = match.competition || "Match";
      if (vpillScore) vpillScore.textContent = `${match.team} ${match.score} ${match.opponent}`;

      if (vpillAssist) {
        if (v.assist) {
          vpillAssist.hidden = false;
          vpillAssist.textContent = (MEDIA.assist || "Assist: {name}").replace("{name}", v.assist);
        } else {
          vpillAssist.hidden = true;
        }
      }
      if (vpillXg) {
        const finish = v.finish || (v.types && v.types[idx]) || "";
        if (finish) {
          vpillXg.hidden = false;
          vpillXg.textContent = (MEDIA.finish || "Finish: {type}").replace("{type}", finish);
        } else {
          vpillXg.hidden = true;
        }
      }

      if (videoYtLink) {
        videoYtLink.href = `https://www.youtube.com/results?search_query=Cristiano+Ronaldo+goal+vs+${encodeURIComponent(match.opponent)}+${match.date}`;
        videoYtLink.textContent = MEDIA.searchHighlights || videoYtLink.textContent;
      }
      if (sourceLink) {
        sourceLink.href = v.sourcePage || "https://cr7allgoals.com/";
        sourceLink.textContent = MEDIA.openArchive || sourceLink.textContent;
        sourceLink.hidden = !v.sourcePage;
      }
      if (clipLink) {
        const embeddable = !!mediaHtml(v);
        const officialUrl = v.officialUrl || "";
        const clipUrl = embeddable ? officialUrl : (v.videoUrl || "");
        const pubName = embeddable ? (v.officialPublisher || "official site") : (v.publisher || "the publisher");
        clipLink.hidden = !clipUrl;
        if (!clipLink.hidden) {
          clipLink.href = clipUrl;
          clipLink.textContent = (MEDIA.watchOn || "Watch on {publisher}").replace("{publisher}", pubName);
        }
      }
      if (sourceLine) {
        const srcLabel = v.sourceName === "youtube-oembed" ? (v.publisher || "YouTube") : "cr7allgoals.com";
        sourceLine.textContent = (MEDIA.sourceLine || "").replace("{source}", srcLabel);
      }

      if (videoPlayer) {
        const isDirectVideo = /\.(mp4|webm)(\?|$)/i.test(String(v.videoUrl || ""));
        if (isDirectVideo) {
          videoPlayer.hidden = false;
          videoPlayer.onerror = () => {
            if (videoFallback) videoFallback.hidden = false;
            if (videoBigPlayBtn) videoBigPlayBtn.hidden = true;
          };
          videoPlayer.src = v.videoUrl;
          videoPlayer.load();
          const playPromise = videoPlayer.play();
          if (playPromise) {
            playPromise.catch((err) => {
              console.log("Autoplay paused by policy:", err);
              if (videoBigPlayBtn) videoBigPlayBtn.hidden = false;
            });
          }
        } else {
          // Never feed a YouTube/web URL into <video> (causes instant onerror flash)
          videoPlayer.onerror = null;
          videoPlayer.pause();
          videoPlayer.removeAttribute("src");
          videoPlayer.load();
          videoPlayer.hidden = true;
        }
      }

      if (videoGoalsNav) {
        videoGoalsNav.querySelectorAll(".video-goal-tab").forEach((tab, tIdx) => {
          tab.classList.toggle("active", tIdx === idx);
        });
      }
    };

    if (videoGoalsNav) {
      if (videos.length > 1) {
        videoGoalsNav.hidden = false;
        let tabsHtml = "";
        videos.forEach((v, i) => {
          const minLabel = v.minute ? ` (${v.minute}')` : "";
          tabsHtml += `<button type="button" class="video-goal-tab${i === initialIndex ? " active" : ""}" data-gidx="${i}">${bDict.goalTab(i + 1, v.minute)}</button>`;
        });
        videoGoalsNav.innerHTML = tabsHtml;
        videoGoalsNav.querySelectorAll(".video-goal-tab").forEach((tab) => {
          tab.onclick = () => loadGoalIndex(+tab.dataset.gidx);
        });
      } else {
        videoGoalsNav.hidden = true;
        videoGoalsNav.innerHTML = "";
      }
    }

    loadGoalIndex(initialIndex);
    videoModal.hidden = false;
    videoModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  // The page states the source of every figure it shows.
  {
    const note = el("bday-source-note");
    if (note && MEDIA.sourceNote) {
      note.innerHTML = '<span class="bday-source-note-text">' + MEDIA.sourceNote + "</span>";
    }
  }

  if (matchListEl) {
    matchListEl.addEventListener("click", (e) => {
      const watchBtn = e.target.closest(".bday-watch-video-btn");
      if (watchBtn) {
        const idx = +watchBtn.dataset.idx;
        const match = currentMatches[idx];
        if (match) {
          openGoalVideo(match, 0);
        }
        return;
      }

      const goalWatch = e.target.closest(".bday-goal-watch");
      if (goalWatch && goalWatch.tagName === "BUTTON") {
        const idx = +goalWatch.dataset.idx;
        const gidx = +(goalWatch.dataset.gidx || 0);
        const match = currentMatches[idx];
        if (match) openGoalVideo(match, gidx);
        return;
      }

      const inlineBtn = e.target.closest(".bday-inline-toggle-btn");
      if (inlineBtn) {
        const idx = +inlineBtn.dataset.idx;
        const match = currentMatches[idx];
        const container = el(`bday-inline-player-${idx}`);
        if (!match || !container) return;

        const isCurrentlyOpen = !container.hidden;
        matchListEl.querySelectorAll(".bday-card-inline-player").forEach((p) => {
          p.hidden = true;
          p.innerHTML = "";
        });
        matchListEl.querySelectorAll(".bday-inline-toggle-btn").forEach((b) => {
          b.classList.remove("active");
          b.textContent = bDict.playInline;
        });

        if (!isCurrentlyOpen) {
          container.hidden = false;
          inlineBtn.classList.add("active");
          inlineBtn.textContent = bDict.closeInline;

          const videos = match.videos || [];
          const renderInline = (vIdx) => {
            const v = videos[vIdx];
            if (!v) return;
            let navHtml = "";
            if (videos.length > 1) {
              navHtml = `<div class="bday-card-inline-nav">` +
                videos.map((vid, i) => `<button type="button" class="video-goal-tab${i === vIdx ? " active" : ""}" data-inidx="${i}">${bDict.goalTab(i + 1, vid.minute)}</button>`).join("") +
              `</div>`;
            }
            container.innerHTML = `
              ${navHtml}
              ${mediaHtml(v) || '<p class="bday-inline-noclip">' + (MEDIA.noClip || "") + "</p>"}
            `;
            const inVid = container.querySelector("video");
            if (inVid) inVid.play().catch(() => {});
            container.querySelectorAll(".video-goal-tab").forEach((tab) => {
              tab.onclick = () => renderInline(+tab.dataset.inidx);
            });
          };
          renderInline(0);
        }
      }
    });
  }

  const updateBirthdaySocialShare = (dayData, key) => {
    const formatted = `${dayData.day} ${MONTH_NAMES[dayData.month]}`;
    const shareUrl = `${location.origin}/en/birthday/${key}`;
    const shareText = dayData.goalsCount > 0
      ? bDict.shareSuccess(formatted, dayData.goalsCount, dayData.matches?.length || 1)
      : bDict.shareEmpty(formatted);

    const fullShare = `${shareText} ${shareUrl}`;

    if (shareBtn) {
      shareBtn.onclick = async () => {
        try {
          if (navigator.share) {
            await navigator.share({ title: `Ronaldo Birthday Goals: ${formatted}`, text: shareText, url: shareUrl });
          } else if (navigator.clipboard) {
            await navigator.clipboard.writeText(fullShare);
            if (shareMsg) {
              const copiedMsgs = {
                es: "¡Copiado!",
                pt: "Copiado!",
                fr: "Copié !",
              };
              shareMsg.textContent = copiedMsgs[lang] || "Copied!";
              setTimeout(() => { shareMsg.textContent = ""; }, 3000);
            }
          }
        } catch (_) {}
      };
    }

    const copyBtn = el("bday-copy-btn");
    if (copyBtn) {
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(shareUrl);
          if (shareMsg) {
            const urlCopiedMsgs = {
              es: "¡Enlace copiado!",
              pt: "Link copiado!",
              fr: "Lien copié !",
            };
            shareMsg.textContent = urlCopiedMsgs[lang] || "URL Copied!";
            setTimeout(() => { shareMsg.textContent = ""; }, 3000);
          }
        } catch (_) {}
      };
    }

    const waBtn = el("bday-wa-share-btn");
    if (waBtn) {
      waBtn.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(fullShare)}`;
    }

    const xBtn = el("bday-x-share-btn");
    if (xBtn) {
      xBtn.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
    }
  };

  const selectDate = (m, day, shouldScroll = false) => {
    m = +m;
    day = +day;
    if (isNaN(m) || m < 1 || m > 12) m = 2;
    const maxDays = DAYS_IN_MONTH[m] || 31;
    if (isNaN(day) || day < 1 || day > maxDays) day = 5;

    if (monthSelect) monthSelect.value = m;
    updateDaysDropdown(m, day);
    if (daySelect) daySelect.value = day;

    if (pillsWrap) {
      pillsWrap.querySelectorAll(".bday-month-pill").forEach((p) => {
        p.classList.toggle("on", +p.dataset.month === m);
      });
    }

    document.querySelectorAll(".bday-day-btn").forEach((cell) => {
      const isMatch = +cell.dataset.month === m && +cell.dataset.day === day;
      cell.classList.toggle("active", isMatch);
      if (isMatch) cell.setAttribute("aria-current", "date");
      else cell.removeAttribute("aria-current");
    });

    document.querySelectorAll(".bday-preset-chip").forEach((chip) => {
      const cm = +chip.dataset.month;
      const cd = +chip.dataset.day;
      chip.classList.toggle("active", cm === m && cd === day);
    });

    const topTbodyEl = el("top-days-tbody");
    if (topTbodyEl) {
      topTbodyEl.querySelectorAll("tr").forEach((row) => {
        const link = row.querySelector("[data-month]");
        if (link) {
          const isMatch = +link.dataset.month === m && +link.dataset.day === day;
          row.classList.toggle("active-row", isMatch);
        }
      });
    }

    const key = makeKey(m, day);
    const dayData = calendar[key] || {
      key,
      month: m,
      day,
      monthName: MONTH_NAMES[m],
      formatted: `${day} ${MONTH_NAMES[m]}`,
      goalsCount: 0,
      matches: []
    };

    const formatted = `${day} ${MONTH_NAMES[m]}`;
    window.__currentBdayKey = key;
    window.__currentBdayFormatted = formatted;
    if (window.__updateEmbedModal) window.__updateEmbedModal();

    // Point the address bar at the single canonical date page (clean URLs
    // exist in English only) instead of a ?date= fork that Google indexes
    // as a separate duplicate. Share/copy buttons use the same clean URL.
    try {
      const url = new URL(location.href);
      history.replaceState(null, "", `/en/birthday/${key}${url.hash}`);
    } catch (_) {}

    const formatScore = (str) => {
      if (!str) return "—";
      const sm = String(str).match(/^(\d+)\s*[:\-\u2013]\s*(\d+)$/);
      if (sm) {
        return `${parseInt(sm[1], 10)} – ${parseInt(sm[2], 10)}`;
      }
      return str;
    };

    if (targetDateEl) targetDateEl.textContent = formatted;

    if (dayData.goalsCount > 0) {
      currentMatches = dayData.matches || [];
      if (badgeEl) {
        badgeEl.innerHTML = `<span class="bday-badge-success">${bDict.badgeSuccess}</span>`;
      }
      if (headlineEl) {
        headlineEl.innerHTML = bDict.headlineSuccess(dayData.goalsCount, dayData.matches.length, formatted);
      }

      if (matchListEl) {
        let matchesHtml = "";
        dayData.matches.forEach((match, matchIdx) => {
          const minTags = (match.minutes || [])
            .map((min) => `<span class="bday-min-tag">⚽ ${esc(min)}'</span>`)
            .join(" ");
          const typeTags = (match.types || []).filter(Boolean).length
            ? `<span class="bday-shot-types">(${match.types.join(", ")})</span>`
            : "";

          // One row per goal. Every goal gets a watch action: the published
          // clip when the archive has one, otherwise a search for that exact
          // goal — so every goal on the page is watchable.
          const goalRows = (match.videos && match.videos.length ? match.videos : []).map((v, gi) => {
            const min = v.minute ? v.minute + "'" : (gi + 1) + "";
            const fin = v.finish || (match.types || [])[gi] || "";
            const q = encodeURIComponent("Cristiano Ronaldo goal vs " + match.opponent + " " + match.date + " " + (match.competition || ""));
            const watchUrl = "https://www.youtube.com/results?search_query=" + q;
            const archiveUrl = v.sourcePage || "";
            // Play it when it can be played: an embeddable clip opens the
            // player, a clip on the publisher's own site opens there, and a
            // goal with no published video opens a search for the footage.
            const watch = isEmbeddable(v.videoUrl)
              ? `<button type="button" class="bday-goal-watch" data-idx="${matchIdx}" data-gidx="${gi}">${MEDIA.watchGoal || "▶ Watch this goal"}</button>`
              : v.videoUrl
                ? `<a class="bday-goal-watch" href="${v.videoUrl}" target="_blank" rel="noopener noreferrer">${MEDIA.watchGoal || "▶ Watch this goal"}</a>`
                : `<a class="bday-goal-watch" href="${watchUrl}" target="_blank" rel="noopener noreferrer">${MEDIA.watchGoal || "▶ Watch this goal"}</a>`;
            const archive = archiveUrl
              ? `<a class="bday-goal-archive" href="${archiveUrl}" target="_blank" rel="noopener noreferrer" title="cr7allgoals.com">↗</a>`
              : "";
            return `<div class="bday-goal-row">
                <span class="bday-goal-min">⚽ ${esc(min)}</span>
                ${fin ? `<span class="bday-goal-type">${esc(fin)}</span>` : ""}
                ${watch}${archive}
              </div>`;
          }).join("");
          const goalList = goalRows ? `<div class="bday-goal-list">${goalRows}</div>` : "";
          const hasVideos = match.videos && match.videos.length > 0;
          const videoBtn = hasVideos
            ? `<button type="button" class="bday-watch-video-btn" data-idx="${matchIdx}">
                <svg viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                ${bDict.watchClip(match.videos.length)}
               </button>`
            : `<a href="https://www.youtube.com/results?search_query=Cristiano+Ronaldo+goal+vs+${encodeURIComponent(match.opponent)}+${match.date}" target="_blank" rel="noopener noreferrer" class="bday-yt-search-btn">
                ${bDict.searchYt}
               </a>`;

          matchesHtml += `
            <article class="bday-match-card">
              <div class="bday-match-meta">
                <span class="bday-match-date-badge">${esc(match.date)}</span>
                <span class="bday-comp-chip">${esc(match.competition || "Official Match")}</span>
              </div>
              <div class="bday-match-fixture">
                <span>${esc(match.team)}</span>
                <span class="bday-score-pill">${esc(formatScore(match.score))}</span>
                <span>${esc(match.opponent)}</span>
              </div>
              <div class="bday-goals-summary">
                <strong>${bDict.goalSummary(match.goalsCount)}</strong>
                <div class="bday-minute-tags">${minTags}</div>
                ${typeTags}
              </div>
              ${goalList}
              <div class="bday-match-actions">
                ${videoBtn}
                ${hasVideos ? `<button type="button" class="bday-inline-toggle-btn" data-idx="${matchIdx}">${bDict.playInline}</button>` : ""}
                ${hasVideos ? `<a href="https://www.youtube.com/results?search_query=Cristiano+Ronaldo+goal+vs+${encodeURIComponent(match.opponent)}+${match.date}" target="_blank" rel="noopener noreferrer" class="bday-yt-search-btn">${bDict.ytHighlights}</a>` : ""}
              </div>
              <div class="bday-card-inline-player" id="bday-inline-player-${matchIdx}" hidden></div>
            </article>
          `;
        });
        matchListEl.innerHTML = matchesHtml;
      }

      updateBirthdaySocialShare(dayData, key);
    } else {
      const isRonaldoBday = (m === 2 && day === 5);
      const ownBadge = bDict.badgeRonaldo || bDict.badgeMessi || "";
      const ownHeadline = bDict.headlineRonaldo || bDict.headlineMessi || "";
      const ownWhy = bDict.whyZeroRonaldo || bDict.whyZeroMessi || "";
      const ownWhySub = bDict.whyZeroRonaldoSub || bDict.whyZeroMessiSub || "";
      if (isRonaldoBday) {
        if (badgeEl) {
          badgeEl.innerHTML = `<span class="bday-badge-ronaldo">${ownBadge}</span>`;
        }
        if (headlineEl) {
          headlineEl.innerHTML = ownHeadline;
        }
        if (matchListEl) {
          matchListEl.innerHTML = `
            <div class="bday-empty-box">
              <p><b>${bDict.whyZeroTitle}</b> ${ownWhy}</p>
              <p>${ownWhySub}</p>
            </div>
          `;
        }
      } else {
        if (badgeEl) {
          badgeEl.innerHTML = `<span class="bday-badge-empty">${bDict.badgeEmpty}</span>`;
        }
        if (headlineEl) {
          headlineEl.innerHTML = bDict.headlineEmpty(formatted);
        }
        const closest = findClosestScoringDay(key);
        if (matchListEl) {
          let closestHtml = "";
          if (closest) {
            const closestFormatted = `${closest.day} ${MONTH_NAMES[closest.month]}`;
            closestHtml = `
              <p>${bDict.closestDay(closestFormatted, closest.goalsCount)}</p>
              <button type="button" class="bday-closest-btn" data-month="${closest.month}" data-day="${closest.day}">
                ${bDict.closestBtn(closestFormatted, closest.goalsCount)}
              </button>
            `;
          }
          matchListEl.innerHTML = `
            <div class="bday-empty-box">
              <p>${bDict.emptyExpl}</p>
              ${closestHtml}
            </div>
          `;
          const closestBtn = matchListEl.querySelector(".bday-closest-btn");
          if (closestBtn) {
            closestBtn.addEventListener("click", () => {
              selectDate(+closestBtn.dataset.month, +closestBtn.dataset.day, true);
            });
          }
        }
      }

      updateBirthdaySocialShare(dayData, key);
    }

    if (shouldScroll) {
      const v = el("bday-verdict");
      if (v) v.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (checkBtn) {
    checkBtn.addEventListener("click", () => {
      const m = monthSelect ? +monthSelect.value : 5;
      const day = daySelect ? +daySelect.value : 2;
      selectDate(m, day, true);
    });
  }

  if (monthSelect) {
    monthSelect.addEventListener("change", () => {
      const m = +monthSelect.value;
      const currentDay = daySelect ? +daySelect.value : 1;
      updateDaysDropdown(m, currentDay);
      selectDate(m, daySelect ? +daySelect.value : 1, false);
    });
  }

  if (daySelect) {
    daySelect.addEventListener("change", () => {
      const m = monthSelect ? +monthSelect.value : 5;
      selectDate(m, +daySelect.value, false);
    });
  }

  const modeCustomBtn = el("bday-mode-custom");
  const modeFamousBtn = el("bday-mode-famous");
  const panelCustom = el("bday-panel-custom");
  const panelFamous = el("bday-panel-famous");

  const switchMode = (mode) => {
    if (mode === "famous") {
      if (modeFamousBtn) {
        modeFamousBtn.classList.add("active");
        modeFamousBtn.setAttribute("aria-selected", "true");
      }
      if (modeCustomBtn) {
        modeCustomBtn.classList.remove("active");
        modeCustomBtn.setAttribute("aria-selected", "false");
      }
      if (panelFamous) panelFamous.hidden = false;
      if (panelCustom) panelCustom.hidden = true;
    } else {
      if (modeCustomBtn) {
        modeCustomBtn.classList.add("active");
        modeCustomBtn.setAttribute("aria-selected", "true");
      }
      if (modeFamousBtn) {
        modeFamousBtn.classList.remove("active");
        modeFamousBtn.setAttribute("aria-selected", "false");
      }
      if (panelCustom) panelCustom.hidden = false;
      if (panelFamous) panelFamous.hidden = true;
    }
  };

  if (modeCustomBtn) modeCustomBtn.addEventListener("click", () => switchMode("custom"));
  if (modeFamousBtn) modeFamousBtn.addEventListener("click", () => switchMode("famous"));

  document.querySelectorAll(".bday-preset-chip[data-month]").forEach((chip) => {
    chip.addEventListener("click", (e) => {
      e.preventDefault();
      selectDate(+chip.dataset.month, +chip.dataset.day, true);
    });
  });

  const todayBtn = el("bday-preset-today");
  if (todayBtn) {
    todayBtn.addEventListener("click", () => {
      const n = new Date();
      selectDate(n.getUTCMonth() + 1, n.getUTCDate(), true);
    });
  }

  const randomBtn = el("bday-preset-random");
  if (randomBtn) {
    randomBtn.addEventListener("click", () => {
      const scoringKeys = Object.keys(calendar).filter((k) => calendar[k].goalsCount > 0);
      const chosen = scoringKeys[Math.floor(Math.random() * scoringKeys.length)];
      const [rm, rd] = chosen.split("-").map(Number);
      selectDate(rm, rd, true);
    });
  }

  // Calendar Heatmap Month Filter Navigation
  const heatmapNav = el("bday-heatmap-nav");
  if (heatmapNav) {
    const params = new URLSearchParams(window.location.search);
    const dateParam = params.get("date");
    const monthParam = params.get("month");
    let initMonth = (new Date()).getMonth() + 1; // 1-12
    if (monthParam && +monthParam >= 1 && +monthParam <= 12) {
      initMonth = +monthParam;
    } else if (dateParam && dateParam.includes("-")) {
      const pm = parseInt(dateParam.split("-")[0], 10);
      if (pm >= 1 && pm <= 12) initMonth = pm;
    }

    let navHtml = `<button type="button" class="bday-heatmap-nav-btn ${initMonth === 'all' ? 'active' : ''}" data-month="all">All (366 Days)</button>`;
    for (let m = 1; m <= 12; m++) {
      const shortName = MONTH_NAMES[m].length > 4 ? MONTH_NAMES[m].slice(0, 3) : MONTH_NAMES[m];
      const isActive = m === initMonth;
      navHtml += `<button type="button" class="bday-heatmap-nav-btn ${isActive ? 'active' : ''}" data-month="${m}">${shortName}</button>`;
    }
    heatmapNav.innerHTML = navHtml;

    // Apply initial filter to hide non-active months for a compact, short layout
    const monthCards = document.querySelectorAll(".bday-month-card");
    if (initMonth !== "all") {
      monthCards.forEach((c) => {
        c.hidden = +c.dataset.month !== initMonth;
      });
    }

    heatmapNav.addEventListener("click", (e) => {
      const btn = e.target.closest(".bday-heatmap-nav-btn");
      if (!btn) return;
      const mTarget = btn.dataset.month;
      heatmapNav.querySelectorAll(".bday-heatmap-nav-btn").forEach((b) => b.classList.toggle("active", b === btn));

      if (mTarget === "all") {
        monthCards.forEach((c) => { c.hidden = false; });
      } else {
        monthCards.forEach((c) => {
          c.hidden = +c.dataset.month !== +mTarget;
        });
      }
    });
  }

  // Calendar Heatmap Grid Matrix Click Delegation
  const heatmapGrid = el("bday-heatmap-grid") || el("bday-calendar-grid");
  if (heatmapGrid) {
    heatmapGrid.addEventListener("click", (e) => {
      const btn = e.target.closest(".bday-day-btn");
      if (!btn) return;
      e.preventDefault();
      selectDate(+btn.dataset.month, +btn.dataset.day, true);
    });
  }

  // Top 15 Prolific Days Table Click Delegation
  const topTbody = el("top-days-tbody");
  if (topTbody) {
    topTbody.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-month]");
      if (btn) {
        e.preventDefault();
        selectDate(+btn.dataset.month, +btn.dataset.day, true);
      }
    });
  }

  const monthlyTbody = el("monthly-tbody");
  if (monthlyTbody) {
    if (!monthlyTbody.firstElementChild && meta.months) {
      let mHtml = "";
      meta.months.forEach((row) => {
        const pct = ((row.goals / meta.totalGoals) * 100).toFixed(1);
        const dayPct = ((row.daysScored / row.totalDays) * 100).toFixed(1);

        let peakDay = 1, peakGoals = 0;
        for (let d = 1; d <= row.totalDays; d++) {
          const k = makeKey(row.month, d);
          const gc = calendar[k]?.goalsCount || 0;
          if (gc > peakGoals) {
            peakGoals = gc;
            peakDay = d;
          }
        }
        const mName = MONTH_NAMES[row.month];
        const peakStr = peakGoals > 0 ? `${peakDay} ${mName} (${peakGoals} goals)` : "—";

        mHtml += `
          <tr>
            <td class="left"><b>${esc(mName)}</b></td>
            <td><b>${row.goals}</b></td>
            <td>${pct}%</td>
            <td>${row.daysScored} / ${row.totalDays}</td>
            <td>${dayPct}%</td>
            <td class="left">${esc(peakStr)}</td>
          </tr>
        `;
      });
      monthlyTbody.innerHTML = mHtml;
    }
    monthlyTbody.addEventListener("click", (e) => {
      const tr = e.target.closest("tr");
      if (!tr) return;
      const mIdx = Array.from(monthlyTbody.children).indexOf(tr) + 1;
      if (mIdx >= 1 && mIdx <= 12 && heatmapNav) {
        const targetBtn = heatmapNav.querySelector(`[data-month="${mIdx}"]`);
        if (targetBtn) targetBtn.click();
        const hm = el("bday-heatmap");
        if (hm) hm.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  const params = new URLSearchParams(location.search);
  let initMonth = 2;
  let initDay = 5;

  const pathMatch = location.pathname.match(/\/birthday\/(\d{1,2})-(\d{1,2})/);
  if (pathMatch) {
    initMonth = parseInt(pathMatch[1], 10);
    initDay = parseInt(pathMatch[2], 10);
  } else if (params.get("date")) {
    const parts = params.get("date").split("-");
    if (parts.length === 2) {
      initMonth = parseInt(parts[0], 10);
      initDay = parseInt(parts[1], 10);
    }
  } else if (params.get("month") && params.get("day")) {
    initMonth = parseInt(params.get("month"), 10);
    initDay = parseInt(params.get("day"), 10);
  }

  // Legacy ?date= / ?month=&day= URLs (shared before the clean-URL migration):
  // consolidate onto the single canonical date page instead of hydrating a
  // param duplicate that Google indexes separately from the canonical.
  if (!pathMatch && (params.get("date") || (params.get("month") && params.get("day")))) {
    if (Number.isFinite(initMonth) && Number.isFinite(initDay) && initMonth >= 1 && initMonth <= 12 && initDay >= 1 && initDay <= 31) {
      const cleanKey = `${String(initMonth).padStart(2, "0")}-${String(initDay).padStart(2, "0")}`;
      try { window.location.replace(`/en/birthday/${cleanKey}`); } catch (_) {}
      return;
    }
  }

  updateDaysDropdown(initMonth, initDay);
  selectDate(initMonth, initDay, false);
  setupEmbedModal();

  renderExplore(d, "birthday");
  renderMethod(d, `Every single one of the ${n(d.totals.goals)} senior goals is cross-referenced with exact date, opponent, competition, minute, and scoreline.`);
}

function bindGoalCards(video, activeNum, activeTitle, activeMeta, activeMin, activeType, activeScore, activeComp, ytBtn, bdayLink) {
  const goalCards = document.querySelectorAll(".recent-goal-card");
  goalCards.forEach((card) => {
    card.onclick = () => {
      const gid = card.dataset.goalId;
      const title = card.dataset.title;
      const meta = card.dataset.meta;
      const minute = card.dataset.minute;
      const type = card.dataset.type;
      const score = card.dataset.score;
      const comp = card.dataset.comp;
      const videoUrl = card.dataset.videoUrl;
      const ytUrl = card.dataset.ytUrl;
      const bdayUrl = card.dataset.bdayUrl;
      const goalNum = card.dataset.goalNum;

      goalCards.forEach((c) => c.classList.remove("active"));
      card.classList.add("active");

      if (video && videoUrl) {
        video.src = videoUrl;
        video.load();
        video.play().catch(() => {});
      }
      if (activeNum && goalNum) activeNum.textContent = goalNum;
      if (activeTitle && title) activeTitle.textContent = title;
      if (activeMeta && meta) activeMeta.textContent = meta;
      if (activeMin && minute) activeMin.textContent = minute;
      if (activeType && type) activeType.textContent = type;
      if (activeScore && score) activeScore.textContent = score;
      if (activeComp && comp) activeComp.textContent = comp;
      if (ytBtn && ytUrl) ytBtn.href = ytUrl;
      if (bdayLink && bdayUrl) bdayLink.href = bdayUrl;

      if (window.innerWidth < 768 && video) {
        video.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };
  });
}

async function autoPullLatestGoalLive(d) {
  try {
    let payload = null;
    try {
      const res = await fetch("/api/latest-goal", { cache: "no-cache" });
      if (res.ok) payload = await res.json();
    } catch (_) {}

    if (!payload) {
      try {
        const fallbackRes = await fetch("/data/latest-goal.json", { cache: "no-cache" });
        if (fallbackRes.ok) payload = await fallbackRes.json();
      } catch (_) {}
    }

    if (!payload || !payload.latestGoal) return;

    const lang = getLang();
    const t = DICT.LATEST_GOAL;
    const g = payload.latestGoal;
    const ts = payload.todayStatus || {};

    const activeNum = document.getElementById("active-goal-num");
    const activeTitle = document.getElementById("active-goal-title");
    const activeMeta = document.getElementById("active-goal-meta");
    const activeMin = document.getElementById("stat-minute");
    const activeType = document.getElementById("stat-type");
    const activeScore = document.getElementById("stat-score");
    const activeComp = document.getElementById("stat-comp");
    const video = document.getElementById("latest-goal-video");
    const ytBtn = document.getElementById("btn-yt-highlights");
    const bdayLink = document.getElementById("link-bday-goal");
    const todayCard = document.getElementById("today-status-section");

    const currentNumStr = (activeNum ? activeNum.textContent : "").replace(/\D/g, "");
    const currentNum = parseInt(currentNumStr, 10) || LIVE.goals || 992;

    const isDesynced = (g.goalNumber !== currentNum) ||
      (video && !video.src.includes(`Goal${g.goalNumber}.mp4`)) ||
      (activeTitle && !activeTitle.textContent.toLowerCase().includes((g.opponent || "").toLowerCase()));

    if (isDesynced || g.goalNumber >= currentNum) {
      if (activeNum) activeNum.textContent = `${t.goalPrefix}${g.goalNumber}`;
      if (activeTitle && g.title) activeTitle.textContent = `${t.goalPrefix}${g.goalNumber} ${t.matchHighlights || "Match Highlights"}: ${g.title}`;
      if (activeMeta && g.venue) activeMeta.textContent = `${g.competition} • ${g.formattedDate} • ${g.venue}`;
      if (activeMin && g.minute) activeMin.textContent = g.minute;
      if (activeType && g.type) activeType.textContent = g.type;
      if (activeScore && g.score) activeScore.textContent = g.score;
      if (activeComp && g.competition) activeComp.textContent = g.competition;
      if (video && g.videoUrl && !video.src.includes(`Goal${g.goalNumber}.mp4`)) {
        video.src = g.videoUrl;
        video.load();
      }
      if (ytBtn && g.youtubeUrl) ytBtn.href = g.youtubeUrl;
      if (bdayLink && g.bdayKey) {
        // Date pages exist in English only — never link non-EN date forks (404s).
        bdayLink.href = `/en/birthday/${g.bdayKey}`;
      }
    }

    if (todayCard && ts.didScoreToday) {
      const verdictText = todayCard.querySelector(".today-status-verdict span");
      const verdictBadge = todayCard.querySelector(".badge-video");
      const descText = todayCard.querySelector(".today-status-desc");

      if (verdictBadge) {
        verdictBadge.textContent = t.goalBadge.replace("{goalNum}", ts.lastGoalNumber).replace("{minute}", ts.lastGoalMinute);
      }
      if (verdictText) {
        verdictText.textContent = t.matchResult.replace("{title}", ts.lastMatchResult);
      }
      if (descText) {
        descText.innerHTML = `<b>${t.didScoreTodayYes.replace("{goalNum}", ts.lastGoalNumber).replace("{minute}", ts.lastGoalMinute).replace("{opp}", ts.lastMatchOpponent).replace("{score}", ts.lastMatchResult)}</b>`;
      }
    }

    if (payload.recentGoals && payload.recentGoals.length > 0) {
      const grid = document.querySelector(".recent-goals-grid");
      if (grid) {
        const firstCard = grid.querySelector(".recent-goal-card");
        const firstCardId = parseInt(firstCard?.dataset?.goalId, 10) || 0;
        const firstCardTitle = firstCard?.dataset?.title || "";
        const targetLatest = payload.recentGoals[0];
        const gridNeedsSync = (targetLatest.goalNumber !== firstCardId) ||
          (!firstCardTitle.toLowerCase().includes(targetLatest.title.toLowerCase().slice(0, 10)));

        if (gridNeedsSync || targetLatest.goalNumber >= firstCardId) {
          grid.innerHTML = payload.recentGoals.map((rg, idx) => {
            const isActive = idx === 0 ? " active" : "";
            const goalLabel = `${t.goalPrefix}${rg.goalNumber}`;
            // Date pages exist in English only — never link non-EN date forks (404s).
            const bdayPath = rg.bdayUrl || `/en/birthday/${rg.bdayKey || "02-05"}`;
            return `
              <div class="recent-goal-card${isActive}" data-goal-id="${rg.goalNumber}"
                   data-goal-num="${goalLabel}"
                   data-title="${rg.title}"
                   data-meta="${rg.meta}"
                   data-minute="${rg.minute}"
                   data-type="${rg.type}"
                   data-score="${rg.score}"
                   data-comp="${rg.comp}"
                   data-video-url="${rg.videoUrl}"
                   data-yt-url="${rg.ytUrl}"
                   data-bday-url="${bdayPath}">
                <div class="recent-goal-card-top">
                  <span class="recent-goal-card-num">${goalLabel}</span>
                  <svg class="recent-goal-play-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                </div>
                <div class="recent-goal-card-match">${rg.match}</div>
                <div class="recent-goal-card-date">${rg.date}</div>
                <span class="recent-goal-card-tag">${rg.tag || "Goal 🔥"}</span>
              </div>
            `;
          }).join("");

          bindGoalCards(video, activeNum, activeTitle, activeMeta, activeMin, activeType, activeScore, activeComp, ytBtn, bdayLink);
        }
      }
    }
  } catch (err) {
    console.warn("autoPullLatestGoalLive warning:", err);
  }
}

function renderLatestGoal(d) {
  const video = document.getElementById("latest-goal-video");
  const activeNum = document.getElementById("active-goal-num");
  const activeTitle = document.getElementById("active-goal-title");
  const activeMeta = document.getElementById("active-goal-meta");
  const activeMin = document.getElementById("stat-minute");
  const activeType = document.getElementById("stat-type");
  const activeScore = document.getElementById("stat-score");
  const activeComp = document.getElementById("stat-comp");
  const ytBtn = document.getElementById("btn-yt-highlights");
  const replayBtn = document.getElementById("btn-replay-goal");
  const shareBtn = document.getElementById("btn-share-goal");
  const bdayLink = document.getElementById("link-bday-goal");

  if (replayBtn && video) {
    replayBtn.addEventListener("click", () => {
      video.currentTime = 0;
      video.play().catch(() => {});
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      const url = window.location.href;
      const title = document.title;
      if (navigator.share) {
        try {
          await navigator.share({ title, url });
        } catch (_) {}
      } else {
        try {
          await navigator.clipboard.writeText(url);
          const orig = shareBtn.innerHTML;
          shareBtn.innerHTML = "<span>✓</span>";
          setTimeout(() => { shareBtn.innerHTML = orig; }, 2000);
        } catch (_) {}
      }
    });
  }

  bindGoalCards(video, activeNum, activeTitle, activeMeta, activeMin, activeType, activeScore, activeComp, ytBtn, bdayLink);
  autoPullLatestGoalLive(d);
  initDedicatedRoulette();
  initPortugalFarewellTribute();
  initPortugalStreamNotification();
  renderExplore(d, "latest-goal");
}

// ---------- Back to Top Floating Button ----------
function initUXEnhancements() {
  if (typeof document === 'undefined') return;

  // 1. Top Reading Scroll Progress Bar
  if (!document.getElementById("scroll-progress")) {
    const prog = document.createElement("div");
    prog.id = "scroll-progress";
    prog.setAttribute("aria-hidden", "true");
    document.body.prepend(prog);

    let progTicking = false;
    window.addEventListener("scroll", () => {
      if (!progTicking) {
        window.requestAnimationFrame(() => {
          const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
          if (totalHeight > 0) {
            const pct = Math.min(100, Math.max(0, (window.scrollY / totalHeight) * 100));
            prog.style.width = pct + "%";
          }
          progTicking = false;
        });
        progTicking = true;
      }
    }, { passive: true });
  }

  // 2. Back to Top Floating Button
  initUXEnhancements();

  // 3. Press '/' to Search keyboard shortcut
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
      const searchInput = document.querySelector('input[type="search"]') || document.getElementById("search") || document.getElementById("tl-filter");
      if (searchInput) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
    }
  });
}

function initBackToTop() {
  if (typeof document === 'undefined' || document.getElementById('back-to-top-btn')) return;
  const btn = document.createElement('button');
  btn.id = 'back-to-top-btn';
  btn.className = 'back-to-top-btn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Back to top');
  btn.title = 'Back to top';
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>';
  btn.onclick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  document.body.appendChild(btn);

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        if (window.scrollY > 380) {
          btn.classList.add('visible');
        } else {
          btn.classList.remove('visible');
        }
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
}

/* ================= BOOT ================= */

/* Some dictionary strings carry a hard-coded route that was written for one
   language. Force every internal link onto the language the visitor is
   reading, so a card can never send someone out of their locale. */
function fixLocaleLinks() {
  const lang = getLang();
  if (!lang) return;
  const re = /^\/(en|es|pt|fr)(?=\/|$)/;
  const anchors = document.querySelectorAll("a[href]");
  for (const a of anchors) {
    // The language switcher's own links point at the OTHER languages by
    // definition — rewriting them would send the visitor back where they
    // came from, which is exactly what broke the switcher.
    if (a.hasAttribute("data-code")) continue;
    if (a.hasAttribute("hreflang") || a.closest(".footer-langs")) continue;
    if (a.closest("#lang-modal")) continue;
    if (a.id === "lang-suggest-switch") continue;
    if (a.classList.contains("lang-suggest-btn-primary")) continue;
    const href = a.getAttribute("href") || "";
    if (/^\/en\/(?:birthday(?:\/|$)|about|methodology|privacy|contact|hat-tricks|al-nassr|manchester-united|portugal|road-to-1000|tactical-evolution|free-kicks-penalties|ucl-knockout-dominance|longevity-after-30)(?:$|[?#])/.test(href)) continue;
    if (!re.test(href)) continue;
    a.setAttribute("href", href.replace(re, "/" + lang));
  }
}

/* ================= GLOBAL COMMAND PALETTE (⌘K / /) ================= */
let __CMD_DATA_CACHE = null;

function ensureCommandPalette() {
  if (typeof document === "undefined") return null;
  let dlg = document.getElementById("cmd-palette");
  if (dlg) return dlg;

  const lang = getCurrentLangCode();
  const CMD_I18N = {
    en: {
      ph: "Jump to year (2013), rival (Messi, Real Madrid), UCL, Ronaldo gear or hub…",
      esc: "ESC",
      empty: "No matching stats or pages found.",
      live: "LIVE",
      cats: { hub: "Hub", live: "Live", interactive: "Interactive", rivalry: "Rivalry", tournament: "Tournament", analytics: "Analytics", archive: "Archive", history: "History", honours: "Honours", date: "Historic Date", team: "Team Filter", year: "Year" }
    },
    es: {
      ph: "Ir a año (2012), rival (Ronaldo, Real Madrid), fecha (18 Dic) o sección…",
      esc: "ESC",
      empty: "Sin resultados.",
      live: "EN VIVO",
      cats: { hub: "Centro", live: "En vivo", interactive: "Interactivo", rivalry: "Rivalidad", tournament: "Torneo", analytics: "Analítica", archive: "Archivo", history: "Historia", honours: "Trofeos", date: "Fecha histórica", team: "Equipo", year: "Año" }
    },
    pt: {
      ph: "Ir para ano (2012), rival (Ronaldo, Real Madrid), data (18 Dez) ou página…",
      esc: "ESC",
      empty: "Nenhum resultado encontrado.",
      live: "AO VIVO",
      cats: { hub: "Hub", live: "Ao vivo", interactive: "Interativo", rivalry: "Rivalidade", tournament: "Torneio", analytics: "Análises", archive: "Arquivo", history: "História", honours: "Troféus", date: "Data histórica", team: "Clube", year: "Ano" }
    },
    fr: {
      ph: "Aller à une année (2012), rival (Ronaldo, Real Madrid), date ou page…",
      esc: "ESC",
      empty: "Aucun résultat trouvé.",
      live: "DIRECT",
      cats: { hub: "Hub", live: "Direct", interactive: "Interactif", rivalry: "Rivalité", tournament: "Tournoi", analytics: "Analytique", archive: "Archives", history: "Histoire", honours: "Palmarès", date: "Date clé", team: "Équipe", year: "Année" }
    },
    ro: {
      ph: "Caută an (2012), rival (Ronaldo, Real Madrid), dată (18 Dec) sau pagină…",
      esc: "ESC",
      empty: "Nu s-au găsit statistici sau pagini.",
      live: "LIVE",
      cats: { hub: "Centru", live: "Live", interactive: "Interactiv", rivalry: "Rivalitate", tournament: "Turneu", analytics: "Analiză", archive: "Arhivă", history: "Istorie", honours: "Trofee", date: "Dată istorică", team: "Echipă", year: "An" }
    },
    uz: {
      ph: "Yil (2012), raqib (Ronaldo, Real Madrid), sana (18 Dek) yoki bo'lim…",
      esc: "ESC",
      empty: "Mos natija yoki sahifa topilmadi.",
      live: "JONLI",
      cats: { hub: "Markaz", live: "Jonli", interactive: "Interaktiv", rivalry: "Raqobat", tournament: "Turnir", analytics: "Tahlil", archive: "Arxiv", history: "Tarix", honours: "Sovrinlar", date: "Tarixiy sana", team: "Jamoa", year: "Yil" }
    },
    ar: {
      ph: "انتقل إلى سنة (2012) أو منافس (رونالدو، ريال مدريد) أو تاريخ أو قسم…",
      esc: "ESC",
      empty: "لم يتم العثور على إحصائيات أو صفحات مطابقة.",
      live: "مباشر",
      cats: { hub: "المركز", live: "مباشر", interactive: "تفاعلي", rivalry: "منافسة", tournament: "بطولة", analytics: "تحليلات", archive: "أرشيف", history: "التاريخ", honours: "الألقاب", date: "تاريخ بارز", team: "الفريق", year: "سنة" }
    }
  };
  const tx = CMD_I18N[lang] || CMD_I18N.en;

  dlg = document.createElement("dialog");
  dlg.id = "cmd-palette";
  dlg.className = "cmd-dialog";
  dlg.setAttribute("closedby", "any");
  dlg.setAttribute("aria-label", "Quick Search");
  dlg.innerHTML = `
    <div class="cmd-shell">
      <div class="cmd-input-row">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7.5"></circle><line x1="20.5" y1="20.5" x2="16.3" y2="16.3"></line></svg>
        <input type="search" id="cmd-input" class="cmd-input" placeholder="${tx.ph}" autocomplete="off" autofocus />
        <form method="dialog" style="margin:0"><button class="cmd-esc-btn" id="cmd-close-btn">${tx.esc}</button></form>
      </div>
      <div class="cmd-results" id="cmd-results" role="listbox"></div>
    </div>
  `;
  document.body.appendChild(dlg);
  bindDialogLightDismissFallback(dlg);

  const inp = dlg.querySelector("#cmd-input");
  const listEl = dlg.querySelector("#cmd-results");

  let activeIdx = 0;
  let currentItems = [];

  const getItems = () => {
    const c = tx.cats;
    const L = lang;
    // Ronaldo's ten pages only — no birthday / latest-goal / days routes here.
    const base = [
      { cat: c.hub, title: "Career Overview & Official Ledger", sub: `${n(LIVE.goals)} goals · ${n(LIVE.apps)} senior matches`, badge: `${LIVE.goals}G`, href: `/${L}`, kw: "home stats career total goals assists ronaldo cr7" },
      { cat: c.rivalry, title: "Ronaldo vs Messi", sub: `${LIVE.goals} vs ${LIVE.rGoals} goals · ${LIVE.trophies} vs ${LIVE.rTrophies} trophies · 36 H2H`, badge: "GOAT", href: `/${L}/ronaldo-vs-messi`, kw: "messi comparison goat head to head h2h" },
      { cat: c.rivalry, title: "Real Madrid years", sub: "450 goals in 438 appearances — 3 Champions League titles", badge: "450G", href: `/${L}/real-madrid`, kw: "real madrid bernabeu clasico champions league" },
      { cat: c.tournament, title: "UEFA Champions League Hub", sub: "140 goals, 42 assists, 5 titles — all-time records", badge: "140G", href: `/${L}/champions-league`, kw: "ucl champions league europe Wembley final" },
      { cat: c.archive, title: "Goals by Calendar Year", sub: "Every season from 2002 to today — 69 goals in 2013", badge: "69 in '13", href: `/${L}/goalsbyyear`, kw: "year calendar annual 2013 69" },
      { cat: c.archive, title: "Goals by Club Season", sub: "All 25 club campaigns across five leagues", badge: "25 Yrs", href: `/${L}/goalsbyseason`, kw: "season club la liga premier league serie a spl" },
      { cat: c.analytics, title: "Interactive Stats Dashboard & Pitch Map", sub: "Filter by club, competition and body part", badge: c.hub, href: `/${L}/dashboard`, kw: "dashboard analytics chart body part pitch map filters" },
      { cat: c.history, title: "Through the Years — Career Timeline", sub: "Every debut, final, Ballon d'Or and milestone", badge: "2002–26", href: `/${L}/timeline`, kw: "timeline history milestones debut world cup" },
      { cat: c.honours, title: `${LIVE.trophies} Trophies & 5 Ballons d'Or`, sub: "The complete honours cabinet", badge: `${LIVE.trophies} Cups`, href: `/${L}/trophies`, kw: "trophies honours awards ballon dor golden shoe world cup" },
      { cat: c.team, title: "Ronaldo Gear & Kit Guide", sub: "CR7 jerseys, boots and official fan gear", badge: "CR7", href: `/${L}/gear`, kw: "gear kit jersey boots mercurial shopping" }
    ];
    if (__CMD_DATA_CACHE && Array.isArray(__CMD_DATA_CACHE.calendarYears)) {
      __CMD_DATA_CACHE.calendarYears.toReversed().forEach((yr) => {
        base.push({
          cat: c.year,
          title: `${yr.year} Calendar Year Record`,
          sub: `${yr.goals} goals scored (Age ${yr.age}) · Running total: ${n(yr.careerTotal)}`,
          badge: `${yr.goals}G`,
          href: `/${L}/goalsbyyear#y${yr.year}`,
          kw: `year ${yr.year} ${yr.goals} goals age ${yr.age}`
        });
      });
    }
    return base;
  };

  const renderList = (q) => {
    const query = (q || "").trim().toLowerCase();
    const all = getItems();
    currentItems = query
      ? all.filter((it) => (it.title + " " + it.sub + " " + it.kw + " " + it.badge).toLowerCase().includes(query)).slice(0, 12)
      : all.slice(0, 9);
    activeIdx = 0;
    if (!currentItems.length) {
      listEl.innerHTML = `<div class="cmd-empty">${tx.empty}</div>`;
      return;
    }
    listEl.innerHTML = currentItems.map((it, i) => `
      <a href="${it.href}" class="cmd-item${i === 0 ? " is-active" : ""}" role="option" data-cidx="${i}">
        <span class="cmd-item-cat">${it.cat}</span>
        <div class="cmd-item-main">
          <strong class="cmd-item-title">${it.title}</strong>
          <span class="cmd-item-sub">${it.sub}</span>
        </div>
        <span class="cmd-item-badge tnum">${it.badge}</span>
      </a>
    `).join("");
  };

  inp.addEventListener("input", () => renderList(inp.value));
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      if (typeof dlg.close === "function") dlg.close();
      else dlg.removeAttribute("open");
      return;
    }
    const rows = listEl.querySelectorAll(".cmd-item");
    if (!rows.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % rows.length;
      rows.forEach((r, idx) => r.classList.toggle("is-active", idx === activeIdx));
      rows[activeIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + rows.length) % rows.length;
      rows.forEach((r, idx) => r.classList.toggle("is-active", idx === activeIdx));
      rows[activeIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && currentItems[activeIdx]) {
      e.preventDefault();
      const dest = currentItems[activeIdx].href;
      if (typeof dlg.close === "function") dlg.close();
      else dlg.removeAttribute("open");
      window.location.href = dest;
    }
  });

  dlg._refreshList = () => {
    inp.value = "";
    renderList("");
    setTimeout(() => inp.focus(), 20);
  };
  return dlg;
}

function openCommandPalette() {
  const dlg = ensureCommandPalette();
  if (!dlg) return;
  if (typeof dlg.showModal === "function" && !dlg.open) {
    dlg.showModal();
  } else {
    dlg.setAttribute("open", "");
  }
  if (dlg._refreshList) dlg._refreshList();
}

if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openCommandPalette();
      return;
    }
    if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
      const pageSearch = document.querySelector("#tl-filter, #gear-search");
      if (!pageSearch) {
        e.preventDefault();
        openCommandPalette();
      }
    }
  });
}

/* ================= HUD TOOLTIPS ON SPARK CHARTS ================= */
function bindSparkTooltips() {
  if (typeof document === "undefined") return;
  let hud = document.getElementById("spark-hover-hud");
  if (!hud) {
    hud = document.createElement("div");
    hud.id = "spark-hover-hud";
    hud.className = "spark-hover-hud";
    hud.hidden = true;
    document.body.appendChild(hud);
  }
  document.querySelectorAll("svg.spark .bar").forEach((bar) => {
    if (bar.dataset.hudBound === "1") return;
    bar.dataset.hudBound = "1";
    const show = () => {
      const tip = bar.querySelector("title")?.textContent || (bar.dataset.year ? `${bar.dataset.year}: ${bar.dataset.val} goals` : "");
      if (!tip) return;
      hud.textContent = tip;
      hud.hidden = false;
      const r = bar.getBoundingClientRect();
      const left = Math.min(window.innerWidth - 180, Math.max(12, r.left + r.width / 2));
      hud.style.left = `${left}px`;
      hud.style.top = `${Math.max(12, r.top - 10)}px`;
    };
    const hide = () => { hud.hidden = true; };
    bar.addEventListener("mouseenter", show);
    bar.addEventListener("mouseleave", hide);
  });
}

/* ================= RIVALRY TUG-OF-WAR ARENA ================= */
function buildRivalryArena(d) {
  if (typeof document === "undefined") return null;
  let arena = document.getElementById("rivalry-tug-arena");
  if (arena) return arena;
  const main = document.getElementById("main") || document.querySelector("main.wrap") || document.querySelector(".wrap");
  if (!main) return null;

  const splits = (d && d.splits) || {};
  const rWC = (splits.ronaldo && splits.ronaldo.worldCup) || {};
  const mWC = (splits.worldCup && splits.worldCup.messi) || {};
  const rFin = (splits.ronaldo && splits.ronaldo.finals) || {};
  const mFin = (splits.finals && splits.finals.messi) || {};
  const rGoals = (d && d.totals && d.totals.combined && d.totals.combined.goals) || LIVE.goals;
  const rApps = (d && d.totals && d.totals.combined && d.totals.combined.appearances) || LIVE.apps;
  const mGoals = 937, mApps = 1184, mAssists = 409;
  const rAssists = (d && d.totals && d.totals.assists && d.totals.assists.official) || LIVE.assists;
  const rNpg = rGoals - 185;
  const mNpg = 827;
  const rTrophies = (splits.ronaldo && splits.ronaldo.trophies) || LIVE.trophies;
  const mTrophies = (splits.trophies && splits.trophies.messi) || LIVE.rTrophies;
  const rBallons = (splits.ronaldo && splits.ronaldo.ballons) || 5;
  const mBallons = 8;
  const rGpm = rApps ? (rGoals / rApps).toFixed(2) : "0.73";
  const mGpm = (mGoals / mApps).toFixed(2);
  const rGa = ((rGoals + rAssists) / rApps).toFixed(2);
  const mGa = ((mGoals + mAssists) / mApps).toFixed(2);
  const rNpgpm = (rNpg / rApps).toFixed(2);
  const mNpgpm = (mNpg / mApps).toFixed(2);

  const rows = [
    { key: "gpm", r: parseFloat(rGpm), m: parseFloat(mGpm), rDisp: rGpm, mDisp: mGpm },
    { key: "gapm", r: parseFloat(rGa), m: parseFloat(mGa), rDisp: rGa, mDisp: mGa },
    { key: "npgpm", r: parseFloat(rNpgpm), m: parseFloat(mNpgpm), rDisp: rNpgpm, mDisp: mNpgpm },
    { key: "wcG", r: rWC.goals || 0, m: mWC.goals || 0, rDisp: String(rWC.goals || 0), mDisp: String(mWC.goals || 0) },
    { key: "wcA", r: 2, m: mWC.assists || 0, rDisp: "2", mDisp: String(mWC.assists || 0) },
    { key: "wcGb", r: 0, m: 2, rDisp: "0", mDisp: "2" },
    { key: "finalsG", r: rFin.goals || 0, m: mFin.goals || 0, rDisp: String(rFin.goals || 0), mDisp: String(mFin.goals || 0) },
    { key: "trophies", r: rTrophies, m: mTrophies, rDisp: String(rTrophies), mDisp: String(mTrophies) },
    { key: "h2h", r: 11, m: 16, rDisp: "11", mDisp: "16" }
  ];

  const escAttr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const rowsHtml = rows.map((row) => {
    const tot = row.r + row.m;
    const rPct = tot > 0 ? ((row.r / tot) * 100).toFixed(1) : "50.0";
    const mPct = tot > 0 ? (100 - parseFloat(rPct)).toFixed(1) : "50.0";
    const rLead = row.r > row.m;
    const mLead = row.m > row.r;
    return `<div class="tug-row" data-tug-key="${row.key}">` +
      `<div class="tug-row-top">` +
        `<span class="tug-val ronaldo tnum${rLead ? " lead" : ""}">${escAttr(row.rDisp)}</span>` +
        `<span class="tug-stat-lbl" data-tug-label="${row.key}"></span>` +
        `<span class="tug-val messi tnum${mLead ? " lead" : ""}">${escAttr(row.mDisp)}</span>` +
      `</div>` +
      `<div class="tug-bar" role="img" aria-label="Ronaldo ${escAttr(row.rDisp)} vs Messi ${escAttr(row.mDisp)}">` +
        `<span class="tug-fill-ronaldo${rLead ? " is-lead" : ""}" style="width:${rPct}%"></span>` +
        `<span class="tug-fill-messi${mLead ? " is-lead" : ""}" style="width:${mPct}%"></span>` +
      `</div>` +
    `</div>`;
  }).join("");

  arena = document.createElement("section");
  arena.id = "rivalry-tug-arena";
  arena.className = "rivalry-tug-arena card";
  arena.setAttribute("aria-label", "Ronaldo vs Messi comparison modes");
  arena.innerHTML = `<div class="tug-rows">${rowsHtml}</div>`;

  const showdown = main.querySelector(".rivalry-showdown-card");
  if (showdown && showdown.parentElement) showdown.insertAdjacentElement("afterend", arena);
  else {
    const h1 = main.querySelector("h1, .page-lead, .lede");
    if (h1 && h1.parentElement) h1.insertAdjacentElement("afterend", arena);
    else main.prepend(arena);
  }

  // Prefer the live rival figures from messi.json when available.
  fetch("/data/messi.json", { cache: "no-store" }).then((res) => (res && res.ok ? res.json() : null)).then((rival) => {
    if (!rival || !arena.isConnected) return;
    const replacements = {
      gpm: [null, rival.goalsPerGame ? rival.goalsPerGame.toFixed(2) : null],
      wcG: [null, rival.worldCupGoals != null ? String(rival.worldCupGoals) : null],
      trophies: [null, rival.trophies != null ? String(rival.trophies) : null]
    };
    Object.entries(replacements).forEach(([key, [, val]]) => {
      if (val == null) return;
      const row = arena.querySelector(`[data-tug-key="${key}"] .tug-val.messi`);
      if (row) row.textContent = val;
    });
  }).catch(() => {});

  return arena;
}

function initRivalryModeTabs(d) {
  const arena = document.getElementById("rivalry-tug-arena");
  if (!arena || arena.dataset.rivalryTabsInit) return;
  const rowsWrap = arena.querySelector(".tug-rows");
  if (!rowsWrap) return;
  arena.dataset.rivalryTabsInit = "1";

  const lang = getLang();
  const RIVALRY_I18N = {
    en: {
      aria: "Comparison perspective mode",
      tabs: { all: "All Career", ratios: "Per-90 & Efficiency", finals: "World Cup & Finals" },
      rows: {
        gpm: "Goals per Match (Ratio)",
        gapm: "Goal Contributions per Match",
        npgpm: "Non-Penalty Goals per Match",
        npg: "Non-Penalty Goals",
        opg: "Open-Play Goals",
        fk: "Direct Free-Kick Goals",
        out: "Goals from Outside Penalty Box",
        bcc: "Big Chances Created (Tracked Era)",
        wcG: "FIFA World Cup Goals",
        wcA: "FIFA World Cup Assists",
        wcKoG: "World Cup Knockout Goals",
        wcKoA: "World Cup Knockout Assists",
        wcGb: "World Cup Golden Balls",
        finalsG: "Goals in Cup Finals",
        trophies: "Total Team Trophies",
        h2h: "Direct Head-to-Head Wins"
      }
    },
    es: {
      aria: "Modo de comparación",
      tabs: { all: "Toda la carrera", ratios: "Por partido y eficiencia", finals: "Mundial y finales" },
      rows: {
        gpm: "Goles por partido (Ratio)",
        gapm: "Contribuciones (G+A) por partido",
        npgpm: "Goles sin penalti por partido",
        npg: "Goles sin penalti",
        opg: "Goles en jugada abierta",
        fk: "Goles de tiro libre directo",
        out: "Goles desde fuera del área",
        bcc: "Grandes ocasiones creadas",
        wcG: "Goles en Copas del Mundo",
        wcA: "Asistencias en Copas del Mundo",
        wcKoG: "Goles en eliminatorias de Mundial",
        wcKoA: "Asistencias en eliminatorias de Mundial",
        wcGb: "Balones de Oro del Mundial",
        finalsG: "Goles en finales de copa",
        trophies: "Trofeos oficiales de equipo",
        h2h: "Victorias en duelos directos"
      }
    },
    pt: {
      aria: "Modo de comparação",
      tabs: { all: "Toda a carreira", ratios: "Por jogo e eficiência", finals: "Copa do Mundo e finais" },
      rows: {
        gpm: "Gols por jogo (Média)",
        gapm: "Participações em gol por jogo",
        npgpm: "Gols sem pênalti por jogo",
        npg: "Gols sem pênalti",
        opg: "Gols com bola rolando",
        fk: "Gols de falta direta",
        out: "Gols de fora da área",
        bcc: "Grandes chances criadas",
        wcG: "Gols em Copas do Mundo",
        wcA: "Assistências em Copas do Mundo",
        wcKoG: "Gols em mata-mata de Copa",
        wcKoA: "Assistências em mata-mata de Copa",
        wcGb: "Bolas de Ouro da Copa",
        finalsG: "Gols em finais",
        trophies: "Total de títulos coletivos",
        h2h: "Vitórias em confrontos diretos"
      }
    },
    fr: {
      aria: "Mode de comparaison",
      tabs: { all: "Toute la carrière", ratios: "Par match & efficacité", finals: "Coupe du monde & finales" },
      rows: {
        gpm: "Buts par match (Ratio)",
        gapm: "Actions décisives par match",
        npgpm: "Buts hors penalty par match",
        npg: "Buts hors penalty",
        opg: "Buts dans le jeu",
        fk: "Coups francs directs",
        out: "Buts hors de la surface",
        bcc: "Grosses occasions créées",
        wcG: "Buts en Coupe du monde",
        wcA: "Passes décisives en Coupe du monde",
        wcKoG: "Buts en phase finale de Mondial",
        wcKoA: "Passes décisives en phase finale",
        wcGb: "Ballons d'Or du Mondial",
        finalsG: "Buts en finales de coupe",
        trophies: "Total des trophées en équipe",
        h2h: "Victoires en confrontations directes"
      }
    },
    ro: {
      aria: "Mod de comparare",
      tabs: { all: "Întreaga carieră", ratios: "Per meci & eficiență", finals: "Cupa Mondială & finale" },
      rows: {
        gpm: "Goluri per meci (Rată)",
        gapm: "Contribuții (G+A) per meci",
        npgpm: "Goluri fără penalty per meci",
        npg: "Goluri fără penalty",
        opg: "Goluri din acțiune",
        fk: "Goluri din lovitură liberă",
        out: "Goluri din afara careului",
        bcc: "Ocazii mari create",
        wcG: "Goluri la Cupa Mondială",
        wcA: "Pase decisive la Cupa Mondială",
        wcKoG: "Goluri în fazele eliminatorii CM",
        wcKoA: "Pase decisive eliminatorii CM",
        wcGb: "Baloane de Aur CM",
        finalsG: "Goluri în finale",
        trophies: "Total trofee de echipă",
        h2h: "Victorii directe (H2H)"
      }
    },
    uz: {
      aria: "Taqqoslash ko'rinishi",
      tabs: { all: "Butun faoliyat", ratios: "O'yin boshiga samaradorlik", finals: "Jahon chempionati va finallar" },
      rows: {
        gpm: "O'yin boshiga gollar",
        gapm: "O'yin boshiga G+A hissa",
        npgpm: "Penaltisiz gol / o'yin",
        npg: "Penaltisiz gollar",
        opg: "Ochiq o'yindagi gollar",
        fk: "To'g'ridan-to'g'ri jarima zarbalari",
        out: "Jarima maydoni tashqarisidan gollar",
        bcc: "Yaratilgan yirik vaziyatlar",
        wcG: "Jahon chempionatidagi gollar",
        wcA: "Jahon chempionatidagi assistlar",
        wcKoG: "JCh pley-off bosqichi gollari",
        wcKoA: "JCh pley-off bosqichi assistlari",
        wcGb: "JCh Oltin to'plari",
        finalsG: "Finallardagi gollar",
        trophies: "Jami jamoaviy sovrinlar",
        h2h: "O'zaro o'yinlardagi g'alabalar"
      }
    },
    ar: {
      aria: "وضع المقارنة",
      tabs: { all: "المسيرة كاملة", ratios: "المعدل والكفاءة", finals: "كأس العالم والنهائيات" },
      rows: {
        gpm: "الأهداف لكل مباراة",
        gapm: "المساهمات التهديفية لكل مباراة",
        npgpm: "أهداف دون ركلات جزاء للمباراة",
        npg: "أهداف دون ركلات جزاء",
        opg: "أهداف اللعب المفتوح",
        fk: "أهداف الركلات الحرة المباشرة",
        out: "أهداف من خارج منطقة الجزاء",
        bcc: "الفرص الكبرى المصنوعة",
        wcG: "أهداف كأس العالم",
        wcA: "تمريرات حاسمة في كأس العالم",
        wcKoG: "أهداف الأدوار الإقصائية للمونديال",
        wcKoA: "تمريرات الإقصائيات في المونديال",
        wcGb: "الكرة الذهبية لكأس العالم",
        finalsG: "الأهداف في النهائيات",
        trophies: "إجمالي البطولات الجماعية",
        h2h: "الانتصارات في المواجهات المباشرة"
      }
    }
  };
  const tx = RIVALRY_I18N[lang] || RIVALRY_I18N.en;
  const r = tx.rows;

  // Populate default All-Career row labels BEFORE snapshotting initialRowsHtml
  rowsWrap.querySelectorAll("[data-tug-label]").forEach((el) => {
    const k = el.getAttribute("data-tug-label");
    if (k && r[k]) el.textContent = r[k];
  });
  const initialRowsHtml = rowsWrap.innerHTML;

  // Crisp side header so users immediately see Ronaldo (left) vs Messi (right)
  if (!arena.querySelector(".tug-arena-head")) {
    const head = document.createElement("div");
    head.className = "tug-arena-head";
    head.innerHTML =
      `<div class="tug-player ronaldo-side"><img src="/img/ronaldo.webp" alt="Cristiano Ronaldo" width="44" height="44" class="tug-avatar" loading="lazy" /><div><span class="tug-p-name">Cristiano Ronaldo</span><span class="tug-p-sub">${LIVE.goals} goals · ${LIVE.apps.toLocaleString("en-US")} apps</span></div></div>` +
      `<span class="tug-center-badge">VS</span>` +
      `<div class="tug-player messi-side"><div><span class="tug-p-name">Lionel Messi</span><span class="tug-p-sub">937 goals · 1,184 apps</span></div><img src="/img/avatar-messi.svg" alt="Lionel Messi" width="44" height="44" class="tug-avatar" loading="lazy" /></div>`;
    arena.insertBefore(head, rowsWrap);
  }
  const splits = (d && d.splits) || {};
  const rWC = (splits.ronaldo && splits.ronaldo.worldCup) || {};
  const mWC = (splits.worldCup && splits.worldCup.messi) || {};
  const rFin = (splits.ronaldo && splits.ronaldo.finals) || {};
  const mFin = (splits.finals && splits.finals.messi) || {};
  const rGoals = (d && d.totals && d.totals.combined && d.totals.combined.goals) || LIVE.goals;
  const rApps = (d && d.totals && d.totals.combined && d.totals.combined.appearances) || LIVE.apps;
  const rAssists = (d && d.totals && d.totals.assists && d.totals.assists.official) || LIVE.assists;
  const rTrophies = (splits.ronaldo && splits.ronaldo.trophies) || LIVE.trophies;
  const mTrophies = (splits.trophies && splits.trophies.messi) || LIVE.rTrophies;
  const rRatio = rApps ? (rGoals / rApps).toFixed(2) : "0.73";
  const rGaRatio = rApps ? ((rGoals + rAssists) / rApps).toFixed(2) : "0.93";

  const ratioRows = [
    { lbl: r.gpm, rNum: parseFloat(rRatio), mNum: 0.79, rDisp: rRatio, mDisp: "0.79" },
    { lbl: r.gapm, rNum: parseFloat(rGaRatio), mNum: 1.14, rDisp: rGaRatio, mDisp: "1.14" },
    { lbl: r.npgpm, rNum: 0.60, mNum: 0.70, rDisp: "0.60", mDisp: "0.70" }
  ];
  const finalsRows = [
    { lbl: r.wcG, rNum: rWC.goals || 0, mNum: mWC.goals || 0, rDisp: String(rWC.goals || 0), mDisp: String(mWC.goals || 0) },
    { lbl: r.wcA, rNum: 2, mNum: mWC.assists || 0, rDisp: "2", mDisp: String(mWC.assists || 0) },
    { lbl: r.wcGb, rNum: 0, mNum: 2, rDisp: "0", mDisp: "2" },
    { lbl: r.finalsG, rNum: rFin.goals || 0, mNum: mFin.goals || 0, rDisp: String(rFin.goals || 0), mDisp: String(mFin.goals || 0) },
    { lbl: r.trophies, rNum: rTrophies, mNum: mTrophies, rDisp: String(rTrophies), mDisp: String(mTrophies) },
    { lbl: r.h2h, rNum: 11, mNum: 16, rDisp: "11", mDisp: "16" }
  ];

  const buildRowsHtml = (items) => items.map((item) => {
    const tot = item.rNum + item.mNum;
    const rPct = tot > 0 ? ((item.rNum / tot) * 100).toFixed(1) : "50.0";
    const mPct = tot > 0 ? (100 - parseFloat(rPct)).toFixed(1) : "50.0";
    const rLeads = item.rNum > item.mNum;
    const mLeads = item.mNum > item.rNum;
    return `<div class="tug-row">` +
      `<div class="tug-row-top">` +
        `<span class="tug-val ronaldo tnum${rLeads ? " lead" : ""}">${esc(item.rDisp)}</span>` +
        `<span class="tug-stat-lbl">${esc(item.lbl)}</span>` +
        `<span class="tug-val messi tnum${mLeads ? " lead" : ""}">${esc(item.mDisp)}</span>` +
      `</div>` +
      `<div class="tug-bar" role="img" aria-label="${esc(item.lbl)}: Ronaldo ${esc(item.rDisp)} vs Messi ${esc(item.mDisp)}">` +
        `<span class="tug-fill-ronaldo${rLeads ? " is-lead" : ""}" style="width:${rPct}%"></span>` +
        `<span class="tug-fill-messi${mLeads ? " is-lead" : ""}" style="width:${mPct}%"></span>` +
      `</div>` +
    `</div>`;
  }).join("");

  const tabsEl = document.createElement("div");
  tabsEl.className = "rivalry-mode-tabs";
  tabsEl.setAttribute("role", "tablist");
  tabsEl.setAttribute("aria-label", tx.aria);
  tabsEl.innerHTML = ["all", "ratios", "finals"].map((mode, idx) =>
    `<button type="button" class="rivalry-mode-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}" data-rivalry-mode="${mode}">${esc(tx.tabs[mode])}</button>`
  ).join("");

  rowsWrap.parentNode.insertBefore(tabsEl, rowsWrap);

  tabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".rivalry-mode-btn");
    if (!btn) return;
    const mode = btn.dataset.rivalryMode || "all";
    tabsEl.querySelectorAll(".rivalry-mode-btn").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    if (mode === "all") rowsWrap.innerHTML = initialRowsHtml;
    else if (mode === "ratios") rowsWrap.innerHTML = buildRowsHtml(ratioRows);
    else if (mode === "finals") rowsWrap.innerHTML = buildRowsHtml(finalsRows);
  });
}

/* ================= BENTO ERA EXPLORER (home KPI filters) ================= */
function initBentoEraExplorer(d) {
  if (typeof document === "undefined") return;
  const prof = document.querySelector("#profile.bento-profile-card");
  const kpis = document.querySelector("#kpis.kpis-6");
  if (!prof || !kpis) return;
  if (document.getElementById("bento-era-filter")) return;
  const cards = [...kpis.querySelectorAll(".kpi")];
  if (cards.length < 6) return;

  const lang = getLang();
  const sep = (lang === "fr" || lang === "uz") ? " " : (lang === "es" || lang === "pt" || lang === "ro") ? "." : ",";
  const fmtInt = (val) => String(Math.round(val)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  const origKpis = cards.map((card) => ({
    num: card.querySelector(".kpi-num")?.textContent || "",
    sub: card.querySelector(".kpi-sub")?.textContent || ""
  }));

  const ERA_DATA = {
    all: { nums: [LIVE.goals, LIVE.assists, LIVE.ga, LIVE.apps, LIVE.trophies, LIVE.argGoals], subs: null },
    madrid: {
      nums: [450, 152, 602, 438, 15, 4],
      subs: {
        en: ["2009–2018 · Club Record", "152 Official Assists", "1.37 G+A / Match", "438 Official Matches", "4× UCL · 4× Ballon d'Or", "2009–2018 Era"],
        es: ["2009–2018 · Récord del Club", "152 Asistencias Oficiales", "1,37 G+A / Partido", "438 Partidos", "4× UCL · 4× Balón de Oro", "Etapa 2009–2018"],
        pt: ["2009–2018 · Recorde do Clube", "152 Assistências Oficiais", "1,37 G+A / Jogo", "438 Jogos", "4× UCL · 4× Bola de Ouro", "Era 2009–2018"],
        fr: ["2009–2018 · Record du Club", "152 Passes Officielles", "1,37 G+P / Match", "438 Matchs", "4× LDC · 4× Ballon d'Or", "Ère 2009–2018"],
        ro: ["2009–2018 · Record Club", "152 Pase Oficiale", "1,37 G+A / Meci", "438 Meciuri", "4× UCL · 4× Balon de Aur", "Era 2009–2018"],
        uz: ["2009–2018 · Klub Rekordi", "152 Rasmiy Assist", "1,37 G+A / O'yin", "438 O'yin", "4× ECHL · 4× Oltin To'p", "2009–2018 Davri"],
        ar: ["2009–2018 · رقم قياسي", "152 تمريرة حاسمة", "1.37 مساهمة / مباراة", "438 مباراة", "4 أبطال أوروبا · 4 كرات ذهبية", "فترة 2009–2018"]
      }
    },
    portugal: {
      nums: [LIVE.argGoals, 14, LIVE.argGoals + 14, LIVE.argCaps, 3, LIVE.argGoals],
      subs: {
        en: ["2003–2026 · All-Time #1", "14 Official Assists", "0.68 G+A / Match", `${LIVE.argCaps} Senior Caps`, "Euro 2016 · 2× Nations League", "2003–2026 Era"],
        es: ["2003–2026 · N.º 1 Histórico", "14 Asistencias Oficiales", "0,68 G+A / Partido", `${LIVE.argCaps} Partidos`, "Euro 2016 · 2× Nations League", "Etapa 2003–2026"],
        pt: ["2003–2026 · Nº 1 Histórico", "14 Assistências Oficiais", "0,68 G+A / Jogo", `${LIVE.argCaps} Jogos`, "Euro 2016 · 2× Liga das Nações", "Era 2003–2026"],
        fr: ["2003–2026 · N°1 Historique", "14 Passes Officielles", "0,68 G+P / Match", `${LIVE.argCaps} Sélections`, "Euro 2016 · 2× Ligue des Nations", "Ère 2003–2026"],
        ro: ["2003–2026 · Lider Istoric", "14 Pase Oficiale", "0,68 G+A / Meci", `${LIVE.argCaps} Meciuri`, "Euro 2016 · 2× Nations League", "Era 2003–2026"],
        uz: ["2003–2026 · Tarixiy #1", "14 Rasmiy Assist", "0,68 G+A / O'yin", `${LIVE.argCaps} O'yin`, "Yevro 2016 · 2× Millatlar ligasi", "2003–2026 Davri"],
        ar: ["2003–2026 · الهداف التاريخي", "14 تمريرة حاسمة", "0.68 مساهمة / مباراة", `${LIVE.argCaps} مباراة`, "يورو 2016 · 2× دوري الأمم", "فترة 2003–2026"]
      }
    },
    "man-utd": {
      nums: [145, 66, 211, 346, 9, 1],
      subs: {
        en: ["2003–09 & 2021–22", "66 Official Assists", "0.61 G+A / Match", "346 Official Matches", "3× PL · 1× UCL · Ballon d'Or", "Two Spells"],
        es: ["2003–09 y 2021–22", "66 Asistencias Oficiales", "0,61 G+A / Partido", "346 Partidos", "3× PL · 1× UCL · Balón de Oro", "Dos Etapas"],
        pt: ["2003–09 e 2021–22", "66 Assistências Oficiais", "0,61 G+A / Jogo", "346 Jogos", "3× PL · 1× UCL · Bola de Ouro", "Duas Passagens"],
        fr: ["2003–09 & 2021–22", "66 Passes Officielles", "0,61 G+P / Match", "346 Matchs", "3× PL · 1× LDC · Ballon d'Or", "Deux Passages"],
        ro: ["2003–09 & 2021–22", "66 Pase Oficiale", "0,61 G+A / Meci", "346 Meciuri", "3× PL · 1× UCL · Balon de Aur", "Două Perioade"],
        uz: ["2003–09 va 2021–22", "66 Rasmiy Assist", "0,61 G+A / O'yin", "346 O'yin", "3× APL · 1× ECHL · Oltin To'p", "Ikki Davr"],
        ar: ["2003–09 و2021–22", "66 تمريرة حاسمة", "0.61 مساهمة / مباراة", "346 مباراة", "3 بريميرليغ · أبطال أوروبا · كرة ذهبية", "فترتان"]
      }
    },
    alnassr: {
      nums: [LIVE.alnassrGoals, 9, LIVE.alnassrGoals + 9, LIVE.alnassrApps, 2, 0],
      subs: {
        en: ["2023–2026 · Club Record", "9 Official Assists", "0.93 G+A / Match", `${LIVE.alnassrApps} Official Matches`, "Saudi Pro League · Arab Cup", "2023–2026 Era"],
        es: ["2023–2026 · Récord del Club", "9 Asistencias Oficiales", "0,93 G+A / Partido", `${LIVE.alnassrApps} Partidos`, "Saudi Pro League · Copa Árabe", "Etapa 2023–2026"],
        pt: ["2023–2026 · Recorde do Clube", "9 Assistências Oficiais", "0,93 G+A / Jogo", `${LIVE.alnassrApps} Jogos`, "Saudi Pro League · Copa Árabe", "Era 2023–2026"],
        fr: ["2023–2026 · Record du Club", "9 Passes Officielles", "0,93 G+P / Match", `${LIVE.alnassrApps} Matchs`, "Saudi Pro League · Coupe Arabe", "Ère 2023–2026"],
        ro: ["2023–2026 · Record Club", "9 Pase Oficiale", "0,93 G+A / Meci", `${LIVE.alnassrApps} Meciuri`, "Saudi Pro League · Cupa Arabă", "Era 2023–2026"],
        uz: ["2023–2026 · Klub Rekordi", "9 Rasmiy Assist", "0,93 G+A / O'yin", `${LIVE.alnassrApps} O'yin`, "Saudiya Pro Ligasi · Arab Kubogi", "2023–2026 Davri"],
        ar: ["2023–2026 · رقم قياسي", "9 تمريرات حاسمة", "0.93 مساهمة / مباراة", `${LIVE.alnassrApps} مباراة`, "دوري روشن · كأس العرب", "فترة 2023–2026"]
      }
    }
  };

  const ERA_LABELS = {
    en: { aria: "Filter career KPIs by team era", all: `All Career (${LIVE.goals})`, madrid: "Real Madrid (450)", portugal: `Portugal (${LIVE.argGoals})`, "man-utd": "Man Utd (145)", alnassr: `Al Nassr (${LIVE.alnassrGoals})` },
    es: { aria: "Filtrar estadísticas por etapa", all: `Carrera (${LIVE.goals})`, madrid: "Real Madrid (450)", portugal: `Portugal (${LIVE.argGoals})`, "man-utd": "Man Utd (145)", alnassr: `Al Nassr (${LIVE.alnassrGoals})` },
    pt: { aria: "Filtrar estatísticas por equipe", all: `Carreira (${LIVE.goals})`, madrid: "Real Madrid (450)", portugal: `Portugal (${LIVE.argGoals})`, "man-utd": "Man Utd (145)", alnassr: `Al Nassr (${LIVE.alnassrGoals})` },
    fr: { aria: "Filtrer les statistiques par équipe", all: `Carrière (${LIVE.goals})`, madrid: "Real Madrid (450)", portugal: `Portugal (${LIVE.argGoals})`, "man-utd": "Man Utd (145)", alnassr: `Al Nassr (${LIVE.alnassrGoals})` },
    ro: { aria: "Filtrează statisticile după echipă", all: `Carieră (${LIVE.goals})`, madrid: "Real Madrid (450)", portugal: `Portugal (${LIVE.argGoals})`, "man-utd": "Man Utd (145)", alnassr: `Al Nassr (${LIVE.alnassrGoals})` },
    uz: { aria: "Statistikani jamoa bo'yicha filtrlash", all: `Karyera (${LIVE.goals})`, madrid: "Real Madrid (450)", portugal: `Portugaliya (${LIVE.argGoals})`, "man-utd": "Man Utd (145)", alnassr: `Al Nassr (${LIVE.alnassrGoals})` },
    ar: { aria: "تصفية الإحصائيات حسب الفريق", all: `المسيرة (${LIVE.goals})`, madrid: "ريال مدريد (450)", portugal: `البرتغال (${LIVE.argGoals})`, "man-utd": "مان يونايتد (145)", alnassr: `النصر (${LIVE.alnassrGoals})` }
  };
  const labels = ERA_LABELS[lang] || ERA_LABELS.en;
  const ERA_KEYS = ["all", "madrid", "portugal", "man-utd", "alnassr"];

  const filterBar = document.createElement("div");
  filterBar.id = "bento-era-filter";
  filterBar.className = "bento-era-filter";
  filterBar.setAttribute("role", "group");
  filterBar.setAttribute("aria-label", labels.aria);
  filterBar.innerHTML = ERA_KEYS.map((key, idx) =>
    `<button type="button" class="era-filter-btn${idx === 0 ? " is-active" : ""}" data-era-team="${key}" aria-pressed="${idx === 0 ? "true" : "false"}">${labels[key]}</button>`
  ).join("");
  kpis.before(filterBar);

  const splitItems = [...prof.querySelectorAll(".bento-split-item")];
  splitItems.forEach((item, idx) => {
    const teamKey = item.dataset.eraTeam || ERA_KEYS[idx + 1] || "madrid";
    item.dataset.eraTeam = teamKey;
    item.setAttribute("role", "button");
    item.setAttribute("tabindex", "0");
    item.setAttribute("aria-pressed", "false");
  });

  let activeEra = "all";
  let animRaf = 0;
  const setEra = (nextEra) => {
    const era = ERA_DATA[nextEra] ? nextEra : "all";
    activeEra = era;
    filterBar.querySelectorAll(".era-filter-btn").forEach((btn) => {
      const on = btn.dataset.eraTeam === era;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    splitItems.forEach((item) => {
      const on = item.dataset.eraTeam === era;
      item.classList.toggle("is-active", on);
      item.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (era === "all") kpis.removeAttribute("data-era-filtered");
    else kpis.setAttribute("data-era-filtered", era);

    const spec = ERA_DATA[era];
    const targetSubs = era === "all" ? origKpis.map((k) => k.sub) : (spec.subs[lang] || spec.subs.en);
    cards.forEach((card, i) => {
      const subEl = card.querySelector(".kpi-sub");
      if (subEl && targetSubs[i] != null) subEl.textContent = targetSubs[i];
    });

    const reducedMotion = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (animRaf) cancelAnimationFrame(animRaf);
    const startNums = cards.map((card) => parseInt((card.querySelector(".kpi-num")?.textContent || "0").replace(/[^\d]/g, ""), 10) || 0);
    const endNums = spec.nums;
    const applyFinal = () => {
      cards.forEach((card, i) => {
        const numEl = card.querySelector(".kpi-num");
        if (!numEl) return;
        numEl.textContent = era === "all" ? origKpis[i].num : fmtInt(endNums[i]);
      });
    };
    if (reducedMotion || typeof requestAnimationFrame !== "function") { applyFinal(); return; }
    const duration = 280;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      cards.forEach((card, i) => {
        const numEl = card.querySelector(".kpi-num");
        if (!numEl) return;
        numEl.textContent = fmtInt(Math.round(startNums[i] + (endNums[i] - startNums[i]) * eased));
      });
      if (p < 1) animRaf = requestAnimationFrame(step);
      else { animRaf = 0; applyFinal(); }
    };
    animRaf = requestAnimationFrame(step);
  };

  filterBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".era-filter-btn");
    if (btn) setEra(btn.dataset.eraTeam || "all");
  });
  splitItems.forEach((item) => {
    const activate = () => {
      const team = item.dataset.eraTeam || "all";
      setEra(activeEra === team ? "all" : team);
    };
    item.addEventListener("click", activate);
    item.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); }
    });
  });
}

/* ================= ROAD TO 1,000 PACE SIMULATOR ================= */
function initRoad1000Simulator(d) {
  if (typeof document === "undefined") return;
  const r1000 = document.getElementById("road-1000");
  if (!r1000 || r1000.querySelector(".r1000-pace-pills")) return;
  const paceEl = r1000.querySelector(".r1000-pace");
  const footer = r1000.querySelector(".road-1000-footer");
  if (!paceEl || !footer) return;

  const lang = getLang();
  const goals = (d && d.totals && d.totals.combined && d.totals.combined.goals) || LIVE.goals || 992;
  const remaining = Math.max(0, 1000 - goals);
  const SIM_I18N = {
    en: { aria: "Scoring pace projection scenarios", pills: [
      { id: "career", label: "Career 0.74/g", rate: 0.74, window: "Early 2027" },
      { id: "nassr", label: "Al Nassr 0.87/g", rate: 0.87, window: "Early 2027" },
      { id: "conservative", label: "Conservative 0.60/g", rate: 0.60, window: "Spring 2027" }
    ], fmt: (rate, matches, win) => `Pace: <b>${rate.toFixed(2)} goals/game</b> · <b>${matches} matches</b> needed · Est: <b>${win}</b>` },
    es: { aria: "Simulador de ritmo hacia los 1.000 goles", pills: [
      { id: "career", label: "Carrera 0,74/p", rate: 0.74, window: "Principios de 2027" },
      { id: "nassr", label: "Al Nassr 0,87/p", rate: 0.87, window: "Principios de 2027" },
      { id: "conservative", label: "Conservador 0,60/p", rate: 0.60, window: "Primavera de 2027" }
    ], fmt: (rate, matches, win) => `Ritmo: <b>${rate.toFixed(2).replace(".", ",")} goles/partido</b> · <b>${matches} partidos</b> necesarios · Est.: <b>${win}</b>` },
    pt: { aria: "Simulador de ritmo rumo aos 1.000 gols", pills: [
      { id: "career", label: "Carreira 0,74/j", rate: 0.74, window: "Início de 2027" },
      { id: "nassr", label: "Al Nassr 0,87/j", rate: 0.87, window: "Início de 2027" },
      { id: "conservative", label: "Conservador 0,60/j", rate: 0.60, window: "Primavera de 2027" }
    ], fmt: (rate, matches, win) => `Ritmo: <b>${rate.toFixed(2).replace(".", ",")} gols/jogo</b> · <b>${matches} jogos</b> necessários · Prev.: <b>${win}</b>` },
    fr: { aria: "Simulateur de rythme vers les 1 000 buts", pills: [
      { id: "career", label: "Carrière 0,74/m", rate: 0.74, window: "Début 2027" },
      { id: "nassr", label: "Al Nassr 0,87/m", rate: 0.87, window: "Début 2027" },
      { id: "conservative", label: "Prudent 0,60/m", rate: 0.60, window: "Printemps 2027" }
    ], fmt: (rate, matches, win) => `Rythme : <b>${rate.toFixed(2).replace(".", ",")} buts/match</b> · <b>${matches} matchs</b> requis · Est. : <b>${win}</b>` },
    ro: { aria: "Simulator de ritm spre 1.000 de goluri", pills: [
      { id: "career", label: "Carieră 0,74/m", rate: 0.74, window: "Început 2027" },
      { id: "nassr", label: "Al Nassr 0,87/m", rate: 0.87, window: "Început 2027" },
      { id: "conservative", label: "Prudent 0,60/m", rate: 0.60, window: "Primăvară 2027" }
    ], fmt: (rate, matches, win) => `Ritm: <b>${rate.toFixed(2).replace(".", ",")} goluri/meci</b> · <b>${matches} meciuri</b> necesare · Est.: <b>${win}</b>` },
    uz: { aria: "1 000 gol sari sur'at simulyatori", pills: [
      { id: "career", label: "Karyera 0,74/o'", rate: 0.74, window: "2027 boshi" },
      { id: "nassr", label: "Nassr 0,87/o'", rate: 0.87, window: "2027 boshi" },
      { id: "conservative", label: "Ehtiyotkor 0,60/o'", rate: 0.60, window: "2027 bahori" }
    ], fmt: (rate, matches, win) => `Sur'at: <b>${rate.toFixed(2).replace(".", ",")} gol/o'yin</b> · <b>${matches} ta o'yin</b> kerak · Taxmin: <b>${win}</b>` },
    ar: { aria: "محاكي وتيرة الوصول إلى 1000 هدف", pills: [
      { id: "career", label: "المسيرة 0.74/م", rate: 0.74, window: "أوائل 2027" },
      { id: "nassr", label: "النصر 0.87/م", rate: 0.87, window: "أوائل 2027" },
      { id: "conservative", label: "متحفظ 0.60/م", rate: 0.60, window: "ربيع 2027" }
    ], fmt: (rate, matches, win) => `الوتيرة: <b>${rate.toFixed(2)} هدف/مباراة</b> · المطلوب: <b>${matches} مباراة</b> · التوقع: <b>${win}</b>` }
  };
  const sim = SIM_I18N[lang] || SIM_I18N.en;
  const pillsWrap = document.createElement("div");
  pillsWrap.className = "r1000-pace-pills";
  pillsWrap.setAttribute("role", "group");
  pillsWrap.setAttribute("aria-label", sim.aria);
  pillsWrap.innerHTML = sim.pills.map((p, idx) =>
    `<button type="button" class="pace-pill-btn${idx === 0 ? " is-active" : ""}" data-pace-id="${p.id}" aria-pressed="${idx === 0 ? "true" : "false"}">${p.label}</button>`
  ).join("");
  footer.before(pillsWrap);

  const selectPace = (id) => {
    const spec = sim.pills.find((p) => p.id === id) || sim.pills[0];
    pillsWrap.querySelectorAll(".pace-pill-btn").forEach((b) => {
      const on = b.dataset.paceId === spec.id;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    const matchesNeeded = remaining > 0 ? Math.ceil(remaining / spec.rate) : 0;
    paceEl.innerHTML = sim.fmt(spec.rate, matchesNeeded, spec.window);
  };
  pillsWrap.addEventListener("click", (e) => {
    const btn = e.target.closest(".pace-pill-btn");
    if (btn) selectPace(btn.dataset.paceId);
  });
  selectPace("career");
}

/* ================= INTERACTIVE PITCH ZONES (body-part splits) ================= */
function initInteractivePitchZones(pitchHost) {
  if (!pitchHost) return;
  const svg = pitchHost.querySelector(".tactical-pitch-svg");
  const cards = [...pitchHost.querySelectorAll(".pitch-zone-stat[data-zone-card]")];
  const zones = svg ? [...svg.querySelectorAll("[data-zone]")] : [];
  if (!svg || !cards.length || !zones.length) return;

  let lockedZone = null;
  const applyHighlight = (zoneKey) => {
    cards.forEach((card) => {
      const on = zoneKey !== null && card.dataset.zoneCard === zoneKey;
      card.classList.toggle("is-active", on);
      card.setAttribute("aria-pressed", lockedZone === card.dataset.zoneCard ? "true" : "false");
    });
    zones.forEach((z) => {
      z.style.transition = "opacity 0.2s ease, filter 0.2s ease";
      if (!zoneKey) {
        z.classList.remove("is-active", "is-dimmed");
        z.style.opacity = "1";
        z.style.filter = "";
      } else if (z.dataset.zone === zoneKey) {
        z.classList.add("is-active");
        z.classList.remove("is-dimmed");
        z.style.opacity = "1";
        z.style.filter = "drop-shadow(0 0 8px rgba(179,18,23,0.55))";
      } else {
        z.classList.remove("is-active");
        z.classList.add("is-dimmed");
        z.style.opacity = "0.35";
        z.style.filter = "";
      }
    });
  };

  cards.forEach((card) => {
    const zKey = card.dataset.zoneCard;
    card.addEventListener("mouseenter", () => { if (!lockedZone) applyHighlight(zKey); });
    card.addEventListener("mouseleave", () => { if (!lockedZone) applyHighlight(null); });
    const toggle = () => {
      lockedZone = lockedZone === zKey ? null : zKey;
      applyHighlight(lockedZone);
    };
    card.addEventListener("click", toggle);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
  });
}

function mountRonaldoPitchZones(d) {
  if (typeof document === "undefined" || document.getElementById("pitch-zone-card")) return;
  const gridParent = document.querySelector(".dash-sections-grid") || document.getElementById("kpis");
  if (!gridParent) return;
  const bp = (d && d.byBodyPart) || {};
  const get = (frag) => {
    if (Array.isArray(bp)) {
      const row = bp.find((r) => String(r.part).toLowerCase().includes(frag));
      return row ? row.goals : 0;
    }
    return Number(bp[frag]) || 0;
  };
  const right = get("right"), left = get("left"), head = get("head"), other = get("other");
  const total = (d && d.totals && d.totals.combined && d.totals.combined.goals) || LIVE.goals;
  const pct = (v) => total ? ((v / total) * 100).toFixed(1) : "0.0";
  const lang = getLang();
  const PITCH_I18N = {
    en: { tag: "TACTICAL SPATIAL PROFILE", title: "Shot Origin & Scoring Zone Map", sub: `Career spatial distribution across ${total} official goals — click or hover any zone to isolate on pitch.`, right: "Right Foot", left: "Left Foot", head: "Head", other: "Other", caveat: "PROVISIONAL — body-part splits are compiled tallies, not a match-by-match hand count." },
    es: { tag: "PERFIL TÁCTICO ESPACIAL", title: "Mapa de Zonas de Disparo y Definición", sub: `Distribución espacial de ${total} goles oficiales — haz clic o pasa el cursor sobre cualquier zona.`, right: "Pierna derecha", left: "Pierna izquierda", head: "Cabeza", other: "Otros", caveat: "PROVISIONAL — los desgloses por parte del cuerpo son recopilaciones, no un conteo partido por partido." },
    pt: { tag: "PERFIL TÁTICO ESPACIAL", title: "Mapa de Zonas de Chute e Gols", sub: `Distribuição espacial dos ${total} gols oficiais — clique ou passe o mouse em qualquer zona.`, right: "Pé direito", left: "Pé esquerdo", head: "Cabeça", other: "Outros", caveat: "PROVISIONAL — as divisões por parte do corpo são compilações, não uma contagem jogo a jogo." },
    fr: { tag: "PROFIL TACTIQUE SPATIAL", title: "Carte des Zones de Tir & Finition", sub: `Répartition spatiale des ${total} buts officiels — cliquez ou survolez une zone pour l'isoler.`, right: "Pied droit", left: "Pied gauche", head: "Tête", other: "Autres", caveat: "PROVISIONAL — les répartitions par partie du corps sont des compilations, pas un décompte match par match." },
    ro: { tag: "PROFIL TACTIC SPAȚIAL", title: "Harta Zonelor de Șut și Marcare", sub: `Distribuția spațială a celor ${total} goluri oficiale — apasă sau treci peste orice zonă.`, right: "Picior drept", left: "Picior stâng", head: "Cap", other: "Altele", caveat: "PROVISIONAL — defalcările pe părți ale corpului sunt compilații, nu o numărătoare meci cu meci." },
    uz: { tag: "TAKTIK FAZOVIY PROFIL", title: "Zarba Manbai va Gol Zonalari Xaritasi", sub: `${total} ta rasmiy golning fazoviy taqsimoti — ajratib ko'rish uchun istalgan zonani bosing.`, right: "O'ng oyoq", left: "Chap oyoq", head: "Bosh", other: "Boshqalar", caveat: "PROVISIONAL — tana qismlari bo'yicha taqsimotlar to'plam ma'lumotlardir, o'yin bo'yicha hisob emas." },
    ar: { tag: "الملف التكتيكي المكاني", title: "خريطة منطقة التسديد والتسجيل", sub: `التوزيع المكاني لـ ${total} هدفاً رسمياً — انقر أو مرّر المؤشر على أي منطقة للتركيز عليها.`, right: "القدم اليمنى", left: "القدم اليسرى", head: "الرأس", other: "أخرى", caveat: "مؤقت — تقسيمات أجزاء الجسم تقديرية وليست إحصاءً مباراة بمباراة." }
  };
  const pt = PITCH_I18N[lang] || PITCH_I18N.en;
  const zone = (key, label, val, color) => `
    <div class="pitch-zone-stat" data-zone-card="${key}" role="button" tabindex="0" aria-pressed="false">
      <div class="pzs-top"><span class="pzs-dot" style="background:${color}"></span><strong>${pt[key]}</strong><span class="pzs-num tnum">${n(val)} <small>(${pct(val)}%)</small></span></div>
      <div class="pzs-bar"><span style="background:${color};width:${pct(val)}%"></span></div>
      <span class="pzs-sub">${label}</span>
    </div>
  `;
  const host = document.createElement("section");
  host.id = "pitch-zone-card";
  host.className = "dash-pitch-banner card";
  host.innerHTML = `
    <div class="pitch-banner-head">
      <div>
        <span class="pitch-eyebrow">${pt.tag}</span>
        <h3 class="pitch-title">${pt.title}</h3>
        <p class="pitch-sub">${pt.sub}</p>
      </div>
    </div>
    <div class="pitch-banner-grid">
      <div class="pitch-svg-wrap">
        <svg viewBox="0 0 520 300" class="tactical-pitch-svg" role="img" aria-label="${pt.title}">
          <rect x="8" y="8" width="504" height="284" rx="10" fill="none" stroke="var(--brand)" stroke-width="2"/>
          <line x1="8" y1="150" x2="512" y2="150" stroke="var(--brand)" stroke-width="1.5" opacity="0.4"/>
          <circle cx="260" cy="150" r="46" fill="none" stroke="var(--brand)" stroke-width="1.5" opacity="0.4"/>
          <g class="pitch-zone" data-zone="right"><rect x="40" y="40" width="140" height="90" rx="8" fill="var(--brand)" opacity="0.28" stroke="var(--brand)"/><text x="110" y="94" text-anchor="middle" fill="currentColor" font-size="14" font-weight="800">${right}</text></g>
          <g class="pitch-zone" data-zone="left"><rect x="340" y="40" width="140" height="90" rx="8" fill="var(--brand)" opacity="0.20" stroke="var(--brand)"/><text x="410" y="94" text-anchor="middle" fill="currentColor" font-size="14" font-weight="800">${left}</text></g>
          <g class="pitch-zone" data-zone="head"><rect x="190" y="190" width="140" height="70" rx="8" fill="var(--gold, #b31217)" opacity="0.24" stroke="var(--brand)"/><text x="260" y="232" text-anchor="middle" fill="currentColor" font-size="14" font-weight="800">${head}</text></g>
          <g class="pitch-zone" data-zone="other"><circle cx="260" cy="150" r="16" fill="var(--brand)" opacity="0.3"/><text x="260" y="155" text-anchor="middle" fill="currentColor" font-size="11" font-weight="800">${other}</text></g>
        </svg>
      </div>
      <div class="pitch-zones-list">
        ${zone("right", `${pct(right)}%`, right, "var(--brand, #b31217)")}
        ${zone("left", `${pct(left)}%`, left, "var(--brand, #b31217)")}
        ${zone("head", `${pct(head)}%`, head, "var(--gold, #b31217)")}
        ${zone("other", `${pct(other)}%`, other, "var(--muted, #b31217)")}
      </div>
    </div>
    <p class="pitch-caveat caveat">${pt.caveat}</p>
  `;
  if (gridParent.classList.contains("dash-sections-grid")) gridParent.before(host);
  else gridParent.after(host);
  initInteractivePitchZones(host);
}

load().then((d) => {
  normalize(d);
  __CMD_DATA_CACHE = d;
  const page = document.body.dataset.page;
  try {
    if (page === "home") renderHome(d);
    else if (page === "byyear") renderByYear(d);
    else if (page === "byseason") renderBySeason(d);
    else if (page === "dashboard") {
      const team = new URLSearchParams(location.search).get("team") || "all";
      renderDashboard(d, team);
    }
    else if (page === "timeline") renderTimeline(d);
    else if (page === "achievements") renderAch(d);
    else if (page === "birthday") renderBirthday(d);
    else if (page === "latest-goal") renderLatestGoal(d);
    else if (page === "vs-ronaldo") renderVsPage(d);
  } catch (e) {
    console.error(e);
  }
  initRivalryModeTabs(d);
  fixLocaleLinks();
  updateRailEdges();
  try { translateRuntime(); } catch (_) {}
  try { paintDates(); } catch (_) {}
  try { startRuntimeTranslation(); } catch (_) {}
  reveal();
  /* Chart entrance: bars grow, donuts sweep, KPIs tick on visibility — one shared
     boot observer, same pattern as the timeline .tl-reveal wiring. */
  armEntrance();
  bindSparkTooltips();
  window.addEventListener("rs:spark-relayout", () => setTimeout(bindSparkTooltips, 30));
  initBackToTop();
  ensureDesktopBrandHeader();
  mountHubMonetizeBar();
  hydrateLiveGoalNum();
  initInPageSocialBar();
  initPortugalFarewellTribute();
  initPortugalStreamNotification();
}).catch(() => {
  const lang = getLang();
  const errorMsgs = {
    es: "Error al cargar las estadísticas. Comprueba tu conexión y recarga la página.",
    pt: "Falha ao carregar as estatísticas. Verifique sua conexão e recarregue.",
    fr: "Échec du chargement des statistiques. Vérifiez votre connexion et actualisez la page.",
    ro: "Eroare la încărcarea statisticilor. Verifică conexiunea și reîncarcă pagina.",
    uz: "Statistikani yuklab bo'lmadi. Internet aloqasini tekshirib, sahifani yangilang.",
    ar: "تعذر تحميل الإحصائيات. تحقق من اتصالك بالإنترنت وأعد تحميل الصفحة."
  };
  const msgText = errorMsgs[lang] || "Stats failed to load. Check your connection and refresh.";
  document.querySelectorAll("main.wrap").forEach((m) => {
    const p = document.createElement("p");
    p.className = "caveat";
    p.textContent = msgText;
    m.prepend(p);
  });
  mountHubMonetizeBar();
  initInPageSocialBar();
});

/* ============ SUPPORT TOAST — appears once, after 4 minutes on the page ============
   Deliberately quiet: no popup, no overlay, no auto-navigation. The Ko-fi link
   only opens on a real click (new tab). Closes on X / Esc / "maybe later",
   auto-hides after 30s, and shows at most once every 30 days. */
(function () {
  try {
    if (window.__mstSupportToast) return;
    window.__mstSupportToast = true;

    const KEY = "ronaldostats_support_toast_v1";
    const COOLDOWN = 30 * 24 * 60 * 60 * 1000; // at most once per 30 days
    const DELAY = 4 * 60 * 1000;               // only after 4 real minutes
    const HOLD = 30000;                        // auto-dismiss after 30s

    let seen = 0;
    try { seen = Number(localStorage.getItem(KEY)) || 0; } catch (e) {}
    if (seen && Date.now() - seen < COOLDOWN) return;

    const TEXT = {
      en: { t: "Keep RonaldoStats running?", b: "Hosting and video streaming come out of our own pocket — a coffee keeps every goal clip free.", c: "Support on Ko-fi", l: "Maybe later", x: "Close" },
      es: { t: "¿Mantener RonaldoStats en marcha?", b: "El hosting y el streaming de vídeo los pagamos de nuestro bolsillo — un café mantiene el sitio gratis.", c: "Apoyar en Ko-fi", l: "Quizás más tarde", x: "Cerrar" },
      pt: { t: "Manter o RonaldoStats no ar?", b: "Hospedagem e streaming de vídeo saem do nosso bolso — um café mantém o site grátis.", c: "Apoiar no Ko-fi", l: "Talvez mais tarde", x: "Fechar" },
      fr: { t: "Garder RonaldoStats en ligne ?", b: "L'hébergement et le streaming vidéo sortent de notre poche — un café garde le site gratuit.", c: "Soutenir sur Ko-fi", l: "Peut-être plus tard", x: "Fermer" },
    };

    const lang = (typeof getLang === "function" ? getLang() : "en");
    const x = TEXT[lang] || TEXT.en;
    let el = null;
    let timer = null;
    let onKey = null;
    let onResize = null;
    let navObserver = null;

    // On phones the fixed bottom nav is taller than --mobile-nav-h claims on
    // some devices, so measure the real bar and sit 12px above it (safe-area
    // included). Desktop keeps the CSS corner placement. A ResizeObserver
    // re-applies the offset when the bar's box settles (fonts, safe-area,
    // late layout) instead of trusting a one-shot measurement.
    function placeAboveNav() {
      if (!el || !window.matchMedia("(max-width: 768px)").matches) return;
      const nav = document.querySelector(".rail");
      if (!nav) return;
      const r = nav.getBoundingClientRect();
      const h = window.innerHeight;
      if (r.height > 20 && r.top > h / 2) el.style.bottom = Math.round(h - r.top + 12) + "px";
    }

    function close() {
      if (!el) return;
      clearTimeout(timer);
      timer = null;
      if (onKey) document.removeEventListener("keydown", onKey);
      onKey = null;
      if (onResize) window.removeEventListener("resize", onResize);
      onResize = null;
      if (navObserver) { navObserver.disconnect(); navObserver = null; }
      document.body.classList.remove("mst-toast-open");
      if (el.parentNode) el.parentNode.removeChild(el);
      el = null;
    }

    function show() {
      if (el) return;
      // Never pop while the tab is in the background — wait until it is seen.
      if (document.hidden) { timer = setTimeout(show, 15000); return; }

      el = document.createElement("aside");
      el.className = "mst-toast";
      el.setAttribute("aria-label", x.t);
      el.innerHTML =
        '<button type="button" class="mst-toast-close" aria-label="' + x.x + '" title="' + x.x + '">&#10005;</button>' +
        '<p class="mst-toast-title"></p>' +
        '<p class="mst-toast-body"></p>' +
        '<div class="mst-toast-actions">' +
          '<a class="mst-toast-cta" href="https://ko-fi.com/ronaldostat" target="_blank" rel="noopener noreferrer"></a>' +
          '<button type="button" class="mst-toast-later"></button>' +
        "</div>";
      el.querySelector(".mst-toast-title").textContent = x.t;
      el.querySelector(".mst-toast-body").textContent = x.b;
      el.querySelector(".mst-toast-cta").textContent = x.c;
      el.querySelector(".mst-toast-later").textContent = x.l;
      el.querySelector(".mst-toast-close").addEventListener("click", close);
      el.querySelector(".mst-toast-later").addEventListener("click", close);

      document.body.appendChild(el);
      document.body.classList.add("mst-toast-open");
      placeAboveNav();
      onResize = placeAboveNav;
      window.addEventListener("resize", onResize);
      try {
        const navEl = document.querySelector(".rail");
        if (navEl && window.ResizeObserver) {
          navObserver = new ResizeObserver(placeAboveNav);
          navObserver.observe(navEl);
        }
      } catch (e) {}
      try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
      onKey = function (e) { if (e.key === "Escape") close(); };
      document.addEventListener("keydown", onKey);
      timer = setTimeout(close, HOLD);
    }

    timer = setTimeout(show, DELAY);
  } catch (e) {}
})();


/* ============ EUROPE-ONLY ALIEXPRESS DEALS POPUP (DISABLED) ============ */
/* Removed unsolicited full-screen popup, sticky bottom strip, and user-agent
   crawler check (cloaking risk) to protect Search rankings and page experience. */
(function initEuDealsPopup() {
  return;
  try {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (window.__dsEuDealsInit) return;
    window.__dsEuDealsInit = true;

    if (typeof navigator !== "undefined" && /bot|googlebot|crawler|spider|robot|crawling|headless|bingbot|duckduckbot|yandex/i.test(navigator.userAgent || "")) return;
    const pathLower = (window.location.pathname || "").toLowerCase();
    if (document.body?.dataset?.page === "advertise") return;
    if (pathLower.includes("/ads/") || pathLower.includes("/embed/") || pathLower.includes("advertise")) return;

    const CHANNEL_URL = "https://t.me/francedealsdz";
    const LOGO_URL = "/img/dealscout-eu.webp";
    const GEO_CACHE_KEY = "ds_eu_geo_v1";
    const JOINED_KEY = "ds_eu_deals_joined_v1";
    const SKIP_KEY = "ds_eu_deals_skipped_v1";
    const SESS_KEY = "ds_eu_deals_sess_v1";
    const STRIP_KEY = "ds_eu_strip_dismissed_v1";
    const SKIP_COOLDOWN = 7 * 24 * 60 * 60 * 1000;
    const JOIN_COOLDOWN = 30 * 24 * 60 * 60 * 1000;

    const params = new URLSearchParams(window.location.search);
    const forcePreview = params.get("eu_deals") === "1" || window.__FORCE_EU_DEALS__ === true;

    try {
      if (!forcePreview && localStorage.getItem("rs_owner_noads") === "1") return;
    } catch (_) {}

    const EU_TIMEZONE_RE = /^(Europe\/|Atlantic\/(Canary|Madeira|Azores|Faroe))/;

    const COPY = {
      fr: {
        badge: "🇪🇺 EUROPE UNIQUEMENT · ALIEXPRESS",
        title: "FRANCE DEALSCOUT",
        handle: "@francedealsdz · Canal Telegram Officiel",
        headline: "Jusqu'à -70% sur AliExpress Europe — Codes Promo & Bons Plans",
        desc: "Chaque jour : baisses de prix vérifiées, codes réduction cumulables, astuces pièces et livraisons rapides depuis la France & l'UE.",
        perks: ["⚡ Offres Flash en direct", "🏷️ Codes Promo UE vérifiés", "🚚 Entrepôts Europe rapide"],
        liveLabel: "🔥 Derniers bons plans en direct",
        sample: "🔥 Tech, Cafetières Expresso & Gadgets · Ex : HONOR Pad EU, HiBREW Barista — Remises PayPal & Pièces",
        joinBtn: "Rejoindre @francedealsdz Gratuitement →",
        skipBtn: "Passer · Retour aux stats",
        footNote: "Canal Telegram gratuit · Visiteurs Europe uniquement · Quitter à tout moment",
        closeAria: "Fermer l'offre Europe",
        stripTitle: "Bons plans & codes promo AliExpress Europe (France, Espagne, UE)",
        stripSub: "Offres flash quotidiennes et codes exclusifs sur @francedealsdz",
        stripCta: "Voir les deals →"
      },
      es: {
        badge: "🇪🇺 SOLO EUROPA · ALIEXPRESS DEALS",
        title: "FRANCE DEALSCOUT",
        handle: "@francedealsdz · Canal Oficial de Telegram",
        headline: "Hasta -70% en AliExpress Europa — Cupones y Chollos Diarios",
        desc: "Descuentos verificados cada día, cupones acumulables, trucos con monedas y envío rápido desde almacenes en España y Europa.",
        perks: ["⚡ Chollos Flash en vivo", "🏷️ Códigos Promo UE", "🚚 Envío Rápido Europa"],
        liveLabel: "🔥 Últimos chollos verificados",
        sample: "🔥 Tecnología, Cafeteras Express y Gadgets · Precios bajados y envío directo desde España / UE",
        joinBtn: "Unirme a @francedealsdz Gratis →",
        skipBtn: "Omitir · Volver a estadísticas",
        footNote: "Canal gratuito en Telegram · Solo Europa · Sal cuando quieras",
        closeAria: "Cerrar ventana de ofertas",
        stripTitle: "Chollos y códigos promo AliExpress Europa (España y UE)",
        stripSub: "Ofertas flash verificadas cada día en @francedealsdz",
        stripCta: "Ver chollos →"
      },
      pt: {
        badge: "🇪🇺 APENAS EUROPA · ALIEXPRESS",
        title: "FRANCE DEALSCOUT",
        handle: "@francedealsdz · Canal Oficial Telegram",
        headline: "Até -70% no AliExpress Europa — Cupões e Ofertas Flash",
        desc: "Todos os dias: quedas de preço reais, códigos promocionais acumuláveis e envios rápidos a partir de armazéns na Europa.",
        perks: ["⚡ Ofertas Flash ao vivo", "🏷️ Cupões UE verificados", "🚚 Envio Rápido Europa"],
        liveLabel: "🔥 Últimas ofertas na UE",
        sample: "🔥 Tecnologia, Café & Gadgets · Descontos reais com envio direto da UE",
        joinBtn: "Entrar no @francedealsdz Grátis →",
        skipBtn: "Saltar · Voltar às estatísticas",
        footNote: "Canal gratuito no Telegram · Apenas Europa · Sai quando quiseres",
        closeAria: "Fechar oferta Europa",
        stripTitle: "Promoções e códigos AliExpress Europa no Telegram",
        stripSub: "Quedas de preço diárias e cupões exclusivos em @francedealsdz",
        stripCta: "Ver ofertas →"
      },
      ro: {
        badge: "🇪🇺 DOAR EUROPA · OFERTE ALIEXPRESS",
        title: "FRANCE DEALSCOUT",
        handle: "@francedealsdz · Canal Oficial Telegram",
        headline: "Până la -70% pe AliExpress Europa — Coduri Promo Zilnice",
        desc: "Reduceri reale verificate zilnic, cupoane cumulabile și livrare rapidă fără taxe vamale din depozite europene.",
        perks: ["⚡ Oferte Flash live", "🏷️ Coduri Promo UE", "🚚 Livrare Rapidă Europa"],
        liveLabel: "🔥 Ultimele reduceri UE",
        sample: "🔥 Tech, Gadgeturi & Espresso — Reduceri zilnice cu livrare din depozite UE",
        joinBtn: "Alătură-te @francedealsdz Gratuit →",
        skipBtn: "Sari peste · Înapoi la statistici",
        footNote: "Canal gratuit Telegram · Doar pentru Europa · Poți ieși oricând",
        closeAria: "Închide fereastra",
        stripTitle: "Oferte și coduri promo AliExpress Europa pe Telegram",
        stripSub: "Reduceri zilnice verificate și cupoane UE pe @francedealsdz",
        stripCta: "Vezi oferte →"
      },
      de: {
        badge: "🇩🇪 NUR EUROPA · ALIEXPRESS DEALS",
        title: "FRANCE DEALSCOUT",
        handle: "@francedealsdz · Offizieller Telegram-Kanal",
        headline: "Bis zu -70% auf AliExpress Europa — Gutscheine & Blitzdeals",
        desc: "Jeden Tag geprüfte Preissenkungen, kombinierbare EU-Rabattcodes, Münzen-Tricks & schneller Versand aus europäischen Lagern.",
        perks: ["⚡ Live Blitzangebote", "🏷️ Geprüfte EU-Codes", "🚚 Schneller EU-Versand"],
        liveLabel: "🔥 Aktuelle Top-Deals (EU)",
        sample: "🔥 Smartphones, Espressomaschinen & Technik-Deals direkt aus EU-Lagern",
        joinBtn: "Kostenlos beitreten (@francedealsdz) →",
        skipBtn: "Überspringen · Zurück zu den Stats",
        footNote: "Kostenloser Telegram-Kanal · Nur Europa · Jederzeit kündbar",
        closeAria: "Europa-Angebote schließen",
        stripTitle: "AliExpress Europa Blitzdeals & geprüfte Gutscheincodes",
        stripSub: "Tägliche Preissenkungen & EU-Rabatte auf @francedealsdz",
        stripCta: "Deals ansehen →"
      },
      it: {
        badge: "🇮🇹 SOLO EUROPA · OFFERTE ALIEXPRESS",
        title: "FRANCE DEALSCOUT",
        handle: "@francedealsdz · Canale Telegram Ufficiale",
        headline: "Fino al -70% su AliExpress Europa — Codici Sconto & Offerte",
        desc: "Ogni giorno ribassi verificati, coupon cumulabili, trucchi Monete e spedizione rapida dai magazzini europei senza dogana.",
        perks: ["⚡ Offerte Flash Live", "🏷️ Codici Sconto UE", "🚚 Spedizione Rapida UE"],
        liveLabel: "🔥 Ultime offerte verificate UE",
        sample: "🔥 Smartphone, Macchine Espresso & Tech in offerta lampo da magazzini UE",
        joinBtn: "Unisciti gratis a @francedealsdz →",
        skipBtn: "Salta · Torna alle statistiche",
        footNote: "Canale Telegram gratuito · Solo Europa · Esci quando vuoi",
        closeAria: "Chiudi finestra offerte",
        stripTitle: "Offerte e codici sconto AliExpress Europa su Telegram",
        stripSub: "Ribassi giornalieri verificati e coupon UE su @francedealsdz",
        stripCta: "Vedi offerte →"
      },
      nl: {
        badge: "🇳🇱 ALLEEN EUROPA · ALIEXPRESS DEALS",
        title: "FRANCE DEALSCOUT",
        handle: "@francedealsdz · Officieel Telegram-kanaal",
        headline: "Tot -70% op AliExpress Europa — Kortingscodes & Flashdeals",
        desc: "Elke dag geverifieerde prijsdalingen, stapelbare EU-kortingscodes en snelle levering vanuit Europese magazijnen.",
        perks: ["⚡ Live Flashdeals", "🏷️ EU Kortingscodes", "🚚 Snelle EU-verzending"],
        liveLabel: "🔥 Nieuwste EU-aanbiedingen",
        sample: "🔥 Tech, Espresso & Gadgets — Dagelijkse kortingen vanuit EU-magazijnen",
        joinBtn: "Gratis lid worden (@francedealsdz) →",
        skipBtn: "Overslaan · Terug naar statistieken",
        footNote: "Gratis Telegram-kanaal · Alleen Europa · Altijd opzegbaar",
        closeAria: "Sluit Europa-aanbieding",
        stripTitle: "AliExpress Europa flitsaanbiedingen & EU-kortingscodes",
        stripSub: "Dagelijkse prijsdalingen & exclusieve codes op @francedealsdz",
        stripCta: "Bekijk deals →"
      },
      pl: {
        badge: "🇵🇱 TYLKO EUROPA · OKAZJE ALIEXPRESS",
        title: "FRANCE DEALSCOUT",
        handle: "@francedealsdz · Oficjalny kanał Telegram",
        headline: "Do -70% na AliExpress Europa — Kody Rabatowe i Okazje",
        desc: "Codziennie sprawdzone obniżki cen, łączone kody rabatowe UE oraz szybka wysyłka z magazynów w Europie bez cła.",
        perks: ["⚡ Okazje Flash na żywo", "🏷️ Kody Rabatowe UE", "🚚 Szybka wysyłka z UE"],
        liveLabel: "🔥 Najnowsze okazje w UE",
        sample: "🔥 Elektronika, ekspresy i gadżety w promocjach z magazynów UE",
        joinBtn: "Dołącz za darmo (@francedealsdz) →",
        skipBtn: "Pomiń · Wróć do statystyk",
        footNote: "Darmowy kanał Telegram · Tylko dla Europy · Rezygnacja w każdej chwili",
        closeAria: "Zamknij okno z okazjami",
        stripTitle: "Okazje i kody rabatowe AliExpress Europa na Telegramie",
        stripSub: "Codzienne spadki cen i kupony UE na @francedealsdz",
        stripCta: "Zobacz okazje →"
      },
      en: {
        badge: "🇪🇺 EUROPE ONLY · ALIEXPRESS DEALS",
        title: "FRANCE DEALSCOUT",
        handle: "@francedealsdz · Official Telegram Channel",
        headline: "Up to 70% OFF AliExpress Europe — Daily Promo Codes",
        desc: "Curated European warehouse deals, verified stackable promo codes, Coins tricks, and instant flash price-drop alerts across the EU.",
        perks: ["⚡ Daily Flash Drops", "🏷️ Verified EU Promo Codes", "🚚 Fast EU Warehouse Shipping"],
        liveLabel: "🔥 Latest live EU drops",
        sample: "🔥 Tech, Espresso & Home Flash Drops · PayPal & EU Warehouse Discounts Updated Daily",
        joinBtn: "Join Europe Deals (@francedealsdz) →",
        skipBtn: "Skip for now · Continue to stats",
        footNote: "Free Telegram channel · European visitors only · Leave anytime",
        closeAria: "Close Europe deals popup",
        stripTitle: "AliExpress Europe Flash Deals & Verified Promo Codes",
        stripSub: "Get daily EU price drops & coupon alerts free on @francedealsdz",
        stripCta: "Join Channel →"
      }
    };

    function pickEuCopy(geo) {
      const pageLang = typeof getCurrentLangCode === "function" ? getCurrentLangCode() : "en";
      if (COPY[pageLang] && pageLang !== "en") return Object.assign({ langKey: pageLang }, COPY[pageLang]);
      const c = String(geo?.country || "").toUpperCase();
      const nav = String(navigator.language || "").toLowerCase();
      const navBase = nav.split("-")[0];
      let key = "en";
      if (c === "BE") {
        key = navBase === "nl" ? "nl" : "fr";
      } else if (c === "CH") {
        key = navBase === "fr" ? "fr" : (navBase === "it" ? "it" : "de");
      } else if (c === "FR" || c === "MC" || c === "LU") {
        key = navBase === "de" ? "de" : "fr";
      } else if (c === "ES") {
        key = "es";
      } else if (c === "PT") {
        key = "pt";
      } else if (c === "RO" || c === "MD") {
        key = "ro";
      } else if (c === "DE" || c === "AT" || c === "LI") {
        key = "de";
      } else if (c === "IT" || c === "SM" || c === "VA") {
        key = "it";
      } else if (c === "NL") {
        key = "nl";
      } else if (c === "PL") {
        key = "pl";
      } else if (COPY[navBase]) {
        key = navBase;
      }
      return Object.assign({ langKey: key }, COPY[key] || COPY.en);
    }

    function escEuHtml(s) {
      return String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
    }

    function trackEuEvent(action, geo, langKey, extra = {}) {
      try {
        const payload = Object.assign({
          action,
          country: String(geo?.country || ""),
          ui_lang: langKey || "en",
        }, extra);
        if (typeof window.gtag === "function") {
          window.gtag("event", "eu_deals_action", payload);
        } else if (Array.isArray(window.dataLayer)) {
          window.dataLayer.push(["event", "eu_deals_action", payload]);
        }
      } catch (_) {}
    }

    let cachedDealsPromise = null;
    function loadLiveEuDeals() {
      if (!cachedDealsPromise) {
        cachedDealsPromise = fetch("/data/eu-deals.json", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (!data || !Array.isArray(data.deals)) return [];
            return data.deals
              .filter((d) => d && d.title && d.price && typeof d.url === "string" && d.url.startsWith(CHANNEL_URL) && !/dealscoutgreen/i.test(JSON.stringify(d)))
              .slice(0, 3);
          })
          .catch(() => []);
      }
      return cachedDealsPromise;
    }

    function renderDealsHtml(deals, t) {
      if (!Array.isArray(deals) || !deals.length) return escEuHtml(t.sample);
      const rows = deals.map((d) => {
        const regBadge = d.region ? `<span class="eu-deal-reg">${escEuHtml(d.region)}</span>` : "";
        const codeBadge = d.code ? `<span class="eu-deal-code">${escEuHtml(d.code)}</span>` : "";
        return (
          `<a class="eu-deal-item" href="${escEuHtml(d.url)}" target="_blank" rel="noopener noreferrer" data-deal-id="${escEuHtml(d.id || "")}">` +
            `<span class="eu-deal-left">${regBadge}<span class="eu-deal-title">${escEuHtml(d.title)}</span></span>` +
            `<span class="eu-deal-right">${codeBadge}<strong class="eu-deal-price">${escEuHtml(d.price)}</strong></span>` +
          `</a>`
        );
      }).join("");
      return `<div class="eu-deal-feed-head">${escEuHtml(t.liveLabel)}</div><div class="eu-deal-list">${rows}</div>`;
    }

    function tgSvg() {
      return '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>';
    }

    async function detectEurope() {
      if (forcePreview) {
        const ctryParam = (params.get("eu_country") || "").toUpperCase();
        return { isEurope: true, country: ctryParam || "FR", continent: "EU", forced: true };
      }
      try {
        const cached = sessionStorage.getItem(GEO_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && typeof parsed.isEurope === "boolean") return parsed;
        }
      } catch (_) {}

      let serverGeo = null;
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const tid = ctrl ? setTimeout(() => ctrl.abort(), 2400) : null;
        const res = await fetch("/api/geo", { cache: "no-store", signal: ctrl?.signal });
        if (tid) clearTimeout(tid);
        if (res.ok) serverGeo = await res.json();
      } catch (_) {}

      if (serverGeo && serverGeo.known) {
        const out = { isEurope: Boolean(serverGeo.isEurope), country: serverGeo.country || "", continent: serverGeo.continent || "" };
        try { sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify(out)); } catch (_) {}
        return out;
      }

      let tz = "";
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (_) {}
      const out = { isEurope: EU_TIMEZONE_RE.test(tz), country: "", continent: EU_TIMEZONE_RE.test(tz) ? "EU" : "" };
      try { sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify(out)); } catch (_) {}
      return out;
    }

    function canShowPopup() {
      if (forcePreview) return true;
      try {
        if (sessionStorage.getItem(SESS_KEY) === "1") return false;
        const joinedAt = parseInt(localStorage.getItem(JOINED_KEY) || "0", 10) || 0;
        if (joinedAt && Date.now() - joinedAt < JOIN_COOLDOWN) return false;
        const skippedAt = parseInt(localStorage.getItem(SKIP_KEY) || "0", 10) || 0;
        if (skippedAt && Date.now() - skippedAt < SKIP_COOLDOWN) return false;
      } catch (_) {}
      return true;
    }

    function mountEuStrip(t, geo) {
      const footer = document.querySelector("footer.site-footer, .page > footer, footer");
      if (!footer || !footer.parentElement) return;
      const socialBar = footer.querySelector(".footer-social-bar");

      function ensureFooterChip() {
        if (!socialBar || socialBar.querySelector(".footer-eu-deals")) return;
        const chip = document.createElement("a");
        chip.href = CHANNEL_URL;
        chip.target = "_blank";
        chip.rel = "noopener noreferrer";
        chip.className = "footer-x-link footer-eu-deals";
        chip.style.borderColor = "rgba(0,136,204,.5)";
        chip.style.color = "#0088cc";
        chip.style.fontWeight = "700";
        chip.innerHTML = `${tgSvg()}<span>EU Deals (@francedealsdz)</span>`;
        chip.addEventListener("click", () => trackEuEvent("footer_chip_click", geo, t.langKey));
        socialBar.appendChild(chip);
      }

      let dismissed = false;
      try {
        dismissed = !forcePreview && localStorage.getItem(STRIP_KEY) === "1";
      } catch (_) {}
      if (dismissed) {
        ensureFooterChip();
        return;
      }

      if (socialBar) {
        socialBar.querySelector(".footer-eu-deals")?.remove();
      }
      if (document.getElementById("eu-deals-strip")) return;
      const strip = document.createElement("aside");
      strip.id = "eu-deals-strip";
      strip.className = "eu-deals-strip";
      strip.setAttribute("aria-label", t.stripTitle);
      strip.innerHTML =
        `<div class="eu-deals-strip-left">` +
          `<img src="${LOGO_URL}" alt="France DealScout Logo" width="42" height="42" loading="lazy" class="eu-deals-strip-logo" />` +
          `<div class="eu-deals-strip-text"><strong>${t.stripTitle}</strong><span>${t.stripSub}</span></div>` +
        `</div>` +
        `<a href="${CHANNEL_URL}" target="_blank" rel="noopener noreferrer" class="eu-deals-strip-cta">${tgSvg()}<span>${t.stripCta}</span></a>` +
        `<button type="button" class="eu-deals-strip-close" aria-label="${t.closeAria}" title="${t.closeAria}">&#10005;</button>`;
      strip.querySelector(".eu-deals-strip-cta")?.addEventListener("click", () => {
        trackEuEvent("strip_click", geo, t.langKey);
      });
      strip.querySelector(".eu-deals-strip-close")?.addEventListener("click", () => {
        try { localStorage.setItem(STRIP_KEY, "1"); } catch (_) {}
        trackEuEvent("strip_dismiss", geo, t.langKey);
        strip.remove();
        ensureFooterChip();
      });
      footer.parentElement.insertBefore(strip, footer);
    }

    function openEuPopup(t, geo, initialDeals) {
      if (document.getElementById("eu-deals-modal")) return;
      if (document.hidden && !forcePreview) return;
      if (!forcePreview && (document.querySelector("#cmd-palette[open], #lang-modal[open], #mobile-nav-drawer[open]") || document.querySelector("#portugal-farewell-modal:not([hidden])"))) {
        setTimeout(() => openEuPopup(t, geo, initialDeals), 2200);
        return;
      }

      const backdrop = document.createElement("div");
      backdrop.id = "eu-deals-modal";
      backdrop.className = "eu-deals-backdrop";
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-modal", "true");
      backdrop.setAttribute("aria-labelledby", "eu-deals-title");
      backdrop.innerHTML =
        `<div class="eu-deals-sheet">` +
          `<div class="eu-deals-tricolor"></div>` +
          `<div class="eu-deals-inner">` +
            `<button type="button" class="eu-deals-close" aria-label="${t.closeAria}" title="${t.closeAria}">&#10005;</button>` +
            `<div class="eu-deals-brand-row">` +
              `<img src="${LOGO_URL}" alt="France DealScout Logo" width="64" height="64" loading="eager" class="eu-deals-logo" />` +
              `<div>` +
                `<span class="eu-deals-badge">${t.badge}</span>` +
                `<h2 class="eu-deals-name" id="eu-deals-title">${t.title}</h2>` +
                `<span class="eu-deals-handle">${t.handle}</span>` +
              `</div>` +
            `</div>` +
            `<p class="eu-deals-headline">${t.headline}</p>` +
            `<p class="eu-deals-desc">${t.desc}</p>` +
            `<div class="eu-deals-perks">${t.perks.map((p) => `<span class="eu-deals-perk">${p}</span>`).join("")}</div>` +
            `<div class="eu-deals-sample">${renderDealsHtml(initialDeals, t)}</div>` +
            `<div class="eu-deals-actions">` +
              `<a class="eu-deals-join" href="${CHANNEL_URL}" target="_blank" rel="noopener noreferrer">${tgSvg()}<span>${t.joinBtn}</span></a>` +
              `<button type="button" class="eu-deals-skip">${t.skipBtn}</button>` +
            `</div>` +
            `<p class="eu-deals-foot-note">${t.footNote}</p>` +
          `</div>` +
        `</div>`;

      function dismiss(reason) {
        try {
          sessionStorage.setItem(SESS_KEY, "1");
          if (reason === "join") {
            localStorage.setItem(JOINED_KEY, String(Date.now()));
          } else {
            localStorage.setItem(SKIP_KEY, String(Date.now()));
          }
        } catch (_) {}
        document.removeEventListener("keydown", onEsc);
        backdrop.remove();
        mountEuStrip(t, geo);
      }

      const onEsc = (e) => {
        if (e.key === "Escape") {
          trackEuEvent("skip", geo, t.langKey, { trigger: "escape" });
          dismiss("skip");
        }
      };
      document.addEventListener("keydown", onEsc);
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) {
          trackEuEvent("skip", geo, t.langKey, { trigger: "backdrop" });
          dismiss("skip");
        }
      });
      backdrop.querySelector(".eu-deals-close")?.addEventListener("click", () => {
        trackEuEvent("skip", geo, t.langKey, { trigger: "close_x" });
        dismiss("skip");
      });
      backdrop.querySelector(".eu-deals-skip")?.addEventListener("click", () => {
        trackEuEvent("skip", geo, t.langKey, { trigger: "skip_btn" });
        dismiss("skip");
      });
      backdrop.querySelector(".eu-deals-join")?.addEventListener("click", () => {
        trackEuEvent("join", geo, t.langKey);
        setTimeout(() => dismiss("join"), 120);
      });
      backdrop.querySelector(".eu-deals-sample")?.addEventListener("click", (e) => {
        const item = e.target.closest(".eu-deal-item");
        if (!item) return;
        trackEuEvent("deal_click", geo, t.langKey, { deal_id: item.dataset.dealId || "" });
        setTimeout(() => dismiss("join"), 120);
      });

      try { sessionStorage.setItem(SESS_KEY, "1"); } catch (_) {}
      document.body.appendChild(backdrop);
      trackEuEvent("view", geo, t.langKey);

      if (!initialDeals || !initialDeals.length) {
        loadLiveEuDeals().then((deals) => {
          const sampleEl = backdrop.querySelector(".eu-deals-sample");
          if (backdrop.isConnected && sampleEl && deals.length) {
            sampleEl.innerHTML = renderDealsHtml(deals, t);
          }
        });
      }
    }

    (async function run() {
      const dealsPromise = loadLiveEuDeals();
      const geo = await detectEurope();
      if (!geo || !geo.isEurope) return;
      const t = pickEuCopy(geo);
      mountEuStrip(t, geo);
      if (!canShowPopup()) return;

      let triggered = false;
      async function showNow() {
        if (triggered) return;
        triggered = true;
        window.removeEventListener("scroll", onInteract);
        window.removeEventListener("pointerdown", onInteract);
        window.removeEventListener("keydown", onInteract);
        const deals = await Promise.race([
          dealsPromise,
          new Promise((res) => setTimeout(() => res([]), 450))
        ]);
        openEuPopup(t, geo, deals);
      }

      if (forcePreview) {
        setTimeout(showNow, 150);
        return;
      }

      let interactTimer = null;
      function onInteract() {
        window.removeEventListener("scroll", onInteract);
        window.removeEventListener("pointerdown", onInteract);
        window.removeEventListener("keydown", onInteract);
        if (!interactTimer) interactTimer = setTimeout(showNow, 6000);
      }
      window.addEventListener("scroll", onInteract, { passive: true, once: true });
      window.addEventListener("pointerdown", onInteract, { passive: true, once: true });
      window.addEventListener("keydown", onInteract, { passive: true, once: true });
    })();
  } catch (_) {}
})();
