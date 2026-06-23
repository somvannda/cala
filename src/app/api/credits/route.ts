import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { organizations, creditTransactions, users } from "@/lib/db/schema";
import { eq, desc, sql } from "drizzle-orm";
import { getServerSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, session.user.id),
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const org = await db.query.organizations.findFirst({
    where: eq(organizations.id, user.orgId),
  });

  if (!org) {
    return NextResponse.json({ error: "Organization not found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const limit = parseInt(url.searchParams.get("limit") || "50");
  const offset = parseInt(url.searchParams.get("offset") || "0");

  const transactions = await db.query.creditTransactions.findMany({
    where: eq(creditTransactions.orgId, user.orgId),
    orderBy: [desc(creditTransactions.createdAt)],
    limit,
    offset,
  });

  const totalResult = await db.execute(
    sql`SELECT COUNT(*) as count FROM credit_transactions WHERE org_id = ${user.orgId}`
  );

  return NextResponse.json({
    balance: org.creditsBalance,
    limit: org.creditsLimit,
    transactions,
    total: Number(totalResult[0]?.count ?? 0),
  });
}

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, session.user.id),
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { amount, paymentMethod, description } = body;

  if (!amount || typeof amount !== "number" || amount <= 0) {
    return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 });
  }

  if (amount > 10000) {
    return NextResponse.json({ error: "Maximum top-up is 10,000 credits" }, { status: 400 });
  }

  const result = await db.transaction(async (tx) => {
    const org = await tx.query.organizations.findFirst({
      where: eq(organizations.id, user.orgId),
    });

    if (!org) {
      throw new Error("Organization not found");
    }

    const newBalance = org.creditsBalance + amount;
    await tx
      .update(organizations)
      .set({ creditsBalance: newBalance, updatedAt: new Date() })
      .where(eq(organizations.id, user.orgId));

    await tx.insert(creditTransactions).values({
      orgId: user.orgId,
      amount,
      type: "purchase",
      description: description || `Credit top-up: ${amount} credits`,
      metadata: {
        paymentMethod: paymentMethod || "manual",
        addedBy: user.id,
      },
    });

    return { balance: newBalance };
  });

  return NextResponse.json({
    success: true,
    balance: result.balance,
    message: `Added ${amount} credits`,
  });
}
