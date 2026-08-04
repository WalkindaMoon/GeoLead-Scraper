import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken } from "@/lib/auth/jwt";
import { ACCESS_COOKIE } from "@/lib/auth/session";

// Proxy defaults to the Node.js runtime since Next.js 16, which is required
// here anyway — jsonwebtoken needs Node's crypto module.
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAdminRoute = pathname.startsWith("/admin");
  const isDashboardRoute = pathname.startsWith("/dashboard");

  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  const payload = token ? verifyAccessToken(token) : null;

  if (!payload) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAdminRoute && payload.role !== "admin") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  // Admins can also use the customer-facing dashboard (test-drive the
  // product, run their own jobs) -- only block roles that are neither.
  if (isDashboardRoute && payload.role !== "customer" && payload.role !== "admin") {
    return NextResponse.redirect(new URL("/admin", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard/:path*"],
};
