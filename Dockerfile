# Naleta Story — image multi-stage (M1).
# dev      : dépendances + serveur Next de développement (compose.yaml)
# builder  : génération Prisma + build Next standalone
# migrate  : CLI Prisma + migrations, pour le job de migration prod
# runner   : serveur standalone non-root (compose.prod.yaml)
FROM node:24-bookworm-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f AS base
ENV PNPM_HOME=/usr/local/share/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN npm install -g pnpm@10.17.0 && pnpm --version
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# Sans .npmrc : le magasin pnpm par défaut du conteneur est utilisé.
RUN --mount=type=cache,id=naleta-pnpm,target=/usr/local/share/pnpm/store pnpm install --frozen-lockfile --ignore-scripts=false --store-dir=/usr/local/share/pnpm/store

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Valeurs factices réservées au build (validation d'import uniquement).
# Les pages sont dynamiques et ne touchent ni la base ni les secrets au build ;
# le conteneur final lit les vraies variables au démarrage.
ARG BUILD_DATABASE_URL=postgresql://build:build@localhost:5432/build?schema=public
ARG BUILD_AUTH_SECRET=build-only-dummy-secret-not-used-at-runtime-00
ARG BUILD_APP_URL=http://localhost:3001
ENV DATABASE_URL=$BUILD_DATABASE_URL AUTH_SECRET=$BUILD_AUTH_SECRET APP_URL=$BUILD_APP_URL
RUN pnpm db:generate && pnpm build

FROM base AS migrate
COPY --from=deps /app/node_modules ./node_modules
COPY package.json prisma.config.ts ./
COPY prisma ./prisma
COPY scripts ./scripts
COPY src/lib ./src/lib

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 --ingroup nodejs nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
RUN mkdir -p /app/data/media && chown -R nextjs:nodejs /app/data
USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
CMD ["node", "server.js"]

FROM base AS dev
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm db:generate
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
CMD ["pnpm", "dev"]
