// After `astro build`: every indexable page in dist/ has an apex canonical that matches its own URL, one meta
// description (150-160 characters) shared by og:description and twitter:description and used by no other page,
// and the sitemap lists exactly those canonical URLs. Project pages link to /about/ ("Built by …").
// Exits 1 on a duplicate, a wrong canonical or a sitemap mismatch; lengths outside 150-160 only warn
// (admin texts). Run from the root: `bun run seo:check`.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { SITE_URL } from "@hishivam/config/app";

const dist = join(import.meta.dir, "..", "dist");
const site = `${SITE_URL}/`;
const errors: string[] = [];
const warnings: string[] = [];

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
const attr = (html: string, re: RegExp) => {
  const m = html.match(re);
  return m ? decode(m[1]) : undefined;
};
const meta = (html: string, key: string) =>
  attr(html, new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`));

const pages = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return pages(p);
    return f === "index.html" ? [p] : [];
  });

const byDescription = new Map<string, string[]>();
const canonicals = new Set<string>();
for (const file of pages(dist)) {
  const html = readFileSync(file, "utf8");
  const path = `/${relative(dist, file).split(sep).slice(0, -1).join("/")}`;
  const url = new URL(path.endsWith("/") ? path : `${path}/`, site).toString();
  if (/<meta name="robots" content="noindex/.test(html)) continue;

  const canonical = attr(html, /<link rel="canonical" href="([^"]*)"/);
  if (canonical !== url)
    errors.push(`${url}: canonical is ${canonical ?? "missing"}`);
  else canonicals.add(canonical);
  if (meta(html, "og:url") !== url)
    errors.push(`${url}: og:url is ${meta(html, "og:url")}`);

  const d = meta(html, "description");
  if (!d) {
    errors.push(`${url}: no meta description`);
    continue;
  }
  for (const k of ["og:description", "twitter:description"])
    if (meta(html, k) !== d)
      errors.push(`${url}: ${k} differs from the meta description`);
  if (d.length < 150 || d.length > 160)
    warnings.push(`${url}: description is ${d.length} characters`);
  byDescription.set(d, [...(byDescription.get(d) ?? []), url]);

  if (
    /^\/projects\/[^/]+$/.test(path) &&
    !/<a href="\/about\/"[^>]*>Built by /.test(html)
  )
    errors.push(`${url}: no "Built by …" link to /about/`);
}
for (const [d, urls] of byDescription)
  if (urls.length > 1)
    errors.push(`same description on ${urls.join(", ")}: "${d}"`);

const sitemap = readdirSync(dist)
  .filter((f) => /^sitemap-\d+\.xml$/.test(f))
  .flatMap((f) =>
    [
      ...readFileSync(join(dist, f), "utf8").matchAll(/<loc>([^<]*)<\/loc>/g),
    ].map((m) => m[1]),
  );
for (const u of sitemap)
  if (!canonicals.has(u))
    errors.push(`sitemap lists ${u}, not a canonical page URL`);
for (const u of canonicals)
  if (!sitemap.includes(u)) errors.push(`sitemap is missing ${u}`);

if (!canonicals.size) errors.push(`no pages in ${dist}: run the build first`);

for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`error ${e}`);
// biome-ignore lint/suspicious/noConsole: a CLI report
console.log(
  `${canonicals.size} pages, ${byDescription.size} distinct descriptions, ${sitemap.length} sitemap URLs: ${errors.length ? `${errors.length} errors` : "ok"}`,
);
process.exit(errors.length ? 1 : 0);
