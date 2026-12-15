#!/bin/bash
# /usr/local/sbin/hishivam-sqlite-backup on hishivam, installed by scripts/deploy-api.sh; cron runs it hourly.
# `.backup` takes a consistent copy while the API keeps writing (WAL), then it is checked, gzipped, sent to R2
# next to the Postgres backups, and pruned after 7 days locally and remotely.
#   hishivam-sqlite-backup            hourly copy
#   hishivam-sqlite-backup predeploy  one-off copy before a deploy (kept by the same rule)
set -eo pipefail
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

DB=/var/lib/hishivam/hishivam.db
ROOT=/root/backup/hishivam-api
REMOTE=r2:hishivam-backups/hishivam-api
RETENTION_HOURS=168
LABEL=${1:-hourly}

[ -f "$DB" ] || { echo "no database at $DB yet"; exit 0; }
day=$(date -u +%Y/%m/%d)
dest="$ROOT/$day/hishivam-$LABEL-$(date -u +%Y%m%d-%H%M%S).db"
mkdir -p "$ROOT/$day"

sqlite3 "$DB" ".backup '$dest'"
# Opening the DB as root can create its -wal/-shm files; hand them back to the API's user.
chown hishivam:hishivam "$DB"* 2>/dev/null || true
[ "$(sqlite3 "$dest" 'PRAGMA integrity_check')" = ok ] || { echo "integrity check failed: $dest"; rm -f "$dest"; exit 1; }
gzip -9 "$dest"
echo "created $dest.gz ($(du -h "$dest.gz" | cut -f1))"

rclone copy "$ROOT/$day" "$REMOTE/$day" --no-traverse
# Same format as pg-r2-backup ("<epoch> <bytes> <file>"): hishivam-bot shows it and alerts when it is > 3 h old.
printf '%s %s %s\n' "$(date +%s)" "$(stat -c %s "$dest.gz")" "$dest.gz" > "$ROOT/.last-upload"

find "$ROOT" -type f -name '*.db.gz' -mmin +$((RETENTION_HOURS * 60)) -delete || true
find "$ROOT" -mindepth 1 -type d -empty -delete 2>/dev/null || true
rclone delete "$REMOTE" --min-age "${RETENTION_HOURS}h" --include '*.db.gz' 2>/dev/null || true
rclone rmdirs "$REMOTE" --leave-root 2>/dev/null || true
