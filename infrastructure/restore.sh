#!/usr/bin/env bash
# Mandob GO — Restore a gzip backup produced by backup.sh.
# Usage: ./restore.sh <backup_file.sql.gz>
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup_file.sql.gz>" >&2
  exit 1
fi

BACKUP_FILE="$1"
DB_NAME="${POSTGRES_DB:-mandob_go}"
DB_USER="${POSTGRES_USER:-mandob_user}"

if [[ ! -f "$BACKUP_FILE" ]]; then
  echo "Backup file not found: $BACKUP_FILE" >&2
  exit 1
fi

echo "Restoring ${BACKUP_FILE} into ${DB_NAME}..."
gunzip -c "$BACKUP_FILE" | psql --username "$DB_USER" "$DB_NAME"
echo "Restore complete."