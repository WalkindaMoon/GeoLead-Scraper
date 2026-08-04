import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { hashRefreshToken, timingSafeEqualHex } from "@/lib/auth/jwt";
import { clearSessionCookies, REFRESH_COOKIE } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  const cookieValue = req.cookies.get(REFRESH_COOKIE)?.value;
  const separatorIndex = cookieValue?.indexOf(":") ?? -1;

  if (cookieValue && separatorIndex !== -1) {
    const userId = cookieValue.slice(0, separatorIndex);
    const raw = cookieValue.slice(separatorIndex + 1);

    await connectDB();
    const user = await User.findById(userId);
    if (user) {
      const incomingHash = hashRefreshToken(raw);
      const token = user.refreshTokens.find((t) => timingSafeEqualHex(t.tokenHash, incomingHash));
      if (token) {
        token.revoked = true;
        await user.save();
      }
    }
  }

  const res = NextResponse.json({ ok: true });
  clearSessionCookies(res);
  return res;
}
