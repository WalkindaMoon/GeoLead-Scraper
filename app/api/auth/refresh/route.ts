import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { signAccessToken, generateRefreshToken, hashRefreshToken, timingSafeEqualHex } from "@/lib/auth/jwt";
import { setSessionCookies, clearSessionCookies, REFRESH_COOKIE } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  const cookieValue = req.cookies.get(REFRESH_COOKIE)?.value;
  const separatorIndex = cookieValue?.indexOf(":") ?? -1;
  if (!cookieValue || separatorIndex === -1) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const userId = cookieValue.slice(0, separatorIndex);
  const raw = cookieValue.slice(separatorIndex + 1);

  await connectDB();
  const user = await User.findById(userId);
  if (!user || user.status !== "active") {
    const res = NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    clearSessionCookies(res);
    return res;
  }

  const incomingHash = hashRefreshToken(raw);
  const stored = user.refreshTokens.find((t) => timingSafeEqualHex(t.tokenHash, incomingHash));

  if (!stored || stored.revoked || stored.expiresAt <= new Date()) {
    const res = NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    clearSessionCookies(res);
    return res;
  }

  // Rotate: revoke the presented token, issue a fresh one.
  stored.revoked = true;
  const next = generateRefreshToken();
  user.refreshTokens.push({
    tokenHash: next.tokenHash,
    createdAt: new Date(),
    expiresAt: next.expiresAt,
    userAgent: req.headers.get("user-agent") ?? undefined,
    revoked: false,
  });
  await user.save();

  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const res = NextResponse.json({ ok: true });
  setSessionCookies(res, accessToken, `${user.id}:${next.raw}`);
  return res;
}
