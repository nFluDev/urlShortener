#!/bin/sh
set -e

echo "Starting URL Shortener..."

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

  # Resolve any failed migrations so deploy is not blocked (migrations use IF NOT EXISTS)
  node -e "
const { Client } = require('/app/backend/node_modules/pg');
const client = new Client({ connectionString: process.env.DATABASE_URL });
client.connect().then(async () => {
  try {
    const res = await client.query(\"SELECT migration_name FROM \\\"_prisma_migrations\\\" WHERE finished_at IS NULL AND started_at IS NOT NULL\");
    if (res.rows.length > 0) {
      const fs = require('fs');
      fs.writeFileSync('/tmp/failed_migrations.txt', res.rows.map(r => r.migration_name).join('\n'));
      console.log('Found failed migrations: ' + res.rows.map(r => r.migration_name).join(', '));
    }
  } catch(e) { /* table may not exist yet */ }
  await client.end();
}).catch(e => console.error('Migration check error:', e.message));
" 2>/dev/null || true

  if [ -f /tmp/failed_migrations.txt ]; then
    while IFS= read -r migration_name; do
      echo "Resolving failed migration as applied: $migration_name"
      node_modules/.bin/prisma migrate resolve --applied "$migration_name" 2>/dev/null || true
    done < /tmp/failed_migrations.txt
    rm -f /tmp/failed_migrations.txt
  fi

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
