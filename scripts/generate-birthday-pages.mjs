/**
 * Editorial Birthday Goal Pages Generator for RonaldoStats
 * Built to impeccable anti-slop craft standards & Modern Web Guidance:
 *   - No banned eyebrows/kickers, no emoji icons, no double-stacked border+shadow
 *   - Crisp 1-stroke inline SVGs, editorial hairline scoreboard ledger (<dl>)
 *   - Real club crests linked to club/competition/hat-trick hubs
 *   - Interactive team-filterable 12-month heatmap + smart prev/next goal-day nav
 *   - Cinema-grade click-to-play YouTube facade with exact season-chapter timestamps
 *   - 0-goal pages marked noindex, follow; sitemap stays focused on 77 quality URLs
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
const totalGoals = bdayData.meta?.totalGoals || 992;
const daysWithGoals = bdayData.meta?.daysWithGoals || 284;
const percentDays = bdayData.meta?.percentDaysScored || 77.6;

const shellHtml = fs.readFileSync(shellPath, "utf8");
const mainOpenIdx = shellHtml.indexOf('<main class="wrap" id="main">') + '<main class="wrap" id="main">'.length;
const footerIdx = shellHtml.indexOf('<footer class="site-footer">');

const cssMatch = shellHtml.match(/<link[^>]+href="\/assets\/[^"]+\.css"[^>]*>/i);
const jsMatch = shellHtml.match(/<script[^>]+src="\/assets\/[^"]+\.js"[^>]*><\/script>/i);
const builtCss = cssMatch ? cssMatch[0] : "";
const builtJs = jsMatch ? jsMatch[0] : "";

const railAndMain = shellHtml.slice(shellHtml.indexOf("<body"), mainOpenIdx);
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

// Consistent 1-stroke inline SVGs (zero emojis)
const ICON = {
  play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  clock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  arrowRight: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  arrowLeft: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  external: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5h5v5M10 14L19 5M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>',
  close: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  calendar: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
  award: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8.5 14.5L7 21l5-3 5 3-1.5-6.5"/></svg>',
};

// Scoped editorial styles — clean hairline elevation declared once, balanced type, 12-14px card radii
const BDAY_CSS = `<style>
.bd-crumbs{display:flex;align-items:center;gap:6px;font-size:.82rem;color:var(--muted);margin:0 0 16px;flex-wrap:wrap}
.bd-crumbs a{color:var(--ink-soft);text-decoration:none;font-weight:600;text-underline-offset:3px}
.bd-crumbs a:hover{color:var(--brand);text-decoration:underline}

.bd-header{display:grid;grid-template-columns:1fr auto;gap:24px;align-items:end;padding:0 0 20px;border-bottom:2px solid var(--ink);margin-bottom:22px}
.bd-title{margin:0;font-family:var(--font-head);font-size:clamp(1.8rem,3.6vw,2.65rem);font-weight:800;line-height:1.08;letter-spacing:-.028em;color:var(--ink);text-wrap:balance}
.bd-lead{margin:12px 0 0;max-width:64ch;font-size:1.02rem;line-height:1.58;color:var(--ink-soft)}
.bd-big-count{text-align:right;font-variant-numeric:tabular-nums;padding-left:20px;border-left:1px solid var(--line)}
.bd-big-num{display:block;font-family:var(--font-display,var(--font-head));font-size:clamp(2.8rem,5vw,4rem);font-weight:800;line-height:.92;letter-spacing:-.02em;color:var(--gold,#f2ce6b)}
.bd-big-lbl{display:block;font-size:.78rem;font-weight:700;color:var(--muted);margin-top:6px;white-space:nowrap}

.bd-ledger{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:0 0 28px;border:1px solid var(--line);border-radius:16px;background:var(--card);overflow:hidden}
.bd-ledger > div{padding:16px 18px;border-right:1px solid var(--line-soft)}
.bd-ledger > div:last-child{border-right:0}
.bd-ledger dt{font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);margin:0}
.bd-ledger dd{margin:4px 0 0;font-family:var(--font-display,var(--font-head));font-size:1.75rem;font-weight:800;color:var(--ink);font-variant-numeric:tabular-nums;line-height:1.05}
.bd-ledger small{display:block;margin-top:3px;font-size:.76rem;color:var(--faint)}

.bd-controls{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px 20px;margin-bottom:26px;display:flex;flex-direction:column;gap:14px}
.bd-picker-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.bd-select{padding:10px 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface-solid);color:var(--ink);font-family:var(--font-body);font-size:.92rem;font-weight:600;min-width:132px;cursor:pointer}
.bd-select:focus-visible{outline:2px solid var(--gold,#f2ce6b);outline-offset:2px}
.bd-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:10px 20px;border-radius:999px;border:0;background:var(--gold,#f2ce6b);color:#09090b;font-family:var(--font-head);font-size:.88rem;font-weight:800;cursor:pointer;text-decoration:none;transition:filter .15s ease,transform .12s ease}
.bd-btn:hover{filter:brightness(1.08);transform:translateY(-1px)}
.bd-btn:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.bd-btn-sec{display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink-soft);font-size:.82rem;font-weight:700;text-decoration:none;cursor:pointer;transition:border-color .15s ease,color .15s ease,background .15s ease}
.bd-btn-sec:hover{border-color:var(--gold,#f2ce6b);color:var(--gold,#f2ce6b);background:var(--surface-solid)}
.bd-btn-sec.is-active{background:var(--gold,#f2ce6b);border-color:var(--gold,#f2ce6b);color:#09090b}
.bd-btn-sec:focus-visible{outline:2px solid var(--gold,#f2ce6b);outline-offset:2px}

.bd-filter-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.bd-filter-lbl{font-size:.78rem;font-weight:700;color:var(--muted);margin-right:2px}
.bd-chip-img{width:15px;height:15px;object-fit:contain;border-radius:2px}

.bd-sec-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:32px 0 14px;padding-bottom:8px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.bd-sec-head h2{margin:0;font-family:var(--font-head);font-size:1.25rem;font-weight:800;letter-spacing:-.018em;color:var(--ink);text-wrap:balance}
.bd-sec-head span{font-size:.82rem;color:var(--muted);font-weight:600}

.bd-match{background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;margin-bottom:20px;container-type:inline-size;scroll-margin-top:24px}
.bd-match-head{display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;padding:18px 20px}
.bd-crest-link{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:10px;background:var(--surface-solid);border:1px solid var(--line-soft);padding:6px;transition:border-color .15s ease}
.bd-crest-link:hover{border-color:var(--ink)}
.bd-crest-link img{width:100%;height:100%;object-fit:contain}
.bd-match-title{margin:0;font-family:var(--font-head);font-size:1.14rem;font-weight:800;line-height:1.25;color:var(--ink);text-wrap:balance}
.bd-match-title a{color:inherit;text-decoration:none}
.bd-match-title a:hover{color:var(--brand);text-decoration:underline;text-underline-offset:3px}
.bd-score{display:inline-block;margin-left:6px;padding:2px 9px;border-radius:999px;background:var(--surface-solid);border:1px solid var(--line);font-size:.8rem;font-weight:800;font-variant-numeric:tabular-nums;color:var(--ink);vertical-align:middle}
.bd-match-meta{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:5px;font-size:.84rem;color:var(--muted)}
.bd-match-meta a{color:var(--ink-soft);font-weight:600;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}
.bd-match-meta a:hover{color:var(--brand);text-decoration-color:var(--brand)}
.bd-goal-pill{display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font-family:var(--font-head);font-size:.8rem;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums;text-decoration:none}
.bd-goal-pill.is-hat{background:var(--gold-soft);color:var(--gold)}

.bd-meta-strip{display:flex;flex-wrap:wrap;gap:6px;padding:10px 20px;border-top:1px solid var(--line-soft);border-bottom:1px solid var(--line-soft);background:var(--surface-solid);font-size:.78rem;font-weight:700;color:var(--ink-soft)}
.bd-meta-chip{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;background:var(--card);border:1px solid var(--line)}
.bd-meta-chip.is-min{color:var(--brand);border-color:rgba(179,18,23,.28)}

.bd-player{padding:16px 20px 18px}
.bd-facade{position:relative;display:block;width:100%;aspect-ratio:16/9;padding:0;border:0;border-radius:12px;overflow:hidden;background:#090b0f;cursor:pointer;text-align:left}
.bd-facade img{width:100%;height:100%;object-fit:cover;display:block;opacity:.88;transition:transform .32s cubic-bezier(.16,1,.3,1),opacity .2s ease}
.bd-facade:hover img{transform:scale(1.028);opacity:1}
.bd-facade:focus-visible{outline:2px solid var(--brand);outline-offset:3px}
.bd-scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(9,11,15,.32) 0%,rgba(9,11,15,.08) 44%,rgba(9,11,15,.88) 100%);display:flex;flex-direction:column;justify-content:space-between;padding:14px 16px}
.bd-facade-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.bd-badge{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:rgba(9,11,15,.78);color:#fff;font-size:.74rem;font-weight:700;font-variant-numeric:tabular-nums}
.bd-badge.is-ts{background:var(--brand);color:#fff}
.bd-play-ring{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:64px;height:64px;border-radius:50%;background:var(--brand);color:#fff;display:flex;align-items:center;justify-content:center;transition:transform .2s cubic-bezier(.16,1,.3,1),background .15s ease}
.bd-play-ring svg{margin-left:3px}
.bd-facade:hover .bd-play-ring{transform:translate(-50%,-50%) scale(1.09);background:#d1151b}
.bd-facade-bot{display:flex;flex-direction:column;gap:2px}
.bd-facade-title{color:#fff;font-family:var(--font-head);font-size:.96rem;font-weight:800;line-height:1.25;max-width:70ch}
.bd-facade-sub{color:rgba(255,255,255,.82);font-size:.78rem;font-weight:600}

.bd-frame{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:12px;overflow:hidden}
.bd-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.bd-player-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px}
.bd-player-note{margin:0;font-size:.82rem;color:var(--muted)}
.bd-player-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}

.bd-nav-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:28px 0 8px}
.bd-nav-cell{display:flex;flex-direction:column;justify-content:center;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--card);text-decoration:none;color:var(--ink);transition:border-color .15s ease,transform .12s ease}
.bd-nav-cell:hover{border-color:var(--ink);transform:translateY(-1px)}
.bd-nav-cell.is-hub{align-items:center;justify-content:center;background:var(--surface-solid);font-family:var(--font-head);font-weight:800;font-size:.86rem;gap:4px}
.bd-nav-dir{display:inline-flex;align-items:center;gap:4px;font-size:.7rem;font-weight:700;color:var(--muted)}
.bd-nav-cell.is-right{text-align:right;align-items:flex-end}
.bd-nav-lbl{font-family:var(--font-head);font-size:.9rem;font-weight:800;margin-top:2px;font-variant-numeric:tabular-nums}

.bd-empty{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:34px 26px;text-align:center;margin-bottom:20px}
.bd-empty h2{margin:0 0 8px;font-family:var(--font-head);font-size:1.35rem;font-weight:800}
.bd-empty p{margin:0 auto 18px;max-width:56ch;color:var(--muted);line-height:1.55}

.bd-months{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:28px}
.bd-month{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px}
.bd-month-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid var(--line-soft)}
.bd-month-head h3{margin:0;font-family:var(--font-head);font-size:1rem;font-weight:800}
.bd-month-head span{font-size:.76rem;font-weight:700;color:var(--muted);font-variant-numeric:tabular-nums}
.bd-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.bd-cell{display:flex;flex-direction:column;align-items:center;justify-content:center;aspect-ratio:1/1;border-radius:7px;text-decoration:none;font-variant-numeric:tabular-nums;transition:transform .12s ease,opacity .15s ease,outline-color .12s ease}
.bd-cell:hover{transform:scale(1.08);outline:2px solid var(--ink);z-index:2}
.bd-cell.is-dim{opacity:.18}
.bd-cell-d{font-size:.74rem;font-weight:800;line-height:1}
.bd-cell-g{font-size:.58rem;font-weight:700;margin-top:1px;opacity:.85}
.bd-t0{background:var(--bday-tier-0);color:var(--bday-tier-0-ink)}
.bd-t1{background:#d9e6ef;color:#14425e}
.bd-t2{background:#9fc4de;color:#0d2c42}
.bd-t3{background:#122a5e;color:#fff}
.bd-t4{background:#b31217;color:#fff}
.bd-legend{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:.78rem;color:var(--muted)}
.bd-sw{width:12px;height:12px;border-radius:3px;display:inline-block;vertical-align:middle;margin-right:3px}

.bd-top-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:28px}
.bd-top-card{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 16px;background:var(--card);border:1px solid var(--line);border-radius:12px;text-decoration:none;color:var(--ink);transition:border-color .15s ease,transform .12s ease}
.bd-top-card:hover{border-color:var(--ink);transform:translateY(-1px)}
.bd-top-date{font-family:var(--font-head);font-weight:800;font-size:.94rem}
.bd-top-sub{font-size:.76rem;color:var(--muted)}
.bd-top-num{font-family:var(--font-display,var(--font-head));font-size:1.5rem;font-weight:800;color:var(--gold,#f2ce6b);font-variant-numeric:tabular-nums}

.bd-related{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}

[data-theme="dark"] .bd-t0{background:#121217;color:#585863}
[data-theme="dark"] .bd-t1{background:#241e11;color:#d6b96d}
[data-theme="dark"] .bd-t2{background:#4f3e17;color:#fae5a2}
[data-theme="dark"] .bd-t3{background:#9c7a24;color:#ffffff}
[data-theme="dark"] .bd-t4{background:#f2ce6b;color:#09090b}
[data-theme="dark"] .bd-goal-pill{background:rgba(242,206,107,.14);color:#f2ce6b}
[data-theme="dark"] .bd-goal-pill.is-hat{background:#f2ce6b;color:#09090b}

@media (max-width:960px){
  .bd-months{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bd-nav-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bd-nav-cell.is-hub{grid-column:1 / -1;order:5}
  .bd-top-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bd-ledger{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bd-ledger > div:nth-child(2){border-right:0}
  .bd-ledger > div:nth-child(-n+2){border-bottom:1px solid var(--line-soft)}
}
@media (max-width:600px){
  .bd-header{grid-template-columns:1fr;gap:14px}
  .bd-big-count{text-align:left;padding-left:0;border-left:0;border-top:1px solid var(--line-soft);padding-top:12px;display:flex;align-items:baseline;gap:10px}
  .bd-months{grid-template-columns:1fr}
  .bd-match-head{grid-template-columns:auto 1fr;padding:14px 16px}
  .bd-goal-pill{grid-column:1 / -1;justify-self:start}
  .bd-meta-strip,.bd-player{padding-left:16px;padding-right:16px}
  .bd-top-grid{grid-template-columns:1fr}
  .bd-play-ring{width:54px;height:54px}
}
@media (prefers-reduced-motion:reduce){
  .bd-facade img,.bd-play-ring,.bd-cell,.bd-btn,.bd-nav-cell,.bd-top-card{transition:none}
}
</style>`;

const BDAY_PLAYER_JS = `<script>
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
window.__rsFilterTeam = function(btn, slug) {
  document.querySelectorAll('[data-team-filter]').forEach(function(b) { b.classList.toggle('is-active', b === btn); });
  document.querySelectorAll('.bd-cell').forEach(function(c) {
    if (slug === 'all') { c.classList.remove('is-dim'); return; }
    var teams = (c.getAttribute('data-teams') || '').split(' ');
    c.classList.toggle('is-dim', teams.indexOf(slug) === -1);
  });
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
const tierOf = (g) => (g === 0 ? 0 : g <= 2 ? 1 : g <= 4 ? 2 : g <= 6 ? 3 : 4);

const findGoalDay = (startIdx, step) => {
  for (let n = 1; n < keys.length; n++) {
    const idx = (startIdx + n * step + keys.length) % keys.length;
    if ((days[keys[idx]].goalsCount || 0) > 0) return { key: keys[idx], day: days[keys[idx]] };
  }
  return { key: keys[startIdx], day: days[keys[startIdx]] };
};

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

// 1. Generate all 366 day pages
for (let i = 0; i < keys.length; i++) {
  const key = keys[i];
  const day = days[key];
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
        <p>${isCr7Bday ? "Even on his own birthday, Ronaldo hasn't scored an official senior goal yet. " : ""}Across ${totalGoals} career goals, he has scored on <strong>${daysWithGoals} of 366 calendar days (${percentDays}%)</strong> — ${esc(formatted)} is one of the ${366 - daysWithGoals} remaining blank dates.</p>
        <div class="bd-player-acts" style="justify-content:center;">
          <a class="bd-btn" href="/en/birthday/${prevGoal.key}">${ICON.arrowLeft} ${esc(prevGoal.day.formatted)} (${prevGoal.day.goalsCount}G)</a>
          <a class="bd-btn-sec" href="/en/birthday">Browse All 366 Dates</a>
          <a class="bd-btn" href="/en/birthday/${nextGoal.key}">${esc(nextGoal.day.formatted)} (${nextGoal.day.goalsCount}G) ${ICON.arrowRight}</a>
        </div>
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

    <header class="bd-header">
      <div>
        <h1 class="bd-title">Did Cristiano Ronaldo Score on ${esc(formatted)}?</h1>
        <p class="bd-lead">${isCr7Bday ? "February 5 is Cristiano Ronaldo's own birthday. " : ""}${
          goalsCount > 0
            ? `Yes — <strong>${goalsCount} official senior goal${goalsCount > 1 ? "s" : ""}</strong> across ${matches.length} match${matches.length > 1 ? "es" : ""} (${esc(spanLabel)}). Click any thumbnail to watch inline.`
            : `No official senior goal recorded on ${esc(formatted)} yet across his ${totalGoals} career goals.`
        }</p>
      </div>
      <div class="bd-big-count">
        <span class="bd-big-num">${goalsCount}</span>
        <span class="bd-big-lbl">Goal${goalsCount === 1 ? "" : "s"} · ${esc(formatted)}</span>
      </div>
    </header>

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

// 2. Generate /en/birthday hub with team-filterable 12-month heatmap
const topDays = [...keys]
  .map((k) => ({ key: k, ...days[k] }))
  .sort((a, b) => (b.goalsCount || 0) - (a.goalsCount || 0) || a.key.localeCompare(b.key))
  .slice(0, 8);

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
    return `<section class="bd-month">
      <div class="bd-month-head"><h3>${mName}</h3><span>${mGoals} goals</span></div>
      <div class="bd-cal-grid">${cells}</div>
    </section>`;
  })
  .join("\n");

const filterChips = [
  `<button type="button" class="bd-btn-sec is-active" data-team-filter onclick="window.__rsFilterTeam(this,'all')">All Teams</button>`,
  ...TEAM_INFO.map((t) =>
    `<button type="button" class="bd-btn-sec" data-team-filter onclick="window.__rsFilterTeam(this,'${t.slug}')"><img class="bd-chip-img" src="${t.crest}" alt="" width="15" height="15"/>${esc(t.label)}</button>`
  ),
].join("");

const hubMain = `
    <nav class="bd-crumbs" aria-label="Breadcrumb">
      <a href="/en">Home</a> <span>/</span> <span>Birthday Goal Finder</span>
    </nav>

    <header class="bd-header">
      <div>
        <h1 class="bd-title">Did Cristiano Ronaldo Score on Your Birthday?</h1>
        <p class="bd-lead">Browse all 366 calendar days across Ronaldo's ${totalGoals} official senior goals. Pick any date for verified match logs, club crests, and timestamped inline video previews.</p>
      </div>
      <div class="bd-big-count">
        <span class="bd-big-num">${percentDays}%</span>
        <span class="bd-big-lbl">${daysWithGoals} / 366 Days</span>
      </div>
    </header>

    <dl class="bd-ledger">
      <div><dt>Career Goals</dt><dd>${totalGoals}</dd><small>Official senior record</small></div>
      <div><dt>Days With Goals</dt><dd>${daysWithGoals}</dd><small>Out of 366 dates</small></div>
      <div><dt>Top Scoring Day</dt><dd>${esc(topDays[0]?.formatted || "—")}</dd><small>${topDays[0]?.goalsCount || 0} goals scored</small></div>
      <div><dt>Blank Dates Left</dt><dd>${366 - daysWithGoals}</dd><small>Still waiting</small></div>
    </dl>

    <section class="bd-controls" aria-label="Find a birthday">
      <div class="bd-picker-row">
        <select id="cr7-bday-m" class="bd-select" aria-label="Select month">
          ${months.map((m, i) => `<option value="${String(i + 1).padStart(2, "0")}">${m}</option>`).join("")}
        </select>
        <select id="cr7-bday-d" class="bd-select" aria-label="Select day">
          ${Array.from({ length: 31 }, (_, i) => `<option value="${String(i + 1).padStart(2, "0")}">${i + 1}</option>`).join("")}
        </select>
        <button type="button" class="bd-btn" onclick="(function(){var m=document.getElementById('cr7-bday-m').value,d=document.getElementById('cr7-bday-d').value;location.href='/en/birthday/'+m+'-'+d;})()">Check Date ${ICON.arrowRight}</button>
        <a class="bd-btn-sec" href="/en/birthday/${topDays[0]?.key || "09-12"}">Top Day (${esc(topDays[0]?.formatted || "12 Sep")})</a>
      </div>
      <div class="bd-filter-bar">
        <span class="bd-filter-lbl">Highlight team:</span>
        ${filterChips}
      </div>
      <div class="bd-legend">
        <span>Goals per day:</span>
        <span><i class="bd-sw bd-t0"></i>0</span>
        <span><i class="bd-sw bd-t1"></i>1–2</span>
        <span><i class="bd-sw bd-t2"></i>3–4</span>
        <span><i class="bd-sw bd-t3"></i>5–6</span>
        <span><i class="bd-sw bd-t4"></i>7+</span>
      </div>
    </section>

    <div class="bd-sec-head"><h2>Highest-Scoring Calendar Days</h2><span>Top 8 of all time</span></div>
    <div class="bd-top-grid">${topDaysHtml}</div>

    <div class="bd-sec-head"><h2>Full 12-Month Goal Heatmap</h2><span>Click any date to watch</span></div>
    <div class="bd-months">${monthGroupsHtml}</div>

    ${RELATED_STRIP}`;

const hubHtml = buildPage({
  title: `Did Cristiano Ronaldo Score on Your Birthday? | RonaldoStats`,
  desc: `Check if Cristiano Ronaldo scored an official goal on your birthday across all 366 calendar days (${daysWithGoals} goal days, ${totalGoals} career goals) with timestamped video previews.`,
  url: "https://www.ronaldostats.site/en/birthday",
  mainHtml: hubMain,
  jsonLd: {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "Cristiano Ronaldo Birthday Goal Finder",
    "url": "https://www.ronaldostats.site/en/birthday"
  }
});

fs.writeFileSync(path.join(distDir, "birthday.html"), hubHtml, "utf8");
fs.writeFileSync(path.join(distDir, "en", "birthday.html"), hubHtml, "utf8");
fs.writeFileSync(path.join(outDir, "index.html"), hubHtml, "utf8");

console.log(`[generate-birthday-pages] Generated anti-slop editorial /en/birthday hub + ${keys.length} day pages.`);
