#!/bin/sh
set -e

echo "[entrypoint] Applying database migrations..."
cd /app
node_modules/.bin/prisma migrate deploy --schema apps/api/prisma/schema.prisma

echo "[entrypoint] Starting API..."
cd /app/apps/api
exec "$@"