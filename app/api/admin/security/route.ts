import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import SecurityEvent from "@/models/SecurityEvent";
import BlockedEntity from "@/models/BlockedEntity";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";

export async function GET(req: NextRequest) {
  try {
    await requireRole(req, "admin");
    await connectDB();

    const [events, blocks] = await Promise.all([
      SecurityEvent.find().sort({ createdAt: -1 }).limit(100),
      BlockedEntity.find().sort({ createdAt: -1 }).populate("createdBy", "email"),
    ]);

    return NextResponse.json({ events, blocks });
  } catch (err) {
    return authErrorResponse(err);
  }
}
