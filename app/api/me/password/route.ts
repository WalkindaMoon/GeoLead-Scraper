import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requireUser, authErrorResponse } from "@/lib/auth/guard";
import { logActivity, getClientIp } from "@/lib/activity";

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await requireUser(req);

    const body = await req.json().catch(() => null);
    const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

    if (!currentPassword || newPassword.length < 8) {
      return NextResponse.json(
        { error: "Current password and a new password of at least 8 characters are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findById(sessionUser.id);
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const validCurrent = await verifyPassword(currentPassword, user.passwordHash);
    if (!validCurrent) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }

    user.passwordHash = await hashPassword(newPassword);
    // Revoke every existing session — a password change should force
    // re-authentication everywhere, not just the tab that made the change.
    for (const token of user.refreshTokens) {
      token.revoked = true;
    }
    await user.save();

    await logActivity({
      actor: user.id,
      action: "user.password.change",
      target: `User:${user.id}`,
      ip: getClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return authErrorResponse(err);
  }
}
