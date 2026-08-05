import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getBillingSettings } from "@/lib/billingSettings";

// Public (no auth) -- read-only display pricing, used by both the logged-out
// marketing pricing page and the logged-in billing page's buy-credits panel.
export async function GET() {
  await connectDB();
  const settings = await getBillingSettings();
  return NextResponse.json({ usdPerCredit: settings.usdPerCredit, bdtPerCredit: settings.bdtPerCredit });
}
