import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import SecurityEvent from "@/models/SecurityEvent";
import { verifyPassword } from "@/lib/auth/password";
import { signAccessToken, generateRefreshToken } from "@/lib/auth/jwt";
import { setSessionCookies } from "@/lib/auth/session";
import { logActivity, getClientIp } from "@/lib/activity";
import { DEVICE_COOKIE } from "@/lib/security/deviceCookie";
import { isBlocked } from "@/lib/security/blocklist";
import { loginCaptchaRequired, recordLoginFailureAndMaybeBlock } from "@/lib/security/rateLimit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { detectCountryCode } from "@/lib/geo/detectCountry";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const captchaToken = typeof body?.captchaToken === "string" ? body.captchaToken : undefined;

  const ip = getClientIp(req);
  const deviceId = req.cookies.get(DEVICE_COOKIE)?.value;

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }

  await connectDB();
  const countryCode = await detectCountryCode(ip);

  // 1. Blocklist — checked before anything else, regardless of credentials.
  const block = await isBlocked({ ip, deviceId, email, countryCode });
  if (block.blocked) {
    await SecurityEvent.create({ type: "login", outcome: "blocked", ip, deviceId, email, countryCode, reason: block.reason });
    return NextResponse.json({ error: "Sign-in is currently unavailable from this device or network." }, { status: 403 });
  }

  // 2. Step-up CAPTCHA — required once this IP/device has 3+ recent failed
  // attempts (not a hard block; a real user who mistyped a password once or
  // twice shouldn't be punished). Checked before touching credentials at all.
  if (await loginCaptchaRequired(ip, deviceId)) {
    const captchaOk = await verifyTurnstileToken(captchaToken, ip);
    if (!captchaOk) {
      return NextResponse.json(
        { error: "Please complete the verification challenge and try again.", captchaRequired: true },
        { status: 400 }
      );
    }
  }

  const user = await User.findOne({ email });
  if (!user || user.status !== "active") {
    await SecurityEvent.create({ type: "login", outcome: "failed", ip, deviceId, email, countryCode, reason: "No such active account" });
    await recordLoginFailureAndMaybeBlock(ip, deviceId);
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const validPassword = await verifyPassword(password, user.passwordHash);
  if (!validPassword) {
    await SecurityEvent.create({ type: "login", outcome: "failed", ip, deviceId, email, countryCode, reason: "Wrong password" });
    await recordLoginFailureAndMaybeBlock(ip, deviceId);
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  await SecurityEvent.create({ type: "login", outcome: "success", ip, deviceId, email, countryCode });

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
    ip,
  });

  const res = NextResponse.json({
    user: { id: user.id, email: user.email, role: user.role, name: user.name },
  });
  setSessionCookies(res, accessToken, `${user.id}:${refresh.raw}`);
  return res;
}
