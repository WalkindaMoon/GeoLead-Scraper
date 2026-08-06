// Long-lived random-UUID cookie, generated client-side, sent up with
// register/login requests as one of the signals used for rate-limiting and
// blocking (see rateLimit.ts / blocklist.ts). Not unbeatable on its own —
// clearing cookies defeats it — but combined with IP + CAPTCHA it's real
// defense-in-depth. See CLAUDE.md's fraud-protection constraint.
export const DEVICE_COOKIE = "geolead_device";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

/** Client-side only. Reads the existing device cookie, or mints and persists a new one. */
export function ensureDeviceId(): string {
  if (typeof document === "undefined") return "";

  const match = document.cookie.match(new RegExp(`(?:^|; )${DEVICE_COOKIE}=([^;]*)`));
  if (match) return decodeURIComponent(match[1]);

  const id = crypto.randomUUID();
  const expires = new Date(Date.now() + MAX_AGE_SECONDS * 1000).toUTCString();
  document.cookie = `${DEVICE_COOKIE}=${id}; expires=${expires}; path=/; SameSite=Lax`;
  return id;
}
