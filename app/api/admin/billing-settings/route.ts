import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getBillingSettings } from "@/lib/billingSettings";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";
import { logActivity, getClientIp } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    await requireRole(req, "admin");
    await connectDB();
    const settings = await getBillingSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return authErrorResponse(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireRole(req, "admin");
    const body = await req.json().catch(() => null);

    const usdPerCredit = Number(body?.usdPerCredit);
    const bdtPerCredit = Number(body?.bdtPerCredit);
    if (!Number.isFinite(usdPerCredit) || usdPerCredit <= 0 || !Number.isFinite(bdtPerCredit) || bdtPerCredit <= 0) {
      return NextResponse.json({ error: "Both rates must be positive numbers" }, { status: 400 });
    }

    await connectDB();
    const settings = await getBillingSettings();
    settings.usdPerCredit = usdPerCredit;
    settings.bdtPerCredit = bdtPerCredit;
    await settings.save();

    await logActivity({
      actor: admin.id,
      action: "admin.billingSettings.update",
      target: "BillingSettings",
      meta: { usdPerCredit, bdtPerCredit },
      ip: getClientIp(req),
    });

    return NextResponse.json({ settings });
  } catch (err) {
    return authErrorResponse(err);
  }
}
