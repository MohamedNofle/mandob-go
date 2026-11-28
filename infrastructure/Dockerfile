# syntax=docker/dockerfile:1

# ---- Build stage ----
FROM node:20-alpine AS builder
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml tsconfig.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/api-contracts/package.json packages/api-contracts/

RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm --filter @mandob-go/api build \
 && pnpm --filter @mandob-go/api db:generate

# ---- Runtime stage ----
FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache openssl ca-certificates \
 && corepack enable && corepack prepare pnpm@9.0.0 --activate

COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/apps/api ./apps/api
COPY --from=builder --chown=node:node /app/packages ./packages
COPY --from=builder --chown=node:node /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder --chown=node:node /app/package.json ./package.json

WORKDIR /app/apps/api
RUN mkdir -p storage && chown -R node:node storage && chmod +x /app/apps/api/docker-entrypoint.sh
USER node
EXPOSE 3000

ENTRYPOINT ["/app/apps/api/docker-entrypoint.sh"]
CMD ["node", "dist/src/main.js"]