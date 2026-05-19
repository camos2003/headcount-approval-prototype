# syntax=docker/dockerfile:1.7
#
# Multi-stage build for the headcount-approval-process Next.js app.
# next.config.js sets output:"export" → the build emits a static HTML/JS bundle
# under ./out, which nginx serves in the runtime stage. No Node runtime in the
# final image.

# ---- builder ---------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app

# Install deps first for layer-cache friendliness.
COPY package.json package-lock.json ./
RUN npm ci --prefer-offline --no-audit

# Bring in the rest of the source and produce the static export at /app/out.
COPY . .
RUN npm run build

# ---- runtime ---------------------------------------------------------------
FROM nginx:1.27-alpine AS runtime

# Default nginx config serves /usr/share/nginx/html on :80 — that's all we need
# for a static export with trailingSlash:true.
COPY --from=builder /app/out /usr/share/nginx/html

EXPOSE 80
