# Mandob GO — Security

## Authentication

- **Password hashing:** Argon2id (memoryCost 64MB, timeCost 3, parallelism 1).
- **Access tokens:** JWT, short-lived (default 15m), secret `JWT_ACCESS_SECRET`.
- **Refresh tokens:** JWT, long-lived (default 30d), secret `JWT_REFRESH_SECRET`; stored **hashed** (HMAC-SHA256) in `sessions.refresh_token_hash`.
- **Rotation & reuse detection:** each refresh rotates the token and revokes the family (`tokenFamilyId`) on reuse.
- **Sessions:** validated on every request (revoked/expired/device/user status).

## Device Activation

- One-time activation codes (8-char, HMAC-hashed at rest), atomic claim prevents replay.
- Device-bound sessions; revoking a device revokes its sessions.

## Authorization (RBAC)

- Global `JwtAuthGuard` + `PermissionsGuard`.
- Public routes marked with `@Public()`; permissioned routes with `@RequirePermissions(...)`.
- Roles/permissions seeded (SYSTEM_ADMIN, COMPANY_MANAGER, SUPERVISOR, DELIVERY_REP).

## Hardening

- `helmet` security headers, CORS allowlist, global `ValidationPipe` (whitelist + forbid non-whitelisted).
- Throttling (global + per-route), request IDs, structured JSON logs.
- Error filter never leaks stack traces to clients.
- Secrets via env only; `.env` git-ignored. Production compose requires secrets (`:?`).

## Data Integrity

- Append-only `audit_logs` enforced by DB trigger (blocks UPDATE/DELETE).
- Idempotency keys (UUID unique) for offline deliveries/messages/sync.
- Optimistic locking on `orders.version`.
- BR-003 partial unique index: an order is active in at most one trip.

## Checklist for Production

- [ ] Strong unique `JWT_*` and `ACTIVATION_CODE_HMAC_SECRET` (>= 64 chars).
- [ ] `POSTGRES_PASSWORD` set; DB not exposed publicly.
- [ ] CORS restricted to real frontends.
- [ ] TLS termination at reverse proxy.
- [ ] Regular encrypted backups + restore drills.
