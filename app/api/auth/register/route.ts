import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import CreditTransaction from "@/models/CreditTransaction";
import SecurityEvent from "@/models/SecurityEvent";
import { hashPassword } from "@/lib/auth/password";
import { signAccessToken, generateRefreshToken } from "@/lib/auth/jwt";
import { setSessionCookies } from "@/lib/auth/session";
import { logActivity, getClientIp } from "@/lib/activity";
import { DEVICE_COOKIE } from "@/lib/security/deviceCookie";
import { isBlocked } from "@/lib/security/blocklist";
import { checkSignupRate } from "@/lib/security/rateLimit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { detectCountryCode } from "@/lib/geo/detectCountry";

// New signups get this many credits once, free — see docs/architecture.md's
// self-serve commerce phase entry.
const SIGNUP_BONUS_CREDITS = 50;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const name = typeof body?.name === "string" && body.name.trim() ? body.name.trim() : undefined;
  const company = typeof body?.company === "string" && body.company.trim() ? body.company.trim() : undefined;
  const captchaToken = typeof body?.captchaToken === "string" ? body.captchaToken : undefined;

  const ip = getClientIp(req);
  const deviceId = req.cookies.get(DEVICE_COOKIE)?.value;

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "A valid email address is required" }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  }

  await connectDB();
  const countryCode = await detectCountryCode(ip);

  // 1. Blocklist — IP, device, email, or country already blocked (auto or admin-set).
  const block = await isBlocked({ ip, deviceId, email, countryCode });
  if (block.blocked) {
    await SecurityEvent.create({ type: "signup", outcome: "blocked", ip, deviceId, email, countryCode, reason: block.reason });
    return NextResponse.json({ error: "Registration is currently unavailable from this device or network." }, { status: 403 });
  }

  // 2. Rate limit — 3+ signup attempts within 5 minutes from this IP or device.
  const rate = await checkSignupRate(ip, deviceId);
  if (rate.limited) {
    await SecurityEvent.create({ type: "signup", outcome: "rate_limited", ip, deviceId, email, countryCode });
    return NextResponse.json({ error: "Too many signup attempts. Please try again later." }, { status: 429 });
  }

  // 3. CAPTCHA — fails open (see turnstile.ts) if not yet configured.
  const captchaOk = await verifyTurnstileToken(captchaToken, ip);
  if (!captchaOk) {
    await SecurityEvent.create({ type: "signup", outcome: "blocked", ip, deviceId, email, countryCode, reason: "CAPTCHA verification failed" });
    return NextResponse.json({ error: "CAPTCHA verification failed — please try again." }, { status: 400 });
  }

  const existing = await User.findOne({ email });
  if (existing) {
    await SecurityEvent.create({ type: "signup", outcome: "failed", ip, deviceId, email, countryCode, reason: "Email already registered" });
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

  await SecurityEvent.create({ type: "signup", outcome: "success", ip, deviceId, email, countryCode });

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
    ip,
  });

  const res = NextResponse.json(
    { user: { id: user.id, email: user.email, role: user.role, name: user.name } },
    { status: 201 }
  );
  setSessionCookies(res, accessToken, `${user.id}:${refresh.raw}`);
  return res;
}
