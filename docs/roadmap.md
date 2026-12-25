# hishivam roadmap

Goal: make "Shivam Shukla" a distinct, verified entity in search engines and AI answers, owned by
hishivam.com. The site is static HTML (best indexing), but its content comes from **hishivam-api**
and is edited in **admin.hishivam.com**. Everything lives in this repo.

Decisions so far (2026-12-15):

- Data: **SQLite file (WAL) + every row held in RAM**. Reads never touch disk; writes go to SQLite first,
  then the in-memory copy. bun:sqlite + Drizzle. No Postgres for this project.
- Rebuilds happen **on the server**: hishivam-api runs the Astro build into a new release and swaps the
  `current` symlink, so a publish or a scheduled post goes live in seconds, at the exact minute.
- Admin login: **Telegram** (allowlisted Telegram user ids only), same flow as arbilens.
- ArbiLens is only a code reference (site studio, layout). It never appears on the site.
- Target queries: own **"Shivam Shukla"** + modifiers (backend engineer, Chandigarh, Phagwara, Bun/Elysia, SpentOwl,
  MyAstaLife). "Hi Shivam" stays the brand name but is not a ranking target.

## Monorepo layout (target)

Same shape as arbilens: Bun workspaces + catalog, one module = the same files on every side.

```
apps/
  site/     Astro 7, static. hishivam.com. Reads the API snapshot at build time.
  api/      hishivam-api. Elysia + Drizzle + bun:sqlite. Public reads, admin writes, builder, scheduler.
  admin/    admin.hishivam.com. Vite + React 19 + TanStack Router/Query/Form + Tailwind v4.
packages/
  config/   domains, ports, brand, shared tsconfig
deploy/     nginx vhosts (hishivam.com, admin.hishivam.com), systemd unit for hishivam-api
docs/
```

Types flow from the API (`@api/...`), the admin mirrors TypeBox limits in Zod, responses are
`ok(data)` / `fail(message)`: the arbilens rules.

### API (`apps/api`)

```
src/
  index.ts, env.ts, pre-processor.ts (protectedAdmin)
  db/schema/<area>/<table>.sql.ts      areas: profile, work (projects, experience, skills, links),
                                       blog (posts, tags, series), seo (keywords, rankings, events), auth
  lib/store/                           in-memory mirror: load all tables at boot, write-through
  lib/services/<area>-services/        all DB access
  lib/builder/                         build queue: debounce → astro build → precompress → swap → IndexNow
  lib/scheduler/                       wakes at the next post.publishAt, then queues a build
  controllers/public/*                 GET /v1/snapshot (everything the site needs), beacons
  controllers/admin/*                  CRUD, publish, build status, SEO dashboard
```

- `GET /v1/snapshot` returns the whole published dataset in one response (it is small). The site build
  calls it once; in dev without the API it falls back to the API's seed (`apps/api/src/db/seed/content.json`).
- Served at `hishivam.com/api/` and `admin.hishivam.com/api/` by nginx → `127.0.0.1:<port>` (same origin,
  http-only cookie for admin). systemd `hishivam-api`, releases in `/opt/hishivam/releases`, watched by
  hishivam-bot.
- Backups: the SQLite file goes to R2 with the existing rclone setup (`VACUUM INTO` snapshot, hourly).

### Admin (`apps/admin`)

- Telegram login (deep-link confirm) → opaque session cookie (arbilens `opaque-token-auth` pattern).
- Profile, projects, experience, skills, links, media (hero + OG images), blog editor (Markdown, preview,
  `publishAt` scheduling, tags, canonical, meta overrides).
- Build panel: queue, logs, current release, rollback.
- **Studio**: the whole site in an iframe (desktop / tablet / phone), like arbilens `/admin/studio`.
  Draft previews come from a preview build served at `admin.hishivam.com/preview/`.
- **SEO lab**: keyword list with target page, Search Console import (queries, clicks, impressions, CTR,
  position per page, daily), first-party click/visit beacons, title/description experiments measured
  over time windows (sequential, never cloaked).

### Site (`apps/site`)

- Every crawler-facing word is real HTML text. Animation splits letters at runtime, never in the markup.
- Projects: one URL each with full case study, `SoftwareApplication` JSON-LD for apps
  (SpentOwl, MyAstaLife) with store links; canvas/visual extras lazy-load for humans only.
- Blog: `/blog/`, `/blog/<slug>/`, tag pages, RSS + JSON feed, `Article` JSON-LD, per-post generated OG
  image, related posts and internal links to projects.
- Agents: `/llms.txt`, `/llms-full.txt`, a Markdown twin of every page (`index.md` +
  `<link rel="alternate" type="text/markdown">`), AI crawlers allowed in robots.txt, later an MCP endpoint on
  the API (read-only: profile, projects, posts).
- Branding: custom hero image, per-page OG images generated at build.

## Phases

| # | Phase | Ships |
| --- | --- | --- |
| 0 | Content + crawler fixes on the current site | done in this commit: see below |
| 1 | Move the site to `apps/site`, add `packages/config`, workspace catalog, CI paths | done 2026-12-16 |
| 2 | hishivam-api: schema, RAM store, seed from `apps/site/src/data`, `GET /v1/snapshot`, systemd + nginx `/api` | done 2026-12-16 |
| 3 | Site builds from the snapshot; builder on the server; CI deploys code then triggers a server build | built 2026-12-16 |
| 4 | Admin: Telegram login, CRUD, build panel | done 2026-12-16: admin.hishivam.com |
| 5 | Blog + scheduler + feeds + OG images | built 2026-12-25, first posts still drafts (see "Phase 5 (built)") |
| 6 | SEO lab: beacons, Search Console import, keyword tracker | measurable ranking work |
| 7 | Studio (visual preview of drafts) | |
| 8 | Agents: Markdown twins, MCP | |
| 9 | Live showcase + "Ask Shivam" (below) | project pages you can use, a site that answers |

### Phase 9: live showcase and on-device AI

Everything here is progressive: crawlers and old browsers get the static HTML case study, capable
browsers get more, loaded only after the page is idle or on click.

- **Live project view** (the arbilens studio idea, for visitors): on each project page a device frame
  (desktop / tablet / phone switch) that loads the real app in an iframe on click: SpentOwl's interactive
  demo, a read-only sandbox account, or the guest mode. Apps that refuse framing fall back to a recorded
  walkthrough (screenshots + scripted cursor on canvas). Needs `frame-ancestors https://hishivam.com` on
  each app's CSP and a demo deep link (spentowl.com has an "Interactive Demo" section with no anchor yet).
- **Ask Shivam, on device**: a small chat that answers questions about Shivam and the projects with
  Chrome's built-in model (Prompt API, `LanguageModel`, Gemini Nano), grounded on `/llms-full.txt` so it
  only states facts the site states. No server cost, nothing leaves the device. Feature-detect: when the
  model isn't available, fall back to a hishivam-api endpoint (rate-limited, same grounding) or to plain
  search over the same text.
- **Built-in AI extras** where Chrome has them: Summarizer API ("TL;DR this post"), Translator API (Hindi /
  Punjabi versions of a post on the fly), Writer API not needed.
- **WebMCP** (`navigator.modelContext`): register read-only tools (`getProfile`, `listProjects`,
  `getProject`, `searchPosts`, `contact`) so browser agents use the site through typed calls instead of
  scraping. Mirrors the API's MCP server from phase 8.
- Analytics events for each of these (opened demo, asked a question) feed the SEO lab, so we can see what
  people actually try.

## Needs from Shivam (when we reach the phase)

- ~~Phase 2: the API port~~ (4380); DNS for `admin.hishivam.com` is already added (A/AAAA → server).
- Phase 4, decided 2026-12-16: admin login reuses **@hishivambot** (the bot of `sivm99/hishivam-bot`), and the one
  allowed Telegram user is `1729055751` (@thanksduck, already the bot's only chat). hishivam-bot owns that bot's
  webhook (`tg-bot.hishivam.com`), so hishivam-api can't receive its updates: the deep link
  `t.me/hishivambot?start=login_<nonce>` lands in hishivam-bot, which confirms it to hishivam-api on
  `127.0.0.1:4380/internal/…` (bearer token in both env files). That is a small change in the bot repo too.
  TLS cert for `admin.hishivam.com` issued 2026-12-16 (webroot, ECDSA P-384, auto-renews). Start prompt:
  docs/phase-4-prompt.md. **Built 2026-12-16** (see "Phase 4 (built)" below).
- Phase 6: verify hishivam.com in Google Search Console + Bing Webmaster Tools, and a Google service
  account with read access to the property (its JSON key goes in Proton Pass).
- SpentOwl "play": a public sandbox on spentowl.com (read-only demo account or the guest mode the
  mobile app already has, brought to the web). That work lives in the finance-tracker repo.

## Phase 4 (built)

- `apps/admin` (Vite + React 19 + TanStack Router/Query/Form + Tailwind v4, Zod built from the API's `LIMITS`):
  overview, projects (draft → published → archived, reorder, search), profile, profile links, experience, skills,
  build panel (history with logs, rebuild now, rollback to any kept release), sessions (revoke one / all others).
  Strict CSP (no inline script or style), `noindex` everywhere.
- Sign-in: the admin shows `t.me/hishivambot?start=login_<nonce>` (QR on desktop) and a 4-digit code; hishivam-bot
  asks "Sign in to admin.hishivam.com?" with the code, IP and browser; the tap goes to
  `127.0.0.1:4380/internal/admin-login/<nonce>` (bearer `ADMIN_LOGIN_TOKEN`); the browser's poll (bound to an
  http-only cookie) becomes a session. Only Telegram `1729055751` (API allow-list `ADMIN_TELEGRAM_IDS`, plus the bot's
  chat allow-list). Requests live 5 minutes, 10 starts per IP per 10 minutes.
- Sessions: opaque `hsa_…` token in a `__Host-` http-only SameSite=Strict cookie, SHA-256 in `admin_sessions`, cached in
  memory; 7 days idle (rolling), 30 days at most, revocable; writes also check `Origin`.
- Every write: SQLite → `contentService.reload()` → `builder.queue(reason)`; builds are kept in the `builds` table.
- Not yet: media upload (images still ship with the site's source), studio (phase 7).

## Phase 0 (this commit)

- Age removed; title and roles broadened beyond "REST API developer".
- Finance Tracker replaced by **SpentOwl** (spentowl.com, Google Play `lol.u4.ft`, TestFlight beta).
- MyAstaLife gets its App Store link.
- Hero `<h1>` and contact `<h2>` are plain text in the HTML; letters are split by JS for the animation.
- `/llms.txt` generated from the same data as the pages.

## Phase 5 (built)

- API: `posts` table, draft / scheduled / live states, a scheduler that publishes at `publishAt`, draft import.
- Admin: Posts, with a Markdown editor, preview, publish, schedule, unpublish, archive and delete.
- Site: `/blog/`, `/blog/<slug>/` with `Article` JSON-LD, RSS, sitemap `lastmod` per post, posts in both llms files.
- Shipped with it: `/about/` with a FAQ, `/projects/`, a share card per project, `/llms-full.txt`, 301s for the old
  `.html` pages, AI crawlers named in `robots.txt`.
- Not yet: tag pages, JSON feed, per-post share images (a post uses its project's card).
