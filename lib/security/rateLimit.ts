import SecurityEvent from "@/models/SecurityEvent";
import { createBlock } from "./blocklist";

const SIGNUP_WINDOW_MS = 5 * 60 * 1000;
const SIGNUP_MAX_ATTEMPTS = 3; // the 4th within the window is rejected
const SIGNUP_BLOCK_MS = 60 * 60 * 1000; // 1 hour — temporary, not permanent (see blocklist.ts)

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_CAPTCHA_THRESHOLD = 3; // step-up friction, not a block
const LOGIN_BLOCK_THRESHOLD = 10;
const LOGIN_BLOCK_MS = 60 * 60 * 1000;

/**
 * Checked BEFORE creating an account. Counts prior signup attempts only (not
 * this one) — so attempts 1-3 within the window go through and the 4th is
 * the one that trips the limit, matching "3 signups within 5 minutes."
 */
export async function checkSignupRate(ip?: string, deviceId?: string): Promise<{ limited: boolean }> {
  const since = new Date(Date.now() - SIGNUP_WINDOW_MS);
  const [ipCount, deviceCount] = await Promise.all([
    ip ? SecurityEvent.countDocuments({ type: "signup", ip, createdAt: { $gte: since } }) : 0,
    deviceId ? SecurityEvent.countDocuments({ type: "signup", deviceId, createdAt: { $gte: since } }) : 0,
  ]);

  const limited = ipCount >= SIGNUP_MAX_ATTEMPTS || deviceCount >= SIGNUP_MAX_ATTEMPTS;
  if (limited) {
    const reason = "3+ signup attempts within 5 minutes";
    if (ip) await createBlock({ type: "ip", value: ip, reason, source: "auto", durationMs: SIGNUP_BLOCK_MS });
    if (deviceId) {
      await createBlock({ type: "device", value: deviceId, reason, source: "auto", durationMs: SIGNUP_BLOCK_MS });
    }
  }
  return { limited };
}

/**
 * Checked BEFORE verifying credentials, using only *prior* failed attempts,
 * to decide whether this submission needs a solved CAPTCHA first. Call
 * recordLoginFailureAndMaybeBlock separately, after logging this attempt's
 * own outcome, to escalate to a full block once the threshold is crossed.
 */
export async function loginCaptchaRequired(ip?: string, deviceId?: string): Promise<boolean> {
  const since = new Date(Date.now() - LOGIN_WINDOW_MS);
  const [ipCount, deviceCount] = await Promise.all([
    ip ? SecurityEvent.countDocuments({ type: "login", outcome: "failed", ip, createdAt: { $gte: since } }) : 0,
    deviceId
      ? SecurityEvent.countDocuments({ type: "login", outcome: "failed", deviceId, createdAt: { $gte: since } })
      : 0,
  ]);
  return ipCount >= LOGIN_CAPTCHA_THRESHOLD || deviceCount >= LOGIN_CAPTCHA_THRESHOLD;
}

/** Call right after logging a failed-login SecurityEvent — auto-blocks once the total (including this attempt) crosses the threshold. */
export async function recordLoginFailureAndMaybeBlock(ip?: string, deviceId?: string): Promise<void> {
  const since = new Date(Date.now() - LOGIN_WINDOW_MS);
  const [ipCount, deviceCount] = await Promise.all([
    ip ? SecurityEvent.countDocuments({ type: "login", outcome: "failed", ip, createdAt: { $gte: since } }) : 0,
    deviceId
      ? SecurityEvent.countDocuments({ type: "login", outcome: "failed", deviceId, createdAt: { $gte: since } })
      : 0,
  ]);

  const reason = "10+ failed login attempts within 15 minutes";
  if (ip && ipCount >= LOGIN_BLOCK_THRESHOLD) {
    await createBlock({ type: "ip", value: ip, reason, source: "auto", durationMs: LOGIN_BLOCK_MS });
  }
  if (deviceId && deviceCount >= LOGIN_BLOCK_THRESHOLD) {
    await createBlock({ type: "device", value: deviceId, reason, source: "auto", durationMs: LOGIN_BLOCK_MS });
  }
}
