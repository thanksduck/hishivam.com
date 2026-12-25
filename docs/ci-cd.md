# CI/CD

| Workflow | When | Secrets |
| --- | --- | --- |
| `ci.yml` (Biome, typecheck, tests, build) | pull requests, called by deploy, manual | none |
| `deploy.yml` | push to `main` touching the site, the API, the admin, `deploy/` or shared packages, or manual (`site`, `api`, `admin`, `nginx`, `all`) | `PROTON_PASS_TOKEN` (environment `production`) |

`deploy.yml`: CI → `changes` (git diff of the push: `apps/api/`, `deploy/hishivam-*`, `scripts/deploy-api.sh` → api;
`apps/site/`, `scripts/deploy.sh` → site; `deploy/nginx/` → nginx; `apps/admin/`, `apps/api/src/` (the admin's types),
`scripts/deploy-admin.sh` → admin; root `package.json`, `bun.lock`, `packages/` or the workflow itself → all four) →
`deploy`, which joins the tailnet as an ephemeral `tag:ci` node, SSHes to `hishivam` as root (Tailscale SSH, no key
stored), and runs the same scripts used locally, in order: `deploy-api.sh`, `deploy.sh --nginx`, `deploy-admin.sh`,
`deploy.sh`. `deploy-admin.sh` builds `apps/admin` in CI (Vite + precompressed .gz/.br/.zst) and ships `dist/` to
`/var/www/admin.hishivam.com/releases/<UTC>`, swaps `current`, keeps 5. `deploy.sh` ships the site's source, not a build: it installs it on the server, then asks
hishivam-api to build it (`POST /internal/build?wait=1`, token from `/etc/hishivam/env`) and waits; a failed build
leaves the live site as it was and puts the previous source back. Content edits never go through CI: the API
rebuilds on its own. Then a smoke test checks `https://hishivam.com/` (and the API snapshot when the API shipped)
returns 200, and, when the admin, nginx or API shipped, that `https://admin.hishivam.com/` is 200, its
`/api/v1/auth/me` 401 (signed out) and `hishivam.com/api/v1/auth/me` 404 (the admin API answers only on the admin host). Deploys never overlap (`concurrency: deploy-production`).

## Where secrets live

GitHub holds one secret: `PROTON_PASS_TOKEN` in the `production` environment (allowed from `main` and `v*` tags).
It is the shared Proton Pass token `ci-github` (viewer on vault **CI**; master copy in Dev Keys → CI →
"Proton Pass CI token (github)").

| Reference | Used for |
| --- | --- |
| `pass://CI/tailscale-bombay-beaufort/oauth_client_id` | Tailscale OAuth client (tag:ci) |
| `pass://CI/tailscale-bombay-beaufort/oauth_secret` | 〃 |

The tailnet policy lets `tag:ci` SSH as root into `tag:prod`; the `hishivam` node is `tag:prod`.

Server-only secrets never pass through CI: `/etc/hishivam/env` (root, 600) holds `BUILD_TOKEN` and `ADMIN_LOGIN_TOKEN`,
both generated there by `deploy-api.sh` when missing. hishivam-bot's deploy copies `ADMIN_LOGIN_TOKEN` into
`/etc/hishivam-bot/env` (the bot confirms admin sign-ins with it).
It also holds `S3_*` for the gallery and files (bucket `hishivam`, the same R2 keys as root's rclone config; added by hand).

## Adding a secret

1. Put it in vault CI, item `hishivam-<thing>`, a hidden field in snake_case
   (`~/.claude/skills/cicd-proton-pass/scripts/pass-item.sh`).
2. Add `NAME: pass://CI/hishivam-<thing>/<field>` to a `protonpass/load-secret-action` step and read
   `steps.<id>.outputs.NAME`. Nothing changes in GitHub.

The repo is public, so its logs are too: never print a secret, `::add-mask::` anything derived from one.

## Manual

```bash
bun run deploy                  # from your Mac, same script
bun run deploy -- --rollback    # previous release
bun run deploy:admin            # admin SPA; -- --rollback for the previous one
gh workflow run deploy.yml -f target=all   # or site | api | admin | nginx
```

Token rotation (yearly): `bash ~/.claude/skills/cicd-proton-pass/scripts/pass-token.sh rotate`.
