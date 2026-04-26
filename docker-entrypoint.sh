#!/bin/sh
set -e

echo "Starting URL Shortener..."

# ── Setup Adminer basic auth ──────────────────────────────────────
ADMINER_USER=${ADMINER_USER:-dbadmin}
if [ -z "$ADMINER_PASS" ]; then
  ADMINER_PASS=$(openssl rand -base64 12)
  echo "============================================"
  echo " Adminer auto-generated credentials:"
  echo "   URL : /adminer"
  echo "   User: $ADMINER_USER"
  echo "   Pass: $ADMINER_PASS"
  echo "============================================"
fi
printf '%s:%s\n' "$ADMINER_USER" "$(openssl passwd -apr1 "$ADMINER_PASS")" > /etc/nginx/.htpasswd

# ── Generate nginx config from template ──────────────────────────
PORT=${PORT:-80}
export PORT
envsubst '${PORT}' < /etc/nginx/nginx.conf.template > /etc/nginx/nginx.conf
echo "nginx configured on port ${PORT}"

mkdir -p /var/log/nginx

# ── Wait for PostgreSQL ───────────────────────────────────────────
echo "Waiting for database..."
echo "DATABASE_URL host: $(echo $DATABASE_URL | sed 's|.*@||' | sed 's|/.*||')"

RETRIES=30
until node -e "
const { Client } = require('/app/backend/node_modules/pg');
const client = new Client({ connectionString: process.env.DATABASE_URL });
client.connect()
  .then(() => { client.end(); process.exit(0); })
  .catch(err => { process.stderr.write('DB error: ' + err.message + '\n'); process.exit(1); });
"; do
  RETRIES=$((RETRIES - 1))
  if [ "$RETRIES" -le 0 ]; then
    echo "ERROR: Database not reachable after 60s. Check DATABASE_URL."
    exit 1
  fi
  echo "Retrying... ($RETRIES left)"
  sleep 2
done
echo "Database ready"

# ── Run Prisma migrations ─────────────────────────────────────────
cd /app/backend
MIGRATION_COUNT=$(find prisma/migrations -name "*.sql" 2>/dev/null | wc -l)
if [ "$MIGRATION_COUNT" -gt 0 ]; then
  echo "Running database migrations..."
  node_modules/.bin/prisma migrate deploy
else
  echo "No migrations found, pushing schema..."
  node_modules/.bin/prisma db push --accept-data-loss
fi
echo "Schema ready"

cd /app
mkdir -p /app/uploads

echo "Starting services..."
exec /usr/bin/supervisord -c /etc/supervisord.conf
