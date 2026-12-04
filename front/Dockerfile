# syntax=docker/dockerfile:1

ARG NODE_VERSION=22.14.0
ARG NGINX_VERSION=1.27.4

# -----------------------------------------------------------------------------
# Base stage: Node.js + Corepack (pnpm pinned via package.json packageManager)
# -----------------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

WORKDIR /app

RUN corepack enable

# -----------------------------------------------------------------------------
# Dependencies stage: install all dependencies for build and development
# -----------------------------------------------------------------------------
FROM base AS deps

COPY package.json pnpm-lock.yaml ./

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# -----------------------------------------------------------------------------
# Development stage: Vite dev server with hot-reload (port 5173)
# Frente 3 (Compose dev): use target: development and mount ./front/src:/app/src
# -----------------------------------------------------------------------------
FROM base AS development

ENV NODE_ENV=development

COPY --chown=node:node --from=deps /app/node_modules ./node_modules
COPY --chown=node:node . .

USER node

EXPOSE 5173

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5173/ >/dev/null 2>&1 || exit 1

CMD ["pnpm", "dev"]

# -----------------------------------------------------------------------------
# Build stage: typecheck and build static Vite bundle into dist/
# -----------------------------------------------------------------------------
FROM base AS build

ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

COPY --from=deps /app/node_modules ./node_modules
COPY package.json index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY src ./src

RUN pnpm build

# -----------------------------------------------------------------------------
# Production stage: unprivileged Nginx serving static files (port 8080)
# Frente 3 (Nginx reverse proxy): proxy / -> http://front:8080
# -----------------------------------------------------------------------------
FROM nginxinc/nginx-unprivileged:${NGINX_VERSION}-alpine AS production

LABEL org.opencontainers.image.title="admin-so-front" \
      org.opencontainers.image.description="React + Vite + TypeScript frontend served by unprivileged Nginx" \
      org.opencontainers.image.source="https://github.com/GuilhermeMth/admin-so"

RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build --chown=nginx:nginx /app/dist /usr/share/nginx/html

USER nginx

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
