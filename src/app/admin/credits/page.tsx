import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { eq, desc, sql } from "drizzle-orm";
import { organizations, creditTransactions, users } from "@/lib/db/schema";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CreditCard, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { CreditManager } from "./credit-manager";

export default async function AdminCreditsPage() {
  const session = await auth();
  const user = session?.user as any;

  if (user.role !== "admin") redirect("/dashboard");

  const orgs = await db.query.organizations.findMany({
    orderBy: [desc(organizations.createdAt)],
  });

  const orgsWithStats = await Promise.all(
    orgs.map(async (org) => {
      const recentTx = await db.query.creditTransactions.findMany({
        where: eq(creditTransactions.orgId, org.id),
        orderBy: [desc(creditTransactions.createdAt)],
        limit: 3,
      });

      const monthlyUsage = await db.execute(sql`
        SELECT COALESCE(SUM(credits_used), 0) as total
        FROM usage_logs
        WHERE org_id = ${org.id}
          AND created_at > NOW() - INTERVAL '30 days'
      `);

      return {
        ...org,
        recentTransactions: recentTx,
        monthlyUsage: Number(monthlyUsage[0]?.total ?? 0),
      };
    })
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Credit Management</h1>
        <p className="text-muted-foreground">
          Manage credits across all organizations
        </p>
      </div>

      <CreditManager
        organizations={orgs.map((o) => ({
          id: o.id,
          name: o.name,
          creditsBalance: o.creditsBalance,
        }))}
      />

      <div className="grid gap-4 md:grid-cols-2">
        {orgsWithStats.map((org) => (
          <Card key={org.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{org.name}</CardTitle>
                <Badge variant="outline">
                  {org.creditsBalance} credits
                </Badge>
              </div>
              <CardDescription>
                {org.monthlyUsage} credits used this month
              </CardDescription>
            </CardHeader>
            <CardContent>
              {org.recentTransactions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No transactions</p>
              ) : (
                <div className="space-y-2">
                  {org.recentTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center gap-2">
                        {tx.amount > 0 ? (
                          <ArrowUpRight className="h-3 w-3 text-green-500" />
                        ) : (
                          <ArrowDownRight className="h-3 w-3 text-red-500" />
                        )}
                        <span className="truncate max-w-[200px]">
                          {tx.description}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            tx.amount > 0 ? "text-green-600" : "text-red-600"
                          }
                        >
                          {tx.amount > 0 ? "+" : ""}
                          {tx.amount}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
