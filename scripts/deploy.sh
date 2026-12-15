#!/usr/bin/env bash
# Build hishivam.com and ship it to the server as an atomic release.
#   bun run deploy                 build, precompress, upload, switch, ping IndexNow
#   bun run deploy -- --nginx      install deploy/nginx/* on the server and reload nginx
#   bun run deploy -- --rollback   point `current` at the release deployed before it (repeat to go further back)
# Releases are named in UTC and ordered by age (mtime), never by name: CI runs in UTC, the laptop in IST.
# DEPLOY_HOST overrides the target (default root@hishivam over Tailscale; root@hishivam-direct without it).
set -euo pipefail
cd "$(dirname "$0")/.."
DIST=apps/site/dist

HOST=${DEPLOY_HOST:-root@hishivam}
BASE=/var/www/hishivam.com
KEEP=5
SITE=https://hishivam.com
INDEXNOW_KEY=0db4a62bf776d533333b06c3591ecb45

case ${1:-} in
  --nginx)
    scp -q deploy/nginx/hishivam.com.conf "$HOST:/etc/nginx/conf.d/hishivam.com.conf"
    scp -q deploy/nginx/hishivam-headers.conf "$HOST:/etc/nginx/snippets/hishivam-headers.conf"
    ssh "$HOST" 'nginx -t && systemctl reload nginx && echo "nginx reloaded"'
    exit ;;
  --rollback)
    ssh "$HOST" "set -e; cd $BASE; live=\$(readlink current)
      prev=\$(ls -1dt releases/* | awk -v l=\"\$live\" 'f { print; exit } \$0 == l { f = 1 }')
      [ -n \"\$prev\" ] || { echo \"✗ no release older than \$live\" >&2; exit 1; }
      ln -sfn \"\$prev\" current.tmp && mv -T current.tmp current; echo \"current → \$prev (was \$live)\""
    exit ;;
esac

bun run --cwd apps/site build

# Precompress text assets once, at max levels; nginx serves .zst/.br/.gz via *_static.
echo "› precompressing"
find "$DIST" -type f \( -name '*.html' -o -name '*.css' -o -name '*.js' -o -name '*.mjs' -o -name '*.json' \
  -o -name '*.xml' -o -name '*.svg' -o -name '*.txt' -o -name '*.webmanifest' \) -size +256c -print0 |
  xargs -0 -P 8 -I{} sh -c 'gzip -9 -k -n -f "$1" && brotli -q 11 -k -f "$1" && zstd -19 -q -k -f "$1"' _ {}

REL=$(date -u +%Y%m%d-%H%M%S)
echo "› uploading release $REL to $HOST"
TAR_FLAGS=(); [[ $(uname) == Darwin ]] && TAR_FLAGS=(--no-mac-metadata --no-xattrs)
COPYFILE_DISABLE=1 tar "${TAR_FLAGS[@]}" -C "$DIST" -czf - . |
  ssh "$HOST" "set -e
    mkdir -p $BASE/releases/$REL && tar -C $BASE/releases/$REL -xzf - --no-same-owner
    chmod -R u=rwX,go=rX $BASE/releases/$REL
    touch $BASE/releases/$REL   # mtime = deploy time (tar restored the build's)
    cd $BASE && ln -sfn releases/$REL current.tmp && mv -T current.tmp current
    live=\$(readlink current); ls -1dt releases/* | grep -vxF \"\$live\" | tail -n +$KEEP | xargs -r rm -rf
    echo \"✔ live: \$(readlink current)\""

# Tell Bing / Yandex / Seznam / Naver (IndexNow) about every URL in the sitemap.
urls=$(grep -o '<loc>[^<]*' "$DIST"/sitemap-0.xml | sed 's/<loc>//' | jq -R . | jq -sc .)
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST https://api.indexnow.org/indexnow \
  -H 'Content-Type: application/json; charset=utf-8' \
  -d "{\"host\":\"hishivam.com\",\"key\":\"$INDEXNOW_KEY\",\"keyLocation\":\"$SITE/$INDEXNOW_KEY.txt\",\"urlList\":$urls}")
echo "› IndexNow: HTTP $code"
