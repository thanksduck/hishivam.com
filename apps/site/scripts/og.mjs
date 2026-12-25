// Renders the 1200x630 social cards: public/og.png and one public/og/<slug>.jpg per project in the seed.
// Run on a Mac (it uses its fonts), then commit the images: bun run og (from the repo root)
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import seed from "../../api/src/db/seed/content.json";

const ACCENT = "#c6ff3d";
const MONO = "Menlo,ui-monospace,monospace";
const SANS = "Helvetica Neue,Arial,sans-serif";
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const card = (content) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#07090d"/>
  <g stroke="#1b212b" stroke-width="1">
    ${Array.from({ length: 19 }, (_, i) => `<path d="M${(i + 1) * 60} 0V630"/>`).join("")}
    ${Array.from({ length: 10 }, (_, i) => `<path d="M0 ${(i + 1) * 60}H1200"/>`).join("")}
  </g>
  <g font-family="${MONO}">${content}</g>
</svg>`);

/** Greedy word wrap by character count: close enough at a fixed font size. */
function wrap(text, max) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const line = `${lines.at(-1)} ${word}`.trim();
    if (line.length > max && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = line;
  }
  return lines;
}

const home = card(`
    <text x="80" y="120" font-size="28" fill="${ACCENT}">~/hishivam.com</text>
    <text x="80" y="300" font-family="${SANS}" font-size="150" font-weight="700" fill="#f2f5f9" letter-spacing="-6">Hi, I'm Shivam<tspan fill="${ACCENT}">.</tspan></text>
    <text x="80" y="400" font-family="${SANS}" font-size="56" font-weight="600" fill="#f2f5f9">Shivam Shukla</text>
    <text x="80" y="470" font-size="32" fill="#8b95a5">Product Engineer · Backend · Apps · AI · SpentOwl</text>
    <text x="80" y="560" font-size="26" fill="${ACCENT}">[200 OK] <tspan fill="#8b95a5">available for new projects</tspan></text>`);
await sharp(home).png().toFile("public/og.png");

await mkdir("public/og", { recursive: true });
for (const p of seed.projects) {
  const accent = p.accent.startsWith("#") ? p.accent : ACCENT;
  const title = wrap(p.title, p.image ? 14 : 24);
  const size = p.image ? 70 : 92;
  const summary = wrap(p.summary, p.image ? 34 : 62).slice(0, 5);
  const top = 200 + title.length * size;
  const svg = card(`
    <rect width="12" height="630" fill="${accent}"/>
    <text x="70" y="100" font-size="24" fill="${accent}">~/hishivam.com/projects</text>
    ${title.map((l, i) => `<text x="70" y="${200 + i * size}" font-family="${SANS}" font-size="${size}" font-weight="700" fill="#f2f5f9" letter-spacing="-3">${esc(l)}</text>`).join("")}
    ${summary.map((l, i) => `<text x="70" y="${top - 10 + i * 38}" font-family="${SANS}" font-size="28" fill="#8b95a5">${esc(l)}</text>`).join("")}
    <text x="70" y="570" font-size="24" fill="#f2f5f9">Shivam Shukla <tspan fill="#8b95a5">· ${esc(p.role)}</tspan></text>`);
  const shot = p.image && {
    input: await sharp(`src/assets/projects/${p.image}`)
      .resize(560, 420, { fit: "cover", position: "left top" })
      .composite([
        {
          input: Buffer.from(
            '<svg width="560" height="420"><rect width="560" height="420" rx="20"/></svg>',
          ),
          blend: "dest-in",
        },
      ])
      .png()
      .toBuffer(),
    left: 590,
    top: 105,
  };
  await sharp(svg)
    .composite(shot ? [shot] : [])
    .jpeg({ quality: 86 })
    .toFile(`public/og/${p.slug}.jpg`);
}
