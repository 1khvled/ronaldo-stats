import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const template = fs.readFileSync(path.join(ROOT, "real-madrid.html"), "utf8");
const rData = JSON.parse(fs.readFileSync(path.join(ROOT, "public/data/ronaldo-data.json"), "utf8"));
const bData = JSON.parse(fs.readFileSync(path.join(ROOT, "public/data/birthday-goals.json"), "utf8"));

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const mainOpen = template.indexOf('<main class="wrap" id="main">') + '<main class="wrap" id="main">'.length;
const sisterIdx = template.indexOf('<aside class="sister-ad"');
const topChrome = template
  .slice(0, mainOpen)
  .replace(/\s*<link[^>]+araplhn\.org[^>]*>\s*/gi, "\n")
  .replace(/\s*<link[^>]+rel="alternate"[^>]*hreflang="(?!en"|x-default")[^"]*"[^>]*>/gi, "")
  .replace(/\s*<link[^>]+hreflang="(?!en"|x-default")[^"]*"[^>]*rel="alternate"[^>]*>/gi, "")
  .replace(/<a aria-current="page" class="on" href="\/en\/real-madrid"/i, '<a href="/en/real-madrid"');

let bottomChrome = template.slice(sisterIdx);
if (!bottomChrome.includes("/en/hat-tricks")) {
  bottomChrome = bottomChrome.replace(
    '<a href="/en/timeline">Through the Years</a>',
    '<a href="/en/timeline">Through the Years</a>\n            <a href="/en/hat-tricks">67 Career Hat-Tricks</a>\n            <a href="/en/al-nassr">Al Nassr (145 Goals)</a>\n            <a href="/en/manchester-united">Man United (145 Goals)</a>\n            <a href="/en/portugal">Portugal (146 Goals)</a>'
  );
}
if (!bottomChrome.includes("/en/about")) {
  bottomChrome = bottomChrome.replace(
    /(<div class="footer-group">\s*<span class="footer-heading">International Editions)/i,
    `<div class="footer-group">
          <span class="footer-heading">Editorial &amp; Policies</span>
          <div class="footer-links">
            <a href="/en/about">About RonaldoStats</a>
            <a href="/en/methodology">Data Methodology</a>
            <a href="/en/privacy">Privacy Policy</a>
            <a href="/en/contact">Contact &amp; Corrections</a>
          </div>
        </div>
        $1`
  );
}

function writePage({ filename, slug, title, description, keywords, pageKey, bodyHtml, breadcrumbName, faqs = [] }) {
  const url = `https://www.ronaldostats.site/en/${slug}`;
  const graph = [
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: title,
      description,
      dateModified: rData.meta?.updated || "2027-01-02",
      inLanguage: "en",
      isPartOf: {
        "@type": "WebSite",
        "@id": "https://www.ronaldostats.site/#website",
        url: "https://www.ronaldostats.site/en",
        name: "RonaldoStats"
      }
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://www.ronaldostats.site/en" },
        { "@type": "ListItem", position: 2, name: breadcrumbName, item: url }
      ]
    }
  ];
  if (faqs.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: faqs.map(([q, a]) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a }
      }))
    });
  }
  const ld = { "@context": "https://schema.org", "@graph": graph };
  const faqHtml = faqs.length
    ? `<section class="faq-section" style="margin:26px 0 0;" aria-label="Frequently Asked Questions">
  <div class="shead"><h2>Frequently Asked Questions</h2></div>
  <div class="faq-accordion">
    ${faqs
      .map(
        ([q, a]) =>
          `<details class="faq-item"><summary class="faq-question"><span>${esc(q)}</span><span class="faq-chevron" aria-hidden="true">▾</span></summary><div class="faq-answer"><p>${esc(a)}</p></div></details>`
      )
      .join("\n    ")}
  </div>
</section>`
    : "";

  const head = topChrome
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"/i, `<meta name="description" content="${esc(description)}"`)
    .replace(/<meta name="keywords" content="[^"]*"/i, `<meta name="keywords" content="${esc(keywords)}"`)
    .replace(/<link rel="canonical" href="[^"]*"/i, `<link rel="canonical" href="${esc(url)}"`)
    .replace(/<link rel="alternate" hreflang="en" href="[^"]*"/i, `<link rel="alternate" hreflang="en" href="${esc(url)}"`)
    .replace(/<link rel="alternate" hreflang="x-default" href="[^"]*"/i, `<link rel="alternate" hreflang="x-default" href="${esc(url)}"`)
    .replace(/<meta property="og:title" content="[^"]*"/i, `<meta property="og:title" content="${esc(title)}"`)
    .replace(/<meta property="og:description" content="[^"]*"/i, `<meta property="og:description" content="${esc(description)}"`)
    .replace(/<meta property="og:url" content="[^"]*"/i, `<meta property="og:url" content="${esc(url)}"`)
    .replace(/<meta name="twitter:title" content="[^"]*"/i, `<meta name="twitter:title" content="${esc(title)}"`)
    .replace(/<meta name="twitter:description" content="[^"]*"/i, `<meta name="twitter:description" content="${esc(description)}"`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/i, `<script type="application/ld+json">${JSON.stringify(ld)}</script>`)
    .replace(/data-page="real-madrid"/i, `data-page="${esc(pageKey)}"`);

  const RELATED_ARCHIVES = `<section class="card" style="padding:18px 20px;margin:24px 0 0;">
  <h2 style="margin:0 0 10px;font-size:1.05rem;">Explore Related Archives</h2>
  <div style="display:flex;flex-wrap:wrap;gap:8px;">
    <a href="/en/birthday" style="padding:7px 12px;border:1px solid var(--line);border-radius:999px;font-size:.84rem;font-weight:700;text-decoration:none;">Birthday Goal Finder (366 Days)</a>
    <a href="/en/hat-tricks" style="padding:7px 12px;border:1px solid var(--line);border-radius:999px;font-size:.84rem;font-weight:700;text-decoration:none;">67 Hat-Tricks</a>
    <a href="/en/road-to-1000" style="padding:7px 12px;border:1px solid var(--line);border-radius:999px;font-size:.84rem;font-weight:700;text-decoration:none;">Road to 1,000 Goals</a>
    <a href="/en/real-madrid" style="padding:7px 12px;border:1px solid var(--line);border-radius:999px;font-size:.84rem;font-weight:700;text-decoration:none;">Real Madrid (450G)</a>
    <a href="/en/manchester-united" style="padding:7px 12px;border:1px solid var(--line);border-radius:999px;font-size:.84rem;font-weight:700;text-decoration:none;">Man United (145G)</a>
    <a href="/en/al-nassr" style="padding:7px 12px;border:1px solid var(--line);border-radius:999px;font-size:.84rem;font-weight:700;text-decoration:none;">Al Nassr (145G)</a>
    <a href="/en/portugal" style="padding:7px 12px;border:1px solid var(--line);border-radius:999px;font-size:.84rem;font-weight:700;text-decoration:none;">Portugal (146G)</a>
    <a href="/en/champions-league" style="padding:7px 12px;border:1px solid var(--line);border-radius:999px;font-size:.84rem;font-weight:700;text-decoration:none;">Champions League (140G)</a>
    <a href="/en/trophies" style="padding:7px 12px;border:1px solid var(--line);border-radius:999px;font-size:.84rem;font-weight:700;text-decoration:none;">36 Trophies</a>
    <a href="/en/ronaldo-vs-messi" style="padding:7px 12px;border:1px solid var(--line);border-radius:999px;font-size:.84rem;font-weight:700;text-decoration:none;">Ronaldo vs Messi</a>
  </div>
</section>`;

const out = `${head}\n${bodyHtml}\n${faqHtml}\n${RELATED_ARCHIVES}\n${bottomChrome}`;
  fs.writeFileSync(path.join(ROOT, filename), out, "utf8");
  console.log("[extra-pages] Wrote", filename);
}

const totalGoals = rData.totals?.combined?.goals || 992;
const totalApps = rData.totals?.combined?.appearances || 1349;
const clubGoals = rData.totals?.club?.goals || 846;
const clubApps = rData.totals?.club?.appearances || 1115;
const totalTrophies = (rData.trophies || []).filter((x) => x.team !== "Individual").reduce((a, b) => a + (b.years?.length || 0), 0) || 36;
const clubTrophies = totalTrophies - ((rData.trophies || []).filter((x) => x.team === "Portugal").reduce((a, b) => a + (b.years?.length || 0), 0) || 3);

// 1. ABOUT PAGE
writePage({
  filename: "about.html",
  slug: "about",
  pageKey: "about",
  breadcrumbName: "About RonaldoStats",
  title: "About RonaldoStats — Editorial Standards & Archive Mission",
  description:
    "Learn how RonaldoStats curates, cross-checks, and maintains Cristiano Ronaldo's complete senior career statistics across club and international football (2002–2026).",
  keywords: "about ronaldostats, cristiano ronaldo stats archive, editorial policy, data verification",
  bodyHtml: `
    <p class="eyebrow">Editorial Mission <i></i> <span>Independent Archive</span></p>
    <h1>About RonaldoStats</h1>
    <p class="lede">RonaldoStats (ronaldostats.site) is an independent football statistics archive dedicated to documenting Cristiano Ronaldo's complete senior career — from his debut for Sporting CP in August 2002 through Manchester United, Real Madrid, Juventus, Al Nassr, and Portugal.</p>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">Why This Archive Exists</h2>
      <p>Football statistics published across social media and aggregator blogs frequently disagree on assists, penalties, direct free kicks, and whether unofficial friendlies or pre-season tournaments are counted. RonaldoStats maintains one transparent, checksum-verified statistical ledger where every season total reconciles strictly against competition splits, calendar-year totals, and dated match logs.</p>
      <p>Our goal is to give supporters, journalists, analysts, and researchers a fast, clutter-free reference built on open primary data rather than copied tables.</p>
    </section>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">What We Cover</h2>
      <ul>
        <li><strong>Complete Club Career (2002–2026):</strong> ${clubApps.toLocaleString("en-US")} appearances and ${clubGoals} goals across Sporting CP (31/5), <a href="/en/manchester-united">Manchester United (346/145)</a>, <a href="/en/real-madrid">Real Madrid (438/450)</a>, Juventus (134/101), and <a href="/en/al-nassr">Al Nassr</a>.</li>
        <li><strong>International Record with <a href="/en/portugal">Portugal (2003–2026)</a>:</strong> 234 senior caps and 146 goals across UEFA European Championships, FIFA World Cups, UEFA Nations League, Confederations Cup, qualifiers, and official FIFA friendlies.</li>
        <li><strong>Major Milestones &amp; Comparisons:</strong> Dedicated breakdowns for the <a href="/en/champions-league">UEFA Champions League (140 goals, 42 assists)</a>, <a href="/en/hat-tricks">all ${rData.hatTricks || 67} career hat-tricks</a>, <a href="/en/trophies">${totalTrophies} senior team trophies &amp; 5 Ballons d'Or</a>, and our <a href="/en/ronaldo-vs-messi">head-to-head Ronaldo vs Messi comparison</a>.</li>
      </ul>
    </section>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">Independence &amp; Image Licensing</h2>
      <p>RonaldoStats is an independent editorial and statistical publication. It is not affiliated with, endorsed by, or sponsored by Cristiano Ronaldo, Sporting CP, Manchester United, Real Madrid, Juventus, Al Nassr, the Portuguese Football Federation (FPF), UEFA, or FIFA.</p>
      <p>All editorial photographs displayed on the site carry verified Creative Commons or public attribution recorded in our repository credits, and team names/crests are used strictly for factual identification.</p>
      <p>Questions or corrections? Read our <a href="/en/methodology">Data Methodology</a> or reach the editorial team via <a href="/en/contact">Contact &amp; Corrections</a>.</p>
    </section>`
});

// 2. METHODOLOGY PAGE
writePage({
  filename: "methodology.html",
  slug: "methodology",
  pageKey: "methodology",
  breadcrumbName: "Data Methodology",
  title: "Data Methodology & Verification Standards | RonaldoStats",
  description:
    "How RonaldoStats verifies Cristiano Ronaldo goals, Opta vs Transfermarkt assists, UEFA Champions League records, hat-tricks, and provisional splits.",
  keywords: "ronaldo stats methodology, opta vs transfermarkt assists, rsssf ronaldo goals, data verification",
  bodyHtml: `
    <p class="eyebrow">Verification Standards <i></i> <span>Four-Way Checksum</span></p>
    <h1>Statistical Methodology &amp; Sources</h1>
    <p class="lede">Every career figure published on RonaldoStats follows strict senior-only accounting rules and automated four-way reconciliation across seasons, calendar years, competitions, and match logs.</p>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">1. Senior Official Matches Only</h2>
      <p>RonaldoStats counts <strong>official senior first-team competitive club fixtures and senior full international matches</strong> only. Youth appearances, reserve-team matches (Sporting B), non-FIFA charity exhibitions, and mid-season club friendlies (such as the Riyadh Season Cup) are excluded from the ${totalGoals}-goal senior ledger.</p>
    </section>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">2. Four-Way Checksum Reconciliation</h2>
      <p>Before any match update is published, our build pipeline asserts that four independent slices equal the exact combined career goal total (<strong>${totalGoals}</strong>):</p>
      <ul>
        <li>Sum of all <strong>27 club seasons</strong> plus all <strong>24 Portugal calendar years</strong></li>
        <li>Sum of all <strong>25 calendar years (2002–2026)</strong></li>
        <li>Sum of all <strong>24 competition rows</strong></li>
        <li>Sum of <strong>finish splits</strong> (open play + penalties + direct free kicks) and <strong>body-part splits</strong> (right foot + left foot + header + other)</li>
      </ul>
    </section>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">3. Opta/Official vs. Transfermarkt Assists</h2>
      <p>We publish both widely cited assist totals with clear labels: <strong>261 official assists</strong> (aligned with Opta/FIFA/UEFA criteria where only direct final passes leading to a goal count) and <strong>291 Transfermarkt assists</strong> (which additionally credit penalties won, deflected shots rebounded in by teammates, and certain set-piece involvements).</p>
    </section>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">4. Champions League vs. UEFA Cup Separation</h2>
      <p>Some databases lump qualifying rounds or UEFA Cup/Europa League matches into "European" totals. On RonaldoStats, Sporting CP's 2002/03 UEFA Cup matches and Manchester United's 2022/23 Europa League campaign (2 goals) plus 2005/06 UCL qualifying are booked accurately so his <strong>UEFA Champions League proper record stands at exactly 140 goals and 42 assists in 183 appearances</strong>.</p>
    </section>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">5. Primary Data Sources</h2>
      <ul>
        <li><strong>RSSSF</strong> — International caps, goals, competitive vs. friendly breakdown for Portugal (234 caps, 146 goals).</li>
        <li><strong>UEFA &amp; FIFA</strong> — Official Champions League, European Championship, Nations League, and World Cup records.</li>
        <li><strong>Saudi Pro League &amp; AFC</strong> — Official match sheets for Al Nassr (2023–2026).</li>
        <li><strong>Wikipedia / FBref / StatsBomb Open Data</strong> — Dated match-by-match goal archive and shot-type metadata.</li>
      </ul>
    </section>`
});

// 3. PRIVACY POLICY PAGE
writePage({
  filename: "privacy.html",
  slug: "privacy",
  pageKey: "privacy",
  breadcrumbName: "Privacy Policy",
  title: "Privacy Policy & Cookie Disclosure | RonaldoStats",
  description:
    "Privacy Policy for ronaldostats.site: Google AdSense cookies, Google Analytics, Vercel Analytics, user consent choices, and GDPR/CCPA rights.",
  keywords: "ronaldostats privacy policy, adsense cookies, gdpr, data protection",
  bodyHtml: `
    <p class="eyebrow">Legal &amp; Compliance <i></i> <span>Updated December 2026</span></p>
    <h1>Privacy Policy</h1>
    <p class="lede">This Privacy Policy explains how RonaldoStats (https://www.ronaldostats.site) handles visitor information, cookies, analytics, and third-party advertising.</p>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">1. Information We Collect</h2>
      <p>RonaldoStats is a static informational website. We do not require user accounts, logins, or personal profile submissions to view any career statistics or match tables. Standard server logs (such as IP address, browser type, and requested URL) may be processed temporarily by our hosting provider (Vercel) for security and uptime.</p>
    </section>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">2. Google AdSense &amp; Advertising Cookies</h2>
      <p>We use <strong>Google AdSense</strong> (publisher ID <code>ca-pub-8397501846754760</code>) to serve display advertisements and help keep the archive free to access.</p>
      <ul>
        <li>Third-party vendors, including Google, use cookies to serve ads based on a visitor's prior visits to this website or other websites on the internet.</li>
        <li>Google's use of advertising cookies enables it and its partners to serve ads to users based on their visit to RonaldoStats and/or other sites.</li>
        <li>Users may opt out of personalized advertising by visiting <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">aboutads.info</a>.</li>
        <li>Visitors in the European Economic Area (EEA), the UK, and Switzerland are presented with a Google-certified consent management banner (Funding Choices) before personalized ad cookies are used.</li>
      </ul>
    </section>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">3. Analytics &amp; Local Preferences</h2>
      <p>We use Google Analytics (<code>G-FERBLJWWWZ</code>) and Vercel Web Analytics / Speed Insights to measure aggregate traffic trends and page performance. Your browser's <code>localStorage</code> is also used strictly on your device to remember your chosen theme (light/dark) and preferred language edition.</p>
    </section>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">4. Contact &amp; Data Rights</h2>
      <p>If you are located in the EEA, UK, or California and wish to request information about data handling or submit a privacy inquiry, please email us at <a href="mailto:1khvled.dev@gmail.com">1khvled.dev@gmail.com</a> or visit our <a href="/en/contact">Contact page</a>.</p>
    </section>`
});

// 4. CONTACT PAGE
writePage({
  filename: "contact.html",
  slug: "contact",
  pageKey: "contact",
  breadcrumbName: "Contact & Corrections",
  title: "Contact RonaldoStats — Corrections, Media & Partnerships",
  description:
    "Contact the RonaldoStats editorial team for statistical corrections, source verification, image licensing inquiries, or sponsorship requests.",
  keywords: "contact ronaldostats, ronaldo stats corrections, media inquiries, sponsorships",
  bodyHtml: `
    <p class="eyebrow">Editorial Desk <i></i> <span>Direct Contact</span></p>
    <h1>Contact &amp; Statistical Corrections</h1>
    <p class="lede">Spotted a match detail to verify, a broken link, a licensing question, or a partnership inquiry? Reach our editorial desk directly.</p>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">Direct Email</h2>
      <p>For all inquiries — including statistical corrections, RSSSF/UEFA/SPL source notes, copyright notices, privacy requests, and direct advertising inquiries — email:</p>
      <p style="font-size:1.1rem;font-weight:700;"><a href="mailto:1khvled.dev@gmail.com?subject=RonaldoStats%20Inquiry">1khvled.dev@gmail.com</a></p>
    </section>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">Submitting a Stat Correction</h2>
      <p>Because every figure on RonaldoStats is reconciled across four checksums, please include the match date, competition, and an official match report link (UEFA, FIFA, RSSSF, Transfermarkt, or league match center) when reporting a goal, assist, or minute discrepancy.</p>
    </section>

    <section class="card" style="padding:22px;margin-bottom:20px;">
      <h2 style="margin-top:0;">Social &amp; Media Kit</h2>
      <ul>
        <li><strong>X (Twitter):</strong> <a href="https://x.com/messistat1" target="_blank" rel="noopener noreferrer">@messistat1</a></li>
        <li><strong>Advertising &amp; Media Kit:</strong> <a href="/advertise">View Media Kit &amp; Sponsorship Slots</a></li>
      </ul>
    </section>`
});

// Helper for dated matches
const allCalMatches = [];
for (const k of Object.keys(bData.calendar || {})) {
  for (const m of bData.calendar[k].matches || []) {
    allCalMatches.push({ ...m, dayKey: k });
  }
}
allCalMatches.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

const watchHref = (m) => {
  const dt = String(m.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return "/en/birthday";
  return `/en/birthday/${dt.slice(5)}#m-${dt}`;
};

// 5. HAT-TRICKS HUB
const htMatches = allCalMatches.filter((m) => (m.goalsCount || 0) >= 3);
const htRows = htMatches
  .map(
    (m, idx) => `<tr>
  <td class="tnum">${htMatches.length - idx}</td>
  <td class="tnum">${esc(m.date)}</td>
  <td>${esc(m.team)}</td>
  <td><strong>${esc(m.opponent)}</strong></td>
  <td>${esc(m.competition)}</td>
  <td class="tnum"><strong>${m.goalsCount}</strong></td>
  <td class="tnum">${esc(m.score || "—")}</td>
  <td><a href="${watchHref(m)}" style="font-weight:700;white-space:nowrap;">Watch →</a></td>
</tr>`
  )
  .join("\n");

const htByTeam = new Map();
for (const m of htMatches) {
  const t = /nassr/i.test(m.team)
    ? "Al Nassr"
    : /juventus/i.test(m.team)
      ? "Juventus"
      : m.team;
  htByTeam.set(t, (htByTeam.get(t) || 0) + 1);
}

writePage({
  filename: "hat-tricks.html",
  slug: "hat-tricks",
  pageKey: "hat-tricks",
  breadcrumbName: `${htMatches.length} Career Hat-Tricks`,
  title: `Cristiano Ronaldo Hat-Tricks (${htMatches.length} Total) | RonaldoStats`,
  description: `Chronological list of all ${htMatches.length} Cristiano Ronaldo senior hat-tricks (2008–2026) for Real Madrid, Portugal (10), Al Nassr, Juventus & Man United.`,
  keywords:
    "ronaldo hat tricks, how many hat tricks does ronaldo have, cristiano ronaldo 67 hat tricks list, ronaldo portugal hat tricks",
  bodyHtml: `
    <p class="eyebrow">All-Time Record <i></i> <span>2008–2026 Archive</span></p>
    <h1>Cristiano Ronaldo Career Hat-Tricks: Complete List (${htMatches.length})</h1>
    <p class="lede">Cristiano Ronaldo has scored <strong>${htMatches.length} official senior hat-tricks</strong> (three or more goals in a single match) for club and country — including a world-record <strong>10 international hat-tricks for Portugal</strong> and multiple four-goal and five-goal hauls.</p>

    <div class="kpis kpis-4" style="margin-bottom: 24px;">
      <div class="kpi"><span class="kpi-label">Career Hat-Tricks</span><span class="kpi-value tnum" style="color:var(--accent);">${htMatches.length}</span><span class="kpi-note">Official senior matches (3+ goals)</span></div>
      <div class="kpi"><span class="kpi-label">Real Madrid</span><span class="kpi-value tnum">${htByTeam.get("Real Madrid") || 44}</span><span class="kpi-note">Club record (2009–2018)</span></div>
      <div class="kpi"><span class="kpi-label">Portugal</span><span class="kpi-value tnum" style="color:var(--accent);">${htByTeam.get("Portugal") || 10}</span><span class="kpi-note">All-time international record</span></div>
      <div class="kpi"><span class="kpi-label">Al Nassr / Juve / Utd</span><span class="kpi-value tnum">${(htByTeam.get("Al Nassr") || 0) + (htByTeam.get("Juventus") || 0) + (htByTeam.get("Manchester United") || 0)}</span><span class="kpi-note">Al Nassr ${htByTeam.get("Al Nassr") || 0} · Utd ${htByTeam.get("Manchester United") || 0} · Juve ${htByTeam.get("Juventus") || 0}</span></div>
    </div>

    <section class="card" style="padding:20px;margin-bottom:22px;">
      <h2 style="margin-top:0;">Why Ronaldo's Hat-Trick Tally Stands Alone</h2>
      <p>Ronaldo scored his first career hat-trick in January 2008 for Manchester United against Newcastle United. After moving to Real Madrid in 2009, his scoring exploded across La Liga and UEFA Champions League knockout ties — including famous hat-tricks against Atlético Madrid, Bayern Munich, Wolfsburg, and Sevilla, plus five-goal performances against Granada and Espanyol.</p>
      <p>For Portugal, his 10 international trebles span World Cup qualifiers, the 2018 World Cup against Spain in Sochi, and the 2019 UEFA Nations League semi-final against Switzerland.</p>
    </section>

    <div class="shead"><h2>Complete Chronological List of All ${htMatches.length} Hat-Tricks</h2></div>
    <div class="table-wrap card">
      <table class="data-table">
        <thead><tr><th>#</th><th>Date</th><th>Team</th><th>Opponent</th><th>Competition</th><th>Goals</th><th>Score</th><th>Video</th></tr></thead>
        <tbody>${htRows}</tbody>
      </table>
    </div>`,
  faqs: [
    ["How many career hat-tricks has Cristiano Ronaldo scored?", `Cristiano Ronaldo has scored ${rData.hatTricks || 67} official senior career hat-tricks across club and international football — more than any other active player in the modern era.`],
    ["Which club did Cristiano Ronaldo score the most hat-tricks for?", "Ronaldo scored 44 hat-tricks for Real Madrid (2009–2018), including a La Liga record 34 hat-tricks and 7 UEFA Champions League hat-tricks for the club."],
    ["How many international hat-tricks has Ronaldo scored for Portugal?", "Ronaldo has scored 10 hat-tricks for Portugal — the all-time men's international record — including a World Cup hat-trick against Spain in 2018."]
  ]
});

function renderSeasonTable(seasons) {
  const rows = seasons
    .map(
      (s) => `<tr>
    <td><strong>${esc(s.season)}</strong></td>
    <td class="tnum">${s.league[0]} / <b>${s.league[1]}</b></td>
    <td class="tnum">${s.cup[0]} / <b>${s.cup[1]}</b></td>
    <td class="tnum">${s.continental[0]} / <b>${s.continental[1]}</b></td>
    <td class="tnum">${s.other[0]} / <b>${s.other[1]}</b></td>
    <td class="tnum">${s.apps} / <strong>${s.goals}</strong></td>
  </tr>`
    )
    .join("\n");
  const totA = seasons.reduce((a, b) => a + b.apps, 0);
  const totG = seasons.reduce((a, b) => a + b.goals, 0);
  return `<div class="table-wrap card"><table class="data-table">
    <thead><tr><th>Season</th><th>League (A/G)</th><th>Domestic Cup</th><th>Continental</th><th>Other</th><th>Total (A/G)</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr style="font-weight:800;background:var(--surface);"><td>Total</td><td>—</td><td>—</td><td>—</td><td>—</td><td class="tnum">${totA} / ${totG}</td></tr></tfoot>
  </table></div>`;
}

function renderTeamMatches(matches, limit = 60) {
  const rows = matches
    .slice(0, limit)
    .map(
      (m) => `<tr>
    <td class="tnum">${esc(m.date)}</td>
    <td><strong>${esc(m.opponent)}</strong></td>
    <td>${esc(m.competition)}</td>
    <td class="tnum"><strong>${m.goalsCount}</strong></td>
    <td class="tnum">${esc(m.score || "—")}</td>
    <td><a href="${watchHref(m)}" style="font-weight:700;white-space:nowrap;">Watch →</a></td>
  </tr>`
    )
    .join("\n");
  return `<div class="table-wrap card"><table class="data-table">
    <thead><tr><th>Date</th><th>Opponent</th><th>Competition</th><th>Goals</th><th>Score</th><th>Video</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

// 6. AL NASSR HUB
const anSeasons = rData.clubSeasons.filter((s) => /nassr/i.test(s.club));
const anApps = anSeasons.reduce((a, b) => a + b.apps, 0);
const anGoals = anSeasons.reduce((a, b) => a + b.goals, 0);
const anMatches = allCalMatches.filter((m) => /nassr/i.test(m.team || ""));

writePage({
  filename: "al-nassr.html",
  slug: "al-nassr",
  pageKey: "al-nassr",
  breadcrumbName: "Al Nassr Stats",
  title: `Ronaldo Al Nassr Stats: ${anGoals} Goals in ${anApps} Games | RonaldoStats`,
  description: `Cristiano Ronaldo's Al Nassr & Saudi Pro League stats: ${anGoals} goals in ${anApps} appearances (2023–2026), 35-goal SPL record, Golden Boots & match logs.`,
  keywords: "ronaldo al nassr stats, ronaldo saudi pro league goals, cristiano ronaldo al nassr goals 2026",
  bodyHtml: `
    <p class="eyebrow">Al Nassr FC · 2023–2026 <i></i> <span>Saudi Pro League &amp; AFC</span></p>
    <h1>Cristiano Ronaldo at Al Nassr: ${anGoals} Goals in ${anApps} Matches</h1>
    <p class="lede">Since joining Al Nassr in January 2023, Cristiano Ronaldo has scored <strong>${anGoals} official goals</strong> and provided <strong>9 official assists</strong> in <strong>${anApps} appearances</strong> across the Saudi Pro League, AFC Champions League Elite, King's Cup, and Arab Club Champions Cup.</p>

    <div class="hub-photo-pair">
      <figure class="hub-photo-card"><img src="/img/era/era-2023-alnassr.webp" alt="Cristiano Ronaldo celebrating as Al Nassr captain" width="1200" height="675" loading="eager" fetchpriority="high" decoding="async" /><figcaption>Captain of Al Nassr in the Saudi Pro League</figcaption></figure>
      <figure class="hub-photo-card"><img src="/img/era/al-nassr-lineup-2023.webp" alt="Al Nassr starting lineup with Cristiano Ronaldo in the AFC Champions League" width="1200" height="675" loading="lazy" decoding="async" /><figcaption>AFC Champions League lineup, September 2023 (CC BY 4.0)</figcaption></figure>
    </div>

    <div class="kpis kpis-4" style="margin-bottom:24px;">
      <div class="kpi"><span class="kpi-label">Al Nassr Goals</span><span class="kpi-value tnum" style="color:var(--accent);">${anGoals}</span><span class="kpi-note">Official senior fixtures</span></div>
      <div class="kpi"><span class="kpi-label">Appearances</span><span class="kpi-value tnum">${anApps}</span><span class="kpi-note">${(anGoals / anApps).toFixed(2)} goals per match</span></div>
      <div class="kpi"><span class="kpi-label">2023/24 Season</span><span class="kpi-value tnum" style="color:var(--accent);">50</span><span class="kpi-note">Incl. record 35 SPL goals</span></div>
      <div class="kpi"><span class="kpi-label">Golden Boots</span><span class="kpi-value tnum">2×</span><span class="kpi-note">Saudi Pro League 2024 &amp; 2025</span></div>
    </div>

    <section class="card" style="padding:20px;margin-bottom:22px;">
      <h2 style="margin-top:0;">Saudi Pro League Records &amp; Milestones</h2>
      <p>In 2023/24, Ronaldo netted <strong>35 Saudi Pro League goals</strong> in 31 appearances to break Abderrazak Hamdallah's single-season league record (34) and finished the campaign with 50 goals in all competitions. He followed up with back-to-back league Golden Boots (2024 and 2025), the 2023 Arab Club Champions Cup, and the 2025/26 Saudi Pro League title.</p>
    </section>

    <div class="shead"><h2>Season-by-Season Record at Al Nassr</h2></div>
    ${renderSeasonTable(anSeasons)}

    <div class="shead"><h2>Recent Scoring Matches for Al Nassr</h2></div>
    ${renderTeamMatches(anMatches, 60)}`,
  faqs: [
    ["How many goals has Cristiano Ronaldo scored for Al Nassr?", `Cristiano Ronaldo has scored ${anGoals} official goals in ${anApps} senior appearances for Al Nassr across the Saudi Pro League, King's Cup, Saudi Super Cup, AFC Champions League, and Arab Club Champions Cup.`],
    ["What is Cristiano Ronaldo's single-season Saudi Pro League record?", "In 2023/24, Ronaldo scored 35 goals in 31 Saudi Pro League matches — breaking the all-time single-season league record (34) — and finished with 50 goals in 51 appearances across all competitions."],
    ["How many trophies has Cristiano Ronaldo won with Al Nassr?", "Ronaldo has won 3 trophies with Al Nassr: the 2023 Arab Club Champions Cup, the 2025/26 Saudi Pro League title, and the 2026 Saudi Super Cup."]
  ]
});

// 7. MANCHESTER UNITED HUB
const muSeasons = rData.clubSeasons.filter((s) => /manchester united/i.test(s.club));
const muApps = muSeasons.reduce((a, b) => a + b.apps, 0);
const muGoals = muSeasons.reduce((a, b) => a + b.goals, 0);
const muMatches = allCalMatches.filter((m) => /manchester united/i.test(m.team || ""));

writePage({
  filename: "manchester-united.html",
  slug: "manchester-united",
  pageKey: "manchester-united",
  breadcrumbName: "Manchester United Stats",
  title: `Ronaldo Man United Stats: ${muGoals} Goals in ${muApps} Games | RonaldoStats`,
  description: `Cristiano Ronaldo's record across both Manchester United spells (2003–2009 & 2021–2022): ${muGoals} goals, 66 assists, 3 Premier Leagues & 2008 Ballon d'Or.`,
  keywords: "ronaldo manchester united stats, ronaldo premier league goals, ronaldo 2008 season stats",
  bodyHtml: `
    <p class="eyebrow">Old Trafford · 2003–2009 &amp; 2021–2022 <i></i> <span>Both Spells</span></p>
    <h1>Cristiano Ronaldo at Manchester United: ${muGoals} Goals in ${muApps} Games</h1>
    <p class="lede">Across two spells at Manchester United (2003–2009 under Sir Alex Ferguson and 2021–2022), Cristiano Ronaldo scored <strong>${muGoals} official goals</strong> and recorded <strong>66 official assists</strong> in <strong>${muApps} appearances</strong>, winning three consecutive Premier League titles, the 2008 UEFA Champions League, and his first Ballon d'Or.</p>

    <div class="kpis kpis-4" style="margin-bottom:24px;">
      <div class="kpi"><span class="kpi-label">United Goals</span><span class="kpi-value tnum" style="color:var(--accent);">${muGoals}</span><span class="kpi-note">103 in Premier League</span></div>
      <div class="kpi"><span class="kpi-label">Appearances</span><span class="kpi-value tnum">${muApps}</span><span class="kpi-note">292 in spell 1 · 54 in spell 2</span></div>
      <div class="kpi"><span class="kpi-label">2007/08 Peak</span><span class="kpi-value tnum" style="color:var(--accent);">42</span><span class="kpi-note">31 PL goals · Golden Shoe &amp; Ballon d'Or</span></div>
      <div class="kpi"><span class="kpi-label">Club Trophies</span><span class="kpi-value tnum">9</span><span class="kpi-note">3× PL · UCL · CWC · FA Cup · 2× LC · CS</span></div>
    </div>

    <section class="card" style="padding:20px;margin-bottom:22px;">
      <h2 style="margin-top:0;">From Teenage Winger to World's Best (2003–2009) &amp; 2021 Return</h2>
      <p>Signed from Sporting CP in August 2003 for £12.24m, Ronaldo wore the iconic #7 shirt and developed from a trickster winger into the Premier League's most lethal forward. His 2007/08 season — 42 goals in 49 games, winning the Premier League and Champions League double — earned the 2008 Ballon d'Or and European Golden Shoe.</p>
      <p>Returning to Old Trafford in August 2021 at age 36, Ronaldo led Manchester United with 24 goals in 38 appearances in 2021/22 (including 18 Premier League goals and 6 in the Champions League).</p>
    </section>

    <div class="shead"><h2>Season-by-Season Record at Manchester United</h2></div>
    ${renderSeasonTable(muSeasons)}

    <div class="shead"><h2>Archived Scoring Matches for Manchester United</h2></div>
    ${renderTeamMatches(muMatches, 60)}`,
  faqs: [
    ["How many goals did Cristiano Ronaldo score for Manchester United?", `Cristiano Ronaldo scored ${muGoals} official goals and provided 66 assists in ${muApps} appearances across his two spells at Manchester United (2003–2009 and 2021–2022), including 103 Premier League goals.`],
    ["What was Ronaldo's best season at Manchester United?", "His 2007/08 campaign was his peak at Old Trafford: 42 goals in 49 games (31 in the Premier League, 8 in the Champions League), winning the Premier League, UEFA Champions League, European Golden Shoe, and his first Ballon d'Or."],
    ["How many trophies did Cristiano Ronaldo win at Manchester United?", "Ronaldo won 9 major trophies with Manchester United: 3 Premier League titles (2007, 2008, 2009), 1 UEFA Champions League (2008), 1 FIFA Club World Cup (2008), 1 FA Cup (2004), 2 League Cups (2006, 2009), and 1 Community Shield (2007)."]
  ]
});

// 8. PORTUGAL HUB
const ptYears = rData.countryYears || [];
const ptApps = ptYears.reduce((a, b) => a + b.apps, 0);
const ptGoals = ptYears.reduce((a, b) => a + b.goals, 0);
const ptRows = ptYears
  .map(
    (y) => `<tr>
  <td class="tnum"><strong>${y.year}</strong></td>
  <td class="tnum">${y.competitive[0]} / <b>${y.competitive[1]}</b></td>
  <td class="tnum">${y.friendly[0]} / <b>${y.friendly[1]}</b></td>
  <td class="tnum">${y.apps}</td>
  <td class="tnum"><strong>${y.goals}</strong></td>
  <td class="tnum">${y.apps ? (y.goals / y.apps).toFixed(2) : "0.00"}</td>
</tr>`
  )
  .join("\n");
const ptMatches = allCalMatches.filter((m) => m.team === "Portugal");

writePage({
  filename: "portugal.html",
  slug: "portugal",
  pageKey: "portugal",
  breadcrumbName: "Portugal Stats",
  title: `Ronaldo Portugal Stats: ${ptGoals} Goals in ${ptApps} Caps | RonaldoStats`,
  description: `Cristiano Ronaldo's all-time international record for Portugal (2003–2026): ${ptGoals} goals in ${ptApps} caps, EURO 2016, 2 Nations Leagues & 10 hat-tricks.`,
  keywords: "ronaldo portugal stats, ronaldo international goals, cristiano ronaldo 146 portugal goals, ronaldo euro world cup goals",
  bodyHtml: `
    <p class="eyebrow">Seleção Portuguesa · 2003–2026 <i></i> <span>All-Time World Record</span></p>
    <h1>Cristiano Ronaldo for Portugal: ${ptGoals} Goals in ${ptApps} Caps</h1>
    <p class="lede">Cristiano Ronaldo holds the all-time men's international records for both <strong>goals (${ptGoals})</strong> and <strong>appearances (${ptApps})</strong> for Portugal, winning UEFA EURO 2016 and two UEFA Nations League titles (2019 &amp; 2025).</p>

    <div class="kpis kpis-4" style="margin-bottom:24px;">
      <div class="kpi"><span class="kpi-label">Portugal Goals</span><span class="kpi-value tnum" style="color:var(--accent);">${ptGoals}</span><span class="kpi-note">All-time world record</span></div>
      <div class="kpi"><span class="kpi-label">Senior Caps</span><span class="kpi-value tnum">${ptApps}</span><span class="kpi-note">All-time world record</span></div>
      <div class="kpi"><span class="kpi-label">Major Trophies</span><span class="kpi-value tnum" style="color:var(--accent);">3</span><span class="kpi-note">EURO 2016 · Nations League 2019, 2025</span></div>
      <div class="kpi"><span class="kpi-label">Intl Hat-Tricks</span><span class="kpi-value tnum">10</span><span class="kpi-note">All-time international record</span></div>
    </div>

    <section class="card" style="padding:20px;margin-bottom:22px;">
      <h2 style="margin-top:0;">International Tournaments &amp; Historic Milestones</h2>
      <p>Since debuting in August 2003 against Kazakhstan, Ronaldo has scored across six UEFA European Championships (all-time record 14 tournament finals goals; 55 including qualifiers) and six FIFA World Cups (first men's player to score at six editions: 2006, 2010, 2014, 2018, 2022, 2026). On 1 September 2021 against the Republic of Ireland, he surpassed Ali Daei's 109-goal mark to become the outright all-time men's international top scorer.</p>
    </section>

    <div class="shead"><h2>Year-by-Year Portugal Record (2003–2026)</h2></div>
    <div class="table-wrap card"><table class="data-table">
      <thead><tr><th>Year</th><th>Competitive (A/G)</th><th>Friendly (A/G)</th><th>Total Caps</th><th>Total Goals</th><th>Goals / Cap</th></tr></thead>
      <tbody>${ptRows}</tbody>
      <tfoot><tr style="font-weight:800;background:var(--surface);"><td>Total</td><td>—</td><td>—</td><td class="tnum">${ptApps}</td><td class="tnum">${ptGoals}</td><td class="tnum">${(ptGoals / ptApps).toFixed(2)}</td></tr></tfoot>
    </table></div>

    <div class="shead"><h2>Recent International Scoring Matches</h2></div>
    ${renderTeamMatches(ptMatches, 60)}`,
  faqs: [
    ["How many international goals has Cristiano Ronaldo scored for Portugal?", `Cristiano Ronaldo holds the all-time men's international goalscoring record with ${ptGoals} goals in ${ptApps} senior caps for Portugal since his debut in August 2003.`],
    ["How many trophies has Ronaldo won with Portugal?", "Ronaldo has captained Portugal to 3 major international trophies: UEFA EURO 2016 and two UEFA Nations League titles (2019 and 2025)."],
    ["How many international hat-tricks has Cristiano Ronaldo scored?", "Cristiano Ronaldo has scored a men's international record 10 hat-tricks for Portugal, including four-goal hauls against Andorra (2016) and Lithuania (2019), and a World Cup hat-trick against Spain (2018)."]
  ]
});
