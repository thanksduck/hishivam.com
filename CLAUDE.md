# hishivam.com

Astro static portfolio, self-hosted on the `hishivam` server (nginx, HTTP/2 + HTTP/3). See README.md.

- Use bun (`bun run dev`, `bun run build`, `bun run check`), never npm.
- Push to `main` deploys via GitHub Actions + Proton Pass + Tailscale: see docs/ci-cd.md.
- Keep internal links trailing-slashed (`/projects/foo/`), matching canonicals and the sitemap.
