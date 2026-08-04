import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { verifyPassword } from "@/lib/auth/password";
import { signAccessToken, generateRefreshToken } from "@/lib/auth/jwt";
import { setSessionCookies } from "@/lib/auth/session";
import { logActivity, getClientIp } from "@/lib/activity";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }

  await connectDB();
  const user = await User.findOne({ email });
  if (!user || user.status !== "active") {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const validPassword = await verifyPassword(password, user.passwordHash);
  if (!validPassword) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refresh = generateRefreshToken();

  user.refreshTokens.push({
    tokenHash: refresh.tokenHash,
    createdAt: new Date(),
    expiresAt: refresh.expiresAt,
    userAgent: req.headers.get("user-agent") ?? undefined,
    revoked: false,
  });
  user.lastLoginAt = new Date();
  await user.save();

  await logActivity({
    actor: user.id,
    action: "login",
    target: `User:${user.id}`,
    ip: getClientIp(req),
  });

  const res = NextResponse.json({
    user: { id: user.id, email: user.email, role: user.role, name: user.name },
  });
  setSessionCookies(res, accessToken, `${user.id}:${refresh.raw}`);
  return res;
}
