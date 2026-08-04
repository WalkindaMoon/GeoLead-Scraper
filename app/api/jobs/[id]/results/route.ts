import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ScrapeJob from "@/models/ScrapeJob";
import ScrapeResult from "@/models/ScrapeResult";
import { requireUser, authErrorResponse } from "@/lib/auth/guard";

// Preview only (capped at 200 rows) — full-dataset streaming download is
// Phase 6's export route, not this one.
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

    const { searchParams } = new URL(req.url);
    const limit = Math.min(Number(searchParams.get("limit")) || 50, 200);

    const results = await ScrapeResult.find({ job: id }).sort({ createdAt: 1 }).limit(limit);
    return NextResponse.json({ results });
  } catch (err) {
    return authErrorResponse(err);
  }
}
