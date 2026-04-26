# ─── Stage 1: Backend dependencies ──────────────────────────────────────
FROM node:20-alpine AS backend-deps
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install --only=production && npm cache clean --force

FROM node:20-alpine AS backend-build
WORKDIR /app/backend
RUN apk add --no-cache openssl
COPY backend/package*.json ./
RUN npm install && npm cache clean --force
COPY backend/ .
RUN npx prisma generate
RUN npm run build

# ─── Stage 2: Frontend dependencies ──────────────────────────────────────
FROM node:20-alpine AS frontend-deps
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install --only=production && npm cache clean --force

FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install && npm cache clean --force
COPY frontend/ .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ─── Stage 3: Final production image ─────────────────────────────────────
FROM node:20-alpine AS production

# Install system dependencies + PHP for Adminer
RUN apk add --no-cache nginx supervisor tzdata curl gettext openssl \
    php83 php83-pdo php83-pdo_pgsql php83-session php83-ctype php83-json

# Download Adminer (single PHP file, lightweight DB admin UI)
RUN mkdir -p /var/www/adminer && \
    curl -fsSL "https://github.com/vrana/adminer/releases/download/v4.8.1/adminer-4.8.1.php" \
    -o /var/www/adminer/index.php

# Install pm2 globally
RUN npm install -g pm2@latest && npm cache clean --force

WORKDIR /app

# ── Backend ──────────────────────────────────────
RUN mkdir -p /app/backend
COPY --from=backend-build /app/backend/dist ./backend/dist
COPY --from=backend-build /app/backend/node_modules ./backend/node_modules
COPY --from=backend-build /app/backend/prisma ./backend/prisma
COPY backend/package.json ./backend/

# ── Frontend (standalone) ────────────────────────
RUN mkdir -p /app/frontend
COPY --from=frontend-build /app/frontend/.next/standalone ./frontend
COPY --from=frontend-build /app/frontend/.next/static ./frontend/.next/static
COPY --from=frontend-build /app/frontend/public ./frontend/public

# ── Config files ─────────────────────────────────
COPY ecosystem.config.js .
COPY nginx.conf.template /etc/nginx/nginx.conf.template

# ── Uploads dir ──────────────────────────────────
RUN mkdir -p /app/uploads && chmod 777 /app/uploads

# ── Supervisor config ─────────────────────────────
RUN mkdir -p /etc/supervisor/conf.d
COPY supervisord.conf /etc/supervisord.conf

# ── Entrypoint ────────────────────────────────────
COPY docker-entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

EXPOSE 80
VOLUME ["/app/uploads"]
HEALTHCHECK --interval=30s --timeout=10s --start-period=90s --retries=3 \
  CMD curl -f http://127.0.0.1:3005/api/health || exit 1

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
