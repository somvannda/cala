import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, organizations } from "@/lib/db/schema";
import { generateApiKey } from "@/lib/api-keys";

export async function POST(request: NextRequest) {
  try {
    const { email, password, name } = await request.json();

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, email),
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 }
      );
    }

    // Create organization for the user
    const [org] = await db
      .insert(organizations)
      .values({
        name: `${name || email.split("@")[0]}'s Organization`,
        creditsBalance: 100, // Give 100 free credits to start
      })
      .returning();

    // Hash password and create user
    const passwordHash = await bcrypt.hash(password, 12);

    const [user] = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        name: name || email.split("@")[0],
        role: "admin", // First user is admin
        orgId: org.id,
      })
      .returning();

    // Generate a default API key for the user
    const { raw, hash, prefix } = generateApiKey();
    const { apiKeys: apiKeysTable } = await import("@/lib/db/schema");
    await db.insert(apiKeysTable).values({
      keyHash: hash,
      keyPrefix: prefix,
      name: "Default API Key",
      userId: user.id,
      orgId: org.id,
    });

    return NextResponse.json(
      {
        message: "Account created successfully",
        apiKey: raw, // Only shown once!
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Failed to create account" },
      { status: 500 }
    );
  }
}
