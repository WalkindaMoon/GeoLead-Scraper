import jwt from "jsonwebtoken";
import crypto from "crypto";

export type Role = "admin" | "customer";

export type AccessTokenPayload = {
  sub: string;
  role: Role;
};

const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const REFRESH_TOKEN_BYTES = 48;

function getSecret(name: "JWT_ACCESS_SECRET" | "JWT_REFRESH_SECRET"): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set — check .env.local against .env.example`);
  }
  return value;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, getSecret("JWT_ACCESS_SECRET"), { expiresIn: ACCESS_TOKEN_TTL });
}

export function verifyAccessToken(token: string): AccessTokenPayload | null {
  try {
    return jwt.verify(token, getSecret("JWT_ACCESS_SECRET")) as AccessTokenPayload;
  } catch {
    return null;
  }
}

// Refresh tokens are opaque random strings, not JWTs — nothing to decode client-side,
// nothing to forge without the raw value. Stored as an HMAC (keyed by JWT_REFRESH_SECRET)
// so a DB leak alone doesn't hand over usable tokens.
export function generateRefreshToken() {
  const raw = crypto.randomBytes(REFRESH_TOKEN_BYTES).toString("hex");
  return {
    raw,
    tokenHash: hashRefreshToken(raw),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  };
}

export function hashRefreshToken(raw: string): string {
  return crypto.createHmac("sha256", getSecret("JWT_REFRESH_SECRET")).update(raw).digest("hex");
}

/** Constant-time hex-string comparison for refresh-token hash lookups. */
export function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
