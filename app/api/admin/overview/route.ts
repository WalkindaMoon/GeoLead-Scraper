import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import ScrapeJob from "@/models/ScrapeJob";
import ScrapeResult from "@/models/ScrapeResult";
import Order from "@/models/Order";
import ActivityLog from "@/models/ActivityLog";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";

const JOB_STATUSES = ["pending", "processing", "done", "failed", "cancelled"] as const;

export async function GET(req: NextRequest) {
  try {
    await requireRole(req, "admin");
    await connectDB();

    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalCustomers,
      activeCustomers,
      newCustomers7d,
      jobsToday,
      jobsByStatusRaw,
      totalLeads,
      creditsInCirculation,
      revenueByCurrency,
      recentJobs,
      recentSignups,
      recentActivity,
    ] = await Promise.all([
      User.countDocuments({ role: "customer" }),
      User.countDocuments({ role: "customer", status: "active" }),
      User.countDocuments({ role: "customer", createdAt: { $gte: sevenDaysAgo } }),
      ScrapeJob.countDocuments({ createdAt: { $gte: startOfDay } }),
      ScrapeJob.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      ScrapeResult.estimatedDocumentCount(),
      User.aggregate([
        { $match: { role: "customer" } },
        { $group: { _id: null, free: { $sum: "$creditBalance.free" }, paid: { $sum: "$creditBalance.paid" } } },
      ]),
      Order.aggregate([
        { $match: { status: "paid" } },
        { $group: { _id: "$currency", total: { $sum: "$amount" } } },
      ]),
      ScrapeJob.find().sort({ createdAt: -1 }).limit(8).populate("owner", "email"),
      User.find({ role: "customer" }, "email name company createdAt").sort({ createdAt: -1 }).limit(5),
      ActivityLog.find().sort({ createdAt: -1 }).limit(8).populate("actor", "email role"),
    ]);

    const jobsByStatus: Record<string, number> = Object.fromEntries(JOB_STATUSES.map((s) => [s, 0]));
    for (const row of jobsByStatusRaw as { _id: string; count: number }[]) {
      if (row._id in jobsByStatus) jobsByStatus[row._id] = row.count;
    }

    const revenue: Record<string, number> = { USD: 0, BDT: 0 };
    for (const row of revenueByCurrency as { _id: string; total: number }[]) {
      if (row._id in revenue) revenue[row._id] = row.total;
    }

    return NextResponse.json({
      customers: { total: totalCustomers, active: activeCustomers, new7d: newCustomers7d },
      jobs: {
        today: jobsToday,
        active: jobsByStatus.pending + jobsByStatus.processing,
        byStatus: jobsByStatus,
      },
      totalLeads,
      creditsInCirculation: creditsInCirculation[0]
        ? creditsInCirculation[0].free + creditsInCirculation[0].paid
        : 0,
      revenue,
      recentJobs,
      recentSignups,
      recentActivity,
    });
  } catch (err) {
    return authErrorResponse(err);
  }
}
