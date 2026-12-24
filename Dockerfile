# syntax=docker/dockerfile:1.7
# Multi-stage production Dockerfile for Cornerstone School (Dokploy VPS ready)

# Stage 1: Install dependencies
FROM node:22-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY package.json package-lock.json* ./
RUN npm ci --include=dev --legacy-peer-deps || npm install --include=dev --legacy-peer-deps

# Stage 2: Generate Prisma client & build Vite frontend
FROM node:22-alpine AS builder
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NODE_ENV=production
# Generate Prisma client when @prisma/client is installed for PostgreSQL VPS builds
RUN if [ -f prisma/schema.prisma ]; then npx --yes prisma generate || true; fi
RUN npm run build

# Stage 3: Minimal production runtime
FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl wget

ENV NODE_ENV=production
ENV PORT=3000
ENV UPLOAD_DIR=/app/uploads

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 cornerstone \
  && mkdir -p /app/uploads /app/data \
  && chown -R cornerstone:nodejs /app/uploads /app/data

COPY --from=builder --chown=cornerstone:nodejs /app/package.json ./package.json
COPY --from=builder --chown=cornerstone:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=cornerstone:nodejs /app/dist ./dist
COPY --from=builder --chown=cornerstone:nodejs /app/server.ts ./server.ts
COPY --from=builder --chown=cornerstone:nodejs /app/src ./src
COPY --from=builder --chown=cornerstone:nodejs /app/prisma ./prisma
COPY --from=builder --chown=cornerstone:nodejs /app/tsconfig.json ./tsconfig.json

VOLUME ["/app/uploads", "/app/data"]
USER cornerstone

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/api/health || exit 1

CMD ["npm", "start"]
