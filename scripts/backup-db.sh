#!/usr/bin/env bash
# Dumps the ai_workforce database from the mariadb container to ./backups.
# Usage: ./scripts/backup-db.sh [output-dir]
# Restore: docker exec -i mariadb mariadb -uaiworkforce -p"$DB_PASSWORD" ai_workforce < backups/<file>.sql
set -euo pipefail

cd "$(dirname "$0")/.."
OUT="${1:-backups}"
mkdir -p "$OUT"

# Read credentials from .env without exporting the rest of the file.
read_env() { grep -E "^$1=" .env | tail -1 | cut -d= -f2- | tr -d '"' ; }
DB_NAME="$(read_env DB_DATABASE)"
DB_USER="$(read_env DB_USERNAME)"
DB_PASS="$(read_env DB_PASSWORD)"

STAMP="$(date +%Y%m%d-%H%M%S)"
FILE="$OUT/${DB_NAME}-${STAMP}.sql.gz"

docker exec -e MYSQL_PWD="$DB_PASS" mariadb mariadb-dump --single-transaction --quick --routines -u"$DB_USER" "$DB_NAME" \
  | gzip > "$FILE.tmp"
mv "$FILE.tmp" "$FILE"

# Keep the last 14 dumps.
ls -1t "$OUT"/"${DB_NAME}"-*.sql.gz | tail -n +15 | xargs -r rm -f

echo "Backup written: $FILE"
