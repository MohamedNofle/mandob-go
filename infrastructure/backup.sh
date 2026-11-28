#!/usr/bin/env bash
# Mandob GO — PostgreSQL logical backup (gzip + sha256).
# Usage: ./backup.sh [output_dir]
# Connection: PGHOST, PGPORT, PGUSER, PGPASSWORD (or POSTGRES_* fallbacks).
set -euo pipefail

OUT_DIR="${1:-./backups}"
mkdir -p "$OUT_DIR"

TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DB_NAME="${POSTGRES_DB:-mandob_go}"
DB_USER="${POSTGRES_USER:-mandob_user}"
DB_HOST="${PGHOST:-${POSTGRES_HOST:-localhost}}"
DB_PORT="${PGPORT:-${POSTGRES_PORT:-5432}}"
OUT_FILE="$OUT_DIR/${DB_NAME}_${TIMESTAMP}.sql.gz"

echo "Backing up ${DB_NAME} (${DB_USER}@${DB_HOST}:${DB_PORT}) -> ${OUT_FILE}"
pg_dump --host "$DB_HOST" --port "$DB_PORT" --username "$DB_USER" --format=plain "$DB_NAME" | gzip > "$OUT_FILE"

sha256sum "$OUT_FILE" > "${OUT_FILE}.sha256"
echo "Backup complete: ${OUT_FILE}"
echo "Checksum: ${OUT_FILE}.sha256"