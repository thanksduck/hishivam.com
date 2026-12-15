#!/usr/bin/env bash
# Ship hishivam-api (apps/api) to the hishivam server as an atomic release.
#   bun run deploy:api                  build server.js, back up the DB, upload, switch, restart, health check
#   bun run deploy:api -- --rollback    point `current` at the release before it and restart
# First run also creates the `hishivam` user, /etc/hishivam/env (PORT, BUILD_TOKEN, ADMIN_LOGIN_TOKEN), the systemd unit, the
# hourly R2 backup and the builder's dirs (/opt/hishivam-site, /var/www/hishivam.com owned by hishivam).
# An unhealthy release is rolled back automatically. DEPLOY_HOST overrides the target like deploy.sh.
# shellcheck disable=SC2087 # heredocs expand local values on purpose; remote ones are escaped (\$)
set -euo pipefail
cd "$(dirname "$0")/.."

HOST=${DEPLOY_HOST:-root@hishivam}
SERVICE=hishivam-api
APP_DIR=/opt/hishivam-api
PORT=4380 # PORTS.api in packages/config/app.ts
KEEP=5

restart_and_check() {
  ssh "$HOST" bash <<REMOTE
    set -e
    systemctl restart $SERVICE
    for i in \$(seq 1 20); do
      sleep 1
      curl -fsS -o /dev/null http://127.0.0.1:$PORT/health && { echo "✔ healthy on :$PORT (\${i}s)"; exit 0; }
    done
    echo "✗ $SERVICE not healthy after 20s"
    if [ -z "${GITHUB_ACTIONS:-}" ]; then journalctl -u $SERVICE -n 30 --no-pager -o cat; else echo "see: journalctl -u $SERVICE"; fi
    exit 1
REMOTE
}

if [[ ${1:-} == --rollback ]]; then
  ssh "$HOST" "set -e; cd $APP_DIR; live=\$(readlink current)
    prev=\$(ls -1dt releases/* | awk -v l=\"\$live\" 'f { print; exit } \$0 == l { f = 1 }')
    [ -n \"\$prev\" ] || { echo \"✗ no release older than \$live\" >&2; exit 1; }
    ln -sfn \"\$prev\" current.tmp && mv -T current.tmp current; echo \"current → \$prev (was \$live)\""
  restart_and_check
  exit
fi

echo "› building server.js"
(cd apps/api && bun test >/dev/null && bun run build >/dev/null)

REL=$(date -u +%Y%m%d-%H%M%S)
echo "› preparing the server and backing up the database"
scp -q deploy/$SERVICE.service "$HOST:/tmp/$SERVICE.service"
scp -q deploy/hishivam-sqlite-backup.sh "$HOST:/tmp/hishivam-sqlite-backup"
ssh "$HOST" bash <<REMOTE
  set -e
  id hishivam >/dev/null 2>&1 || useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin hishivam
  install -d -m 755 $APP_DIR/releases
  if [ ! -f /etc/hishivam/env ]; then
    install -d -m 700 /etc/hishivam
    printf 'PORT=$PORT\n' > /etc/hishivam/env && chmod 600 /etc/hishivam/env
    echo "created /etc/hishivam/env"
  fi
  # The builder: a token for /internal/build (scripts/deploy.sh), and the dirs it writes as hishivam.
  if ! grep -q '^BUILD_TOKEN=' /etc/hishivam/env; then
    printf 'BUILD_TOKEN=%s\n' "\$(tr -dc a-f0-9 </dev/urandom | head -c 64)" >> /etc/hishivam/env
    echo "added BUILD_TOKEN to /etc/hishivam/env"
  fi
  # Admin sign-in: hishivam-bot confirms Telegram logins on /internal/admin-login with this token. The bot's
  # deploy copies it into /etc/hishivam-bot/env from here; it is never printed.
  if ! grep -q '^ADMIN_LOGIN_TOKEN=' /etc/hishivam/env; then
    printf 'ADMIN_LOGIN_TOKEN=%s\n' "\$(tr -dc a-f0-9 </dev/urandom | head -c 64)" >> /etc/hishivam/env
    echo "added ADMIN_LOGIN_TOKEN to /etc/hishivam/env"
  fi
  install -d -o hishivam -g hishivam -m 755 /opt/hishivam-site /opt/hishivam-site/releases /var/www/hishivam.com/releases
  chown -R hishivam:hishivam /var/www/hishivam.com
  install -m 750 /tmp/hishivam-sqlite-backup /usr/local/sbin/hishivam-sqlite-backup && rm /tmp/hishivam-sqlite-backup
  cron='17 * * * * /usr/local/sbin/hishivam-sqlite-backup >> /root/backup/hishivam-api.log 2>&1'
  (crontab -l 2>/dev/null | grep -vF hishivam-sqlite-backup; echo "\$cron") | crontab -
  mkdir -p /root/backup
  /usr/local/sbin/hishivam-sqlite-backup predeploy
  if ! cmp -s /tmp/$SERVICE.service /etc/systemd/system/$SERVICE.service; then
    mv /tmp/$SERVICE.service /etc/systemd/system/$SERVICE.service
    systemctl daemon-reload && systemctl enable --quiet $SERVICE
    echo "systemd unit installed"
  else
    rm /tmp/$SERVICE.service
  fi
  install -d -m 755 $APP_DIR/releases/$REL
REMOTE

echo "› uploading release $REL"
scp -q apps/api/server.js "$HOST:$APP_DIR/releases/$REL/server.js"
ssh "$HOST" "set -e; cd $APP_DIR; chmod 644 releases/$REL/server.js; touch releases/$REL
  readlink current > /tmp/$SERVICE.prev 2>/dev/null || : > /tmp/$SERVICE.prev
  ln -sfn releases/$REL current.tmp && mv -T current.tmp current"

if ! restart_and_check; then
  echo "✗ new release unhealthy; putting the previous one back" >&2
  ssh "$HOST" "cd $APP_DIR; prev=\$(cat /tmp/$SERVICE.prev); if [ -n \"\$prev\" ]; then
      ln -sfn \"\$prev\" current.tmp && mv -T current.tmp current && systemctl restart $SERVICE && echo \"current → \$prev\"
    fi; rm -rf releases/$REL"
  exit 1
fi

ssh "$HOST" "cd $APP_DIR; live=\$(readlink current); ls -1dt releases/* | grep -vxF \"\$live\" | tail -n +$KEEP | xargs -r rm -rf"
echo "✔ $SERVICE live: $REL"
