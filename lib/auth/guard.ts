import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User, { IUser, UserRole } from "@/models/User";
import { verifyAccessToken } from "./jwt";
import { ACCESS_COOKIE } from "./session";

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

/**
 * Authoritative auth check for API route handlers. proxy.ts only does a
 * lightweight signature/expiry check to gate page navigation — every mutating
 * route must call this (or requireRole) itself. See CLAUDE.md constraint 4.
 */
export async function requireUser(req: NextRequest): Promise<IUser> {
  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  const payload = token ? verifyAccessToken(token) : null;
  if (!payload) throw new AuthError("Not authenticated", 401);

  await connectDB();
  const user = await User.findById(payload.sub);
  if (!user || user.status !== "active") {
    throw new AuthError("Not authenticated", 401);
  }
  return user;
}

export async function requireRole(req: NextRequest, role: UserRole): Promise<IUser> {
  const user = await requireUser(req);
  if (user.role !== role) throw new AuthError("Forbidden", 403);
  return user;
}

export function authErrorResponse(err: unknown): NextResponse {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error(err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
