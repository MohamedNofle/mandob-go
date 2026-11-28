# Contributing to Mandob GO

## Setup

- Node.js 20 (see `.nvmrc`), pnpm 9.
- `pnpm install --frozen-lockfile`
- Copy `.env.example` to `.env` and set secrets.
- `pnpm --filter @mandob-go/api db:generate && pnpm --filter @mandob-go/api db:migrate:deploy`
- `pnpm --filter @mandob-go/api db:seed`

## Workflow

1. Branch from `develop`.
2. Keep changes focused; add tests for behavior changes.
3. Run `pnpm --filter @mandob-go/api typecheck`, `... build`, `... test`, `... test:api`, and `pnpm format:check`.
4. Open a pull request; CI must be green.

## Conventions

- TypeScript strict; NestJS modules per domain.
- Prisma schema changes require a migration under `apps/api/prisma/migrations`.
- Never commit `.env`, keystores, or real secrets.
- Update `CHANGELOG.md` for user-visible changes.
