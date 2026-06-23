import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/proxy";
import { db } from "@/lib/db";
import { usageLogs } from "@/lib/db/schema";
import { checkCredits, deductCredits } from "@/lib/credits";

const OMNIROUTE_URL = process.env.OMNIROUTE_URL || "http://localhost:20128";
const OMNIROUTE_API_KEY = process.env.OMNIROUTE_API_KEY || "";

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof Response) return auth;

  const start = Date.now();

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
    const formData = await request.formData();
    const imageFile = formData.get("image") as File | null;
    const prompt = formData.get("prompt") as string || "Enhance this image";
    const model = formData.get("model") as string || "gpt-image-1";
    const n = parseInt(formData.get("n") as string || "1");
    const size = formData.get("size") as string || "1024x1024";

    if (!imageFile) {
      return NextResponse.json(
        { error: { message: "Image file is required", type: "invalid_request_error" } },
        { status: 400 }
      );
    }

    const targetUrl = `${OMNIROUTE_URL}/v1/images/edits`;

    const upstreamForm = new FormData();
    upstreamForm.append("image", imageFile);
    upstreamForm.append("prompt", prompt);
    upstreamForm.append("model", model);
    upstreamForm.append("n", String(n));
    upstreamForm.append("size", size);

    const response = await fetch(targetUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OMNIROUTE_API_KEY}`,
      },
      body: upstreamForm,
    });

    const latencyMs = Date.now() - start;
    const responseBody = await response.text();

    let parsed: any;
    try { parsed = JSON.parse(responseBody); } catch { parsed = null; }

    await db.insert(usageLogs).values({
      userId: auth.userId,
      orgId: auth.orgId,
      apiKeyId: auth.apiKeyId,
      endpoint: "/v1/images/edits",
      model,
      creditsUsed: 1,
      statusCode: response.status,
      latencyMs,
    });

    await deductCredits(auth.orgId, 1, `Image edit: ${model}`, { prompt, size });

    return new NextResponse(responseBody, {
      status: response.status,
      headers: {
        "Content-Type": "application/json",
        "X-CALA-Latency-Ms": String(latencyMs),
      },
    });
  } catch (error: any) {
    const latencyMs = Date.now() - start;

    await db.insert(usageLogs).values({
      userId: auth.userId,
      orgId: auth.orgId,
      apiKeyId: auth.apiKeyId,
      endpoint: "/v1/images/edits",
      model: "unknown",
      statusCode: 500,
      latencyMs,
    });

    return NextResponse.json(
      { error: { message: `Proxy error: ${error.message}`, type: "server_error" } },
      { status: 502 }
    );
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
