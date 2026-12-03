# syntax=docker/dockerfile:1

ARG NODE_VERSION=24

# -----------------------------------------------------------------------------
# Base stage: Node.js + Corepack (pnpm pinned via package.json packageManager)
# -----------------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

WORKDIR /app

RUN corepack enable

# -----------------------------------------------------------------------------
# Dependencies stage: install all dependencies for building/development
# -----------------------------------------------------------------------------
FROM base AS deps

COPY package.json pnpm-lock.yaml ./

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# -----------------------------------------------------------------------------
# Production dependencies stage: install only runtime dependencies
# -----------------------------------------------------------------------------
FROM base AS prod-deps

COPY package.json pnpm-lock.yaml ./

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --prod --frozen-lockfile

# -----------------------------------------------------------------------------
# Development stage: hot-reload support for local container development
# -----------------------------------------------------------------------------
FROM base AS development

ENV NODE_ENV=development

COPY --from=deps /app/node_modules ./node_modules
COPY . .

EXPOSE 3000

CMD ["pnpm", "start:dev"]

# -----------------------------------------------------------------------------
# Build stage: compile TypeScript into dist/
# -----------------------------------------------------------------------------
FROM base AS build

COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src

RUN pnpm build

# -----------------------------------------------------------------------------
# Production stage: minimal, hardened, non-root runtime image
# -----------------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS production

LABEL org.opencontainers.image.title="admin-so-api" \
      org.opencontainers.image.description="NestJS API with PostgreSQL and TypeORM" \
      org.opencontainers.image.source="https://github.com/GuilhermeMth/admin-so"

RUN apk add --no-cache dumb-init

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY --chown=node:node package.json ./
COPY --chown=node:node --from=prod-deps /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/dist ./dist

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/main.js"]
