import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { sql, eq } from "drizzle-orm";
import {
  organizations,
  users,
  apiKeys,
  usageLogs,
} from "@/lib/db/schema";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Users, KeyRound, CreditCard, Activity } from "lucide-react";

export default async function AdminPage() {
  const session = await auth();
  const user = session?.user as any;

  if (user.role !== "admin") redirect("/dashboard");

  // System-wide stats
  const stats = await db
    .select({
      totalUsers: sql<number>`count(distinct ${users.id})::int`,
      totalOrgs: sql<number>`count(distinct ${organizations.id})::int`,
      totalKeys: sql<number>`count(distinct ${apiKeys.id})::int`,
      totalRequests: sql<number>`count(distinct ${usageLogs.id})::int`,
      totalCreditsUsed: sql<number>`coalesce(sum(${usageLogs.creditsUsed}), 0)::int`,
    })
    .from(users)
    .leftJoin(organizations, eq(users.orgId, organizations.id))
    .leftJoin(apiKeys, eq(apiKeys.orgId, organizations.id))
    .leftJoin(usageLogs, eq(usageLogs.orgId, organizations.id));

  const s = stats[0] || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">
          System overview and management
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{s.totalUsers ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Organizations</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{s.totalOrgs ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">API Keys</CardTitle>
            <KeyRound className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{s.totalKeys ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Requests
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{s.totalRequests ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Credits Consumed
            </CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{s.totalCreditsUsed ?? 0}</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
