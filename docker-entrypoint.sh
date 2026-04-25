#!/bin/sh
set -e

echo "🚀 Starting URL Shortener..."

# Wait for PostgreSQL
echo "⏳ Waiting for database..."
until node -e "
const { Client } = require('pg');
const url = process.env.DATABASE_URL;
const client = new Client({ connectionString: url });
client.connect().then(() => { client.end(); process.exit(0); }).catch(() => process.exit(1));
" 2>/dev/null; do
  sleep 2
done
echo "✅ Database ready"

# Run Prisma migrations
echo "🔄 Running database migrations..."
cd /app/backend
node_modules/.bin/prisma migrate deploy
echo "✅ Migrations complete"

cd /app

# Create uploads dir
mkdir -p /app/uploads

echo "🌐 Starting services..."
exec /usr/bin/supervisord -c /etc/supervisord.conf
