import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL!;

// Connection pool for queries
const client = postgres(connectionString, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
});

export const db = drizzle(client, { schema });

// For migrations - use this client
export const migrationClient = postgres(connectionString, { max: 1 });

// Helper to close connections
export async function closeDb() {
  await client.end();
}
