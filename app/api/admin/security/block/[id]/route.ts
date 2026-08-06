import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import BlockedEntity from "@/models/BlockedEntity";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";
import { logActivity, getClientIp } from "@/lib/activity";

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireRole(req, "admin");
    const { id } = await params;

    await connectDB();
    const removed = await BlockedEntity.findByIdAndDelete(id);
    if (!removed) return NextResponse.json({ error: "Block not found" }, { status: 404 });

    await logActivity({
      actor: admin.id,
      action: "admin.security.unblock",
      target: `${removed.type}:${removed.value}`,
      ip: getClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return authErrorResponse(err);
  }
}
