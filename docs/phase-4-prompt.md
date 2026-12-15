# Phase 4 start prompt

Paste this into a new Claude session on the hishivam server (Remote Control `hishivam-personal` or
`hishivam-work`). Everything it names is already on the server.

---

Work in `~/Developer/git/astro/hishivam.com` (cd there first; `git pull`). Build **Phase 4 of docs/roadmap.md: the
admin at admin.hishivam.com**, end to end, and ship it to production.

Read first: `CLAUDE.md`, `apps/api/CLAUDE.md`, `apps/site/CLAUDE.md`, `docs/roadmap.md` (Admin section and
"Needs from Shivam" → Phase 4), `docs/ci-cd.md`, and in `~/Developer/git/astro/hishivam-server` the `AGENTS.md`
rules plus `STATUS.md` §2 (hishivam-api, builder) and §3 (hishivam-bot).

What to build:
1. **`apps/admin`**: Vite + React 19 + TanStack Router / Query / Form + Tailwind v4, types from `@hishivam/api`,
   Zod mirroring the API's TypeBox limits. Dev port `PORTS.admin` (4369). Follow the skills `opaque-token-auth`,
   `tanstack-forms`, `instant-route-feedback` and `listing-page`. Code reference for layout and admin patterns:
   `~/Developer/git/bun/arbilens` (never mention arbilens anywhere on the site).
2. **Login with Telegram, same bot as hishivam-bot (@hishivambot)**. Only Telegram user `1729055751` may sign in.
   hishivam-bot owns that bot's webhook, so: the admin shows a `t.me/hishivambot?start=login_<nonce>` link →
   hishivam-bot (repo `~/Developer/git/bun/hishivam-bot`, identity `shivam`) gets `/start login_<nonce>` from the
   allowed chat and confirms it to hishivam-api on `127.0.0.1:4380/internal/…` with a bearer secret kept in both
   env files (`/etc/hishivam/env`, `/etc/hishivam-bot/env`; generate it on the server, never print it) → the
   admin's poll turns into an opaque, http-only session cookie (rolling expiry, revocable). Add a Telegram
   "Sign in to admin?" confirm button if it fits the bot's style.
3. **API admin routes** under `/api/v1/admin/*`, protected by that session: CRUD for profile, profile links,
   projects (draft / published / archived, reorder), experience and skill groups. Every write goes to SQLite, then
   `contentService.reload()`, then `builder.queue(reason)`. Build panel: build history with logs, "rebuild now",
   rollback to an earlier release. Tests on an in-memory DB for auth (allowlist, expiry, revoke) and every write.
4. **Infra**: the TLS cert already exists (`/etc/letsencrypt/live/admin.hishivam.com`, auto-renews). Add
   `deploy/nginx/admin.hishivam.com.conf` (HTTP/2 + HTTP/3 like hishivam.com.conf, the SPA served from
   `/var/www/admin.hishivam.com/current`, `/api/` → hishivam-api, `noindex`, strict CSP), a deploy path for the
   admin (build in CI, atomic release, keep 5) wired into `deploy.yml` and its change detection, and register
   the admin in hishivam-bot `deploy/projects.conf`.

How to work:
- Bun only. On this box prod owns 4380: run your API with `PORT=4381 bun run dev:api` and point the admin's dev
  proxy at 4381. Check UI in the browser (Playwright is installed) before calling it done.
- Commit without a Co-Authored-By line; push finished, verified commits to `main` yourself and watch the deploy
  (`mgit exec thanksduck -- gh run watch`, or the public Actions API with curl if gh isn't logged in). The bot
  repo pushes with its own pinned identity. Root work on the server: `sudo`.
- Ask me only for what needs me (a Telegram tap to test login). When done, update `docs/roadmap.md`,
  `apps/*/CLAUDE.md`, and hishivam-server `STATUS.md` / `TODO.md`, and tell me the URL to sign in at.
