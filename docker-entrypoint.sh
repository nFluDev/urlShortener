#!/bin/sh
set -e

echo "Starting URL Shortener..."

# ── Generate nginx config from template ──────────────────────────
PORT=${PORT:-80}
export PORT
# Derive APP_HOST from APP_URL (e.g. https://r.nflu.dev -> r.nflu.dev)
APP_HOST=$(echo "${APP_URL:-http://localhost}" | sed 's|https\?://||' | cut -d/ -f1 | cut -d: -f1)
export APP_HOST
envsubst '${PORT} ${APP_HOST}' < /etc/nginx/nginx.conf.template > /etc/nginx/nginx.conf
echo "nginx configured on port ${PORT}, host ${APP_HOST}"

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

  # Mark any failed/stuck migrations as finished directly in the DB.
  # All our migrations use IF NOT EXISTS so re-applying is safe.
  node -e "
const { Client } = require('/app/backend/node_modules/pg');
const client = new Client({ connectionString: process.env.DATABASE_URL });
client.connect().then(async () => {
  try {
    const res = await client.query(
      \"UPDATE \\\"_prisma_migrations\\\" SET finished_at = NOW(), logs = NULL WHERE finished_at IS NULL AND started_at IS NOT NULL RETURNING migration_name\"
    );
    if (res.rows.length > 0) {
      console.log('Resolved stuck migrations: ' + res.rows.map(r => r.migration_name).join(', '));
    }
  } catch(e) { /* _prisma_migrations may not exist yet, that is fine */ }
  await client.end();
}).catch(e => console.error('Migration resolve error:', e.message));
" || true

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
