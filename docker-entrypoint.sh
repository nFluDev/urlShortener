#!/bin/sh
set -e

echo "Starting URL Shortener..."

# ── Generate nginx config from template ──────────────────────────
PORT=${PORT:-80}
export PORT
envsubst '${PORT}' < /etc/nginx/nginx.conf.template > /etc/nginx/nginx.conf
echo "nginx configured on port ${PORT}"

# ── Ensure log dirs exist for nginx ──────────────────────────────
mkdir -p /var/log/nginx

# ── Wait for PostgreSQL ───────────────────────────────────────────
echo "Waiting for database..."
RETRIES=30
until node -e "
const { Client } = require('pg');
const client = new Client({ connectionString: process.env.DATABASE_URL });
client.connect().then(() => { client.end(); process.exit(0); }).catch(() => process.exit(1));
" 2>/dev/null; do
  RETRIES=$((RETRIES - 1))
  if [ "$RETRIES" -le 0 ]; then
    echo "ERROR: Database not reachable after 60s. Check DATABASE_URL."
    exit 1
  fi
  sleep 2
done
echo "Database ready"

# ── Run Prisma migrations ─────────────────────────────────────────
echo "Running database migrations..."
cd /app/backend
node_modules/.bin/prisma migrate deploy
echo "Migrations complete"

# ── Seed initial data if needed ───────────────────────────────────
cd /app

# ── Uploads dir ───────────────────────────────────────────────────
mkdir -p /app/uploads

echo "Starting services..."
exec /usr/bin/supervisord -c /etc/supervisord.conf
