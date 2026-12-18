# syntax=docker/dockerfile:1

ARG NODE_VERSION=22.14.0
ARG NGINX_VERSION=1.27.4

FROM node:${NODE_VERSION}-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
WORKDIR /app
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

FROM base AS development
ENV NODE_ENV=development
COPY --chown=node:node --from=deps /app/node_modules ./node_modules
COPY --chown=node:node . .
RUN chown node:node /app
USER node
EXPOSE 5173
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5173/ >/dev/null 2>&1 || exit 1
CMD ["pnpm", "dev"]

FROM base AS build
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
COPY --from=deps /app/node_modules ./node_modules
COPY package.json index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json theme.css ./
COPY src ./src
RUN pnpm build

FROM nginxinc/nginx-unprivileged:${NGINX_VERSION}-alpine AS production
LABEL org.opencontainers.image.title="admin-so-front" \
      org.opencontainers.image.description="React + Vite + TypeScript frontend served by unprivileged Nginx" \
      org.opencontainers.image.source="https://github.com/GuilhermeMth/admin-so"

RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx-spa.conf /etc/nginx/conf.d/default.conf
COPY --from=build --chown=nginx:nginx /app/dist /usr/share/nginx/html

USER nginx
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
