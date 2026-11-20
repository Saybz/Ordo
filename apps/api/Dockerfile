# Build depuis la racine du monorepo :
#   docker build -f apps/api/Dockerfile -t ordo-api .
FROM node:22-bookworm-slim AS base
RUN corepack enable && corepack prepare pnpm@10.34.6 --activate
WORKDIR /app

FROM base AS deps
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/api/package.json apps/api/
COPY packages/shared-types/package.json packages/shared-types/
# Web présent pour que le workspace pnpm reste cohérent (pas installé en profondeur).
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter @ordo/api... --filter @ordo/shared-types...

FROM deps AS build
COPY tsconfig.base.json ./
COPY packages/shared-types packages/shared-types
COPY apps/api apps/api
RUN pnpm --filter @ordo/shared-types build \
  && pnpm --filter @ordo/api build \
  && pnpm --filter @ordo/api exec prisma generate

FROM node:22-bookworm-slim AS runner
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates ghostscript \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable && corepack prepare pnpm@10.34.6 --activate \
  && addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 --home /home/nestjs nestjs \
  && mkdir -p /home/nestjs \
  && chown nestjs:nodejs /home/nestjs
WORKDIR /app
ENV HOME=/home/nestjs
ENV NODE_ENV=production
ENV PORT=3001

COPY --from=build --chown=nestjs:nodejs /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml /app/.npmrc ./
COPY --from=build --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=build --chown=nestjs:nodejs /app/packages/shared-types ./packages/shared-types
COPY --from=build --chown=nestjs:nodejs /app/apps/api/package.json ./apps/api/
COPY --from=build --chown=nestjs:nodejs /app/apps/api/dist ./apps/api/dist
COPY --from=build --chown=nestjs:nodejs /app/apps/api/prisma ./apps/api/prisma
COPY --from=build --chown=nestjs:nodejs /app/apps/api/node_modules ./apps/api/node_modules
COPY --chown=nestjs:nodejs apps/api/docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

WORKDIR /app/apps/api
USER nestjs
EXPOSE 3001
ENTRYPOINT ["/docker-entrypoint.sh"]
