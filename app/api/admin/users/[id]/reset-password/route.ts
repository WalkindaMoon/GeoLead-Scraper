import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { hashPassword } from "@/lib/auth/password";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";
import { logActivity, getClientIp } from "@/lib/activity";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireRole(req, "admin");
    const { id } = await params;

    const body = await req.json().catch(() => null);
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
    if (newPassword.length < 8) {
      return NextResponse.json({ error: "New password must be at least 8 characters" }, { status: 400 });
    }

    await connectDB();
    const user = await User.findById(id);
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    user.passwordHash = await hashPassword(newPassword);
    // Admin-initiated reset logs the user out everywhere -- they'll need the
    // new password to sign back in.
    for (const token of user.refreshTokens) {
      token.revoked = true;
    }
    await user.save();

    await logActivity({
      actor: admin.id,
      action: "admin.user.password_reset",
      target: `User:${user.id}`,
      ip: getClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return authErrorResponse(err);
  }
}
