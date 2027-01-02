/**
 * Broadcast-Grade Birthday Goal Pages Generator for RonaldoStats
 * Unified obsidian + championship-gold kinetic aesthetic (dark & light mode):
 *   - Obsidian broadcast hero stage with ghost watermark & instant picker on EVERY page
 *   - Today's Date + Random Goal Day ("Surprise Me") + Top Day quick actions
 *   - Viral 1-click "Share Result" button (Web Share API + clipboard toast)
 *   - Team-filterable 12-month gold heatmap with month jump bar & live match counter
 *   - Cinema-grade click-to-play YouTube facade with exact season-chapter timestamps
 *   - FAQPage JSON-LD + visible FAQ accordion on /en/birthday; 0-goal pages noindex, follow
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dataPath = path.join(root, "public", "data", "birthday-goals.json");
const distDir = path.join(root, "dist");
const shellPath = path.join(distDir, "about.html");
const outDir = path.join(distDir, "en", "birthday");

if (!fs.existsSync(dataPath) || !fs.existsSync(shellPath)) {
  console.warn("[generate-birthday-pages] Missing birthday-goals.json or dist/about.html; skipping.");
  process.exit(0);
}

const bdayData = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const days = bdayData.calendar || {};
const keys = Object.keys(days).sort();
const scoringKeys = keys.filter((k) => (days[k].goalsCount || 0) > 0);
const totalGoals = bdayData.meta?.totalGoals || 992;
const daysWithGoals = bdayData.meta?.daysWithGoals || scoringKeys.length || 284;
const percentDays = bdayData.meta?.percentDaysScored || ((daysWithGoals / 366) * 100).toFixed(1);

const shellHtml = fs.readFileSync(shellPath, "utf8");
const mainOpenIdx = shellHtml.indexOf('<main class="wrap" id="main">') + '<main class="wrap" id="main">'.length;
const footerIdx = shellHtml.indexOf('<footer class="site-footer">');

const cssMatch = shellHtml.match(/<link[^>]+href="\/assets\/[^"]+\.css"[^>]*>/i);
const jsMatch = shellHtml.match(/<script[^>]+src="\/assets\/[^"]+\.js"[^>]*><\/script>/i);
const builtCss = cssMatch ? cssMatch[0] : "";
const builtJs = jsMatch ? jsMatch[0] : "";

// Mark Birthday Goals as active in the sidebar rail on all birthday pages
const railAndMain = shellHtml
  .slice(shellHtml.indexOf("<body"), mainOpenIdx)
  .replace(/data-page="[^"]*"/i, 'data-page="birthday"')
  .replace(/ aria-current="page" class="on"/g, "")
  .replace(/<a href="\/en\/birthday"/i, '<a aria-current="page" class="on" href="/en/birthday"');
const footerAndTail = shellHtml.slice(footerIdx);

const esc = (s) =>
  String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const ytIdFromUrl = (u) => {
  const m = String(u || "").match(/(?:youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
};

const TEAM_INFO = [
  { match: /real madrid/i, slug: "rm", label: "Real Madrid", crest: "/img/teams/real-madrid.png", href: "/en/real-madrid" },
  { match: /manchester/i, slug: "mu", label: "Man United", crest: "/img/teams/man-utd.png", href: "/en/manchester-united" },
  { match: /juventus/i, slug: "juv", label: "Juventus", crest: "/img/teams/juventus.png", href: "/en/goalsbyseason" },
  { match: /nassr/i, slug: "an", label: "Al Nassr", crest: "/img/teams/al-nassr.png", href: "/en/al-nassr" },
  { match: /sporting/i, slug: "scp", label: "Sporting CP", crest: "/img/teams/sporting.png", href: "/en/timeline" },
  { match: /portugal/i, slug: "pt", label: "Portugal", crest: "/img/teams/portugal.png", href: "/en/portugal" },
];
const teamInfo = (t) => TEAM_INFO.find((x) => x.match.test(String(t || ""))) || TEAM_INFO[5];

const compLink = (c) => {
  const s = String(c || "").toLowerCase();
  if (s.includes("champions league") && !s.includes("afc")) return "/en/champions-league";
  if (s.includes("world cup") || s.includes("euro") || s.includes("nations league") || s.includes("confederations")) return "/en/portugal";
  if (s.includes("saudi") || s.includes("king") || s.includes("afc")) return "/en/al-nassr";
  if (s.includes("premier") || s.includes("fa cup") || s.includes("league cup")) return "/en/manchester-united";
  if (s.includes("la liga") || s.includes("copa del rey") || s.includes("supercopa")) return "/en/real-madrid";
  if (s.includes("final") || s.includes("super")) return "/en/trophies";
  return "";
};

const ICON = {
  play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  clock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  arrowRight: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  arrowLeft: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  external: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5h5v5M10 14L19 5M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>',
  close: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  calendar: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
  award: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8.5 14.5L7 21l5-3 5 3-1.5-6.5"/></svg>',
  share: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
  shuffle: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
};

// Broadcast Obsidian + Championship Gold styles (clean in both dark & light mode)
const BDAY_CSS = `<style>
.bd-crumbs{display:flex;align-items:center;gap:6px;font-size:.8rem;color:var(--muted);margin:0 0 14px;flex-wrap:wrap}
.bd-crumbs a{color:var(--ink-soft);text-decoration:none;font-weight:600;text-underline-offset:3px}
.bd-crumbs a:hover{color:var(--gold,#f2ce6b);text-decoration:underline}

/* Broadcast Kinetic Hero Stage (replicates #rs-kinetic-stage aesthetic) */
.bd-hero-stage{position:relative;overflow:hidden;border-radius:16px;background:#09090b;color:#f5f5f4;border:1px solid rgba(255,255,255,.11);padding:26px 28px 24px;margin:0 0 22px}
.bd-hero-stage::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(560px circle at 84% 18%,rgba(242,206,107,.22),transparent 62%),radial-gradient(420px circle at 6% 96%,rgba(242,206,107,.09),transparent 70%)}
.bd-hero-wm{position:absolute;right:18px;top:-14px;font-family:var(--font-display,var(--font-head));font-size:clamp(5.2rem,14vw,10.5rem);font-weight:800;line-height:.88;letter-spacing:-.04em;color:rgba(255,255,255,.045);pointer-events:none;user-select:none;text-transform:uppercase}
.bd-hero-top{position:relative;z-index:1;display:grid;grid-template-columns:1fr auto;gap:24px;align-items:end;padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,.1)}
.bd-hero-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:999px;background:rgba(242,206,107,.12);border:1px solid rgba(242,206,107,.32);color:#f2ce6b;font-family:var(--font-head);font-size:.72rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;margin-bottom:10px}
.bd-title{margin:0;font-family:var(--font-display,var(--font-head)) !important;font-size:clamp(2rem,4vw,3.15rem) !important;font-weight:800;line-height:.98 !important;letter-spacing:.005em;color:#fff !important;text-transform:uppercase;text-wrap:balance}
.bd-lead{margin:10px 0 0;max-width:64ch;font-size:.98rem;line-height:1.55;color:rgba(244,244,242,.74)}
.bd-lead strong{color:#fff}
.bd-big-count{text-align:right;font-variant-numeric:tabular-nums;padding-left:22px;border-left:1px solid rgba(255,255,255,.12)}
.bd-big-num{display:block;font-family:var(--font-display,var(--font-head));font-size:clamp(3.2rem,6vw,4.8rem);font-weight:800;line-height:.88;letter-spacing:-.02em;color:#f2ce6b}
.bd-big-lbl{display:block;font-family:var(--font-head);font-size:.74rem;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:rgba(244,244,242,.62);margin-top:6px;white-space:nowrap}

.bd-hero-picker{position:relative;z-index:1;display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding-top:18px}
.bd-hero-picker .bd-select{padding:10px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:#121217;color:#fff;font-family:var(--font-head);font-size:.88rem;font-weight:700;min-width:132px;cursor:pointer}
.bd-hero-picker .bd-select:focus-visible{outline:2px solid #f2ce6b;outline-offset:2px}
.bd-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:10px 20px;border-radius:999px;border:0;background:#f2ce6b;color:#09090b;font-family:var(--font-head);font-size:.86rem;font-weight:800;cursor:pointer;text-decoration:none;transition:filter .15s ease,transform .12s ease}
.bd-btn:hover{filter:brightness(1.08);transform:translateY(-1px)}
.bd-btn:active{transform:scale(.97)}
.bd-btn-ghost{display:inline-flex;align-items:center;gap:6px;padding:9px 15px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;font-family:var(--font-head);font-size:.82rem;font-weight:700;text-decoration:none;cursor:pointer;transition:border-color .15s ease,background .15s ease,color .15s ease}
.bd-btn-ghost:hover{border-color:#f2ce6b;color:#f2ce6b;background:rgba(242,206,107,.1)}
.bd-btn-sec{display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink-soft);font-family:var(--font-head);font-size:.82rem;font-weight:700;text-decoration:none;cursor:pointer;transition:border-color .15s ease,color .15s ease,background .15s ease}
.bd-btn-sec:hover{border-color:var(--gold,#b8860b);color:var(--ink);background:var(--surface-solid)}
.bd-btn-sec.is-active{background:#f2ce6b;border-color:#f2ce6b;color:#09090b}
.bd-share-toast{font-size:.78rem;font-weight:700;color:#f2ce6b;margin-left:4px}

.bd-ledger{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:0 0 26px;border:1px solid var(--line);border-radius:16px;background:var(--card);overflow:hidden}
.bd-ledger > div{padding:16px 18px;border-right:1px solid var(--line-soft)}
.bd-ledger > div:last-child{border-right:0}
.bd-ledger dt{font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);margin:0}
.bd-ledger dd{margin:4px 0 0;font-family:var(--font-display,var(--font-head));font-size:1.85rem;font-weight:800;color:var(--ink);font-variant-numeric:tabular-nums;line-height:1}
.bd-ledger > div:first-child dd{color:var(--gold,#b8860b)}
[data-theme="dark"] .bd-ledger > div:first-child dd{color:#f2ce6b}
.bd-ledger small{display:block;margin-top:4px;font-size:.76rem;color:var(--faint)}

.bd-controls{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px 20px;margin-bottom:26px;display:flex;flex-direction:column;gap:14px}
.bd-filter-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.bd-filter-lbl{font-size:.74rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-right:2px}
.bd-filter-status{font-size:.78rem;font-weight:700;color:var(--gold,#b8860b);margin-left:auto}
[data-theme="dark"] .bd-filter-status{color:#f2ce6b}
.bd-chip-img{width:15px;height:15px;object-fit:contain;border-radius:2px}
.bd-month-jump{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding-top:10px;border-top:1px solid var(--line-soft)}
.bd-month-jump a{padding:5px 10px;border-radius:999px;border:1px solid var(--line);font-family:var(--font-head);font-size:.76rem;font-weight:700;color:var(--ink-soft);text-decoration:none;transition:border-color .14s ease,color .14s ease}
.bd-month-jump a:hover{border-color:#f2ce6b;color:var(--gold,#b8860b)}
[data-theme="dark"] .bd-month-jump a:hover{color:#f2ce6b}

.bd-sec-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:30px 0 14px;padding-bottom:8px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.bd-sec-head h2{margin:0;font-family:var(--font-display,var(--font-head)) !important;font-size:clamp(1.35rem,2.3vw,1.75rem) !important;font-weight:800;letter-spacing:.01em;text-transform:uppercase;color:var(--ink)}
.bd-sec-head span{font-size:.82rem;color:var(--muted);font-weight:600}

.bd-match{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden;margin-bottom:20px;scroll-margin-top:24px;transition:border-color .18s ease}
.bd-match:hover{border-color:rgba(242,206,107,.45)}
.bd-match-head{display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;padding:18px 20px}
.bd-crest-link{display:flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:12px;background:var(--surface-solid);border:1px solid var(--line);padding:6px;transition:border-color .15s ease,transform .15s ease}
.bd-crest-link:hover{border-color:#f2ce6b;transform:scale(1.05)}
.bd-crest-link img{width:100%;height:100%;object-fit:contain}
.bd-match-title{margin:0;font-family:var(--font-display,var(--font-head));font-size:1.38rem;font-weight:800;line-height:1.15;text-transform:uppercase;letter-spacing:.01em;color:var(--ink)}
.bd-match-title a{color:inherit;text-decoration:none}
.bd-match-title a:hover{color:#f2ce6b}
.bd-score{display:inline-block;margin-left:8px;padding:2px 10px;border-radius:999px;background:var(--surface-solid);border:1px solid var(--line);font-family:var(--font-head);font-size:.8rem;font-weight:800;font-variant-numeric:tabular-nums;color:var(--ink);vertical-align:middle}
.bd-match-meta{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:5px;font-size:.84rem;color:var(--muted)}
.bd-match-meta a{color:var(--ink-soft);font-weight:600;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}
.bd-match-meta a:hover{color:#f2ce6b;text-decoration-color:#f2ce6b}
.bd-goal-pill{display:inline-flex;align-items:center;gap:5px;padding:6px 13px;border-radius:999px;background:rgba(242,206,107,.16);color:#8a6300;border:1px solid rgba(242,206,107,.35);font-family:var(--font-head);font-size:.8rem;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums;text-decoration:none}
.bd-goal-pill.is-hat{background:#f2ce6b;color:#09090b;border-color:#f2ce6b}

.bd-meta-strip{display:flex;flex-wrap:wrap;gap:6px;padding:10px 20px;border-top:1px solid var(--line-soft);border-bottom:1px solid var(--line-soft);background:var(--surface-solid);font-size:.78rem;font-weight:700;color:var(--ink-soft)}
.bd-meta-chip{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;background:var(--card);border:1px solid var(--line)}
.bd-meta-chip.is-min{color:#8a6300;border-color:rgba(242,206,107,.45)}
[data-theme="dark"] .bd-meta-chip.is-min{color:#f2ce6b}

.bd-player{padding:16px 20px 18px}
.bd-facade{position:relative;display:block;width:100%;aspect-ratio:16/9;padding:0;border:0;border-radius:12px;overflow:hidden;background:#09090b;cursor:pointer;text-align:left}
.bd-facade img{width:100%;height:100%;object-fit:cover;display:block;opacity:.88;transition:transform .32s cubic-bezier(.16,1,.3,1),opacity .2s ease}
.bd-facade:hover img{transform:scale(1.03);opacity:1}
.bd-facade:focus-visible{outline:2px solid #f2ce6b;outline-offset:3px}
.bd-scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(9,9,11,.36) 0%,rgba(9,9,11,.08) 44%,rgba(9,9,11,.9) 100%);display:flex;flex-direction:column;justify-content:space-between;padding:14px 16px}
.bd-facade-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.bd-badge{display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:999px;background:rgba(9,9,11,.82);border:1px solid rgba(255,255,255,.16);color:#fff;font-size:.74rem;font-weight:700;font-variant-numeric:tabular-nums}
.bd-badge.is-ts{background:#f2ce6b;border-color:#f2ce6b;color:#09090b;font-weight:800}
.bd-play-ring{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:66px;height:66px;border-radius:50%;background:#f2ce6b;color:#09090b;display:flex;align-items:center;justify-content:center;box-shadow:0 12px 32px rgba(0,0,0,.45);transition:transform .2s cubic-bezier(.16,1,.3,1),filter .15s ease}
.bd-play-ring svg{margin-left:3px}
.bd-facade:hover .bd-play-ring{transform:translate(-50%,-50%) scale(1.1);filter:brightness(1.06)}
.bd-facade-bot{display:flex;flex-direction:column;gap:2px}
.bd-facade-title{color:#fff;font-family:var(--font-head);font-size:.98rem;font-weight:800;line-height:1.25;max-width:70ch}
.bd-facade-sub{color:rgba(255,255,255,.78);font-size:.78rem;font-weight:600}

.bd-frame{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:12px;overflow:hidden}
.bd-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.bd-player-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px}
.bd-player-note{margin:0;font-size:.82rem;color:var(--muted)}
.bd-player-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}

.bd-empty{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:30px 24px;text-align:center;margin-bottom:24px}
.bd-empty h2{margin:0 0 10px;font-family:var(--font-display,var(--font-head));font-size:1.8rem;text-transform:uppercase;color:var(--ink)}
.bd-empty p{max-width:60ch;margin:0 auto 20px;color:var(--ink-soft);line-height:1.58}
.bd-nearest-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:640px;margin:0 auto 18px;text-align:left}
.bd-nearest-card{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-radius:12px;border:1px solid var(--line);background:var(--surface-solid);text-decoration:none;color:var(--ink);transition:border-color .16s ease,transform .14s ease}
.bd-nearest-card:hover{border-color:#f2ce6b;transform:translateY(-2px)}
.bd-nearest-tag{display:block;font-size:.7rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.bd-nearest-date{display:block;font-family:var(--font-display,var(--font-head));font-size:1.3rem;font-weight:800;text-transform:uppercase}
.bd-nearest-g{font-family:var(--font-display,var(--font-head));font-size:1.5rem;font-weight:800;color:var(--gold,#b8860b)}
[data-theme="dark"] .bd-nearest-g{color:#f2ce6b}

.bd-nav-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:28px 0 8px}
.bd-nav-cell{display:flex;flex-direction:column;justify-content:center;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--card);text-decoration:none;color:var(--ink);transition:border-color .15s ease,transform .12s ease}
.bd-nav-cell:hover{border-color:#f2ce6b;transform:translateY(-2px)}
.bd-nav-cell.is-hub{align-items:center;justify-content:center;background:var(--surface-solid);font-family:var(--font-head);font-weight:800;font-size:.86rem;gap:4px}
.bd-nav-cell.is-right{text-align:right;align-items:flex-end}
.bd-nav-dir{display:inline-flex;align-items:center;gap:4px;font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.bd-nav-lbl{font-family:var(--font-head);font-weight:800;font-size:.9rem;margin-top:3px}

.bd-months{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:26px}
.bd-month{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;scroll-margin-top:24px}
.bd-month-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid var(--line-soft)}
.bd-month-head h3{margin:0;font-family:var(--font-display,var(--font-head));font-size:1.25rem;text-transform:uppercase;letter-spacing:.02em;color:var(--ink)}
.bd-month-head span{font-size:.76rem;font-weight:700;color:var(--muted);font-variant-numeric:tabular-nums}
.bd-cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.bd-cell{aspect-ratio:1/1;border-radius:7px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-decoration:none;font-variant-numeric:tabular-nums;transition:transform .14s ease,outline-color .14s ease,opacity .16s ease}
.bd-cell:hover{transform:scale(1.1);outline:2px solid #f2ce6b;z-index:2}
.bd-cell.is-dim{opacity:.14}
.bd-cell-d{font-size:.74rem;font-weight:800;line-height:1}
.bd-cell-g{font-size:.58rem;font-weight:700;margin-top:1px;opacity:.9}

/* Unified Gold-Tiered Heatmap Scale (Light & Dark) */
.bd-t0{background:#ecece7;color:#8e918a}
.bd-t1{background:#f7eecb;color:#6e4f00}
.bd-t2{background:#edd37e;color:#422f00}
.bd-t3{background:#c9961a;color:#ffffff}
.bd-t4{background:#09090b;color:#f2ce6b}

[data-theme="dark"] .bd-t0{background:#121217;color:#555562}
[data-theme="dark"] .bd-t1{background:#251f10;color:#d6b868}
[data-theme="dark"] .bd-t2{background:#4f3e16;color:#fae5a2}
[data-theme="dark"] .bd-t3{background:#9e7b22;color:#ffffff}
[data-theme="dark"] .bd-t4{background:#f2ce6b;color:#09090b}
[data-theme="dark"] .bd-goal-pill{background:rgba(242,206,107,.14);color:#f2ce6b;border-color:rgba(242,206,107,.32)}
[data-theme="dark"] .bd-goal-pill.is-hat{background:#f2ce6b;color:#09090b}

.bd-legend{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:.78rem;color:var(--muted)}
.bd-sw{width:12px;height:12px;border-radius:3px;display:inline-block;vertical-align:middle;margin-right:4px}

.bd-top-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:28px}
.bd-top-card{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:15px 16px;background:var(--card);border:1px solid var(--line);border-radius:14px;text-decoration:none;color:var(--ink);transition:border-color .16s ease,transform .14s ease}
.bd-top-card:hover{border-color:#f2ce6b;transform:translateY(-2px)}
.bd-top-date{font-family:var(--font-display,var(--font-head));font-weight:800;font-size:1.18rem;text-transform:uppercase;letter-spacing:.01em}
.bd-top-sub{font-size:.76rem;color:var(--muted)}
.bd-top-num{font-family:var(--font-display,var(--font-head));font-size:1.6rem;font-weight:800;color:#8a6300;font-variant-numeric:tabular-nums}
[data-theme="dark"] .bd-top-num{color:#f2ce6b}

.bd-related{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}

@media (max-width:960px){
  .bd-months{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bd-nav-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bd-nav-cell.is-hub{grid-column:1 / -1;order:5}
  .bd-top-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bd-ledger{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bd-ledger > div:nth-child(2){border-right:0}
  .bd-ledger > div:nth-child(-n+2){border-bottom:1px solid var(--line-soft)}
}
@media (max-width:640px){
  .bd-hero-stage{padding:20px 18px 18px}
  .bd-hero-top{grid-template-columns:1fr;gap:14px}
  .bd-big-count{text-align:left;padding-left:0;border-left:0;border-top:1px solid rgba(255,255,255,.12);padding-top:12px;display:flex;align-items:baseline;gap:10px}
  .bd-months{grid-template-columns:1fr}
  .bd-nearest-grid{grid-template-columns:1fr}
  .bd-match-head{grid-template-columns:auto 1fr;padding:14px 16px}
  .bd-goal-pill{grid-column:1 / -1;justify-self:start}
  .bd-meta-strip,.bd-player{padding-left:16px;padding-right:16px}
  .bd-top-grid{grid-template-columns:1fr}
  .bd-play-ring{width:54px;height:54px}
}
@media (prefers-reduced-motion:reduce){
  .bd-facade img,.bd-play-ring,.bd-cell,.bd-btn,.bd-nav-cell,.bd-top-card,.bd-match{transition:none}
}
</style>`;

const SCORING_KEYS_JSON = JSON.stringify(scoringKeys);

const BDAY_PLAYER_JS = `<script>
window.__RS_SCORING_KEYS = ${SCORING_KEYS_JSON};
window.__rsGoBirthday = function() {
  var m = document.getElementById('cr7-bday-m');
  var d = document.getElementById('cr7-bday-d');
  if (!m || !d) return;
  location.href = '/en/birthday/' + m.value + '-' + d.value;
};
window.__rsTodayBirthday = function() {
  var now = new Date();
  var mm = String(now.getMonth() + 1).padStart(2, '0');
  var dd = String(now.getDate()).padStart(2, '0');
  location.href = '/en/birthday/' + mm + '-' + dd;
};
window.__rsRandomBirthday = function() {
  var list = window.__RS_SCORING_KEYS || ['05-02'];
  var pick = list[Math.floor(Math.random() * list.length)];
  location.href = '/en/birthday/' + pick;
};
window.__rsShareBirthday = function(btn) {
  var text = btn.getAttribute('data-share-text') || document.title;
  var url = btn.getAttribute('data-share-url') || location.href;
  var toast = document.getElementById('bd-share-toast');
  var done = function(msg) {
    if (!toast) return;
    toast.textContent = msg;
    setTimeout(function() { toast.textContent = ''; }, 2600);
  };
  if (navigator.share) {
    navigator.share({ title: document.title, text: text, url: url }).catch(function(){});
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text + ' ' + url).then(function(){ done('Copied to clipboard!'); }).catch(function(){ done('Copy link from address bar'); });
  } else {
    done('Copy link from address bar');
  }
};
window.__rsPlayGoal = function(btn) {
  var wrap = btn.closest('.bd-player');
  if (!wrap) return;
  var stage = wrap.querySelector('.bd-stage');
  var ytId = btn.getAttribute('data-yt');
  var start = parseInt(btn.getAttribute('data-start') || '0', 10) || 0;
  var title = btn.getAttribute('data-title') || 'Ronaldo goal video';
  if (!stage || !ytId) return;
  stage.dataset.thumbHtml = stage.dataset.thumbHtml || btn.outerHTML;
  var src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ytId) + '?rel=0&modestbranding=1&autoplay=1' + (start > 0 ? '&start=' + start : '');
  stage.innerHTML = '<div class="bd-frame"><iframe src="' + src + '" title="' + title.replace(/"/g, '&quot;') + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
  var closeBtn = wrap.querySelector('.bd-close-btn');
  if (closeBtn) closeBtn.hidden = false;
};
window.__rsCloseGoal = function(closeBtn) {
  var wrap = closeBtn.closest('.bd-player');
  if (!wrap) return;
  var stage = wrap.querySelector('.bd-stage');
  if (stage && stage.dataset.thumbHtml) stage.innerHTML = stage.dataset.thumbHtml;
  closeBtn.hidden = true;
};
window.__rsFilterTeam = function(btn, slug, label) {
  document.querySelectorAll('[data-team-filter]').forEach(function(b) { b.classList.toggle('is-active', b === btn); });
  var shown = 0;
  document.querySelectorAll('.bd-cell').forEach(function(c) {
    if (slug === 'all') { c.classList.remove('is-dim'); return; }
    var teams = (c.getAttribute('data-teams') || '').split(' ');
    var hit = teams.indexOf(slug) !== -1;
    c.classList.toggle('is-dim', !hit);
    if (hit) shown++;
  });
  var st = document.getElementById('bd-filter-status');
  if (st) st.textContent = slug === 'all' ? '${daysWithGoals} scoring days highlighted' : shown + ' ' + (label || '') + ' goal days highlighted';
};
</script>`;

function buildPage({ title, desc, url, mainHtml, jsonLd, noindex = false }) {
  const robotsContent = noindex
    ? "noindex, follow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-FERBLJWWWZ"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-FERBLJWWWZ');</script>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}"/>
<link rel="canonical" href="${url}"/>
<link rel="alternate" hreflang="en" href="${url}"/>
<link rel="alternate" hreflang="x-default" href="${url}"/>
<script src="/js/ad-guard.js"></script>
<meta name="robots" content="${robotsContent}"/>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f2f3f0"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#09090b"/>
<meta name="color-scheme" content="light dark"/>
<meta property="og:type" content="article"/>
<meta property="og:site_name" content="RonaldoStats"/>
<meta property="og:title" content="${esc(title)}"/>
<meta property="og:description" content="${esc(desc)}"/>
<meta property="og:url" content="${url}"/>
<meta property="og:image" content="https://www.ronaldostats.site/img/og-ronaldo.jpg?v=${totalGoals}-2"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${esc(title)}"/>
<meta name="twitter:description" content="${esc(desc)}"/>
<meta name="twitter:image" content="https://www.ronaldostats.site/img/og-ronaldo.jpg?v=${totalGoals}-2"/>
<link rel="icon" href="/favicon.ico" sizes="48x48"/>
<link rel="icon" href="/favicon.svg" type="image/svg+xml"/>
<link rel="preload" href="/fonts/barlow-condensed-800.woff2" as="font" type="font/woff2" crossorigin/>
<meta name="google-adsense-account" content="ca-pub-8397501846754760"/>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8397501846754760" crossorigin="anonymous"></script>
${builtJs}
${builtCss}
${BDAY_CSS}
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<script>(function(){try{const s=localStorage.getItem('theme');const d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(s==='dark'||(!s&&d))document.documentElement.setAttribute('data-theme','dark');}catch(e){}})();</script>
</head>
${railAndMain}
${mainHtml}
${BDAY_PLAYER_JS}
${footerAndTail}`;
}

fs.mkdirSync(outDir, { recursive: true });
const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const monthShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const tierOf = (g) => (g === 0 ? 0 : g <= 2 ? 1 : g <= 4 ? 2 : g <= 6 ? 3 : 4);

const findGoalDay = (startIdx, step) => {
  for (let n = 1; n < keys.length; n++) {
    const idx = (startIdx + n * step + keys.length) % keys.length;
    if ((days[keys[idx]].goalsCount || 0) > 0) return { key: keys[idx], day: days[keys[idx]], dist: n };
  }
  return { key: keys[startIdx], day: days[keys[startIdx]], dist: 0 };
};

const renderPickerBar = (selectedMonth = "01", selectedDay = "01", extraBtn = "") => `
      <div class="bd-hero-picker">
        <select id="cr7-bday-m" class="bd-select" aria-label="Select birth month">
          ${months.map((m, i) => {
            const val = String(i + 1).padStart(2, "0");
            return `<option value="${val}"${val === selectedMonth ? " selected" : ""}>${m}</option>`;
          }).join("")}
        </select>
        <select id="cr7-bday-d" class="bd-select" aria-label="Select birth day">
          ${Array.from({ length: 31 }, (_, i) => {
            const val = String(i + 1).padStart(2, "0");
            return `<option value="${val}"${val === selectedDay ? " selected" : ""}>${i + 1}</option>`;
          }).join("")}
        </select>
        <button type="button" class="bd-btn" onclick="window.__rsGoBirthday()">Check Birthday ${ICON.arrowRight}</button>
        <button type="button" class="bd-btn-ghost" onclick="window.__rsTodayBirthday()">${ICON.calendar} Today</button>
        <button type="button" class="bd-btn-ghost" onclick="window.__rsRandomBirthday()">${ICON.shuffle} Surprise Me</button>
        ${extraBtn}
      </div>`;

const RELATED_STRIP = `<section class="bd-sec-head"><h2>Explore More Ronaldo Archives</h2><span>Cross-linked career data</span></section>
<div class="bd-related">
  <a class="bd-btn-sec" href="/en/hat-tricks">67 Hat-Tricks</a>
  <a class="bd-btn-sec" href="/en/road-to-1000">Road to 1,000 Goals</a>
  <a class="bd-btn-sec" href="/en/real-madrid">Real Madrid (450G)</a>
  <a class="bd-btn-sec" href="/en/manchester-united">Man United (145G)</a>
  <a class="bd-btn-sec" href="/en/al-nassr">Al Nassr (145G)</a>
  <a class="bd-btn-sec" href="/en/portugal">Portugal (146G)</a>
  <a class="bd-btn-sec" href="/en/champions-league">Champions League (140G)</a>
  <a class="bd-btn-sec" href="/en/trophies">36 Trophies</a>
  <a class="bd-btn-sec" href="/en/ronaldo-vs-messi">Ronaldo vs Messi</a>
</div>`;

const topDays = [...keys]
  .map((k) => ({ key: k, ...days[k] }))
  .sort((a, b) => (b.goalsCount || 0) - (a.goalsCount || 0) || a.key.localeCompare(b.key))
  .slice(0, 8);

// 1. Generate all 366 day pages
for (let i = 0; i < keys.length; i++) {
  const key = keys[i];
  const day = days[key];
  const [mmStr, ddStr] = key.split("-");
  const wmLabel = `${monthShort[Math.max(0, parseInt(mmStr, 10) - 1)] || "CR7"} ${ddStr}`;
  const prevKey = keys[(i - 1 + keys.length) % keys.length];
  const nextKey = keys[(i + 1) % keys.length];
  const prevDay = days[prevKey];
  const nextDay = days[nextKey];
  const prevGoal = findGoalDay(i, -1);
  const nextGoal = findGoalDay(i, 1);
  const { formatted, goalsCount, matches = [] } = day;
  const isCr7Bday = key === "02-05";

  const title = goalsCount > 0
    ? `Did Ronaldo Score on ${formatted}? ${goalsCount} Goal${goalsCount > 1 ? "s" : ""} & Video`
    : `Did Ronaldo Score on ${formatted}? Career Calendar Check`;

  const desc = goalsCount > 0
    ? `Cristiano Ronaldo scored ${goalsCount} official goal${goalsCount > 1 ? "s" : ""} on ${formatted} across ${matches.length} match${matches.length > 1 ? "es" : ""}. Watch clips, check minutes, teams, and scores.`
    : `Check whether Cristiano Ronaldo scored on ${formatted}. Across ${totalGoals} career goals, he has scored on ${daysWithGoals} of 366 calendar days (${percentDays}%).`;

  const url = `https://www.ronaldostats.site/en/birthday/${key}`;
  const sortedMatches = [...matches].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const teamsSet = new Set(sortedMatches.map((m) => m.team));
  const spanLabel = sortedMatches.length
    ? (sortedMatches[sortedMatches.length - 1].year === sortedMatches[0].year
      ? String(sortedMatches[0].year)
      : `${sortedMatches[sortedMatches.length - 1].year}–${sortedMatches[0].year}`)
    : "2002–2026";
  const bestMatch = sortedMatches.reduce((best, cur) => ((cur.goalsCount || 0) > (best?.goalsCount || 0) ? cur : best), null);

  const shareText = goalsCount > 0
    ? `Cristiano Ronaldo scored ${goalsCount} official goal${goalsCount > 1 ? "s" : ""} on my birthday (${formatted})${bestMatch ? ` — including ${bestMatch.goalsCount} vs ${bestMatch.opponent}` : ""}! Watch them all:`
    : `Cristiano Ronaldo hasn't scored on ${formatted} yet (${daysWithGoals}/366 calendar days covered). Check your birthday:`;

  const shareBtnHtml = `<button type="button" class="bd-btn-ghost" data-share-text="${esc(shareText)}" data-share-url="${url}" onclick="window.__rsShareBirthday(this)">${ICON.share} Share Result</button><span id="bd-share-toast" class="bd-share-toast" aria-live="polite"></span>`;

  const matchesHtml = goalsCount > 0
    ? sortedMatches
        .map((m) => {
          const info = teamInfo(m.team);
          const cUrl = compLink(m.competition);
          const mins = (m.minutes || []).filter(Boolean);
          const types = [...new Set((m.types || []).filter(Boolean))];
          const vids = (m.videos || []).filter((v) => v && v.videoUrl);
          const vid = vids.find((v) => ytIdFromUrl(v.videoUrl)) || vids[0];
          const ytId = vid ? (vid.youtubeId || ytIdFromUrl(vid.videoUrl)) : null;

          const isHat = (m.goalsCount || 0) >= 3;
          const badgeHtml = isHat
            ? `<a class="bd-goal-pill is-hat" href="/en/hat-tricks">${ICON.award} ${m.goalsCount} Goals · Hat-Trick</a>`
            : `<span class="bd-goal-pill">${m.goalsCount} Goal${m.goalsCount > 1 ? "s" : ""}</span>`;

          const metaChips = [
            mins.length ? `<span class="bd-meta-chip is-min">${ICON.clock} ${esc(mins.map((x) => x.replace(/'/g, "") + "'").join(", "))}</span>` : "",
            ...types.slice(0, 3).map((t) => `<span class="bd-meta-chip">${esc(t)}</span>`),
            m.year ? `<span class="bd-meta-chip">${esc(m.year)}</span>` : "",
          ].filter(Boolean).join("");

          let playerBlock = "";
          if (ytId) {
            const startSec = Number(vid.startSeconds) > 0 ? Math.floor(Number(vid.startSeconds)) : 0;
            const ytDirect = startSec > 0
              ? `https://www.youtube.com/watch?v=${ytId}&t=${startSec}s`
              : `https://www.youtube.com/watch?v=${ytId}`;
            const thumbUrl = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
            const isComp = vid.kind === "compilation";
            const tsText = vid.startLabel
              ? `Starts ~${esc(vid.startLabel)}`
              : isComp ? "Full Compilation" : "Match Highlights";
            const videoTitle = vid.videoTitle || `${m.team} vs ${m.opponent} (${m.date})`;
            const pub = vid.publisher || "YouTube";
            const noteStr = vid.startLabel
              ? `Starts near <strong>${esc(vid.startLabel)}</strong> inside ${esc(pub)}'s season-ordered compilation`
              : `Verified embed · ${esc(pub)}`;
            const officialLink = vid.officialUrl
              ? `<a class="bd-btn-sec" href="${esc(vid.officialUrl)}" target="_blank" rel="noopener noreferrer">Official ${ICON.external}</a>`
              : "";

            playerBlock = `<div class="bd-player">
        <div class="bd-stage">
          <button type="button" class="bd-facade" data-yt="${esc(ytId)}" data-start="${startSec}" data-title="${esc(videoTitle)}" onclick="window.__rsPlayGoal(this)" aria-label="Play Ronaldo vs ${esc(m.opponent)} goal video">
            <img src="${thumbUrl}" alt="${esc(videoTitle)}" loading="lazy" decoding="async"/>
            <span class="bd-scrim">
              <span class="bd-facade-top">
                <span class="bd-badge ${vid.startLabel ? "is-ts" : ""}">${ICON.clock} ${tsText}</span>
                <span class="bd-badge">${esc(pub)}</span>
              </span>
              <span class="bd-play-ring" aria-hidden="true">${ICON.play}</span>
              <span class="bd-facade-bot">
                <span class="bd-facade-title">${esc(videoTitle)}</span>
                <span class="bd-facade-sub">Click to play inline · ${esc(m.date)}</span>
              </span>
            </span>
          </button>
        </div>
        <div class="bd-player-foot">
          <p class="bd-player-note">${noteStr}</p>
          <div class="bd-player-acts">
            <button type="button" class="bd-btn-sec bd-close-btn" hidden onclick="window.__rsCloseGoal(this)">${ICON.close} Close</button>
            <a class="bd-btn-sec" href="${esc(ytDirect)}" target="_blank" rel="noopener noreferrer">${vid.startLabel ? `YouTube ~${esc(vid.startLabel)}` : "YouTube"} ${ICON.external}</a>
            ${officialLink}
          </div>
        </div>
      </div>`;
          } else if (vid) {
            playerBlock = `<div class="bd-player"><a class="bd-btn" href="${esc(vid.videoUrl)}" target="_blank" rel="noopener noreferrer">Watch Goal Clip ${ICON.external}</a></div>`;
          }

          return `<article class="bd-match" id="m-${esc(m.date)}">
      <header class="bd-match-head">
        <a class="bd-crest-link" href="${info.href}" title="View all ${esc(info.label)} stats">
          <img src="${info.crest}" alt="${esc(info.label)} crest" width="32" height="32" loading="lazy"/>
        </a>
        <div>
          <h3 class="bd-match-title"><a href="${info.href}">${esc(m.team)}</a> vs ${esc(m.opponent)} <span class="bd-score">${esc(m.score)}</span></h3>
          <div class="bd-match-meta">
            <strong>${esc(m.date)}</strong>
            ${cUrl ? `<a href="${cUrl}">${esc(m.competition)}</a>` : `<span>${esc(m.competition)}</span>`}
            ${m.venue ? `<span>${esc(m.venue)}</span>` : ""}
          </div>
        </div>
        ${badgeHtml}
      </header>
      ${metaChips ? `<div class="bd-meta-strip">${metaChips}</div>` : ""}
      ${playerBlock}
    </article>`;
        })
        .join("\n")
    : `<section class="bd-empty">
        <h2>No Official Senior Goals on ${esc(formatted)} Yet</h2>
        <p>${isCr7Bday ? "Even on his own birthday, Ronaldo hasn't scored an official senior goal yet. " : ""}Across ${totalGoals} career goals, he has scored on <strong>${daysWithGoals} of 366 calendar days (${percentDays}%)</strong> — ${esc(formatted)} is one of the ${366 - daysWithGoals} remaining blank dates. Here are the closest scoring days:</p>
        <div class="bd-nearest-grid">
          <a class="bd-nearest-card" href="/en/birthday/${prevGoal.key}">
            <div>
              <span class="bd-nearest-tag">${prevGoal.dist} day${prevGoal.dist === 1 ? "" : "s"} before</span>
              <span class="bd-nearest-date">${esc(prevGoal.day.formatted)}</span>
            </div>
            <span class="bd-nearest-g">${prevGoal.day.goalsCount}G</span>
          </a>
          <a class="bd-nearest-card" href="/en/birthday/${nextGoal.key}">
            <div>
              <span class="bd-nearest-tag">${nextGoal.dist} day${nextGoal.dist === 1 ? "" : "s"} after</span>
              <span class="bd-nearest-date">${esc(nextGoal.day.formatted)}</span>
            </div>
            <span class="bd-nearest-g">${nextGoal.day.goalsCount}G</span>
          </a>
        </div>
        <a class="bd-btn-sec" href="/en/birthday">Browse Full 366-Day Heatmap</a>
      </section>`;

  const ledger = goalsCount > 0 ? `<dl class="bd-ledger">
      <div><dt>Goals on ${esc(formatted)}</dt><dd>${goalsCount}</dd><small>Official senior tally</small></div>
      <div><dt>Scoring Matches</dt><dd>${matches.length}</dd><small>${esc(spanLabel)}</small></div>
      <div><dt>Teams</dt><dd>${teamsSet.size}</dd><small>${esc([...teamsSet].slice(0, 2).join(", "))}${teamsSet.size > 2 ? "…" : ""}</small></div>
      <div><dt>Best Haul</dt><dd>${bestMatch?.goalsCount || 0}G</dd><small>${bestMatch ? `vs ${esc(bestMatch.opponent)}` : "—"}</small></div>
    </dl>` : "";

  const mainHtml = `
    <nav class="bd-crumbs" aria-label="Breadcrumb">
      <a href="/en">Home</a> <span>/</span> <a href="/en/birthday">Birthday Goals</a> <span>/</span> <span>${esc(formatted)}</span>
    </nav>

    <section class="bd-hero-stage" aria-label="Birthday Goal Result for ${esc(formatted)}">
      <div class="bd-hero-wm" aria-hidden="true">${esc(wmLabel)}</div>
      <div class="bd-hero-top">
        <div>
          <span class="bd-hero-pill">${isCr7Bday ? "CR7'S OWN BIRTHDAY · 5 FEB" : `BIRTHDAY ARCHIVE · ${esc(formatted.toUpperCase())}`}</span>
          <h1 class="bd-title">Did Cristiano Ronaldo Score on ${esc(formatted)}?</h1>
          <p class="bd-lead">${isCr7Bday ? "February 5 is Cristiano Ronaldo's own birthday. " : ""}${
            goalsCount > 0
              ? `Yes — <strong>${goalsCount} official senior goal${goalsCount > 1 ? "s" : ""}</strong> across ${matches.length} match${matches.length > 1 ? "es" : ""} (${esc(spanLabel)}). Click any video thumbnail below to watch inline.`
              : `No official senior goal recorded on ${esc(formatted)} yet across his ${totalGoals} career goals.`
          }</p>
        </div>
        <div class="bd-big-count">
          <span class="bd-big-num">${goalsCount}</span>
          <span class="bd-big-lbl">Goal${goalsCount === 1 ? "" : "s"} · ${esc(formatted)}</span>
        </div>
      </div>
      ${renderPickerBar(mmStr, ddStr, shareBtnHtml)}
    </section>

    ${ledger}

    ${goalsCount > 0 ? `<div class="bd-sec-head"><h2>Matches &amp; Goal Videos</h2><span>${matches.length} match${matches.length > 1 ? "es" : ""} · newest first</span></div>` : ""}
    ${matchesHtml}

    <nav class="bd-nav-grid" aria-label="Navigate calendar days">
      <a class="bd-nav-cell" href="/en/birthday/${prevGoal.key}">
        <span class="bd-nav-dir">${ICON.arrowLeft} Prev Goal Day</span>
        <span class="bd-nav-lbl">${esc(prevGoal.day.formatted)} (${prevGoal.day.goalsCount}G)</span>
      </a>
      <a class="bd-nav-cell" href="/en/birthday/${prevKey}">
        <span class="bd-nav-dir">${ICON.arrowLeft} Yesterday</span>
        <span class="bd-nav-lbl">${esc(prevDay.formatted)} (${prevDay.goalsCount}G)</span>
      </a>
      <a class="bd-nav-cell is-hub" href="/en/birthday">${ICON.calendar} All 366 Dates</a>
      <a class="bd-nav-cell is-right" href="/en/birthday/${nextKey}">
        <span class="bd-nav-dir">Tomorrow ${ICON.arrowRight}</span>
        <span class="bd-nav-lbl">${esc(nextDay.formatted)} (${nextDay.goalsCount}G)</span>
      </a>
      <a class="bd-nav-cell is-right" href="/en/birthday/${nextGoal.key}">
        <span class="bd-nav-dir">Next Goal Day ${ICON.arrowRight}</span>
        <span class="bd-nav-lbl">${esc(nextGoal.day.formatted)} (${nextGoal.day.goalsCount}G)</span>
      </a>
    </nav>

    ${RELATED_STRIP}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": `Did Cristiano Ronaldo score on ${formatted}?`,
            "acceptedAnswer": {
              "@type": "Answer",
              "text": goalsCount > 0
                ? `Yes. Cristiano Ronaldo scored ${goalsCount} official senior goal${goalsCount > 1 ? "s" : ""} on ${formatted} across ${matches.length} match${matches.length > 1 ? "es" : ""}.`
                : `No. Cristiano Ronaldo has not scored an official senior goal on ${formatted} across his ${totalGoals} career goals.`
            }
          }
        ]
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.ronaldostats.site/en" },
          { "@type": "ListItem", "position": 2, "name": "Birthday Goals", "item": "https://www.ronaldostats.site/en/birthday" },
          { "@type": "ListItem", "position": 3, "name": formatted, "item": url }
        ]
      }
    ]
  };

  fs.writeFileSync(path.join(outDir, `${key}.html`), buildPage({ title, desc, url, mainHtml, jsonLd, noindex: goalsCount === 0 }), "utf8");
}

// 2. Generate /en/birthday hub with broadcast hero stage, team-filterable 12-month gold heatmap & FAQ
const topDaysHtml = topDays
  .map((d) => `<a class="bd-top-card" href="/en/birthday/${d.key}">
      <div>
        <div class="bd-top-date">${esc(d.formatted)}</div>
        <div class="bd-top-sub">${d.matches?.length || 0} matches</div>
      </div>
      <span class="bd-top-num">${d.goalsCount}G</span>
    </a>`)
  .join("\n");

const monthGroupsHtml = months
  .map((mName, idx) => {
    const mNum = String(idx + 1).padStart(2, "0");
    const mKeys = keys.filter((k) => k.startsWith(`${mNum}-`));
    const mGoals = mKeys.reduce((a, k) => a + (days[k].goalsCount || 0), 0);
    const cells = mKeys
      .map((k) => {
        const d = days[k];
        const tier = tierOf(d.goalsCount || 0);
        const slugs = [...new Set((d.matches || []).map((m) => teamInfo(m.team).slug))].join(" ");
        return `<a href="/en/birthday/${k}" class="bd-cell bd-t${tier}" data-teams="${slugs}" title="${esc(d.formatted)}: ${d.goalsCount} goal${d.goalsCount === 1 ? "" : "s"}">
          <span class="bd-cell-d">${d.day}</span>
          ${d.goalsCount > 0 ? `<span class="bd-cell-g">${d.goalsCount}G</span>` : ""}
        </a>`;
      })
      .join("");
    return `<section class="bd-month" id="m-${mNum}">
      <div class="bd-month-head"><h3>${mName}</h3><span>${mGoals} goals</span></div>
      <div class="bd-cal-grid">${cells}</div>
    </section>`;
  })
  .join("\n");

const filterChips = [
  `<button type="button" class="bd-btn-sec is-active" data-team-filter onclick="window.__rsFilterTeam(this,'all','')">All Teams</button>`,
  ...TEAM_INFO.map((t) =>
    `<button type="button" class="bd-btn-sec" data-team-filter onclick="window.__rsFilterTeam(this,'${t.slug}','${esc(t.label)}')"><img class="bd-chip-img" src="${t.crest}" alt="" width="15" height="15"/>${esc(t.label)}</button>`
  ),
].join("");

const monthJumpHtml = months
  .map((m, i) => `<a href="#m-${String(i + 1).padStart(2, "0")}">${monthShort[i]}</a>`)
  .join("");

const hubFaqs = [
  [
    "Has Cristiano Ronaldo scored a goal on every day of the year?",
    `Not yet — across his ${totalGoals} official senior career goals, Cristiano Ronaldo has scored on ${daysWithGoals} of 366 calendar days (${percentDays}%), leaving ${366 - daysWithGoals} blank dates mostly during June and July off-season breaks.`
  ],
  [
    "Which date did Cristiano Ronaldo score the most goals on?",
    `${topDays[0]?.formatted || "2 May"} is Ronaldo's highest-scoring calendar date with ${topDays[0]?.goalsCount || 12} official goals across ${topDays[0]?.matches?.length || 6} matches, followed closely by ${topDays[1]?.formatted || "10 March"} (${topDays[1]?.goalsCount || 11} goals) and ${topDays[2]?.formatted || "7 October"} (${topDays[2]?.goalsCount || 11} goals).`
  ],
  [
    "Did Cristiano Ronaldo score on his own birthday (February 5)?",
    "Across his official senior career so far, Cristiano Ronaldo has not yet scored on his own birthday (5 February), though he has scored multiple times on February 4 and February 6."
  ],
  [
    "Can I watch the goals Cristiano Ronaldo scored on my birthday?",
    "Yes. Pick your birth month and day above or click any highlighted date in the 12-month heatmap to see every match Ronaldo scored in on that date along with timestamped inline video previews."
  ]
];

const hubFaqHtml = `<section class="faq-section" style="margin:28px 0 0;" aria-label="Birthday Goal Finder FAQ">
  <div class="bd-sec-head"><h2>Frequently Asked Questions</h2><span>366-Day Career Calendar</span></div>
  <div class="faq-accordion">
    ${hubFaqs
      .map(([q, a]) => `<details class="faq-item"><summary class="faq-question"><span>${esc(q)}</span><span class="faq-chevron" aria-hidden="true">▾</span></summary><div class="faq-answer"><p>${esc(a)}</p></div></details>`)
      .join("\n    ")}
  </div>
</section>`;

const hubMain = `
    <nav class="bd-crumbs" aria-label="Breadcrumb">
      <a href="/en">Home</a> <span>/</span> <span>Birthday Goal Finder</span>
    </nav>

    <section class="bd-hero-stage" aria-label="Cristiano Ronaldo Birthday Goal Finder">
      <div class="bd-hero-wm" aria-hidden="true">366</div>
      <div class="bd-hero-top">
        <div>
          <span class="bd-hero-pill">366-DAY CAREER ARCHIVE · 2002–2027</span>
          <h1 class="bd-title">Did Cristiano Ronaldo Score on Your Birthday?</h1>
          <p class="bd-lead">Search all <strong>366 calendar days</strong> across Ronaldo's <strong>${totalGoals} official senior goals</strong>. Pick any birth date for verified match logs, club crests, and timestamped inline goal videos.</p>
        </div>
        <div class="bd-big-count">
          <span class="bd-big-num">${percentDays}%</span>
          <span class="bd-big-lbl">${daysWithGoals} / 366 Days</span>
        </div>
      </div>
      ${renderPickerBar("05", "02", `<a class="bd-btn-ghost" href="/en/birthday/${topDays[0]?.key || "05-02"}">Top Day: ${esc(topDays[0]?.formatted || "2 May")} (${topDays[0]?.goalsCount || 12}G)</a>`)}
    </section>

    <dl class="bd-ledger">
      <div><dt>Career Goals</dt><dd>${totalGoals}</dd><small>Official senior record</small></div>
      <div><dt>Days With Goals</dt><dd>${daysWithGoals}</dd><small>Out of 366 dates</small></div>
      <div><dt>Top Scoring Day</dt><dd>${esc(topDays[0]?.formatted || "—")}</dd><small>${topDays[0]?.goalsCount || 0} goals scored</small></div>
      <div><dt>Blank Dates Left</dt><dd>${366 - daysWithGoals}</dd><small>Still waiting</small></div>
    </dl>

    <div class="bd-sec-head"><h2>Highest-Scoring Calendar Days</h2><span>Top 8 of all time</span></div>
    <div class="bd-top-grid">${topDaysHtml}</div>

    <div class="bd-sec-head"><h2>Full 12-Month Goal Heatmap</h2><span>Filter by club or click any date to watch</span></div>
    <section class="bd-controls" aria-label="Filter calendar heatmap by team and jump to month">
      <div class="bd-filter-bar">
        <span class="bd-filter-lbl">Filter team:</span>
        ${filterChips}
        <span id="bd-filter-status" class="bd-filter-status">${daysWithGoals} scoring days highlighted</span>
      </div>
      <div class="bd-legend">
        <span>Goals per day:</span>
        <span><i class="bd-sw bd-t0"></i>0</span>
        <span><i class="bd-sw bd-t1"></i>1–2</span>
        <span><i class="bd-sw bd-t2"></i>3–4</span>
        <span><i class="bd-sw bd-t3"></i>5–6</span>
        <span><i class="bd-sw bd-t4"></i>7+</span>
      </div>
      <nav class="bd-month-jump" aria-label="Jump to month">
        <span class="bd-filter-lbl">Jump to month:</span>
        ${monthJumpHtml}
      </nav>
    </section>
    <div class="bd-months">${monthGroupsHtml}</div>

    ${hubFaqHtml}
    ${RELATED_STRIP}`;

const hubHtml = buildPage({
  title: `Did Cristiano Ronaldo Score on Your Birthday? (366 Days)`,
  desc: `Check if Cristiano Ronaldo scored an official goal on your birthday across all 366 calendar days (${daysWithGoals} goal days, ${totalGoals} career goals) with timestamped video previews.`,
  url: "https://www.ronaldostats.site/en/birthday",
  mainHtml: hubMain,
  jsonLd: {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "name": "Cristiano Ronaldo Birthday Goal Finder",
        "url": "https://www.ronaldostats.site/en/birthday",
        "description": `Interactive 366-day calendar of Cristiano Ronaldo's ${totalGoals} official senior goals with inline match videos.`
      },
      {
        "@type": "FAQPage",
        "mainEntity": hubFaqs.map(([q, a]) => ({
          "@type": "Question",
          "name": q,
          "acceptedAnswer": { "@type": "Answer", "text": a }
        }))
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.ronaldostats.site/en" },
          { "@type": "ListItem", "position": 2, "name": "Birthday Goal Finder", "item": "https://www.ronaldostats.site/en/birthday" }
        ]
      }
    ]
  }
});

fs.writeFileSync(path.join(distDir, "birthday.html"), hubHtml, "utf8");
fs.writeFileSync(path.join(distDir, "en", "birthday.html"), hubHtml, "utf8");
fs.writeFileSync(path.join(outDir, "index.html"), hubHtml, "utf8");

console.log(`[generate-birthday-pages] Generated broadcast /en/birthday hub + ${keys.length} day pages.`);
