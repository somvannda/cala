import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { organizations, users, creditTransactions } from "@/lib/db/schema";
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

  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const orgs = await db.query.organizations.findMany({
    orderBy: [desc(organizations.createdAt)],
  });

  const orgsWithStats = await Promise.all(
    orgs.map(async (org) => {
      const recentTransactions = await db.query.creditTransactions.findMany({
        where: eq(creditTransactions.orgId, org.id),
        orderBy: [desc(creditTransactions.createdAt)],
        limit: 5,
      });

      const totalUsage = await db.execute(sql`
        SELECT COALESCE(SUM(credits_used), 0) as total_credits
        FROM usage_logs
        WHERE org_id = ${org.id}
          AND created_at > NOW() - INTERVAL '30 days'
      `);

      return {
        ...org,
        recentTransactions,
        monthlyCreditsUsed: Number(totalUsage[0]?.total_credits ?? 0),
      };
    })
  );

  return NextResponse.json({ organizations: orgsWithStats });
}

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, session.user.id),
  });

  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { orgId, amount, type, description } = body;

  if (!orgId) {
    return NextResponse.json({ error: "orgId is required" }, { status: 400 });
  }

  if (!amount || typeof amount !== "number") {
    return NextResponse.json({ error: "Amount must be a number" }, { status: 400 });
  }

  if (!type || !["grant", "deduct", "adjustment"].includes(type)) {
    return NextResponse.json({ error: "Type must be grant, deduct, or adjustment" }, { status: 400 });
  }

  const result = await db.transaction(async (tx) => {
    const org = await tx.query.organizations.findFirst({
      where: eq(organizations.id, orgId),
    });

    if (!org) {
      throw new Error("Organization not found");
    }

    const creditAmount = type === "deduct" ? -Math.abs(amount) : Math.abs(amount);
    const newBalance = org.creditsBalance + creditAmount;

    if (newBalance < 0) {
      throw new Error(`Insufficient credits. Balance: ${org.creditsBalance}, Requested deduction: ${Math.abs(amount)}`);
    }

    await tx
      .update(organizations)
      .set({ creditsBalance: newBalance, updatedAt: new Date() })
      .where(eq(organizations.id, orgId));

    await tx.insert(creditTransactions).values({
      orgId,
      amount: creditAmount,
      type,
      description: description || `Admin ${type}: ${Math.abs(amount)} credits`,
      metadata: {
        adminId: user.id,
        adminEmail: user.email,
      },
    });

    return { balance: newBalance };
  });

  return NextResponse.json({
    success: true,
    balance: result.balance,
    message: `${type === "deduct" ? "Deducted" : "Granted"} ${Math.abs(amount)} credits`,
  });
}
