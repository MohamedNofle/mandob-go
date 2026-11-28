# Mandob GO

Independent Self-Hosted Distribution Operations Management System.

## Architecture Overview

- **Deployment:** Independent Self-Hosted (Linux + Docker Compose)
- **Backend:** NestJS + TypeScript (Modular Monolith)
- **Database:** PostgreSQL + Prisma ORM
- **Desktop:** Electron + React + TypeScript (Windows)
- **Mobile:** Flutter + SQLite (Android, Offline-First)

## Monorepo Structure

```text
mandob-go/
├── apps/
│   ├── api/        # NestJS Modular Monolith & Prisma Schema
│   ├── desktop/    # Electron + React Supervisor App
│   └── mobile/     # Flutter Offline-First Representative App
├── packages/
│   ├── api-contracts/
│   └── shared-types/
├── infrastructure/ # Docker, backup, deployment & monitoring scripts
├── docs/           # PRD, SRS, SAD, DATABASE, API, SECURITY, TESTING
└── scripts/
```

## Documentation

- [`docs/DATABASE.md`](docs/DATABASE.md) — ERD, tables, business rules.
- [`docs/API.md`](docs/API.md) — REST endpoints, envelope, error codes.
- [`docs/SECURITY.md`](docs/SECURITY.md) — auth, RBAC, hardening.
- [`docs/TESTING.md`](docs/TESTING.md) — test structure & commands.
- [`docs/PRODUCTIZATION.md`](docs/PRODUCTIZATION.md) — release, operations, remaining product tasks.
- [`docs/FREE_STACK.md`](docs/FREE_STACK.md) — zero-cost production stack and distribution.

## Production Deployment

```bash
export POSTGRES_PASSWORD=... JWT_ACCESS_SECRET=... JWT_REFRESH_SECRET=... ACTIVATION_CODE_HMAC_SECRET=...
docker compose -f infrastructure/docker-compose.prod.yml up -d --build
```

The API applies Prisma migrations on start and persists uploads in a Docker volume.
Add `infrastructure/docker-compose.proxy.yml` for automatic HTTPS via Caddy.

## Quality Gates

```bash
pnpm --filter @mandob-go/api typecheck
pnpm --filter @mandob-go/api build
pnpm --filter @mandob-go/api test
pnpm --filter @mandob-go/api test:api
pnpm format:check
```

CI runs the same gates on every push/PR (`.github/workflows/ci.yml`).

## Landing Page & Downloads

- Landing page: [`landing/`](landing/) (Arabic RTL, free static hosting).
- Deploy free: GitHub Pages (`.github/workflows/pages.yml`), Netlify Drop, or Cloudflare Pages.
- Configure `landing/config.js` with your GitHub repo; APK/desktop links point to the latest release.
- Publish: `./infrastructure/publish.ps1 -RepoUrl https://github.com/USER/REPO.git`.

## Getting Started (Database & Tooling)

1. Copy `.env.example` to `.env` and set your database credentials.
2. Start PostgreSQL:
   ```bash
   docker compose up -d
   ```
3. Install dependencies:
   ```bash
   pnpm install
   ```
4. Validate & generate Prisma client:
   ```bash
   pnpm db:validate
   pnpm db:generate
   ```
5. Run migrations & seed:
   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```

## Author & Idea Owner

- **Mohamed Nofle** — Developer & Idea Owner
