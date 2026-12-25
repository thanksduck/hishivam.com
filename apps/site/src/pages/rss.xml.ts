import type { APIRoute } from "astro";
import { posts } from "@/data/posts";
import { profile } from "@/data/profile";

const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export const GET: APIRoute = ({ site }) => {
  const url = (path: string) => new URL(path, site).toString();
  const items = posts.map(
    (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${url(`/blog/${p.slug}/`)}</link>
      <guid isPermaLink="true">${url(`/blog/${p.slug}/`)}</guid>
      <pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>
      <dc:creator>${esc(profile.name)}</dc:creator>
${p.tags.map((t) => `      <category>${esc(t)}</category>\n`).join("")}      <description>${esc(p.description)}</description>
    </item>
`,
  );
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${esc(`${profile.name}: blog`)}</title>
    <link>${url(posts.length ? "/blog/" : "/")}</link>
    <description>${esc(profile.summary)}</description>
    <language>en</language>
    <atom:link href="${url("/rss.xml")}" rel="self" type="application/rss+xml"/>
${items.join("")}  </channel>
</rss>
`;
  return new Response(body, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
