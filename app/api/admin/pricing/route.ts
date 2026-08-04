import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import PricingTariff from "@/models/PricingTariff";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";
import { logActivity, getClientIp } from "@/lib/activity";

const VALID_TIERS = ["free", "paid"];
const VALID_SCRAPE_TYPES = ["maps_basic", "maps_with_enrichment", "places_text_search"];

export async function GET(req: NextRequest) {
  try {
    await requireRole(req, "admin");
    await connectDB();
    const tariffs = await PricingTariff.find().sort({ tier: 1, scrapeType: 1 });
    return NextResponse.json({ tariffs });
  } catch (err) {
    return authErrorResponse(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireRole(req, "admin");
    const body = await req.json().catch(() => null);

    const tier = body?.tier;
    const scrapeType = body?.scrapeType;
    const creditsPerUnit = Number(body?.creditsPerUnit);

    if (
      !VALID_TIERS.includes(tier) ||
      !VALID_SCRAPE_TYPES.includes(scrapeType) ||
      !Number.isFinite(creditsPerUnit) ||
      creditsPerUnit < 0
    ) {
      return NextResponse.json({ error: "Invalid tariff payload" }, { status: 400 });
    }

    await connectDB();
    const tariff = await PricingTariff.findOneAndUpdate(
      { tier, scrapeType },
      {
        tier,
        scrapeType,
        unit: "per_result",
        creditsPerUnit,
        active: true,
        updatedBy: admin.id,
      },
      { upsert: true, returnDocument: "after" }
    );

    await logActivity({
      actor: admin.id,
      action: "admin.pricing.update",
      target: `PricingTariff:${tier}/${scrapeType}`,
      meta: { creditsPerUnit },
      ip: getClientIp(req),
    });

    return NextResponse.json({ tariff });
  } catch (err) {
    return authErrorResponse(err);
  }
}
