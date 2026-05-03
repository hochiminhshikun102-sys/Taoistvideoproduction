/**
 * Writes branded placeholder PNGs into /public for Shopify image URLs.
 * Run: npm run shop:placeholders
 * Skips files that already exist so real photography is not overwritten.
 * To regenerate everything: npm run shop:placeholders -- --force
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "..", "public");

const cards = [
  { file: "shop-01-liberty-yin-collection.png", title: "Liberty & Yin", sub: "Bracelet", from: "#2a231c", to: "#5c4a32" },
  { file: "shop-02-seal-harmony-trio.png", title: "Seal of Blessing", sub: "Heritage Trio", from: "#1a1510", to: "#6b5428" },
  { file: "shop-03-hulu-lighted-keepsake.png", title: "Auspicious Hulu", sub: "Keepsake", from: "#2c2418", to: "#8b7355" },
  { file: "shop-04-amethyst-sanctuary-garden.png", title: "Zen Garden", sub: "Amethyst", from: "#1e2a24", to: "#4a3a5c" },
  { file: "shop-digital-birth-report.png", title: "Birth Fate", sub: "Full Report · $9.99", from: "#1c1814", to: "#6b4f2a" },
];

function svgCard({ title, sub, from, to }) {
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${from}"/>
      <stop offset="100%" style="stop-color:${to}"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="1200" fill="url(#g)"/>
  <rect x="80" y="80" width="1040" height="1040" fill="none" stroke="rgba(232,216,184,0.35)" stroke-width="3" rx="28"/>
  <text x="600" y="520" text-anchor="middle" fill="#e8d8b8" font-family="Georgia,serif" font-size="56" font-weight="700">${escapeXml(title)}</text>
  <text x="600" y="610" text-anchor="middle" fill="rgba(232,216,184,0.82)" font-family="system-ui,sans-serif" font-size="34" font-weight="600" letter-spacing="0.12em">${escapeXml(sub)}</text>
  <text x="600" y="980" text-anchor="middle" fill="rgba(184,155,94,0.9)" font-family="system-ui,sans-serif" font-size="22" letter-spacing="0.35em">REVERENT · PLACEHOLDER</text>
</svg>`.trim();
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

const force = process.argv.includes("--force");

for (const c of cards) {
  const outPath = path.join(publicDir, c.file);
  if (fs.existsSync(outPath) && !force) {
    console.log("Skip (exists):", outPath);
    continue;
  }
  const svg = svgCard(c);
  await sharp(Buffer.from(svg)).png({ quality: 90 }).toFile(outPath);
  console.log("Wrote", outPath);
}

console.log(
  force
    ? "\nDone (--force: all placeholders rewritten)."
    : "\nDone. Existing PNGs were left untouched; use --force to overwrite placeholders."
);
