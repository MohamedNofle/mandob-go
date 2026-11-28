# Changelog

All notable changes to Mandob GO are documented here.
Format: Keep a Changelog; versioning: Semantic Versioning.

## [Unreleased]

## [1.0.0] — 2026-11-28

### Added

- Multi-tenant SaaS core (companies, per-company isolation, company switcher).
- Companies management module (`companies.manage`).
- Visual identity (brand mark, palette) across web, desktop, and mobile.
- Flutter Android representative app (offline-first, activation codes).
- Electron/React supervisor desktop app.
- Prisma migrations productized (`0_init`, `1_multi_tenant`) with drift-free schema.
- Production Dockerfile (non-root, auto-migrate, storage volume) and Caddy HTTPS proxy.
- CI workflow (typecheck, build, migrate, tests, format).
- Account lockout after repeated failed logins.

### Security

- Fixed privilege escalation in user creation (role permission subset check).
- Fixed device activation (composite unique key, cross-user takeover rejection).
- Upload size/type limits enforced at the multipart layer.
- CORS restricted to configured origins; PNA header gated by origin.
- Password minimum length raised to 8 for new accounts.
