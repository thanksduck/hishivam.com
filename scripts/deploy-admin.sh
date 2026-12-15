#!/usr/bin/env bash
# Ship the admin SPA (apps/admin) to admin.hishivam.com as an atomic release.
#   bun run deploy:admin                 build apps/admin (+ .gz/.br/.zst), upload, switch `current`, keep 5
#   bun run deploy:admin -- --rollback   point `current` at the release before it
# nginx serves /var/www/admin.hishivam.com/current (deploy/nginx/admin.hishivam.com.conf); /api/ there is
# hishivam-api, so the admin and the API ship separately. Releases are named in UTC and ordered by mtime.
# DEPLOY_HOST overrides the target like deploy.sh.
set -euo pipefail
cd "$(dirname "$0")/.."

HOST=${DEPLOY_HOST:-root@hishivam}
BASE=/var/www/admin.hishivam.com
KEEP=5

if [[ ${1:-} == --rollback ]]; then
  ssh "$HOST" "set -e; cd $BASE; live=\$(readlink current)
    prev=\$(ls -1dt releases/* | awk -v l=\"\$live\" 'f { print; exit } \$0 == l { f = 1 }')
    [ -n \"\$prev\" ] || { echo \"✗ no release older than \$live\" >&2; exit 1; }
    ln -sfn \"\$prev\" current.tmp && mv -T current.tmp current; echo \"current → \$prev (was \$live)\""
  exit
fi

echo "› building apps/admin"
bun run --cwd apps/admin build >/dev/null
[[ -f apps/admin/dist/index.html ]] || { echo "✗ no apps/admin/dist/index.html" >&2; exit 1; }

REL=$(date -u +%Y%m%d-%H%M%S)
echo "› uploading release $REL to $HOST"
TAR_FLAGS=(); [[ $(uname) == Darwin ]] && TAR_FLAGS=(--no-mac-metadata --no-xattrs)
COPYFILE_DISABLE=1 tar "${TAR_FLAGS[@]}" -C apps/admin/dist -czf - . |
  ssh "$HOST" "set -e
    install -d -m 755 $BASE $BASE/releases $BASE/releases/$REL
    tar -C $BASE/releases/$REL -xzf - --no-same-owner
    chown -R root:root $BASE/releases/$REL && chmod -R u=rwX,go=rX $BASE/releases/$REL
    touch $BASE/releases/$REL
    cd $BASE && ln -sfn releases/$REL current.tmp && mv -T current.tmp current
    live=\$(readlink current); ls -1dt releases/* | grep -vxF \"\$live\" | tail -n +$KEEP | xargs -r rm -rf
    echo \"✔ admin live: $BASE/\$live (\$(ls -1d releases/* | wc -l) releases kept)\""
