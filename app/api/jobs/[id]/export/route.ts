import { NextRequest, NextResponse } from "next/server";
import { Readable } from "stream";
import { connectDB } from "@/lib/db";
import ScrapeJob from "@/models/ScrapeJob";
import { requireUser, authErrorResponse } from "@/lib/auth/guard";
import { streamResultsAsCsv } from "@/lib/export/csv";
import { streamResultsAsXlsx } from "@/lib/export/xlsx";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(req);
    const { id } = await params;

    await connectDB();
    const job = await ScrapeJob.findById(id);
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
    if (job.owner.toString() !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const format = new URL(req.url).searchParams.get("format") === "xlsx" ? "xlsx" : "csv";

    const nodeStream =
      format === "xlsx"
        ? streamResultsAsXlsx({ job: id }, job.requestedFields, job.enrichmentRequested)
        : streamResultsAsCsv({ job: id }, job.requestedFields, job.enrichmentRequested);

    const webStream = Readable.toWeb(nodeStream) as ReadableStream;
    const filename = `geolead-${id}-results.${format}`;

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
