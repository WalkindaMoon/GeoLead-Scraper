import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";
import { hashPassword } from "@/lib/auth/password";
import { logActivity, getClientIp } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    await requireRole(req, "admin");
    await connectDB();
    const users = await User.find({}, "-passwordHash -refreshTokens").sort({ createdAt: -1 });
    return NextResponse.json({ users });
  } catch (err) {
    return authErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole(req, "admin");

    const body = await req.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const role = body?.role === "admin" ? "admin" : "customer";
    const name = typeof body?.name === "string" && body.name.trim() ? body.name.trim() : undefined;
    const company =
      typeof body?.company === "string" && body.company.trim() ? body.company.trim() : undefined;

    if (!email || password.length < 8) {
      return NextResponse.json(
        { error: "Email and a password of at least 8 characters are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json({ error: "A user with this email already exists" }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({
      email,
      passwordHash,
      role,
      name,
      company,
      createdBy: admin.id,
    });

    await logActivity({
      actor: admin.id,
      action: "admin.user.create",
      target: `User:${user.id}`,
      meta: { email: user.email, role: user.role },
      ip: getClientIp(req),
    });

    return NextResponse.json(
      { user: { id: user.id, email: user.email, role: user.role, name: user.name } },
      { status: 201 }
    );
  } catch (err) {
    return authErrorResponse(err);
  }
}
