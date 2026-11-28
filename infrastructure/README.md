# Mandob GO — Infrastructure

Deployment, backup, and monitoring assets.

## Contents

- `Dockerfile` — Multi-stage build for the NestJS API (node:20-alpine).
- `docker-compose.prod.yml` — Production stack (PostgreSQL 16 + API) with healthchecks and required secrets.
- `backup.sh` — Logical `pg_dump` backup (gzip + SHA-256 checksum).
- `restore.sh` — Restore a gzip backup.
- `.dockerignore` — Build context exclusions.

## Run production stack

```bash
export POSTGRES_PASSWORD=...        # required
export JWT_ACCESS_SECRET=...        # required, >= 64 chars
export JWT_REFRESH_SECRET=...       # required, different
export ACTIVATION_CODE_HMAC_SECRET=...
docker compose -f infrastructure/docker-compose.prod.yml up -d --build
```

## Backups

```bash
POSTGRES_USER=mandob_user POSTGRES_DB=mandob_go ./infrastructure/backup.sh ./backups
```

## Monitoring

- API health: `GET /api/v1/health` (public, skips throttling).
- Container healthchecks defined in `docker-compose.prod.yml`.
- Structured JSON logs (requestId, method, path, statusCode, durationMs) via `LoggingInterceptor`.
