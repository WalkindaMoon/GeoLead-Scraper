import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ScrapeResult from "@/models/ScrapeResult";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";

// Powers the admin leads page's category/city filter dropdowns from real
// scraped data, not a hardcoded list -- distinct from
// app/api/admin/categories/route.ts, which serves Category docs used as
// *search criteria* for creating jobs, not what's actually present in
// scraped ScrapeResult data.
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, "admin");
    await connectDB();

    const [categories, cities] = await Promise.all([
      ScrapeResult.distinct("category", { category: { $ne: null } }),
      ScrapeResult.distinct("city", { city: { $ne: null } }),
    ]);

    return NextResponse.json({
      categories: categories.filter(Boolean).sort(),
      cities: cities.filter(Boolean).sort(),
    });
  } catch (err) {
    return authErrorResponse(err);
  }
}
