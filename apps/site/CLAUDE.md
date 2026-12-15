# Site (Astro 7, static)

Root `CLAUDE.md` rules apply. `bun run dev` from the root serves it on :4322; output is `dist/`.

## Editing content

All content lives in `src/data/` (it moves to hishivam-api in phase 3):
- `profile.ts`: name, roles (hero typer), bio, facts, socials (direct profile URLs, they feed JSON-LD `sameAs`), email
- `projects.ts`: projects + case-study pages (`/projects/[slug]/`). `featured: true` puts a project in the sticky
  stack, the rest go in the "More work" grid. `image` is a file in `src/assets/projects/`, or `cover` for an
  animated SVG (`mail`, `link`, `traffic`, `blog`, `api`). `phone` adds a phone screenshot beside the case study.
  `appCategory` marks an app with a store listing: its page gets `SoftwareApplication` JSON-LD tied to `#person`.
  `role` says what Shivam did; a role starting with "Founder" makes him `author`, anything else `contributor`.
  Renaming a slug needs a 301 in `deploy/nginx/hishivam.com.conf`.
- `experience.ts`, `skills.ts`: the git-log timeline, and the stack groups + tag sphere

SEO wiring: `layouts/Base.astro` builds the `WebSite` / `Person` / `ProfilePage` / `BreadcrumbList` graph; pages
add nodes with the `ld` prop. `pages/llms.txt.ts` renders `/llms.txt` from the same data. The brand name and
aliases (`siteName`, `aliases` in `profile.ts`) feed `<title>`, `og:site_name` and the JSON-LD. The social card
is `public/og.png`, drawn by `scripts/og.mjs` (`bun run og` from the root).

## Animation map (`src/lib/fx/`)

| File | Effects |
|---|---|
| `loader.ts` | terminal boot sequence → tile grid flips away (once per session) |
| `network.ts` | hero canvas API graph: drifting nodes, pointer hub, data packets, click bursts |
| `hero.ts` | glyph-decode name, letters repel from cursor, terminal role typer, scroll-out |
| `sections.ts` | block-wipe headings, line reveals + highlighter, sticky stacking project cards, git-log experience, JSON typing, springy contact headline, copy button, velocity marquee |
| `sphere.ts` | draggable 3D tag sphere |
| `chrome.ts` | nav pill, progress bar, active links, circular mobile menu, circular theme switch |

Headings that animate per letter stay plain words in the HTML (`data-split="hero" | "spring"`); `splitChars()` in
`core.ts` turns them into letter spans at runtime, only when motion is on. Never put per-letter spans in markup:
crawlers read them as separate letters.

`prefers-reduced-motion` disables the loader and all motion; touch devices get tap/drag versions of hover effects.
