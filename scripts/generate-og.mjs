/**
 * Broadcast-grade Dynamic Open Graph / Twitter Card Generator (scripts/generate-og.mjs)
 *
 * Generates public/img/og-ronaldo.jpg and public/img/og-ronaldo.webp (1200x630)
 * using 100% Node-native @resvg/resvg-js + sharp (zero Python/Pillow dependency).
 * Runs identically on Windows, GitHub Actions, and Vercel.
 *
 * All content sits safely above y=530 so X/Twitter's bottom title overlay never
 * covers stats or branding.
 */
import { readFileSync, writeFileSync, existsSync, copyFileSync, readdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dataPath = join(root, "public", "data", "ronaldo-data.json");

if (!existsSync(dataPath)) {
  console.error("[generate-og] Missing ronaldo-data.json at:", dataPath);
  process.exit(1);
}

const data = JSON.parse(readFileSync(dataPath, "utf8"));
const totalGoals = data.totals?.combined?.goals || 991;
const totalApps = data.totals?.combined?.appearances || 1348;
const totalAssists = data.totals?.assists?.official || 261;
const countryGoals = data.totals?.country?.goals || 146;
const countryApps = data.totals?.country?.appearances || 234;
const goalsPerGame = (totalGoals / Math.max(1, totalApps)).toFixed(2);
const toThousand = Math.max(0, 1000 - totalGoals);

const clubs = {};
for (const s of data.clubSeasons || []) clubs[s.club] = (clubs[s.club] || 0) + s.goals;

const segments = [
  { name: "Real Madrid", short: "Real Madrid", goals: clubs["Real Madrid"] || 450, color: "#F5C542" },
  { name: "Portugal", short: "Portugal", goals: countryGoals, color: "#10B981" },
  { name: "Man United", short: "Man Utd", goals: clubs["Manchester United"] || 145, color: "#EF4444" },
  { name: "Al Nassr", short: "Al Nassr", goals: clubs["Al Nassr"] || 144, color: "#FACC15" },
  { name: "Juventus", short: "Juventus", goals: clubs["Juventus"] || 101, color: "#E2E8F0" },
  { name: "Sporting CP", short: "Sporting", goals: clubs["Sporting CP"] || 5, color: "#22C55E" },
].filter((s) => s.goals > 0);

const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
let updated = new Date();
if (data.meta?.updated) {
  const p = data.meta.updated.split("-");
  if (p.length === 3) updated = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
}
const formattedDate = `${updated.getUTCDate()} ${months[updated.getUTCMonth()]} ${updated.getUTCFullYear()}`;
const formattedApps = totalApps.toLocaleString("en-US");

const W = 1200;
const H = 630;

// Build proportional bar segments (x=64, w=660)
const barX = 64;
const barY = 336;
const barW = 660;
const barH = 11;
let curX = barX;
const barRects = segments
  .map((seg, idx) => {
    const rawW = Math.max(8, Math.round((barW * seg.goals) / Math.max(1, totalGoals)));
    const w = idx === segments.length - 1 ? Math.max(4, barX + barW - curX) : Math.min(rawW, barX + barW - curX);
    const rect = `<rect x="${curX}" y="${barY}" width="${Math.max(0, w - 2)}" height="${barH}" rx="4" fill="${seg.color}"/>`;
    curX += w;
    return rect;
  })
  .join("\n");

// Club legend dots + numbers
const legendItems = segments
  .slice(0, 5)
  .map((seg, i) => {
    const lx = 64 + i * 134;
    return `
      <circle cx="${lx + 5}" cy="368" r="4.5" fill="${seg.color}"/>
      <text x="${lx + 16}" y="373" font-family="Plus Jakarta Sans" font-size="16" font-weight="700" fill="#CBD5E1">${seg.short}</text>
      <text x="${lx + 16}" y="393" font-family="Plus Jakarta Sans" font-size="16" font-weight="800" fill="#F8FAFC">${seg.goals}</text>
    `;
  })
  .join("\n");

const teamTrophies = (data.trophies || [])
  .filter((t) => Array.isArray(t) && t[1] !== "Individual")
  .reduce((acc, t) => acc + (Array.isArray(t[2]) ? t[2].length : 0), 0) || 36;

// 4 KPI glass cards safely positioned at y=418..516 (completely above X bottom title bar)
const kpis = [
  { val: String(totalAssists), label: "ASSISTS", accent: "#F5C542" },
  { val: String(teamTrophies), label: "TROPHIES", accent: "#F5C542" },
  { val: "140", label: "UCL GOALS", accent: "#38BDF8" },
  { val: "5", label: "BALLONS D'OR", accent: "#F5C542" },
];

const kpiCards = kpis
  .map((k, i) => {
    const kx = 64 + i * 169;
    return `
      <rect x="${kx}" y="422" width="154" height="92" rx="14" fill="rgba(15, 23, 42, 0.78)" stroke="rgba(245, 197, 66, 0.24)" stroke-width="1.2"/>
      <text x="${kx + 18}" y="467" font-family="Plus Jakarta Sans" font-size="36" font-weight="800" fill="${k.accent}">${k.val}</text>
      <text x="${kx + 18}" y="495" font-family="Plus Jakarta Sans" font-size="13" font-weight="700" letter-spacing="1.2" fill="#94A3B8">${k.label}</text>
    `;
  })
  .join("\n");

const roadBadgeText = toThousand > 0 ? `${toThousand} TO 1,000` : "1,000+ GOALS";

// Background SVG (under portrait)
const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#060B16"/>
      <stop offset="55%" stop-color="#0B1528"/>
      <stop offset="100%" stop-color="#130D14"/>
    </linearGradient>
    <radialGradient id="goldGlow" cx="0.22" cy="0.22" r="0.55">
      <stop offset="0%" stop-color="#F5C542" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#F5C542" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="redGlow" cx="0.88" cy="0.45" r="0.48">
      <stop offset="0%" stop-color="#DC2626" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#DC2626" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#FFFFFF" stroke-opacity="0.03" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#grid)"/>
  <rect width="${W}" height="${H}" fill="url(#goldGlow)"/>
  <rect width="${W}" height="${H}" fill="url(#redGlow)"/>
</svg>`;

// Foreground UI & Typography SVG (over blended portrait)
const fgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="leftScrim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#060B16" stop-opacity="0.85"/>
      <stop offset="56%" stop-color="#060B16" stop-opacity="0.55"/>
      <stop offset="72%" stop-color="#060B16" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="bottomVignette" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#060B16" stop-opacity="0"/>
      <stop offset="100%" stop-color="#04070F" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="goldAccent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#F5C542"/>
      <stop offset="50%" stop-color="#FDE047"/>
      <stop offset="100%" stop-color="#DC2626"/>
    </linearGradient>
  </defs>

  <!-- Subtle dark vignette at bottom for X title-bar contrast -->
  <rect x="0" y="0" width="${W}" height="${H}" fill="url(#leftScrim)"/>
  <rect x="0" y="470" width="${W}" height="160" fill="url(#bottomVignette)"/>

  <!-- Top broadcast accent strip -->
  <rect x="0" y="0" width="${W}" height="5" fill="url(#goldAccent)"/>

  <!-- Top brand & live status header -->
  <rect x="122" y="44" width="234" height="34" rx="17" fill="rgba(16, 185, 129, 0.14)" stroke="rgba(16, 185, 129, 0.45)" stroke-width="1.2"/>
  <circle cx="141" cy="61" r="5" fill="#10B981"/>
  <text x="155" y="66" font-family="Plus Jakarta Sans" font-size="13.5" font-weight="800" letter-spacing="1.2" fill="#6EE7B7">LIVE · ${formattedDate}</text>

  <text x="372" y="66" font-family="Plus Jakarta Sans" font-size="15" font-weight="700" letter-spacing="2.2" fill="#94A3B8">RONALDOSTATS.SITE</text>

  <!-- Player Name Kicker -->
  <text x="64" y="128" font-family="Plus Jakarta Sans" font-size="22" font-weight="800" letter-spacing="3.2" fill="#F5C542">CRISTIANO RONALDO · CAREER STATS</text>

  <!-- Giant Hero Goal Count -->
  <text x="56" y="274" font-family="Plus Jakarta Sans" font-size="164" font-weight="800" letter-spacing="-5" fill="#F8FAFC">${totalGoals}</text>

  <!-- Right-side Hero Callout next to 991 -->
  <rect x="376" y="160" width="164" height="34" rx="8" fill="rgba(245, 197, 66, 0.16)" stroke="rgba(245, 197, 66, 0.6)" stroke-width="1.4"/>
  <text x="458" y="182" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="15" font-weight="800" letter-spacing="1.4" fill="#FDE047">${roadBadgeText}</text>

  <text x="376" y="226" font-family="Plus Jakarta Sans" font-size="30" font-weight="800" fill="#F8FAFC">CAREER GOALS</text>
  <text x="376" y="256" font-family="Plus Jakarta Sans" font-size="21" font-weight="500" fill="#CBD5E1">in ${formattedApps} senior apps (${goalsPerGame}/g)</text>
  <text x="376" y="282" font-family="Plus Jakarta Sans" font-size="17" font-weight="500" fill="#94A3B8">Portugal: ${countryGoals} goals in ${countryApps} caps</text>

  <!-- Club Proportional Progress Bar -->
  <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5.5" fill="rgba(255,255,255,0.08)"/>
  ${barRects}

  <!-- Club Legend Row -->
  ${legendItems}

  <!-- 4 Glassmorphic KPI Cards (Safely above X overlay) -->
  ${kpiCards}
</svg>`;

const fontDir = join(root, "scripts", "fonts");
const fontFiles = [
  join(fontDir, "PlusJakartaSans-Medium.ttf"),
  join(fontDir, "PlusJakartaSans-Bold.ttf"),
  join(fontDir, "PlusJakartaSans-ExtraBold.ttf"),
].filter((f) => existsSync(f));

function renderSvg(svg, width = W) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: {
      fontFiles,
      loadSystemFonts: fontFiles.length === 0,
      defaultFontFamily: "Plus Jakarta Sans",
    },
  });
  return resvg.render().asPng();
}

const bgPng = renderSvg(bgSvg);
const fgPng = renderSvg(fgSvg);

const composites = [];

// Blended right-side portrait
const portraitPath = join(root, "public", "img", "ronaldo.jpg");
if (existsSync(portraitPath)) {
  const PW = 520;
  const portraitRaw = await sharp(portraitPath)
    .resize(PW, H, { fit: "cover", position: "top" })
    .ensureAlpha()
    .toBuffer();

  // Smooth horizontal feather mask (left 230px fade-in)
  const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${H}">
    <defs>
      <linearGradient id="m" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="white" stop-opacity="0"/>
        <stop offset="22%" stop-color="white" stop-opacity="0.35"/>
        <stop offset="48%" stop-color="white" stop-opacity="0.92"/>
        <stop offset="100%" stop-color="white" stop-opacity="1"/>
      </linearGradient>
    </defs>
    <rect width="${PW}" height="${H}" fill="url(#m)"/>
  </svg>`;
  const maskPng = renderSvg(maskSvg, PW);

  const fadedPortrait = await sharp(portraitRaw)
    .composite([{ input: maskPng, blend: "dest-in" }])
    .png()
    .toBuffer();

  composites.push({ input: fadedPortrait, left: W - PW, top: 0 });
}

// Foreground typography + cards
composites.push({ input: fgPng, left: 0, top: 0 });

// Crisp top-left CR7 emblem
const logoPath = join(root, "public", "img", "logo-cr7.webp");
if (existsSync(logoPath)) {
  const logoBuf = await sharp(logoPath).resize(46, 46, { fit: "contain" }).png().toBuffer();
  composites.push({ input: logoBuf, left: 64, top: 38 });
}

const finalPipeline = sharp(bgPng).composite(composites);

const outJpg = join(root, "public", "img", "og-ronaldo.jpg");
const outWebp = join(root, "public", "img", "og-ronaldo.webp");

await finalPipeline.clone().jpeg({ quality: 90, progressive: true, mozjpeg: true }).toFile(outJpg);
await finalPipeline.clone().webp({ quality: 88 }).toFile(outWebp);

console.log(`[generate-og] Rendered broadcast card: ${totalGoals} goals (${formattedDate}) -> og-ronaldo.jpg & .webp`);

// Auto-stamp ?v=<totalGoals> cache-buster on og-ronaldo.jpg across HTML pages so X/social networks always fetch the new card
let htmlUpdated = 0;
function stampCacheBuster(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", "dist", "public", "scripts", "src"].includes(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      stampCacheBuster(full);
    } else if (entry.name.endsWith(".html")) {
      const src = readFileSync(full, "utf8");
      const next = src.replace(
        /https:\/\/www\.ronaldostats\.site\/img\/og-ronaldo\.jpg(?:\?v=[^"'\s]*)?/g,
        `https://www.ronaldostats.site/img/og-ronaldo.jpg?v=${totalGoals}-2`
      );
      if (next !== src) {
        writeFileSync(full, next, "utf8");
        htmlUpdated++;
      }
    }
  }
}
stampCacheBuster(root);
if (htmlUpdated > 0) {
  console.log(`[generate-og] Stamped ?v=${totalGoals}-2 cache-buster across ${htmlUpdated} HTML files`);
}

const distImgDir = join(root, "dist", "img");
if (existsSync(distImgDir)) {
  copyFileSync(outJpg, join(distImgDir, "og-ronaldo.jpg"));
  copyFileSync(outWebp, join(distImgDir, "og-ronaldo.webp"));
}
