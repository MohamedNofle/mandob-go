# Mandob GO — Testing

**Runner:** Vitest (`apps/api`). **HTTP:** supertest.

## Commands

```bash
cd apps/api
npm test                 # full suite
npm run test:api         # test/ (e2e)
npm run test:db          # prisma/tests (schema integrity)
npm run typecheck        # tsc --noEmit
```

## Structure

- `prisma/tests/schema-integrity.spec.ts` — verifies models, enums, UUID/Timestamptz, idempotency, BR-003/audit constraints in SQL.
- `test/foundation.e2e.spec.ts` — health, request-id, error envelope, pagination, stack-trace hiding.
- `test/auth-rbac.e2e.spec.ts` — Argon2, login/suspend, refresh rotation + reuse, activation, RBAC, device revocation.
- `test/operations.e2e.spec.ts` — Fleet/Workforce services (in-memory Prisma mock): CRUD, duplicates, pagination, BR-003 helpers.

## Conventions

- e2e tests boot the real `AppModule` and **override `PrismaService`** with an in-memory mock (`SKIP_DB_CONNECT=true`).
- No live database required for the suite; DB-dependent flows are validated via migrations/seed during setup.
- New service logic should ship with a mock-based spec mirroring `operations.e2e.spec.ts`.

## Current Status

- 20/20 tests passing; `typecheck` clean.
