import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ─── Organizations ───────────────────────────────────────────
export const organizations = pgTable(
  "organizations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    creditsBalance: integer("credits_balance").notNull().default(0),
    creditsLimit: integer("credits_limit"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("organizations_name_idx").on(t.name)]
);

// ─── Users ───────────────────────────────────────────────────
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    name: text("name"),
    role: text("role").notNull().default("member"), // admin | member
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    index("users_org_id_idx").on(t.orgId),
    index("users_email_idx").on(t.email),
  ]
);

// ─── API Keys ────────────────────────────────────────────────
export const apiKeys = pgTable(
  "api_keys",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    keyHash: text("key_hash").notNull().unique(),
    keyPrefix: text("key_prefix").notNull(), // first 8 chars for display
    name: text("name").notNull().default("Default"),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    rateLimit: integer("rate_limit").default(60), // requests per minute
    isActive: boolean("is_active").notNull().default(true),
    lastUsedAt: timestamp("last_used_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("api_keys_user_id_idx").on(t.userId),
    index("api_keys_org_id_idx").on(t.orgId),
    index("api_keys_key_hash_idx").on(t.keyHash),
  ]
);

// ─── ChatGPT Accounts ───────────────────────────────────────
export const chatgptAccounts = pgTable(
  "chatgpt_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    cookieEncrypted: text("cookie_encrypted").notNull(),
    plan: text("plan").notNull().default("plus"), // go | plus | pro
    status: text("status").notNull().default("active"), // active | expired | rate_limited | error
    lastValidatedAt: timestamp("last_validated_at"),
    metadata: jsonb("metadata").default({}),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [index("chatgpt_accounts_org_id_idx").on(t.orgId)]
);

// ─── Usage Logs ──────────────────────────────────────────────
export const usageLogs = pgTable(
  "usage_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    apiKeyId: uuid("api_key_id").references(() => apiKeys.id, {
      onDelete: "set null",
    }),
    endpoint: text("endpoint").notNull(),
    model: text("model"),
    tokensIn: integer("tokens_in").default(0),
    tokensOut: integer("tokens_out").default(0),
    creditsUsed: integer("credits_used").notNull().default(1),
    statusCode: integer("status_code"),
    latencyMs: integer("latency_ms"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("usage_logs_org_id_idx").on(t.orgId),
    index("usage_logs_user_id_idx").on(t.userId),
    index("usage_logs_created_at_idx").on(t.createdAt),
  ]
);

// ─── Credit Transactions ─────────────────────────────────────
export const creditTransactions = pgTable(
  "credit_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(), // positive = credit, negative = debit
    type: text("type").notNull(), // purchase | usage | refund | grant | adjustment
    description: text("description"),
    metadata: jsonb("metadata").default({}),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("credit_transactions_org_id_idx").on(t.orgId),
    index("credit_transactions_created_at_idx").on(t.createdAt),
  ]
);
