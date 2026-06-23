import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/proxy";
import { db } from "@/lib/db";
import { usageLogs } from "@/lib/db/schema";
import { eq, desc, sql } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof Response) return auth;

  const url = new URL(request.url);
  const limit = parseInt(url.searchParams.get("limit") || "20");

  const imageRequests = await db.query.usageLogs.findMany({
    where: eq(usageLogs.orgId, auth.orgId),
    orderBy: [desc(usageLogs.createdAt)],
    limit,
  });

  const stats = await db.execute(sql`
    SELECT
      COUNT(*) as total_requests,
      COUNT(CASE WHEN status_code = 200 THEN 1 END) as successful,
      COUNT(CASE WHEN status_code != 200 THEN 1 END) as failed,
      COALESCE(SUM(credits_used), 0) as total_credits
    FROM usage_logs
    WHERE org_id = ${auth.orgId}
      AND endpoint LIKE '%images%'
      AND created_at > NOW() - INTERVAL '24 hours'
  `);

  const s = stats[0] || {};

  return NextResponse.json({
    stats: {
      totalRequests: Number(s.total_requests ?? 0),
      successful: Number(s.successful ?? 0),
      failed: Number(s.failed ?? 0),
      totalCredits: Number(s.total_credits ?? 0),
    },
    recent: imageRequests.filter((l) =>
      l.endpoint?.includes("images")
    ).map((log) => ({
      id: log.id,
      endpoint: log.endpoint,
      model: log.model,
      statusCode: log.statusCode,
      latencyMs: log.latencyMs,
      creditsUsed: log.creditsUsed,
      createdAt: log.createdAt,
    })),
  });
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
