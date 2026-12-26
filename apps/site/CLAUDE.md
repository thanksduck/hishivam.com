# Site (Astro 7, static)

Root `CLAUDE.md` rules apply. `bun run dev` from the root serves it on :4322; output is `dist/`.

## Content

The content lives in **hishivam-api** (`apps/api`), not here. `src/data/content.ts` loads the API's snapshot once per
build (`CONTENT_FILE` from the server's builder, or `CONTENT_URL`, else the local API if `bun run dev:api` is up, else
the API's seed), and `profile.ts`, `projects.ts`, `experience.ts`, `skills.ts` re-export its pieces with the
helpers (`screenshot()`, `featured`, `allSkills`). Types come from `@hishivam/api/types/snapshot`.

- Content is only read at build time, in `.astro` frontmatter and endpoints. Never import `@/data/*` from client
  code (`lib/`, islands): it would bundle the loader. Hand values to the browser in data attributes
  (`data-roles` on the hero typer).
- Projects: `featured` puts a project in the sticky stack, the rest go in the "More work" grid. `image` is a file in
  `src/assets/projects/` (images stay in git: the admin picks from them, uploads come later), or `cover` for an animated SVG
  (`mail`, `link`, `traffic`, `blog`, `api`). `phone` adds a phone screenshot beside the case study.
  `appCategory` marks an app with a store listing: its page gets `SoftwareApplication` JSON-LD tied to `#person`.
  `role` says what Shivam did; a role starting with "Founder" makes him `author`, anything else `contributor`.
  Renaming a slug needs a 301 in `deploy/nginx/hishivam.com.conf`.
- Posts: `data/posts.ts` holds the live ones, newest first, and `renderMarkdown()`. `/blog/`, its nav link and
  the feed links appear only once a post is live. A post with a project links to its case study and uses its share card;
  the project page links back. `bun run dev:drafts` shows unpublished posts too (needs `bun run dev:api`).
- The headshot (`photo` in `data/profile.ts`) is on `/about/` and is the JSON-LD `Person` `image`. Change it in the admin's
  Gallery; `public/shivam-shukla.jpg` is the default until one is picked there.
- Socials are direct profile URLs: they feed JSON-LD `sameAs`.

Production builds run on the server (`apps/api/src/lib/builder`, under Bun: `bun --bun run build`); code reaches
it through `bun run deploy` (see docs/ci-cd.md).

SEO wiring: `layouts/Base.astro` builds the `WebSite` / `Person` / `ProfilePage` / `BreadcrumbList` graph; pages
add nodes with the `ld` prop. `pages/llms.txt.ts` renders `/llms.txt` from the same data. The brand name and
aliases (`siteName`, `aliases` on the profile) feed `<title>`, `og:site_name` and the JSON-LD. The social card
is `public/og.png`, plus one `public/og/<slug>.jpg` per project, all drawn by `scripts/og.mjs` (`bun run og` from the
root, on a Mac, then commit); a project without a card falls back to `og.png`. `data/faq.ts` feeds the questions on
`/about/`, their `FAQPage` JSON-LD, `/llms.txt` and `/llms-full.txt`. Meta descriptions (150-160 characters, also og/twitter): the fixed pages' are in `data/meta.ts`; a project's is its
admin Summary, a post's its admin Description. `bun run seo:check` after a build fails on a duplicate description, a
non-apex canonical or a sitemap URL that isn't a canonical page. The location wording is `fromBased`, built on `place` in
`data/profile.ts`, parsed from the profile's "City, Region · Country".

## Animation map (`src/lib/fx/`)

| File | Effects |
|---|---|
| `loader.ts` | terminal boot sequence → tile grid flips away (once per session) |
| `network.ts` | hero canvas API graph: drifting nodes, pointer hub, data packets, click bursts |
| `hero.ts` | glyph-decode name, letters repel from cursor, terminal role typer, scroll-out |
| `sections.ts` | block-wipe headings, line reveals + highlighter, sticky stacking project cards, git-log experience, JSON typing, springy contact headline, copy buttons (email, code blocks in posts), velocity marquee |
| `sphere.ts` | draggable 3D tag sphere |
| `chrome.ts` | nav pill, progress bar, active links, circular mobile menu, circular theme switch |

Headings that animate per letter stay plain words in the HTML (`data-split="hero" | "spring"`); `splitChars()` in
`core.ts` turns them into letter spans at runtime, only when motion is on. Never put per-letter spans in markup:
crawlers read them as separate letters.

`prefers-reduced-motion` disables the loader and all motion; touch devices get tap/drag versions of hover effects.
