# hishivam

Everything behind **hishivam.com**, Shivam Shukla's site, in one Bun workspace.

| Path | What |
| --- | --- |
| `apps/site` | hishivam.com: Astro 7 static site (Tailwind v4, GSAP, Lenis) |
| `apps/api` | hishivam-api: Elysia + Drizzle + SQLite, every read served from memory ([CLAUDE.md](apps/api/CLAUDE.md)) |
| `apps/admin` | admin.hishivam.com: Vite + React 19 + TanStack, Telegram login (`bun run dev:admin`) |
| `packages/config` | domains, ports, brand (`@hishivam/config/app`), shared tsconfig |
| `deploy/` | nginx vhosts, the `hishivam-api` systemd unit and its SQLite → R2 backup, installed on the server |
| `scripts/` | `deploy.sh` (site source → server, where hishivam-api builds it), `deploy-api.sh` (API release + rollback) |
| `docs/` | [roadmap](docs/roadmap.md), [SEO playbook](docs/seo-playbook.md), [CI/CD](docs/ci-cd.md) |

```bash
bun install
bun run dev      # the site, http://localhost:4322
bun run dev:api  # the API, http://localhost:4380/api/v1/public/snapshot
bun run dev:drafts  # the site with unpublished posts, from the local API
bun run test     # API tests (in-memory SQLite)
bun run build    # every workspace; the site lands in apps/site/dist
bun run check    # Biome over the whole repo
bun run og       # regenerate apps/site/public/og.png
bun run deploy   # site: ship the source; hishivam-api builds it on the server and swaps it live
bun run deploy:api  # API: build server.js, back up the DB, release, health check (auto rollback)
```

The site's content lives in hishivam-api ([apps/api/CLAUDE.md](apps/api/CLAUDE.md)); the site and its animation
map: [apps/site/CLAUDE.md](apps/site/CLAUDE.md).

## Deploy

Self-hosted on the `hishivam` server (Debian 13, nginx mainline, HTTP/2 + HTTP/3, Let's Encrypt ECDSA cert).
The site is built on the server by hishivam-api (`apps/api/src/lib/builder`): from the content snapshot in
memory it runs `astro build`, precompresses every text file (`.gz` / `.br` / `.zst`), writes
`/var/www/hishivam.com/releases/<timestamp>`, swaps the `current` symlink atomically (keeps 5 releases), and pings
IndexNow (Bing, Yandex…) with every sitemap URL. It runs on every content change and when `scripts/deploy.sh`
ships new site code. Push to `main` runs the same scripts from CI ([docs/ci-cd.md](docs/ci-cd.md)).

```bash
bun run deploy                 # ship
bun run deploy -- --rollback   # back to the previous release
bun run deploy -- --nginx      # install deploy/nginx/* on the server and reload
DEPLOY_HOST=root@hishivam-direct bun run deploy   # when not on Tailscale
```

nginx config lives in `deploy/nginx/`: `www` and `http` 301 to `https://hishivam.com`, `/_astro/*` is cached
immutable for a year, HTML revalidates on every load (ETag → 304), real 404 page, HSTS + security headers.
Pages use trailing slashes (`trailingSlash: "always"`), matching the canonical and sitemap URLs.
