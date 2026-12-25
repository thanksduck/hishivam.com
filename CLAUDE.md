# hishivam

Bun workspace for hishivam.com, self-hosted on the `hishivam` server (nginx, HTTP/2 + HTTP/3). See README.md;
the plan is docs/roadmap.md. Each app has its own `CLAUDE.md`: read it before working there.

- Use bun (`bun run dev`, `bun run dev:api`, `bun run build`, `bun run test`, `bun run check`), never npm. Shared versions go in the root
  `workspaces.catalog` and are referenced as `"catalog:"`.
- `apps/site` (Astro, static), `apps/api` (hishivam-api: Elysia + bun:sqlite, reads from memory), `apps/admin` (admin.hishivam.com,
  Vite + React SPA, `bun run dev:admin`); `packages/config` holds
  domains and ports (`@hishivam/config/app`): never hard-code `hishivam.com` or a port elsewhere.
- Push to `main` deploys via GitHub Actions + Proton Pass + Tailscale: see docs/ci-cd.md.
- Keep internal links trailing-slashed (`/projects/foo/`), matching canonicals and the sitemap.
- SEO rules (entity id `https://hishivam.com/#person`, real text in headings, one URL per page): docs/seo-playbook.md.
- Content (blog posts too) lives in hishivam-api's SQLite, not in git; the repo is public, so never commit a draft post; production builds run on the server (docs/ci-cd.md).

## Working on the hishivam server itself

The clone is `~/Developer/git/astro/hishivam.com` (user `shivam`, pinned to mgit identity `thanksduck`: plain
`git push` works). Production runs on the same box, so:
- prod hishivam-api owns `127.0.0.1:4380`: run yours with `PORT=4381 bun run dev:api`, and the admin with
  `API_PORT=4381 bun run dev:admin`. `bun run dev` / `build` read
  prod's snapshot on 4380 unless `CONTENT_URL=http://127.0.0.1:4381/api/v1/public/snapshot` is set.
- Ship by pushing to `main` (CI deploys). `bun run deploy*` need `root@hishivam` over SSH, which the box refuses to
  itself: use them from the Mac, or `sudo` for one-off server work. Prod state and history: the hishivam-server repo
  (`~/Developer/git/astro/hishivam-server`, STATUS.md).
- Watch CI with `mgit exec thanksduck -- gh run watch <id>` once gh is logged in there; until then
  `curl -s https://api.github.com/repos/thanksduck/hishivam.com/actions/runs?per_page=3` (public repo).
