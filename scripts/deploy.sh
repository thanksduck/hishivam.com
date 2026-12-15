#!/usr/bin/env bash
# Ship hishivam.com's source to the server; hishivam-api builds it there and swaps it live.
#   bun run deploy                 upload the site source, install, switch, then have the API build it (waits)
#   bun run deploy -- --nginx      install deploy/nginx/* (hishivam.com + admin.hishivam.com) and reload nginx
#   bun run deploy -- --rollback   point the web root's `current` at the release before it (repeat to go further back)
# Content comes from the API's snapshot, so a content edit needs no deploy: the API rebuilds on its own.
# The build (astro build → precompress → /var/www/hishivam.com/releases/<UTC> → `current` → IndexNow) is
# apps/api/src/lib/builder. A failed build leaves the live site alone and puts the previous source back.
# Releases are named in UTC and ordered by age (mtime), never by name: CI runs in UTC, the laptop in IST.
# DEPLOY_HOST overrides the target (default root@hishivam over Tailscale; root@hishivam-direct without it).
set -euo pipefail
cd "$(dirname "$0")/.."

HOST=${DEPLOY_HOST:-root@hishivam}
BASE=/var/www/hishivam.com
SRC=/opt/hishivam-site
KEEP_SRC=3
PORT=4380 # PORTS.api in packages/config/app.ts

case ${1:-} in
  --nginx)
    scp -q deploy/nginx/hishivam.com.conf "$HOST:/etc/nginx/conf.d/hishivam.com.conf"
    scp -q deploy/nginx/hishivam-headers.conf "$HOST:/etc/nginx/snippets/hishivam-headers.conf"
    scp -q deploy/nginx/admin.hishivam.com.conf "$HOST:/etc/nginx/conf.d/admin.hishivam.com.conf"
    scp -q deploy/nginx/hishivam-admin-headers.conf "$HOST:/etc/nginx/snippets/hishivam-admin-headers.conf"
    ssh "$HOST" 'nginx -t && systemctl reload nginx && echo "nginx reloaded"'
    exit ;;
  --rollback)
    ssh "$HOST" "set -e; cd $BASE; live=\$(readlink current)
      prev=\$(ls -1dt releases/* | awk -v l=\"\$live\" 'f { print; exit } \$0 == l { f = 1 }')
      [ -n \"\$prev\" ] || { echo \"✗ no release older than \$live\" >&2; exit 1; }
      ln -sfn \"\$prev\" current.tmp && mv -T current.tmp current; echo \"current → \$prev (was \$live)\""
    exit ;;
esac

# What `bun install` and `astro build` need: the workspace manifests (every workspace's package.json, or the
# frozen lockfile no longer matches), the site, and the API seed (dev fallback).
REL=$(date -u +%Y%m%d-%H%M%S)
echo "› uploading site source $REL to $HOST"
TAR_FLAGS=(); [[ $(uname) == Darwin ]] && TAR_FLAGS=(--no-mac-metadata --no-xattrs)
git ls-files -z -- package.json bun.lock packages apps/site apps/api/package.json apps/admin/package.json \
  apps/api/src/db/seed/content.json |
  COPYFILE_DISABLE=1 tar "${TAR_FLAGS[@]}" --null -T - -czf - |
  ssh "$HOST" "set -e
    install -d -o hishivam -g hishivam -m 755 $SRC $SRC/releases $SRC/releases/$REL
    tar -C $SRC/releases/$REL -xzf - --no-same-owner && chown -R hishivam:hishivam $SRC/releases/$REL"

# shellcheck disable=SC2087 # local values expand on purpose; remote ones are escaped (\$)
ssh "$HOST" bash <<REMOTE
  set -e
  cd $SRC
  echo "› bun install"
  install -d -o hishivam -g hishivam /var/cache/hishivam
  runuser -u hishivam -- env HOME=/var/cache/hishivam BUN_INSTALL_CACHE_DIR=/var/cache/hishivam/bun-install \\
    sh -c 'cd releases/$REL && /usr/local/bin/bun install --frozen-lockfile --silent'
  prev=\$(readlink current || true)
  ln -sfn releases/$REL current.tmp && mv -T current.tmp current

  echo "› building on the server (hishivam-api)"
  . /etc/hishivam/env
  code=\$(curl -sS -o /tmp/hishivam-build.json -w '%{http_code}' --max-time 600 -X POST \\
    -H "Authorization: Bearer \$BUILD_TOKEN" "http://127.0.0.1:$PORT/internal/build?wait=1&reason=deploy%20$REL" || echo 000)
  if [ "\$code" != 200 ]; then
    echo "✗ build failed (HTTP \$code)"
    jq -r '.message, (.data.log // [] | .[] | "  " + .)' /tmp/hishivam-build.json 2>/dev/null || cat /tmp/hishivam-build.json
    if [ -n "\$prev" ]; then ln -sfn "\$prev" current.tmp && mv -T current.tmp current; echo "source → \$prev"; else rm -f current; fi
    rm -rf releases/$REL
    exit 1
  fi
  jq -r '.data | "✔ live: $BASE/releases/\(.id) (\(.ms) ms)", (.log[] | select(startswith("›")))' /tmp/hishivam-build.json

  live=\$(readlink current); ls -1dt releases/* | grep -vxF "\$live" | tail -n +$KEEP_SRC | xargs -r rm -rf
REMOTE
