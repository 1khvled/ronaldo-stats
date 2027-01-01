/**
 * Programmatic Birthday Goal Pages Generator for RonaldoStats
 * Editorial archive design matching RonaldoStats tokens (DM Sans + Plus Jakarta Sans,
 * sharp hairline geometry, hard offset stamps, real club crests, cinema-grade
 * click-to-play YouTube preview stage with timestamp jumping, and heatmap hub).
 *
 * Generates:
 *   dist/en/birthday.html & dist/birthday.html & dist/en/birthday/index.html
 *   dist/en/birthday/MM-DD.html (366 pages; 0-goal pages marked noindex, follow)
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

// Fix occasional UTF-8-as-Latin1 mojibake from legacy scraped strings (e.g. "GrÃªmio" -> "Grêmio")
const fixText = (s) => {
  const str = String(s || "");
  if (!/Ã|Â|â€|â€“/.test(str)) return str;
  try {
    return Buffer.from(str, "latin1").toString("utf8");
  } catch {
    return str;
  }
};

const esc = (s) =>
  fixText(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const ytIdFromUrl = (u) => {
  const m = String(u || "").match(/(?:youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
};

const crestForTeam = (team) => {
  const t = String(team || "").toLowerCase();
  if (t.includes("real madrid")) return "/img/teams/real-madrid.png";
  if (t.includes("manchester")) return "/img/teams/man-utd.png";
  if (t.includes("juventus")) return "/img/teams/juventus.png";
  if (t.includes("nassr")) return "/img/teams/al-nassr.png";
  if (t.includes("sporting")) return "/img/teams/sporting.png";
  if (t.includes("portugal")) return "/img/teams/portugal.png";
  return "/img/teams/portugal.png";
};

const teamSlug = (team) => {
  const t = String(team || "").toLowerCase();
  if (t.includes("real madrid")) return "rm";
  if (t.includes("manchester")) return "mu";
  if (t.includes("juventus")) return "juv";
  if (t.includes("nassr")) return "an";
  if (t.includes("sporting")) return "scp";
  if (t.includes("portugal")) return "pt";
  return "pt";
};

// Scoped editorial styles matching RonaldoStats tokens (supports light & dark mode seamlessly)
const BDAY_CSS = `<style>
.bd-hero{position:relative;overflow:hidden;border-radius:var(--radius-lg);background:var(--hero-grad);color:#fff;padding:28px 28px 26px;margin-bottom:20px;border:1px solid rgba(255,255,255,.12);box-shadow:var(--shadow)}
.bd-hero::after{content:"";position:absolute;inset:0;background:radial-gradient(600px 260px at 90% -10%,rgba(242,206,107,.22),transparent 65%);pointer-events:none}
.bd-hero-inner{position:relative;z-index:1;display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap}
.bd-kicker{display:inline-flex;align-items:center;gap:8px;font-size:.74rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-bright);margin-bottom:10px}
.bd-kicker-dot{width:7px;height:7px;border-radius:50%;background:var(--gold-bright);display:inline-block}
.bd-hero h1{margin:0;font-family:var(--font-head);font-size:clamp(1.65rem,3.4vw,2.45rem);font-weight:800;line-height:1.12;letter-spacing:-.025em;color:#fff}
.bd-hero-sub{margin:10px 0 0;max-width:60ch;font-size:1rem;line-height:1.5;color:rgba(255,255,255,.88)}
.bd-hero-stat{min-width:128px;text-align:center;background:rgba(9,9,11,.36);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.2);border-radius:var(--radius);padding:14px 18px}
.bd-hero-stat-num{display:block;font-family:var(--font-head);font-size:2.4rem;font-weight:800;line-height:1;color:var(--gold-bright);font-variant-numeric:tabular-nums}
.bd-hero-stat-lbl{display:block;font-size:.72rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.82);margin-top:5px}

.bd-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:22px}
.bd-stat{background:var(--card);border:var(--hairline);border-radius:var(--radius);box-shadow:var(--shadow-sm);padding:14px 16px}
.bd-stat-lbl{display:block;font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
.bd-stat-val{display:block;font-family:var(--font-head);font-size:1.45rem;font-weight:800;color:var(--ink);margin-top:3px;font-variant-numeric:tabular-nums;line-height:1.15}
.bd-stat-note{display:block;font-size:.76rem;color:var(--faint);margin-top:2px}

.bd-crumbs{display:flex;align-items:center;gap:8px;font-size:.82rem;color:var(--muted);margin-bottom:14px;flex-wrap:wrap}
.bd-crumbs a{color:var(--ink-soft);text-decoration:none;font-weight:600}
.bd-crumbs a:hover{color:var(--brand);text-decoration:underline}

.bd-picker{background:var(--card);border:var(--hairline);border-radius:var(--radius-lg);box-shadow:var(--shadow);padding:20px 22px;margin-bottom:22px}
.bd-picker-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.bd-select{padding:11px 14px;border-radius:var(--radius);border:1px solid var(--line);background:var(--surface-solid);color:var(--ink);font-family:var(--font-body);font-size:.95rem;font-weight:600;min-width:140px;cursor:pointer}
.bd-select:focus{outline:2px solid var(--brand);outline-offset:1px}
.bd-btn-primary{display:inline-flex;align-items:center;gap:8px;padding:11px 20px;border-radius:var(--radius);border:1px solid var(--brand);background:var(--brand);color:#fff;font-family:var(--font-head);font-size:.92rem;font-weight:800;letter-spacing:.01em;cursor:pointer;text-decoration:none;transition:transform .12s ease,background .15s ease}
.bd-btn-primary:hover{background:var(--brand-ink);border-color:var(--brand-ink);transform:translateY(-1px)}
.bd-btn-ghost{display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:var(--radius);border:1px solid var(--line);background:var(--surface-solid);color:var(--ink);font-size:.84rem;font-weight:700;text-decoration:none;transition:border-color .15s ease,color .15s ease}
.bd-btn-ghost:hover{border-color:var(--ink);color:var(--brand)}

.bd-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:24px 0 12px;border-bottom:var(--rule);padding-bottom:8px;flex-wrap:wrap}
.bd-section-head h2{margin:0;font-family:var(--font-head);font-size:1.25rem;font-weight:800;letter-spacing:-.015em;color:var(--ink)}
.bd-section-head span{font-size:.82rem;color:var(--muted);font-weight:600}

.bd-match{background:var(--card);border:var(--hairline);border-radius:var(--radius-lg);box-shadow:var(--shadow);overflow:hidden;margin-bottom:18px}
.bd-match-head{display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;padding:16px 20px;border-bottom:1px solid var(--line-soft)}
.bd-crest{width:40px;height:40px;object-fit:contain;border-radius:var(--radius);background:var(--surface-solid);padding:5px;border:1px solid var(--line-soft);flex-shrink:0}
.bd-match-title{margin:0;font-family:var(--font-head);font-size:1.12rem;font-weight:800;line-height:1.25;color:var(--ink)}
.bd-score-pill{display:inline-block;margin-left:6px;padding:2px 8px;border-radius:var(--radius-pill);background:var(--surface-solid);border:1px solid var(--line);font-size:.82rem;font-weight:800;font-variant-numeric:tabular-nums;color:var(--ink)}
.bd-match-meta{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:5px;font-size:.84rem;color:var(--muted)}
.bd-goal-badge{display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:var(--radius);background:var(--accent-soft);color:var(--accent);border:1px solid rgba(14,122,79,.22);font-family:var(--font-head);font-size:.82rem;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}
.bd-goal-badge.is-hat{background:var(--gold-soft);color:var(--gold);border-color:rgba(138,99,0,.28)}
.bd-tags{display:flex;flex-wrap:wrap;gap:6px;padding:11px 20px;background:var(--surface-solid);border-bottom:1px solid var(--line-soft)}
.bd-tag{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:var(--radius-pill);background:var(--card);border:1px solid var(--line);font-size:.76rem;font-weight:700;color:var(--ink-soft)}
.bd-tag.is-min{border-color:var(--brand);color:var(--brand)}

.bd-player-wrap{padding:16px 20px 18px}
.bd-thumb-btn{position:relative;display:block;width:100%;aspect-ratio:16/9;max-height:420px;padding:0;border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;background:#0b0d10;cursor:pointer;text-align:left;group:true}
.bd-thumb-btn img{width:100%;height:100%;object-fit:cover;display:block;opacity:.88;transition:transform .25s ease,opacity .2s ease}
.bd-thumb-btn:hover img{transform:scale(1.025);opacity:1}
.bd-thumb-scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(9,9,11,.25) 0%,rgba(9,9,11,.15) 45%,rgba(9,9,11,.82) 100%);display:flex;flex-direction:column;justify-content:space-between;padding:14px 16px}
.bd-thumb-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.bd-ts-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:var(--radius-pill);background:rgba(9,9,11,.82);color:#fff;font-size:.75rem;font-weight:800;letter-spacing:.03em;border:1px solid rgba(255,255,255,.22);font-variant-numeric:tabular-nums}
.bd-ts-pill.is-gold{background:rgba(138,99,0,.92);color:#fff;border-color:var(--gold-bright)}
.bd-play-center{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:66px;height:66px;border-radius:50%;background:var(--brand);border:2px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.45);transition:transform .18s ease,background .18s ease}
.bd-thumb-btn:hover .bd-play-center{transform:translate(-50%,-50%) scale(1.08);background:#d1151b}
.bd-play-center svg{width:26px;height:26px;fill:#fff;margin-left:3px}
.bd-thumb-bot{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}
.bd-thumb-title{color:#fff;font-family:var(--font-head);font-size:.94rem;font-weight:800;line-height:1.25;text-shadow:0 1px 4px rgba(0,0,0,.6);max-width:72ch}
.bd-thumb-pub{color:rgba(255,255,255,.82);font-size:.78rem;font-weight:600;margin-top:2px}
.bd-video-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px}
.bd-video-note{font-size:.82rem;color:var(--muted);margin:0}
.bd-video-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.bd-iframe-shell{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:var(--radius);overflow:hidden;border:1px solid var(--line)}
.bd-iframe-shell iframe{position:absolute;inset:0;width:100%;height:100%;border:0}

.bd-day-nav{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:stretch;margin:24px 0 8px}
.bd-nav-card{display:flex;flex-direction:column;justify-content:center;padding:13px 16px;background:var(--card);border:var(--hairline);border-radius:var(--radius);box-shadow:var(--shadow-sm);text-decoration:none;color:var(--ink);transition:border-color .15s ease,transform .12s ease}
.bd-nav-card:hover{border-color:var(--brand);transform:translateY(-1px)}
.bd-nav-card.is-next{text-align:right}
.bd-nav-card.is-hub{text-align:center;font-family:var(--font-head);font-weight:800;font-size:.88rem;padding:13px 20px;background:var(--surface-solid)}
.bd-nav-dir{font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
.bd-nav-lbl{font-family:var(--font-head);font-size:.95rem;font-weight:800;margin-top:2px;color:var(--ink)}

.bd-empty{background:var(--card);border:var(--hairline);border-radius:var(--radius-lg);box-shadow:var(--shadow);padding:34px 26px;text-align:center;margin-bottom:18px}
.bd-empty h2{margin:0 0 8px;font-family:var(--font-head);font-size:1.35rem;font-weight:800;color:var(--ink)}
.bd-empty p{margin:0 auto 16px;max-width:56ch;color:var(--muted);line-height:1.55}

.bd-months{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:24px}
.bd-month{background:var(--card);border:var(--hairline);border-radius:var(--radius-lg);box-shadow:var(--shadow-sm);padding:16px}
.bd-month-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid var(--line-soft)}
.bd-month-head h3{margin:0;font-family:var(--font-head);font-size:1rem;font-weight:800;color:var(--ink)}
.bd-month-head span{font-size:.74rem;font-weight:700;color:var(--muted);font-variant-numeric:tabular-nums}
.bd-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.bd-cell{display:flex;flex-direction:column;align-items:center;justify-content:center;aspect-ratio:1/1;border-radius:var(--radius);text-decoration:none;font-variant-numeric:tabular-nums;border:1px solid transparent;transition:transform .1s ease,border-color .12s ease}
.bd-cell:hover{transform:scale(1.08);border-color:var(--ink);z-index:2}
.bd-cell-d{font-size:.74rem;font-weight:800;line-height:1}
.bd-cell-g{font-size:.58rem;font-weight:700;margin-top:1px;opacity:.85}
.bd-tier-0{background:var(--bday-tier-0);color:var(--bday-tier-0-ink)}
.bd-tier-1{background:#d9e6ef;color:#14425e}
.bd-tier-2{background:#9fc4de;color:#0d2c42}
.bd-tier-3{background:#122a5e;color:#fff}
.bd-tier-4{background:#b31217;color:#fff}
.bd-legend{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.78rem;color:var(--muted);margin-top:10px}
.bd-swatch{width:13px;height:13px;border-radius:2px;display:inline-block;vertical-align:middle}

.bd-top-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:24px}
.bd-top-card{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;background:var(--card);border:var(--hairline);border-radius:var(--radius);box-shadow:var(--shadow-sm);text-decoration:none;color:var(--ink);transition:border-color .12s ease}
.bd-top-card:hover{border-color:var(--brand)}
.bd-top-date{font-family:var(--font-head);font-weight:800;font-size:.92rem}
.bd-top-sub{font-size:.74rem;color:var(--muted)}
.bd-top-num{font-family:var(--font-head);font-size:1.15rem;font-weight:800;color:var(--brand);font-variant-numeric:tabular-nums}

[data-theme="dark"] .bd-tier-0{background:#1a1e24;color:#626a75}
[data-theme="dark"] .bd-tier-1{background:#1d3547;color:#a8d4f0}
[data-theme="dark"] .bd-tier-2{background:#234c6e;color:#e6f4ff}
[data-theme="dark"] .bd-tier-3{background:#28488a;color:#fff}
[data-theme="dark"] .bd-tier-4{background:#c81d25;color:#fff}
[data-theme="dark"] .bd-goal-badge{background:rgba(14,122,79,.18);color:#5ee6ae;border-color:rgba(94,230,174,.28)}
[data-theme="dark"] .bd-goal-badge.is-hat{background:rgba(242,206,107,.16);color:#f2ce6b;border-color:rgba(242,206,107,.32)}

@media (max-width:900px){
  .bd-months{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bd-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bd-top-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:580px){
  .bd-hero{padding:20px 18px}
  .bd-months{grid-template-columns:1fr}
  .bd-match-head{grid-template-columns:auto 1fr;padding:14px 16px}
  .bd-goal-badge{grid-column:1 / -1;justify-self:start}
  .bd-tags,.bd-player-wrap{padding-left:16px;padding-right:16px}
  .bd-day-nav{grid-template-columns:1fr 1fr}
  .bd-nav-card.is-hub{grid-column:1 / -1;order:3}
  .bd-top-grid{grid-template-columns:1fr}
  .bd-play-center{width:54px;height:54px}
}
</style>`;

// Clean shared inline click handler for expanding the cinema YouTube player
const BDAY_PLAYER_JS = `<script>
window.__rsPlayGoal = function(btn) {
  var wrap = btn.closest('.bd-player-wrap');
  if (!wrap) return;
  var stage = wrap.querySelector('.bd-stage');
  var ytId = btn.getAttribute('data-yt');
  var start = parseInt(btn.getAttribute('data-start') || '0', 10) || 0;
  var title = btn.getAttribute('data-title') || 'Ronaldo goal video';
  if (!stage || !ytId) return;
  var src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ytId) + '?rel=0&modestbranding=1&autoplay=1' + (start > 0 ? '&start=' + start : '');
  stage.innerHTML = '<div class="bd-iframe-shell"><iframe src="' + src + '" title="' + title.replace(/"/g, '&quot;') + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
  var closeBtn = wrap.querySelector('.bd-close-btn');
  if (closeBtn) closeBtn.hidden = false;
  stage.dataset.thumbHtml = stage.dataset.thumbHtml || btn.outerHTML;
};
window.__rsCloseGoal = function(closeBtn) {
  var wrap = closeBtn.closest('.bd-player-wrap');
  if (!wrap) return;
  var stage = wrap.querySelector('.bd-stage');
  if (stage && stage.dataset.thumbHtml) {
    stage.innerHTML = stage.dataset.thumbHtml;
  }
  closeBtn.hidden = true;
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

// Helper for heatmap tier (0..4)
const tierOf = (g) => (g === 0 ? 0 : g <= 2 ? 1 : g <= 4 ? 2 : g <= 6 ? 3 : 4);

// 1. Generate all 366 day pages
for (let i = 0; i < keys.length; i++) {
  const key = keys[i];
  const day = days[key];
  const prevKey = keys[(i - 1 + keys.length) % keys.length];
  const nextKey = keys[(i + 1) % keys.length];
  const prevDay = days[prevKey];
  const nextDay = days[nextKey];
  const { formatted, goalsCount, matches = [] } = day;
  const isCr7Bday = key === "02-05";

  const title = goalsCount > 0
    ? `Did Ronaldo Score on ${formatted}? ${goalsCount} Goal${goalsCount > 1 ? "s" : ""} & Video`
    : `Did Ronaldo Score on ${formatted}? Career Calendar Check`;

  const desc = goalsCount > 0
    ? `Cristiano Ronaldo scored ${goalsCount} official goal${goalsCount > 1 ? "s" : ""} on ${formatted} across ${matches.length} match${matches.length > 1 ? "es" : ""}. Watch clips, check minutes, teams, and scores.`
    : `Check whether Cristiano Ronaldo scored on ${formatted}. Across ${totalGoals} career goals, he has scored on ${daysWithGoals} of 366 calendar days (${percentDays}%).`;

  const url = `https://www.ronaldostats.site/en/birthday/${key}`;

  // Sort matches newest first for immediate freshness
  const sortedMatches = [...matches].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const teamsSet = new Set(sortedMatches.map((m) => fixText(m.team)));
  const spanLabel = sortedMatches.length
    ? (sortedMatches[sortedMatches.length - 1].year === sortedMatches[0].year
      ? String(sortedMatches[0].year)
      : `${sortedMatches[sortedMatches.length - 1].year}–${sortedMatches[0].year}`)
    : "2002–2026";
  const bestMatch = sortedMatches.reduce((best, cur) => ((cur.goalsCount || 0) > (best?.goalsCount || 0) ? cur : best), null);

  const matchesHtml = goalsCount > 0
    ? sortedMatches
        .map((m) => {
          const team = fixText(m.team);
          const opp = fixText(m.opponent);
          const comp = fixText(m.competition);
          const venue = fixText(m.venue);
          const mins = (m.minutes || []).filter(Boolean);
          const types = [...new Set((m.types || []).filter(Boolean).map(fixText))];
          const vids = (m.videos || []).filter((v) => v && v.videoUrl);
          const vid = vids.find((v) => ytIdFromUrl(v.videoUrl)) || vids[0];
          const ytId = vid ? (vid.youtubeId || ytIdFromUrl(vid.videoUrl)) : null;

          const crest = crestForTeam(team);
          const badgeClass = m.goalsCount >= 3 ? "bd-goal-badge is-hat" : "bd-goal-badge";
          const goalLabel = m.goalsCount >= 3
            ? `🎩 ${m.goalsCount} Goals · Hat-Trick`
            : `${m.goalsCount} Goal${m.goalsCount > 1 ? "s" : ""}`;

          const tags = [
            mins.length ? `<span class="bd-tag is-min">⚽ ${esc(mins.join("', "))}'</span>` : "",
            ...types.slice(0, 3).map((t) => `<span class="bd-tag">${esc(t)}</span>`),
            m.year ? `<span class="bd-tag">${esc(m.year)}</span>` : "",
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
              : isComp ? "Full Compilation" : "Match Clip";
            const videoTitle = fixText(vid.videoTitle || `${team} vs ${opp} (${m.date})`);
            const pub = fixText(vid.publisher || "YouTube");
            const noteStr = vid.startLabel
              ? `Jumps near <strong>${esc(vid.startLabel)}</strong> inside ${esc(pub)}'s chronological compilation`
              : `Verified embed from ${esc(pub)}`;
            const officialLink = vid.officialUrl
              ? `<a class="bd-btn-ghost" href="${esc(vid.officialUrl)}" target="_blank" rel="noopener noreferrer">Official Link →</a>`
              : "";

            playerBlock = `<div class="bd-player-wrap">
        <div class="bd-stage">
          <button type="button" class="bd-thumb-btn" data-yt="${esc(ytId)}" data-start="${startSec}" data-title="${esc(videoTitle)}" onclick="window.__rsPlayGoal(this)" aria-label="Play Ronaldo vs ${esc(opp)} goal video">
            <img src="${thumbUrl}" alt="${esc(videoTitle)}" loading="lazy" decoding="async"/>
            <span class="bd-thumb-scrim">
              <span class="bd-thumb-top">
                <span class="bd-ts-pill ${vid.startLabel ? "is-gold" : ""}">▶ ${tsText}</span>
                <span class="bd-ts-pill">${esc(pub)}</span>
              </span>
              <span class="bd-play-center" aria-hidden="true">
                <svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
              </span>
              <span class="bd-thumb-bot">
                <span>
                  <span class="bd-thumb-title">${esc(videoTitle)}</span>
                  <span class="bd-thumb-pub" style="display:block;">Click to play inline · ${esc(m.date)}</span>
                </span>
              </span>
            </span>
          </button>
        </div>
        <div class="bd-video-bar">
          <p class="bd-video-note">${noteStr}</p>
          <div class="bd-video-actions">
            <button type="button" class="bd-btn-ghost bd-close-btn" hidden onclick="window.__rsCloseGoal(this)">✕ Close Player</button>
            <a class="bd-btn-ghost" href="${esc(ytDirect)}" target="_blank" rel="noopener noreferrer">${vid.startLabel ? `Open at ~${esc(vid.startLabel)} ↗` : "Watch on YouTube ↗"}</a>
            ${officialLink}
          </div>
        </div>
      </div>`;
          } else if (vid) {
            playerBlock = `<div class="bd-player-wrap"><a class="bd-btn-primary" href="${esc(vid.videoUrl)}" target="_blank" rel="noopener noreferrer">Watch Goal Clip →</a></div>`;
          }

          return `<article class="bd-match">
      <div class="bd-match-head">
        <img class="bd-crest" src="${crest}" alt="${esc(team)} crest" width="40" height="40" loading="lazy"/>
        <div>
          <h3 class="bd-match-title">${esc(team)} vs ${esc(opp)} <span class="bd-score-pill">${esc(m.score)}</span></h3>
          <div class="bd-match-meta">
            <strong>${esc(m.date)}</strong>
            <span>${esc(comp)}</span>
            ${venue ? `<span>${esc(venue)}</span>` : ""}
          </div>
        </div>
        <span class="${badgeClass}">${goalLabel}</span>
      </div>
      ${tags ? `<div class="bd-tags">${tags}</div>` : ""}
      ${playerBlock}
    </article>`;
        })
        .join("\n")
    : `<section class="bd-empty">
        <h2>No Official Senior Goals on ${esc(formatted)} Yet</h2>
        <p>${isCr7Bday ? "Even on his own birthday, Ronaldo hasn't scored an official senior goal yet! " : ""}Across ${totalGoals} career goals for Sporting CP, Manchester United, Real Madrid, Juventus, Al Nassr, and Portugal, he has scored on <strong>${daysWithGoals} of 366 calendar days (${percentDays}%)</strong> — ${esc(formatted)} is one of the ${366 - daysWithGoals} remaining blank dates.</p>
        <a class="bd-btn-primary" href="/en/birthday">Browse All 366 Dates →</a>
      </section>`;

  const statsStrip = goalsCount > 0 ? `<div class="bd-stats">
      <div class="bd-stat"><span class="bd-stat-lbl">Goals on ${esc(formatted)}</span><span class="bd-stat-val">${goalsCount}</span><span class="bd-stat-note">Official senior tally</span></div>
      <div class="bd-stat"><span class="bd-stat-lbl">Scoring Matches</span><span class="bd-stat-val">${matches.length}</span><span class="bd-stat-note">${esc(spanLabel)}</span></div>
      <div class="bd-stat"><span class="bd-stat-lbl">Teams Represented</span><span class="bd-stat-val">${teamsSet.size}</span><span class="bd-stat-note">${esc([...teamsSet].slice(0, 2).join(", "))}${teamsSet.size > 2 ? "…" : ""}</span></div>
      <div class="bd-stat"><span class="bd-stat-lbl">Best Haul</span><span class="bd-stat-val">${bestMatch?.goalsCount || 0}G</span><span class="bd-stat-note">${bestMatch ? `vs ${esc(fixText(bestMatch.opponent))}` : "—"}</span></div>
    </div>` : "";

  const mainHtml = `
    <nav class="bd-crumbs" aria-label="Breadcrumb">
      <a href="/en">Home</a> <span>/</span> <a href="/en/birthday">Birthday Goals</a> <span>/</span> <span>${esc(formatted)}</span>
    </nav>

    <header class="bd-hero">
      <div class="bd-hero-inner">
        <div>
          <span class="bd-kicker"><span class="bd-kicker-dot"></span> ${isCr7Bday ? "CR7's Own Birthday" : "Birthday Goal Archive"} · ${esc(formatted)}</span>
          <h1>Did Cristiano Ronaldo Score on ${esc(formatted)}?</h1>
          <p class="bd-hero-sub">${
            goalsCount > 0
              ? `Yes — <strong>${goalsCount} official career goal${goalsCount > 1 ? "s" : ""}</strong> across ${matches.length} match${matches.length > 1 ? "es" : ""} between ${esc(spanLabel)}. Click any match thumbnail below to play the goal right here.`
              : `No official senior goal recorded on ${esc(formatted)} yet across his ${totalGoals} career goals. Check the nearest scoring dates below.`
          }</p>
        </div>
        <div class="bd-hero-stat">
          <span class="bd-hero-stat-num">${goalsCount}</span>
          <span class="bd-hero-stat-lbl">Goal${goalsCount === 1 ? "" : "s"} · ${esc(formatted)}</span>
        </div>
      </div>
    </header>

    ${statsStrip}

    ${goalsCount > 0 ? `<div class="bd-section-head"><h2>Matches &amp; Goal Videos</h2><span>${matches.length} match${matches.length > 1 ? "es" : ""} · newest first</span></div>` : ""}
    ${matchesHtml}

    <nav class="bd-day-nav" aria-label="Browse neighboring dates">
      <a class="bd-nav-card" href="/en/birthday/${prevKey}">
        <span class="bd-nav-dir">← Previous Day</span>
        <span class="bd-nav-lbl">${esc(prevDay.formatted)} (${prevDay.goalsCount}G)</span>
      </a>
      <a class="bd-nav-card is-hub" href="/en/birthday">All 366 Dates</a>
      <a class="bd-nav-card is-next" href="/en/birthday/${nextKey}">
        <span class="bd-nav-dir">Next Day →</span>
        <span class="bd-nav-lbl">${esc(nextDay.formatted)} (${nextDay.goalsCount}G)</span>
      </a>
    </nav>`;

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

// 2. Generate /en/birthday hub page with KPIs, lookup bar, top days & 12-month heatmap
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
        return `<a href="/en/birthday/${k}" class="bd-cell bd-tier-${tier}" title="${esc(d.formatted)}: ${d.goalsCount} goal${d.goalsCount === 1 ? "" : "s"}">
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

const hubMain = `
    <nav class="bd-crumbs" aria-label="Breadcrumb">
      <a href="/en">Home</a> <span>/</span> <span>Birthday Goal Finder</span>
    </nav>

    <header class="bd-hero">
      <div class="bd-hero-inner">
        <div>
          <span class="bd-kicker"><span class="bd-kicker-dot"></span> Interactive 366-Day Archive</span>
          <h1>Did Cristiano Ronaldo Score on Your Birthday?</h1>
          <p class="bd-hero-sub">Pick your date below to explore every official senior goal Ronaldo scored on your birthday — complete with club crests, match logs, and timestamped inline video previews.</p>
        </div>
        <div class="bd-hero-stat">
          <span class="bd-hero-stat-num">${percentDays}%</span>
          <span class="bd-hero-stat-lbl">${daysWithGoals} / 366 Days</span>
        </div>
      </div>
    </header>

    <div class="bd-stats">
      <div class="bd-stat"><span class="bd-stat-lbl">Career Total</span><span class="bd-stat-val">${totalGoals}</span><span class="bd-stat-note">Official senior goals</span></div>
      <div class="bd-stat"><span class="bd-stat-lbl">Days With Goals</span><span class="bd-stat-val">${daysWithGoals}</span><span class="bd-stat-note">Out of 366 calendar days</span></div>
      <div class="bd-stat"><span class="bd-stat-lbl">Top Scoring Day</span><span class="bd-stat-val">${esc(topDays[0]?.formatted || "—")}</span><span class="bd-stat-note">${topDays[0]?.goalsCount || 0} goals scored</span></div>
      <div class="bd-stat"><span class="bd-stat-lbl">Blank Dates Left</span><span class="bd-stat-val">${366 - daysWithGoals}</span><span class="bd-stat-note">Waiting for a goal</span></div>
    </div>

    <section class="bd-picker">
      <div class="bd-picker-row">
        <select id="cr7-bday-m" class="bd-select" aria-label="Select month">
          ${months.map((m, i) => `<option value="${String(i + 1).padStart(2, "0")}">${m}</option>`).join("")}
        </select>
        <select id="cr7-bday-d" class="bd-select" aria-label="Select day">
          ${Array.from({ length: 31 }, (_, i) => `<option value="${String(i + 1).padStart(2, "0")}">${i + 1}</option>`).join("")}
        </select>
        <button type="button" class="bd-btn-primary" onclick="(function(){var m=document.getElementById('cr7-bday-m').value,d=document.getElementById('cr7-bday-d').value;location.href='/en/birthday/'+m+'-'+d;})()">Check My Birthday →</button>
        <a class="bd-btn-ghost" href="/en/birthday/${topDays[0]?.key || "09-12"}">Top Day (${esc(topDays[0]?.formatted || "12 Sep")})</a>
      </div>
      <div class="bd-legend">
        <span>Intensity:</span>
        <span><i class="bd-swatch bd-tier-0"></i> 0</span>
        <span><i class="bd-swatch bd-tier-1"></i> 1–2</span>
        <span><i class="bd-swatch bd-tier-2"></i> 3–4</span>
        <span><i class="bd-swatch bd-tier-3"></i> 5–6</span>
        <span><i class="bd-swatch bd-tier-4"></i> 7+</span>
      </div>
    </section>

    <div class="bd-section-head"><h2>Highest-Scoring Calendar Days</h2><span>Top 8 dates of all time</span></div>
    <div class="bd-top-grid">${topDaysHtml}</div>

    <div class="bd-section-head"><h2>Full 12-Month Goal Heatmap</h2><span>Click any date for videos &amp; match details</span></div>
    <div class="bd-months">${monthGroupsHtml}</div>`;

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

console.log(`[generate-birthday-pages] Generated editorial /en/birthday hub + ${keys.length} day pages.`);
