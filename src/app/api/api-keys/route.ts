import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { apiKeys } from "@/lib/db/schema";
import { generateApiKey } from "@/lib/api-keys";

// GET - List API keys for current user
export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const keys = await db.query.apiKeys.findMany({
    where: eq(apiKeys.orgId, (session.user as any).orgId),
    columns: {
      keyHash: false, // Never expose hash
    },
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });

  return NextResponse.json({ keys });
}

// POST - Create new API key
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name } = await request.json().catch(() => ({ name: "Default" }));

  const { raw, hash, prefix } = generateApiKey();

  const [key] = await db
    .insert(apiKeys)
    .values({
      keyHash: hash,
      keyPrefix: prefix,
      name: name || "Default",
      userId: (session.user as any).id,
      orgId: (session.user as any).orgId,
    })
    .returning();

  return NextResponse.json(
    {
      id: key.id,
      name: key.name,
      key: raw, // Only shown once!
      prefix: key.keyPrefix,
      createdAt: key.createdAt,
    },
    { status: 201 }
  );
}

// DELETE - Revoke API key
export async function DELETE(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const keyId = searchParams.get("id");

  if (!keyId) {
    return NextResponse.json({ error: "Key ID required" }, { status: 400 });
  }

  // Verify the key belongs to this org
  const key = await db.query.apiKeys.findFirst({
    where: and(
      eq(apiKeys.id, keyId),
      eq(apiKeys.orgId, (session.user as any).orgId)
    ),
  });

  if (!key) {
    return NextResponse.json({ error: "Key not found" }, { status: 404 });
  }

  await db.delete(apiKeys).where(eq(apiKeys.id, keyId));

  return NextResponse.json({ message: "Key revoked" });
}
