import { NextRequest } from "next/server";
import { authenticateRequest, proxyToOmniRoute } from "@/lib/proxy";

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof Response) return auth;

  let body: any;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  return proxyToOmniRoute(
    { endpoint: "/v1/chat/completions", body },
    auth,
    request
  );
}

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (auth instanceof Response) return auth;

  return proxyToOmniRoute(
    { endpoint: "/v1/chat/completions" },
    auth,
    request
  );
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
