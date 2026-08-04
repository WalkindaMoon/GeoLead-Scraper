import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";
import { recordCreditAdjustment } from "@/lib/credits";
import { logActivity, getClientIp } from "@/lib/activity";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireRole(req, "admin");
    const { id } = await params;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    await connectDB();
    const user = await User.findById(id);
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    if (typeof body.status === "string" && ["active", "suspended", "invited"].includes(body.status)) {
      user.status = body.status;
    }

    // This is an admin-set absolute balance (single actor, idempotent "set"),
    // not the high-concurrency job-spend deduction path — that one lives in
    // the worker (workers/scraper/src/credits.ts) and uses an atomic
    // findOneAndUpdate with a balance-check filter. Each edit here is still
    // logged as a CreditTransaction so there's a real audit trail.
    const creditDeltas: { free: number; paid: number } = { free: 0, paid: 0 };
    if (body.creditBalance && typeof body.creditBalance === "object") {
      const { free, paid } = body.creditBalance as Record<string, unknown>;
      if (typeof free === "number" && Number.isFinite(free)) {
        const next = Math.max(0, free);
        creditDeltas.free = next - user.creditBalance.free;
        user.creditBalance.free = next;
      }
      if (typeof paid === "number" && Number.isFinite(paid)) {
        const next = Math.max(0, paid);
        creditDeltas.paid = next - user.creditBalance.paid;
        user.creditBalance.paid = next;
      }
    }

    if (body.features && typeof body.features === "object") {
      const f = body.features as Record<string, unknown>;
      if (typeof f.allowFreeTier === "boolean") user.features.allowFreeTier = f.allowFreeTier;
      if (typeof f.allowPaidTier === "boolean") user.features.allowPaidTier = f.allowPaidTier;
      if (typeof f.allowOwnerEnrichment === "boolean") {
        user.features.allowOwnerEnrichment = f.allowOwnerEnrichment;
      }
      if (Array.isArray(f.allowedFields)) {
        user.features.allowedFields = f.allowedFields.filter(
          (x): x is string => typeof x === "string"
        );
      }
      if (typeof f.maxResultsPerJob === "number" && f.maxResultsPerJob > 0) {
        user.features.maxResultsPerJob = f.maxResultsPerJob;
      }
      if (typeof f.maxConcurrentJobs === "number" && f.maxConcurrentJobs > 0) {
        user.features.maxConcurrentJobs = f.maxConcurrentJobs;
      }
      if (typeof f.rateLimitJobsPerDay === "number" && f.rateLimitJobsPerDay >= 0) {
        user.features.rateLimitJobsPerDay = f.rateLimitJobsPerDay;
      }
    }

    await user.save();

    if (creditDeltas.free !== 0) {
      await recordCreditAdjustment({
        userId: user.id,
        tier: "free",
        delta: creditDeltas.free,
        balanceAfter: user.creditBalance.free,
        performedBy: admin.id,
      });
    }
    if (creditDeltas.paid !== 0) {
      await recordCreditAdjustment({
        userId: user.id,
        tier: "paid",
        delta: creditDeltas.paid,
        balanceAfter: user.creditBalance.paid,
        performedBy: admin.id,
      });
    }

    await logActivity({
      actor: admin.id,
      action: "admin.user.update",
      target: `User:${user.id}`,
      meta: { statusNow: user.status, creditDeltas, featuresPatched: Boolean(body.features) },
      ip: getClientIp(req),
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        features: user.features,
        creditBalance: user.creditBalance,
      },
    });
  } catch (err) {
    return authErrorResponse(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireRole(req, "admin");
    const { id } = await params;

    if (id === admin.id) {
      return NextResponse.json({ error: "You cannot delete your own account" }, { status: 400 });
    }

    await connectDB();
    await User.findByIdAndDelete(id);

    await logActivity({
      actor: admin.id,
      action: "admin.user.delete",
      target: `User:${id}`,
      ip: getClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return authErrorResponse(err);
  }
}
