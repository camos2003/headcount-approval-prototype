# syntax=docker/dockerfile:1.7
#
# Multi-stage build for the headcount-approval-process Next.js app.
# The app now has API routes that talk to Azure Cosmos DB for MongoDB, so it
# runs as a Node server (next.config.js output:"standalone") — not the old
# nginx-static export.

# ---- builder ---------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app

# Install deps first for layer-cache friendliness.
COPY package.json package-lock.json ./
RUN npm ci --prefer-offline --no-audit

# Bring in the rest of the source and produce the standalone server build.
COPY . .
RUN npm run build

# ---- runtime ---------------------------------------------------------------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# Raise Node's HTTP header limit (default 16KB) so the chunked oauth2-proxy /
# Entra session cookie forwarded by the SSO gate doesn't get 431'd upstream.
# Node equivalent of the nginx large-header buffers in edgetosftp.
ENV NODE_OPTIONS=--max-http-header-size=65536

# Run as the built-in non-root node user.
USER node

# standalone output bundles a minimal server.js + just the node_modules it needs.
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public

EXPOSE 3000
CMD ["node", "server.js"]
