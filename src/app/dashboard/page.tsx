import { auth } from "@/auth";
import { db } from "@/lib/db";
import { eq, desc, sql } from "drizzle-orm";
import { organizations, apiKeys, usageLogs } from "@/lib/db/schema";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CreditCard, KeyRound, Activity, Zap } from "lucide-react";

export default async function DashboardPage() {
  const session = await auth();
  const user = session?.user as any;

  // Fetch org data
  const org = await db.query.organizations.findFirst({
    where: eq(organizations.id, user.orgId),
  });

  // Fetch API key count
  const keyCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(apiKeys)
    .where(eq(apiKeys.orgId, user.orgId));

  // Fetch recent usage
  const recentUsage = await db.query.usageLogs.findMany({
    where: eq(usageLogs.orgId, user.orgId),
    orderBy: [desc(usageLogs.createdAt)],
    limit: 5,
  });

  // Fetch total usage this month
  const monthUsage = await db
    .select({
      totalCredits: sql<number>`coalesce(sum(${usageLogs.creditsUsed}), 0)::int`,
      totalRequests: sql<number>`count(*)::int`,
    })
    .from(usageLogs)
    .where(eq(usageLogs.orgId, user.orgId));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {user.name || user.email}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Credits</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {org?.creditsBalance ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Available balance
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">API Keys</CardTitle>
            <KeyRound className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {keyCount[0]?.count ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Active keys
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Requests</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {monthUsage[0]?.totalRequests ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Credits Used</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {monthUsage[0]?.totalCredits ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Start */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Start</CardTitle>
          <CardDescription>
            Use your API key to access ChatGPT models
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md bg-muted p-4">
            <p className="text-sm text-muted-foreground mb-2">cURL Example:</p>
            <code className="text-sm font-mono">
              {`curl ${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/v1/chat/completions \\
  -H "Authorization: Bearer cala_YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "gpt-4o", "messages": [{"role": "user", "content": "Hello!"}]}'`}
            </code>
          </div>
          <div className="rounded-md bg-muted p-4">
            <p className="text-sm text-muted-foreground mb-2">Python:</p>
            <code className="text-sm font-mono">
              {`import openai

client = openai.OpenAI(
    api_key="cala_YOUR_API_KEY",
    base_url="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/v1"
)

response = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "Hello!"}]
)
print(response.choices[0].message.content)`}
            </code>
          </div>
        </CardContent>
      </Card>

      {/* Recent Usage */}
      {recentUsage.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Usage</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentUsage.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{log.model}</Badge>
                    <span className="text-muted-foreground">{log.endpoint}</span>
                  </div>
                  <div className="flex items-center gap-4 text-muted-foreground">
                    <span>{log.creditsUsed} credits</span>
                    <span>
                      {new Date(log.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
