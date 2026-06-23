#!/bin/sh
set -e

echo "⏳ Waiting for PostgreSQL..."
until pg_isready -h postgres -U cala -q 2>/dev/null; do
  sleep 1
done
echo "✅ PostgreSQL is ready"

echo "🔄 Pushing database schema..."
npx drizzle-kit push --force

echo "👤 Creating admin user if not exists..."
node -e "
const { drizzle } = require('drizzle-orm/postgres-js');
const postgres = require('postgres');
const bcrypt = require('bcryptjs');
const { organizations, users } = require('./src/lib/db/schema');
const { eq } = require('drizzle-orm');

async function seed() {
  const client = postgres(process.env.DATABASE_URL);
  const db = drizzle(client);

  // Check if admin exists
  const existing = await db.query.users.findFirst({
    where: eq(users.email, 'admin@cala.dev'),
  });

  if (!existing) {
    // Create org
    const [org] = await db.insert(organizations).values({
      name: 'Default Organization',
      creditsBalance: 500,
    }).returning();

    // Create admin user
    const hash = bcrypt.hashSync('admin1234', 12);
    await db.insert(users).values({
      email: 'admin@cala.dev',
      passwordHash: hash,
      name: 'Admin',
      role: 'admin',
      orgId: org.id,
    });

    console.log('✅ Created admin user: admin@cala.dev / admin1234');
  } else {
    console.log('ℹ️  Admin user already exists');
  }

  await client.end();
}

seed().catch(console.error);
"

echo "🚀 CALA is ready!"
exec "$@"
