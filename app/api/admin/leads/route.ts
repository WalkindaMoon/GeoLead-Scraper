import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ScrapeResult from "@/models/ScrapeResult";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";
import { buildLeadFilter, parseLeadFilterParams } from "@/lib/leads/buildLeadFilter";

const PAGE_SIZES = new Set([10, 25, 50, 100]);

export async function GET(req: NextRequest) {
  try {
    await requireRole(req, "admin");
    await connectDB();

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const requestedPageSize = Number(searchParams.get("pageSize"));
    const pageSize = PAGE_SIZES.has(requestedPageSize) ? requestedPageSize : 10;

    const filterParams = parseLeadFilterParams(searchParams);
    const filter = buildLeadFilter(filterParams);

    // Single aggregation so `total` is guaranteed consistent with the
    // returned page (rather than two separate round trips that could race
    // against concurrent writes). $lookup replaces .populate() since
    // .populate() only works on find()-style queries, not aggregation.
    const [result] = await ScrapeResult.aggregate([
      { $match: filter },
      {
        $facet: {
          data: [
            { $sort: { createdAt: -1 } },
            { $skip: (page - 1) * pageSize },
            { $limit: pageSize },
            {
              $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "ownerInfo",
              },
            },
            { $unwind: { path: "$ownerInfo", preserveNullAndEmptyArrays: true } },
            {
              $project: {
                serialNumber: 1,
                businessName: 1,
                category: 1,
                address: 1,
                road: 1,
                city: 1,
                postcode: 1,
                subcontinentalGrocery: 1,
                phone: 1,
                website: 1,
                rating: 1,
                reviewCount: 1,
                priceLevel: 1,
                googleMapsUrl: 1,
                enrichment: 1,
                createdAt: 1,
                "ownerInfo.email": 1,
                "ownerInfo.name": 1,
              },
            },
          ],
          count: [{ $count: "total" }],
        },
      },
    ]);

    const leads = result?.data ?? [];
    const total = result?.count?.[0]?.total ?? 0;

    return NextResponse.json({
      leads,
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      appliedFilters: filterParams,
    });
  } catch (err) {
    return authErrorResponse(err);
  }
}
