/**
 * Programmatic Birthday Goal Pages Generator for RonaldoStats
 * Generates dist/en/birthday.html (hub with interactive picker + 12-month directory)
 * and all 366 dist/en/birthday/MM-DD.html pages from public/data/birthday-goals.json,
 * then appends them to public/sitemap.xml & dist/sitemap.xml.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dataPath = path.join(root, "public", "data", "birthday-goals.json");
const distDir = path.join(root, "dist");
const shellPath = path.join(distDir, "about.html");
const outDir = path.join(distDir, "en", "birthday");
const distSitemapPath = path.join(distDir, "sitemap.xml");
const publicSitemapPath = path.join(root, "public", "sitemap.xml");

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
const headEnd = shellHtml.indexOf("</head>");
const mainOpenIdx = shellHtml.indexOf('<main class="wrap" id="main">') + '<main class="wrap" id="main">'.length;
const footerIdx = shellHtml.indexOf('<footer class="site-footer">');

// Extract Vite-built CSS link and JS script from dist/about.html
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
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<script>(function(){try{const s=localStorage.getItem('theme');const d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(s==='dark'||(!s&&d))document.documentElement.setAttribute('data-theme','dark');}catch(e){}})();</script>
</head>
${railAndMain}
${mainHtml}
${footerAndTail}`;
}

fs.mkdirSync(outDir, { recursive: true });
const todayIso = new Date().toISOString().split("T")[0];
const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// 1. Generate all 366 day pages
const sitemapEntries = [];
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
    ? `Did Cristiano Ronaldo Score on ${formatted}? Yes — ${goalsCount} Goal${goalsCount > 1 ? "s" : ""} & Videos | RonaldoStats`
    : `Did Cristiano Ronaldo Score on ${formatted}? Career Calendar Check | RonaldoStats`;

  const desc = goalsCount > 0
    ? `Cristiano Ronaldo scored ${goalsCount} official career goal${goalsCount > 1 ? "s" : ""} on ${formatted} across ${matches.length} match${matches.length > 1 ? "es" : ""}. View opponents, minutes, scores, and goal videos.`
    : `Check whether Cristiano Ronaldo scored on ${formatted}. Across ${totalGoals} career goals, he has scored on ${daysWithGoals} of 366 calendar days (${percentDays}%).`;

  const url = `https://www.ronaldostats.site/en/birthday/${key}`;

const ytIdFromUrl = (u) => {
  const m = String(u || "").match(/(?:youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
};

  const matchesHtml = goalsCount > 0
    ? matches
        .map((m, mIdx) => {
          const mins = (m.minutes || []).filter(Boolean).join(", ");
          const types = (m.types || []).filter(Boolean).join(" · ");
          const vids = (m.videos || []).filter((v) => v && v.videoUrl);
          const vid = vids.find((v) => ytIdFromUrl(v.videoUrl)) || vids[0];
          const ytId = vid ? (vid.youtubeId || ytIdFromUrl(vid.videoUrl)) : null;
          let vidLink = "";
          if (ytId) {
            const slotId = `bday-vp-${key}-${mIdx}`;
            const startSec = Number(vid.startSeconds) > 0 ? Math.floor(Number(vid.startSeconds)) : 0;
            const startParam = startSec > 0 ? `&amp;start=${startSec}` : "";
            const tsTag = vid.startLabel ? ` · ~${vid.startLabel}` : "";
            const label = vid.kind === "compilation"
              ? `Preview Goal (${vid.publisher || "Compilation"}${tsTag})`
              : vid.kind === "match"
                ? `Preview Match Highlights`
                : `Preview Goal Video`;
            const ytDirect = startSec > 0
              ? `https://www.youtube.com/watch?v=${ytId}&t=${startSec}s`
              : `https://www.youtube.com/watch?v=${ytId}`;
            const ytBtn = startSec > 0
              ? ` <a href="${esc(ytDirect)}" target="_blank" rel="noopener noreferrer" style="margin-left:10px;font-size:0.88rem;opacity:0.85;">Open at ~${esc(vid.startLabel)} on YouTube →</a>`
              : "";
            const officialLink = vid.officialUrl
              ? ` <a href="${esc(vid.officialUrl)}" target="_blank" rel="noopener noreferrer" style="margin-left:10px;font-size:0.88rem;opacity:0.85;">Official link →</a>`
              : "";
            const noteText = vid.videoTitle
              ? `<p style="margin:6px 0 0;font-size:0.85rem;opacity:0.75;">${esc(vid.videoTitle)}${vid.publisher ? ` · ${esc(vid.publisher)}` : ""}${vid.startLabel ? ` · starts near ${esc(vid.startLabel)} (exact match window)` : ""}</p>`
              : "";
            vidLink = `<div style="margin:10px 0 0;">
          <button type="button" onclick="(function(b){var s=document.getElementById('${slotId}');if(!s)return;if(s.dataset.open==='1'){s.innerHTML='';s.style.display='none';s.dataset.open='0';b.textContent='▶ ${esc(label)}';return;}s.style.display='block';s.dataset.open='1';s.innerHTML='<iframe src=&quot;https://www.youtube-nocookie.com/embed/${esc(ytId)}?rel=0&amp;modestbranding=1&amp;autoplay=1${startParam}&quot; title=&quot;Ronaldo vs ${esc(m.opponent)}&quot; allow=&quot;accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture&quot; allowfullscreen referrerpolicy=&quot;strict-origin-when-cross-origin&quot; style=&quot;width:100%;aspect-ratio:16/9;border:0;border-radius:10px;background:#000;display:block;margin-top:10px;&quot;></iframe>';b.textContent='✕ Close Video Player';})(this)" style="padding:8px 14px;border-radius:8px;border:1px solid var(--brand);background:var(--brand);color:#09090b;font-weight:800;font-size:0.9rem;cursor:pointer;">▶ ${esc(label)}</button>${ytBtn}${officialLink}
          <div id="${slotId}" style="display:none;"></div>${noteText}
        </div>`;
          } else if (vid) {
            vidLink = `<p style="margin:8px 0 0;"><a href="${esc(vid.videoUrl)}" target="_blank" rel="noopener noreferrer" style="font-weight:700;">Watch Goal Clip →</a></p>`;
          }
          return `<article class="card" style="padding:18px 20px;margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:baseline;">
          <h3 style="margin:0;font-size:1.1rem;">${esc(m.team)} vs ${esc(m.opponent)} (${esc(m.score)})</h3>
          <span style="font-weight:800;color:var(--brand);">${m.goalsCount} goal${m.goalsCount > 1 ? "s" : ""}</span>
        </div>
        <p style="margin:6px 0 0;opacity:0.85;"><strong>${esc(m.date)}</strong> · ${esc(m.competition)}${m.venue ? ` · ${esc(m.venue)}` : ""}</p>
        ${mins || types ? `<p style="margin:6px 0 0;font-size:0.92rem;opacity:0.8;">${mins ? `Minutes: ${esc(mins)}` : ""}${mins && types ? " · " : ""}${types ? esc(types) : ""}</p>` : ""}
        ${vidLink}
      </article>`;
        })
        .join("\n")
    : `<section class="card" style="padding:22px;margin-bottom:18px;">
        <h2 style="margin-top:0;">No Official Senior Goals on ${esc(formatted)} Yet</h2>
        <p>Across his ${totalGoals} official senior career goals for Sporting CP, Manchester United, Real Madrid, Juventus, Al Nassr, and Portugal, Cristiano Ronaldo has scored on <strong>${daysWithGoals} of 366 calendar days (${percentDays}%)</strong> — ${esc(formatted)} is one of the ${366 - daysWithGoals} remaining dates.</p>
        <p>Check the nearest dates below or explore <a href="/en/birthday">all 366 calendar days</a>.</p>
      </section>`;

  const mainHtml = `
    <p class="eyebrow">Birthday Goal Archive <i></i> <span>${esc(formatted)}</span></p>
    <h1>Did Cristiano Ronaldo Score on ${esc(formatted)}?</h1>
    <p class="lede">${isCr7Bday ? "February 5 is Cristiano Ronaldo's own birthday! " : ""}${
      goalsCount > 0
        ? `<strong>Yes — ${goalsCount} official career goal${goalsCount > 1 ? "s" : ""}</strong> across ${matches.length} senior match${matches.length > 1 ? "es" : ""} on ${esc(formatted)}.`
        : `No official senior career goal recorded on ${esc(formatted)} yet across his ${totalGoals} career goals.`
    }</p>

    ${matchesHtml}

    <section class="card" style="padding:20px;margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;">
        <a href="/en/birthday/${prevKey}">← ${esc(prevDay.formatted)} (${prevDay.goalsCount}G)</a>
        <a href="/en/birthday" style="font-weight:700;">All 366 Birthday Dates</a>
        <a href="/en/birthday/${nextKey}">${esc(nextDay.formatted)} (${nextDay.goalsCount}G) →</a>
      </div>
    </section>`;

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
  sitemapEntries.push(`  <url>\n    <loc>${url}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${goalsCount > 0 ? "0.7" : "0.5"}</priority>\n  </url>`);
}

// 2. Generate /en/birthday hub page with instant picker + all 12 months
const monthGroupsHtml = months
  .map((mName, idx) => {
    const mNum = String(idx + 1).padStart(2, "0");
    const mKeys = keys.filter((k) => k.startsWith(`${mNum}-`));
    const pills = mKeys
      .map((k) => {
        const d = days[k];
        const bg = d.goalsCount > 0 ? "font-weight:700;" : "opacity:0.6;";
        return `<a href="/en/birthday/${k}" style="display:inline-block;padding:6px 10px;border:1px solid var(--line);border-radius:8px;margin:3px;font-size:0.86rem;${bg}">${d.day} (${d.goalsCount}G)</a>`;
      })
      .join("");
    return `<section class="card" style="padding:18px 20px;margin-bottom:14px;">
      <h2 style="margin:0 0 10px;font-size:1.1rem;">${mName}</h2>
      <div>${pills}</div>
    </section>`;
  })
  .join("\n");

const hubMain = `
    <p class="eyebrow">Interactive Calendar <i></i> <span>${daysWithGoals} / 366 Days</span></p>
    <h1>Did Cristiano Ronaldo Score on Your Birthday?</h1>
    <p class="lede">Pick your birthday below to see every official senior goal Cristiano Ronaldo scored on your exact date across his ${totalGoals} career goals (${daysWithGoals} days with goals — ${percentDays}% of the calendar).</p>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">Instant Birthday Lookup</h2>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
        <select id="cr7-bday-m" style="padding:10px 14px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:1rem;">
          ${months.map((m, i) => `<option value="${String(i + 1).padStart(2, "0")}">${m}</option>`).join("")}
        </select>
        <select id="cr7-bday-d" style="padding:10px 14px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:1rem;">
          ${Array.from({ length: 31 }, (_, i) => `<option value="${String(i + 1).padStart(2, "0")}">${i + 1}</option>`).join("")}
        </select>
        <button type="button" onclick="(function(){var m=document.getElementById('cr7-bday-m').value,d=document.getElementById('cr7-bday-d').value;location.href='/en/birthday/'+m+'-'+d;})()" style="padding:10px 18px;border-radius:8px;border:0;background:var(--brand);color:#09090b;font-weight:800;cursor:pointer;">Check My Birthday →</button>
      </div>
    </section>

    ${monthGroupsHtml}`;

const hubHtml = buildPage({
  title: `Did Cristiano Ronaldo Score on Your Birthday? (All 366 Dates) | RonaldoStats`,
  desc: `Check if Cristiano Ronaldo scored an official goal on your birthday! Browse all 366 calendar days across his ${totalGoals} career goals (${daysWithGoals} goal days) with match details and video clips.`,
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

// 3. Keep /en/birthday hub in sitemap.xml (managed by scripts/build-sitemap.mjs)
// and avoid bloating the sitemap with 366 thin programmatic day pages while
// keeping every date page live and crawlable via the interactive hub.
console.log(`[generate-birthday-pages] Generated /en/birthday hub + ${keys.length} date pages (0-goal pages marked noindex,follow; sitemap kept focused).`);
