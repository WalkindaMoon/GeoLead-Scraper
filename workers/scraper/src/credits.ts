import mongoose, { Types } from "mongoose";
import WorkerUser from "./models/User";

export type DeductResult = { ok: true; balanceAfter: number } | { ok: false; reason: string };
export type CreditTier = "free" | "paid";

/**
 * The high-concurrency job-spend deduction path (as opposed to the admin
 * "set an absolute balance" edit in the main app's PATCH /api/admin/users —
 * see lib/credits.ts there). Atomic: the balance check and the decrement
 * happen in the same findOneAndUpdate, so two jobs finishing at once can
 * never both succeed past a balance neither could actually cover. Covers
 * both tiers — free-tier tariffs default to 0 (a no-op here, amount<=0
 * short-circuits below) unless an admin has set a nonzero rate to cap usage.
 */
export async function deductCredits(params: {
  userId: Types.ObjectId;
  tier: CreditTier;
  amount: number;
  relatedJob: Types.ObjectId;
  reason: string;
}): Promise<DeductResult> {
  if (params.amount <= 0) {
    return { ok: true, balanceAfter: -1 };
  }

  const balanceField = params.tier === "paid" ? "creditBalance.paid" : "creditBalance.free";

  const updated = await WorkerUser.findOneAndUpdate(
    { _id: params.userId, [balanceField]: { $gte: params.amount } },
    { $inc: { [balanceField]: -params.amount } },
    { returnDocument: "after" }
  );

  if (!updated) {
    return { ok: false, reason: `Insufficient ${params.tier} credit balance at completion time` };
  }

  const balanceAfter = params.tier === "paid" ? updated.creditBalance.paid : updated.creditBalance.free;

  await mongoose.connection.collection("credittransactions").insertOne({
    user: params.userId,
    type: "deduct",
    tier: params.tier,
    amount: -params.amount,
    balanceAfter,
    relatedJob: params.relatedJob,
    reason: params.reason,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return { ok: true, balanceAfter };
}
