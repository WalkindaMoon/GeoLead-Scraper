import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";
import { createBlock } from "@/lib/security/blocklist";
import { logActivity, getClientIp } from "@/lib/activity";

const VALID_TYPES = ["ip", "device", "email", "country"];

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole(req, "admin");
    const body = await req.json().catch(() => null);

    const type = body?.type;
    const value = typeof body?.value === "string" ? body.value.trim() : "";
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    const durationHours = Number(body?.durationHours); // omit/0/NaN => permanent

    if (!VALID_TYPES.includes(type) || !value || !reason) {
      return NextResponse.json({ error: "type, value, and reason are required" }, { status: 400 });
    }

    await connectDB();
    await createBlock({
      type,
      value,
      reason,
      source: "admin",
      createdBy: admin.id,
      durationMs: Number.isFinite(durationHours) && durationHours > 0 ? durationHours * 60 * 60 * 1000 : undefined,
    });

    await logActivity({
      actor: admin.id,
      action: "admin.security.block",
      target: `${type}:${value}`,
      meta: { reason, durationHours: durationHours || null },
      ip: getClientIp(req),
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return authErrorResponse(err);
  }
}
