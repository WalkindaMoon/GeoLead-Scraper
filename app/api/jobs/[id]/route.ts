import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ScrapeJob from "@/models/ScrapeJob";
import { requireUser, authErrorResponse } from "@/lib/auth/guard";
import { sanitizeJobForResponse } from "@/lib/jobs";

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

    return NextResponse.json({ job: sanitizeJobForResponse(job, user.role === "admin") });
  } catch (err) {
    return authErrorResponse(err);
  }
}
