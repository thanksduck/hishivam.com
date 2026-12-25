import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { PORTS, SITE_URL } from "@hishivam/config/app";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { content } from "./src/data/content";

/** A post's sitemap lastmod is its own last edit, not the build. */
const edited = new Map(
  (content.posts ?? []).map((p) => [
    `${SITE_URL}/blog/${p.slug}/`,
    p.updatedAt,
  ]),
);

// Plain static build (dist/), served by nginx on the hishivam.com server.
// See deploy/ for the nginx vhost and scripts/deploy.sh for the release flow.
export default defineConfig({
  site: SITE_URL,
  output: "static",
  // /projects/foo/ → dist/projects/foo/index.html; nginx 301s the slash-less form,
  // so every page has exactly one URL and it matches the canonical tag.
  trailingSlash: "always",
  build: { format: "directory", inlineStylesheets: "auto" },
  compressHTML: true,
  server: { port: PORTS.site, host: true },
  integrations: [
    react(),
    sitemap({
      lastmod: new Date(),
      changefreq: "weekly",
      serialize: (item) => ({
        ...item,
        lastmod: edited.get(item.url) ?? item.lastmod,
        priority: item.url === `${SITE_URL}/` ? 1.0 : 0.8,
      }),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
  prefetch: { prefetchAll: true },
  devToolbar: { enabled: false },
});
