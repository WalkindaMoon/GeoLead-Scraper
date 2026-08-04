import { NextResponse } from "next/server";

export const ACCESS_COOKIE = "geolead_access";
export const REFRESH_COOKIE = "geolead_refresh";

const ACCESS_MAX_AGE = 15 * 60; // seconds
const REFRESH_MAX_AGE = 30 * 24 * 60 * 60; // seconds

const isProd = process.env.NODE_ENV === "production";

/**
 * refreshCookieValue is "<userId>:<rawToken>" — carrying the userId lets the
 * refresh route look up the right document directly instead of scanning every
 * user's refreshTokens array.
 */
export function setSessionCookies(
  res: NextResponse,
  accessToken: string,
  refreshCookieValue: string
): void {
  res.cookies.set(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_MAX_AGE,
  });
  // Scoped narrowly to /api/auth — no other route needs the refresh token, and
  // middleware's page-navigation check only ever needs the access cookie.
  res.cookies.set(REFRESH_COOKIE, refreshCookieValue, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: REFRESH_MAX_AGE,
  });
}

export function clearSessionCookies(res: NextResponse): void {
  res.cookies.set(ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, "", { path: "/api/auth", maxAge: 0 });
}
