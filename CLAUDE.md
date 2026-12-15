# hishivam

Bun workspace for hishivam.com, self-hosted on the `hishivam` server (nginx, HTTP/2 + HTTP/3). See README.md;
the plan is docs/roadmap.md. Each app has its own `CLAUDE.md`: read it before working there.

- Use bun (`bun run dev`, `bun run dev:api`, `bun run build`, `bun run test`, `bun run check`), never npm. Shared versions go in the root
  `workspaces.catalog` and are referenced as `"catalog:"`.
- `apps/site` (Astro, static), `apps/api` (hishivam-api: Elysia + bun:sqlite, reads from memory); `apps/admin` arrives in phase 4; `packages/config` holds
  domains and ports (`@hishivam/config/app`): never hard-code `hishivam.com` or a port elsewhere.
- Push to `main` deploys via GitHub Actions + Proton Pass + Tailscale: see docs/ci-cd.md.
- Keep internal links trailing-slashed (`/projects/foo/`), matching canonicals and the sitemap.
- SEO rules (entity id `https://hishivam.com/#person`, real text in headings, one URL per page): docs/seo-playbook.md.
