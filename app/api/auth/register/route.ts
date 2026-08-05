import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import CreditTransaction from "@/models/CreditTransaction";
import { hashPassword } from "@/lib/auth/password";
import { signAccessToken, generateRefreshToken } from "@/lib/auth/jwt";
import { setSessionCookies } from "@/lib/auth/session";
import { logActivity, getClientIp } from "@/lib/activity";

// New signups get this many credits once, free — see docs/architecture.md's
// self-serve commerce phase entry. No email verification/CAPTCHA exists yet,
// so this is a known abuse vector (disposable-email signup farming); flagged
// there as a fast-follow before a wide marketing push, not solved here.
const SIGNUP_BONUS_CREDITS = 50;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const name = typeof body?.name === "string" && body.name.trim() ? body.name.trim() : undefined;
  const company = typeof body?.company === "string" && body.company.trim() ? body.company.trim() : undefined;

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "A valid email address is required" }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  }

  await connectDB();
  const existing = await User.findOne({ email });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  // role/features/creditBalance.paid all take their schema defaults
  // (role:"customer", allowFreeTier:true, allowPaidTier:false, etc.) —
  // the same defaults an admin-created customer would get.
  const user = await User.create({
    email,
    passwordHash,
    name,
    company,
    creditBalance: { free: SIGNUP_BONUS_CREDITS, paid: 0 },
  });

  await CreditTransaction.create({
    user: user._id,
    type: "grant",
    tier: "free",
    amount: SIGNUP_BONUS_CREDITS,
    balanceAfter: SIGNUP_BONUS_CREDITS,
    reason: "Signup bonus",
  });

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
    action: "register",
    target: `User:${user.id}`,
    meta: { email: user.email },
    ip: getClientIp(req),
  });

  const res = NextResponse.json(
    { user: { id: user.id, email: user.email, role: user.role, name: user.name } },
    { status: 201 }
  );
  setSessionCookies(res, accessToken, `${user.id}:${refresh.raw}`);
  return res;
}
