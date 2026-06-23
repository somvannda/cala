import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { users, organizations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// GET - List all users (admin only)
export async function GET() {
  const session = await auth();
  const user = session?.user as any;

  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const allUsers = await db.query.users.findMany({
    with: {
      organization: {
        columns: {
          name: true,
          creditsBalance: true,
        },
      },
    },
    columns: {
      passwordHash: false,
    },
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });

  return NextResponse.json({ users: allUsers });
}
