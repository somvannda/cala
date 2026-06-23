import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiKeys, usageLogs, organizations } from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { verifyApiKey, extractApiKey } from "@/lib/api-keys";
import { checkCredits, deductCredits } from "@/lib/credits";

const OMNIROUTE_URL = process.env.OMNIROUTE_URL || "http://localhost:20128";
const OMNIROUTE_API_KEY = process.env.OMNIROUTE_API_KEY || "";

interface ProxyContext {
  endpoint: string;
  body?: any;
}

interface AuthResult {
  userId: string;
  orgId: string;
  apiKeyId: string;
  rateLimit: number;
}

export async function authenticateRequest(
  request: NextRequest
): Promise<AuthResult | NextResponse> {
  const rawKey = extractApiKey(request.headers.get("authorization"));

  if (!rawKey) {
    return NextResponse.json(
      { error: { message: "Missing API key. Pass it in the Authorization header.", type: "auth_error" } },
      { status: 401 }
    );
  }

  const prefix = rawKey.slice(0, 12);
  const row = await db.query.apiKeys.findFirst({
    where: and(eq(apiKeys.keyPrefix, prefix), eq(apiKeys.isActive, true)),
  });

  if (!row) {
    return NextResponse.json(
      { error: { message: "Invalid API key.", type: "auth_error" } },
      { status: 401 }
    );
  }

  if (!verifyApiKey(rawKey, row.keyHash)) {
    return NextResponse.json(
      { error: { message: "Invalid API key.", type: "auth_error" } },
      { status: 401 }
    );
  }

  await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, row.id));

  return {
    userId: row.userId,
    orgId: row.orgId,
    apiKeyId: row.id,
    rateLimit: row.rateLimit || 60,
  };
}

async function checkRateLimit(apiKeyId: string, rateLimit: number): Promise<{ allowed: boolean; remaining: number; resetMs: number }> {
  const windowMs = 60_000;
  const cutoff = new Date(Date.now() - windowMs);

  const result = await db.execute(sql`
    SELECT COUNT(*) as request_count
    FROM usage_logs
    WHERE api_key_id = ${apiKeyId}
      AND created_at > ${cutoff.toISOString()}
  `);

  const count = Number(result[0]?.request_count ?? 0);
  const remaining = Math.max(0, rateLimit - count);

  return {
    allowed: count < rateLimit,
    remaining,
    resetMs: windowMs,
  };
}

export async function proxyToOmniRoute(
  ctx: ProxyContext,
  auth: AuthResult,
  request: NextRequest
): Promise<Response> {
  const start = Date.now();

  const rateLimitResult = await checkRateLimit(auth.apiKeyId, auth.rateLimit);
  if (!rateLimitResult.allowed) {
    return NextResponse.json(
      {
        error: {
          message: `Rate limit exceeded. Max ${auth.rateLimit} requests per minute.`,
          type: "rate_limit_error",
        },
      },
      {
        status: 429,
        headers: {
          "X-RateLimit-Limit": String(auth.rateLimit),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset-Ms": String(rateLimitResult.resetMs),
          "Retry-After": "60",
        },
      }
    );
  }

  const creditCheck = await checkCredits(auth.orgId, 1);
  if (!creditCheck.hasCredits) {
    return NextResponse.json(
      {
        error: {
          message: `Insufficient credits. Balance: ${creditCheck.balance}. Please top up your account.`,
          type: "billing_error",
        },
      },
      { status: 402 }
    );
  }

  try {
    const targetUrl = `${OMNIROUTE_URL}${ctx.endpoint}`;
    const isStreaming = ctx.body?.stream === true;
    const isImageEndpoint = ctx.endpoint.includes("/images/");

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OMNIROUTE_API_KEY}`,
    };

    const controller = new AbortController();
    const timeoutMs = isImageEndpoint ? 180_000 : 120_000;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    const response = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: ctx.body ? JSON.stringify(ctx.body) : undefined,
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));

    if (isStreaming && response.status === 200) {
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body for streaming");
      }

      const encoder = new TextEncoder();
      const decoder = new TextDecoder();
      let buffer = "";
      let tokensIn = 0;
      let tokensOut = 0;
      let model = ctx.body?.model || "unknown";

      const transform = new TransformStream({
        transform(chunk, controller) {
          buffer += decoder.decode(chunk, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6).trim();
              if (data === "[DONE]") {
                controller.enqueue(encoder.encode("data: [DONE]\n\n"));
                continue;
              }

              try {
                const parsed = JSON.parse(data);
                if (parsed.model) model = parsed.model;
                if (parsed.usage) {
                  tokensIn = parsed.usage.prompt_tokens || 0;
                  tokensOut = parsed.usage.completion_tokens || 0;
                }
              } catch {}

              controller.enqueue(encoder.encode(line + "\n"));
            }
          }
        },
        flush(controller) {
          if (buffer.trim()) {
            controller.enqueue(encoder.encode(buffer));
          }
        },
      });

      const latencyMs = Date.now() - start;

      db.insert(usageLogs).values({
        userId: auth.userId,
        orgId: auth.orgId,
        apiKeyId: auth.apiKeyId,
        endpoint: ctx.endpoint,
        model,
        tokensIn,
        tokensOut,
        creditsUsed: 1,
        statusCode: response.status,
        latencyMs,
      }).catch(() => {});

      deductCredits(auth.orgId, 1, `API request: ${ctx.endpoint}`, {
        model,
        tokensIn,
        tokensOut,
      }).catch(() => {});

      return new Response(response.body?.pipeThrough(transform), {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive",
          "X-CALA-Latency-Ms": String(latencyMs),
          "X-RateLimit-Limit": String(auth.rateLimit),
          "X-RateLimit-Remaining": String(rateLimitResult.remaining),
        },
      });
    }

    // For image endpoints, stream the response body directly instead of buffering
    if (isImageEndpoint && response.body) {
      const latencyMs = Date.now() - start;

      db.insert(usageLogs).values({
        userId: auth.userId,
        orgId: auth.orgId,
        apiKeyId: auth.apiKeyId,
        endpoint: ctx.endpoint,
        model: ctx.body?.model || "unknown",
        creditsUsed: 1,
        statusCode: response.status,
        latencyMs,
      }).catch(() => {});

      deductCredits(auth.orgId, 1, `API request: ${ctx.endpoint}`, {
        model: ctx.body?.model,
      }).catch(() => {});

      return new Response(response.body, {
        status: response.status,
        headers: {
          "Content-Type": response.headers.get("Content-Type") || "application/json",
          "X-CALA-Latency-Ms": String(latencyMs),
          "X-RateLimit-Limit": String(auth.rateLimit),
          "X-RateLimit-Remaining": String(rateLimitResult.remaining),
        },
      });
    }

    const latencyMs = Date.now() - start;
    const responseBody = await response.text();

    let parsed: any;
    try {
      parsed = JSON.parse(responseBody);
    } catch {
      parsed = null;
    }

    const model = parsed?.model || ctx.body?.model || "unknown";
    const tokensIn = parsed?.usage?.prompt_tokens || 0;
    const tokensOut = parsed?.usage?.completion_tokens || 0;

    await db.insert(usageLogs).values({
      userId: auth.userId,
      orgId: auth.orgId,
      apiKeyId: auth.apiKeyId,
      endpoint: ctx.endpoint,
      model,
      tokensIn,
      tokensOut,
      creditsUsed: 1,
      statusCode: response.status,
      latencyMs,
    });

    await deductCredits(auth.orgId, 1, `API request: ${ctx.endpoint}`, {
      model,
      tokensIn,
      tokensOut,
    });

    return new NextResponse(responseBody, {
      status: response.status,
      headers: {
        "Content-Type": "application/json",
        "X-CALA-Latency-Ms": String(latencyMs),
        "X-RateLimit-Limit": String(auth.rateLimit),
        "X-RateLimit-Remaining": String(rateLimitResult.remaining),
      },
    });
  } catch (error: any) {
    const latencyMs = Date.now() - start;

    await db.insert(usageLogs).values({
      userId: auth.userId,
      orgId: auth.orgId,
      apiKeyId: auth.apiKeyId,
      endpoint: ctx.endpoint,
      model: ctx.body?.model || "unknown",
      statusCode: 500,
      latencyMs,
    });

    return NextResponse.json(
      {
        error: {
          message: `Proxy error: ${error.message}`,
          type: "server_error",
        },
      },
      { status: 502 }
    );
  }
}
