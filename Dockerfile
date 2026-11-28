# FDE Academy: the Next.js site in a small, non-root production image.
#
#   docker compose up -d --build          (see docker-compose.yml)
#
# Three stages: install dependencies → build → copy only what the server needs.

FROM node:24.11-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:24.11-alpine AS build
WORKDIR /app
# Baked into the client bundle at build time: the GitHub owner for "View on GitHub" links.
ARG NEXT_PUBLIC_GITHUB_OWNER=VITCS
ENV NEXT_PUBLIC_GITHUB_OWNER=$NEXT_PUBLIC_GITHUB_OWNER \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:24.11-alpine AS run
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
# The standalone server, its static assets, the downloads, and the project sources the
# tutorials display (read again at runtime when a cached page is regenerated).
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/projects ./projects
# Accounts and reading progress (SQLite). Mount a volume here so it survives rebuilds.
RUN mkdir -p /app/data && chown node:node /app/data
ENV DATABASE_PATH=/app/data/fde-academy.db
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1
CMD ["node", "server.js"]
