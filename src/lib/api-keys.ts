import crypto from "crypto";
import bcrypt from "bcryptjs";

const API_KEY_PREFIX = "cala_";
const API_KEY_LENGTH = 48;

/**
 * Generate a new API key and return both the raw key and its hash
 */
export function generateApiKey(): { raw: string; hash: string; prefix: string } {
  const randomBytes = crypto.randomBytes(API_KEY_LENGTH);
  const raw = API_KEY_PREFIX + randomBytes.toString("base64url");
  const prefix = raw.slice(0, 12); // "cala_xxxxxxxx"
  const hash = bcrypt.hashSync(raw, 12);

  return { raw, hash, prefix };
}

/**
 * Verify a raw API key against its hash
 */
export function verifyApiKey(raw: string, hash: string): boolean {
  return bcrypt.compareSync(raw, hash);
}

/**
 * Extract API key from Authorization header
 * Supports: "Bearer cla_xxxx" or just "cla_xxxx"
 */
export function extractApiKey(authHeader: string | null): string | null {
  if (!authHeader) return null;

  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  if (authHeader.startsWith(API_KEY_PREFIX)) {
    return authHeader.trim();
  }

  return null;
}
