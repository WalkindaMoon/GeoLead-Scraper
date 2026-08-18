import { NextRequest, NextResponse } from "next/server";
import { Readable } from "stream";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import type { IScrapeResult } from "@/models/ScrapeResult";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";
import { streamResultsAsCsv } from "@/lib/export/csv";
import { streamResultsAsXlsx } from "@/lib/export/xlsx";
import { buildLeadFilter, type LeadFilterParams } from "@/lib/leads/buildLeadFilter";
import { ALL_SCRAPE_FIELDS } from "@/lib/scrape/fields";
import type { QueryFilter } from "mongoose";

type ExportBody =
  | { format: "csv" | "xlsx"; mode: "selected"; ids: string[] }
  | { format: "csv" | "xlsx"; mode: "filtered"; filters: LeadFilterParams };

// Admin cross-customer bulk export -- POST (not GET+query string) because
// "select rows across multiple pages, then export selected" can produce
// hundreds of ObjectIds, which risks blowing past common URL-length limits
// in a query string. Always includes the full derived field set (road/city/
// postcode/subcontinentalGrocery) and enrichment columns, since this export
// is job-agnostic -- there's no single job's requestedFields/enrichmentRequested
// snapshot that would make sense here (unlike the per-job customer export).
export async function POST(req: NextRequest) {
  try {
    await requireRole(req, "admin");
    await connectDB();

    const body = (await req.json()) as ExportBody;
    const format = body.format === "xlsx" ? "xlsx" : "csv";

    let filter: QueryFilter<IScrapeResult>;
    if (body.mode === "selected") {
      const ids = (body.ids ?? []).filter((id) => Types.ObjectId.isValid(id));
      if (ids.length === 0) {
        return NextResponse.json({ error: "No valid lead ids provided" }, { status: 400 });
      }
      filter = { _id: { $in: ids.map((id) => new Types.ObjectId(id)) } };
    } else if (body.mode === "filtered") {
      filter = buildLeadFilter(body.filters ?? {});
    } else {
      return NextResponse.json({ error: "mode must be \"selected\" or \"filtered\"" }, { status: 400 });
    }

    const nodeStream =
      format === "xlsx"
        ? streamResultsAsXlsx(filter, ALL_SCRAPE_FIELDS, true, true)
        : streamResultsAsCsv(filter, ALL_SCRAPE_FIELDS, true, true);

    const webStream = Readable.toWeb(nodeStream) as ReadableStream;
    const filename = `geolead-all-leads.${format}`;

    return new Response(webStream, {
      headers: {
        "Content-Type":
          format === "xlsx"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    return authErrorResponse(err);
  }
}
