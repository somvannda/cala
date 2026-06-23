#!/bin/sh
set -e

echo "⏳ Waiting for PostgreSQL..."
until pg_isready -h postgres -U cala -q 2>/dev/null; do
  sleep 1
done
echo "✅ PostgreSQL is ready"

echo "🔄 Pushing database schema..."
psql "$DATABASE_URL" -f /app/init.sql

echo "👤 Seeding admin user..."
psql "$DATABASE_URL" -c "
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@cala.dev') THEN
    WITH org AS (
      INSERT INTO organizations (name, credits_balance) VALUES ('Default', 500)
      RETURNING id
    )
    INSERT INTO users (email, password_hash, name, role, org_id)
    SELECT 'admin@cala.dev', '\$2b\$12\$tErkR.3jCJv74ue3yR/wn.R6nHzTdCZwzQI5OINDIX/oCC23m1rOm', 'Admin', 'admin', id FROM org;
    RAISE NOTICE 'Admin created: admin@cala.dev / admin1234';
  ELSE
    RAISE NOTICE 'Admin exists';
  END IF;
END
\$\$;
"

echo "🚀 Starting CALA server..."
exec su -s /bin/sh nextjs -c "node server.js"
