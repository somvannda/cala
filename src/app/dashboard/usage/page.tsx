import { auth } from "@/auth";
import { db } from "@/lib/db";
import { eq, desc, sql } from "drizzle-orm";
import { usageLogs } from "@/lib/db/schema";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default async function UsagePage() {
  const session = await auth();
  const user = session?.user as any;

  // Get total stats
  const stats = await db
    .select({
      totalRequests: sql<number>`count(*)::int`,
      totalCredits: sql<number>`coalesce(sum(${usageLogs.creditsUsed}), 0)::int`,
      avgLatency: sql<number>`coalesce(avg(${usageLogs.latencyMs}), 0)::int`,
    })
    .from(usageLogs)
    .where(eq(usageLogs.orgId, user.orgId));

  // Get usage by model
  const byModel = await db
    .select({
      model: usageLogs.model,
      requests: sql<number>`count(*)::int`,
      credits: sql<number>`coalesce(sum(${usageLogs.creditsUsed}), 0)::int`,
    })
    .from(usageLogs)
    .where(eq(usageLogs.orgId, user.orgId))
    .groupBy(usageLogs.model)
    .orderBy(desc(sql`count(*)::int`))
    .limit(10);

  // Get recent logs
  const recentLogs = await db.query.usageLogs.findMany({
    where: eq(usageLogs.orgId, user.orgId),
    orderBy: [desc(usageLogs.createdAt)],
    limit: 20,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Usage</h1>
        <p className="text-muted-foreground">
          Track your API usage and spending
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats[0]?.totalRequests ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Credits Used</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats[0]?.totalCredits ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Latency</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats[0]?.avgLatency ?? 0}ms
            </div>
          </CardContent>
        </Card>
      </div>

      {byModel.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Usage by Model</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Model</TableHead>
                  <TableHead>Requests</TableHead>
                  <TableHead>Credits</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {byModel.map((m) => (
                  <TableRow key={m.model}>
                    <TableCell>
                      <Badge variant="outline">{m.model || "unknown"}</Badge>
                    </TableCell>
                    <TableCell>{m.requests}</TableCell>
                    <TableCell>{m.credits}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Recent Requests</CardTitle>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No usage yet. Make your first API call!
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Endpoint</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>Credits</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Latency</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {log.endpoint}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{log.model}</Badge>
                    </TableCell>
                    <TableCell>{log.creditsUsed}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          log.statusCode && log.statusCode < 400
                            ? "default"
                            : "destructive"
                        }
                      >
                        {log.statusCode}
                      </Badge>
                    </TableCell>
                    <TableCell>{log.latencyMs}ms</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
