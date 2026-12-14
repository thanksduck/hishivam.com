# CI/CD

| Workflow | When | Secrets |
| --- | --- | --- |
| `ci.yml` | pull requests, called by deploy, manual | none |
| `deploy.yml` | push to `main` touching the site / nginx config, or manual (`site`, `nginx`, `both`) | `PROTON_PASS_TOKEN` (environment `production`) |

`deploy.yml`: CI (Biome + build) → `changes` (git diff of the push: `deploy/nginx/**` → nginx, anything else → site)
→ `deploy`, which joins the tailnet as an ephemeral `tag:ci` node, SSHes to `hishivam` as root (Tailscale SSH,
no key stored), and runs the same `scripts/deploy.sh` used locally. Then a smoke test checks `https://hishivam.com/`
returns 200. Deploys never overlap (`concurrency: deploy-production`).

## Where secrets live

GitHub holds one secret: `PROTON_PASS_TOKEN` in the `production` environment (allowed from `main` and `v*` tags).
It is the shared Proton Pass token `ci-github` (viewer on vault **CI**; master copy in Dev Keys → CI →
"Proton Pass CI token (github)").

| Reference | Used for |
| --- | --- |
| `pass://CI/tailscale-bombay-beaufort/oauth_client_id` | Tailscale OAuth client (tag:ci) |
| `pass://CI/tailscale-bombay-beaufort/oauth_secret` | 〃 |

The tailnet policy lets `tag:ci` SSH as root into `tag:prod`; the `hishivam` node is `tag:prod`.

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
gh workflow run deploy.yml -f target=both
```

Token rotation (yearly): `bash ~/.claude/skills/cicd-proton-pass/scripts/pass-token.sh rotate`.
