import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { organizations, creditTransactions } from "@/lib/db/schema";

/**
 * Check if an organization has sufficient credits
 */
export async function checkCredits(
  orgId: string,
  required: number = 1
): Promise<{ hasCredits: boolean; balance: number }> {
  const org = await db.query.organizations.findFirst({
    where: eq(organizations.id, orgId),
  });

  if (!org) return { hasCredits: false, balance: 0 };

  return {
    hasCredits: org.creditsBalance >= required,
    balance: org.creditsBalance,
  };
}

/**
 * Deduct credits from an organization atomically
 */
export async function deductCredits(
  orgId: string,
  amount: number,
  description: string,
  metadata?: Record<string, any>
): Promise<{ success: boolean; balance?: number; error?: string }> {
  return db.transaction(async (tx) => {
    // Check current balance
    const org = await tx.query.organizations.findFirst({
      where: eq(organizations.id, orgId),
    });

    if (!org) {
      return { success: false, error: "Organization not found" };
    }

    if (org.creditsBalance < amount) {
      return {
        success: false,
        error: `Insufficient credits. Balance: ${org.creditsBalance}, Required: ${amount}`,
      };
    }

    // Deduct credits
    const newBalance = org.creditsBalance - amount;
    await tx
      .update(organizations)
      .set({
        creditsBalance: newBalance,
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, orgId));

    // Record transaction
    await tx.insert(creditTransactions).values({
      orgId,
      amount: -amount,
      type: "usage",
      description,
      metadata: metadata || {},
    });

    return { success: true, balance: newBalance };
  });
}

/**
 * Add credits to an organization
 */
export async function addCredits(
  orgId: string,
  amount: number,
  type: string,
  description?: string,
  metadata?: Record<string, any>
): Promise<{ success: boolean; balance?: number; error?: string }> {
  return db.transaction(async (tx) => {
    const org = await tx.query.organizations.findFirst({
      where: eq(organizations.id, orgId),
    });

    if (!org) {
      return { success: false, error: "Organization not found" };
    }

    const newBalance = org.creditsBalance + amount;
    await tx
      .update(organizations)
      .set({
        creditsBalance: newBalance,
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, orgId));

    await tx.insert(creditTransactions).values({
      orgId,
      amount,
      type,
      description: description || `Credit ${type}`,
      metadata: metadata || {},
    });

    return { success: true, balance: newBalance };
  });
}

/**
 * Get credit transaction history for an organization
 */
export async function getTransactionHistory(
  orgId: string,
  limit: number = 50,
  offset: number = 0
) {
  return db.query.creditTransactions.findMany({
    where: eq(creditTransactions.orgId, orgId),
    orderBy: (t, { desc }) => [desc(t.createdAt)],
    limit,
    offset,
  });
}
