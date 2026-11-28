# Mandob GO — Productization Guide

Checklist and runbook to ship Mandob GO as a product.

## 1. Build & release

### API (Docker)

```bash
export POSTGRES_PASSWORD=... JWT_ACCESS_SECRET=... JWT_REFRESH_SECRET=... ACTIVATION_CODE_HMAC_SECRET=...
docker compose -f infrastructure/docker-compose.prod.yml up -d --build
```

The API container runs `prisma migrate deploy` on start and persists uploads in the
`mandob_storage` volume.

### HTTPS (optional but recommended)

```bash
export DOMAIN=api.example.com
docker compose -f infrastructure/docker-compose.prod.yml -f infrastructure/docker-compose.proxy.yml up -d
```

### Desktop (Windows)

```bash
cd apps/desktop
VITE_API_BASE=https://api.example.com/api/v1 pnpm build
pnpm dist
```

Code signing and auto-update are not configured yet (see Remaining).

### Mobile (Android)

```bash
cd apps/mobile
flutter build appbundle --release \
  --dart-define=API_BASE=https://api.example.com/api/v1
```

Release signing: copy `android/key.properties.example` to `android/key.properties`
and point `storeFile` at your upload keystore. Without it the build falls back to
debug signing (not publishable).

## 2. Operations

- Health: `GET /api/v1/health`
- Backups: `infrastructure/backup.sh` (nightly cron example provided).
- Restore: `infrastructure/restore.sh <file.sql.gz>`.
- Logs: structured JSON to stdout; ship to your log aggregator.
- Migrations: applied automatically at container start; use `prisma migrate deploy` for manual rollouts.

## 3. Remaining manual product tasks

| Area          | Status / Task                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| Branding      | Done: app icon + splash, desktop icon. Remaining: store screenshots, marketing art.                    |
| Mobile        | Done: `com.mandob.go.mobile`, INTERNET in release, R8/ProGuard, release signing, keystore script.      |
| Desktop       | Done: NSIS + portable, icon, auto-update hook, hardened navigation. Remaining: signing cert, feed URL. |
| Auth          | Done: lockout, change-password (revokes sessions). Remaining: email/SMS reset, MFA, SSO.               |
| Scale         | Move rate limiting to Redis when running >1 API instance; move uploads to S3-compatible storage.       |
| Observability | Add metrics (Prometheus), tracing, error tracking (Sentry), alerting.                                  |
| i18n          | Arabic/English localization and RTL for mobile.                                                        |
| Legal         | Done: LICENSE (MIT), privacy policy. Remaining: data-retention/export (GDPR) procedure.                |
| QA            | Expand E2E coverage, load/soak tests, accessibility pass.                                              |

## 4. Data retention (baseline)

- Audit logs: append-only; export/archive after 12 months.
- Sessions: expired sessions may be purged after 90 days.
- Uploaded documents: delete with the parent record (soft delete + storage removal).
- Backups: retain 30 daily, 12 monthly, 7 yearly (adjust to policy).
