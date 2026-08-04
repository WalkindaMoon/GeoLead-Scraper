import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import CreditTransaction from "@/models/CreditTransaction";
import { requireUser, authErrorResponse } from "@/lib/auth/guard";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    await connectDB();
    const transactions = await CreditTransaction.find({ user: user.id }).sort({ createdAt: -1 }).limit(100);
    return NextResponse.json({ transactions });
  } catch (err) {
    return authErrorResponse(err);
  }
}
