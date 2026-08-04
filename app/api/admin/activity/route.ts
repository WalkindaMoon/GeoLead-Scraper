import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ActivityLog from "@/models/ActivityLog";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";

export async function GET(req: NextRequest) {
  try {
    await requireRole(req, "admin");
    await connectDB();
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(200).populate("actor", "email role");
    return NextResponse.json({ logs });
  } catch (err) {
    return authErrorResponse(err);
  }
}
