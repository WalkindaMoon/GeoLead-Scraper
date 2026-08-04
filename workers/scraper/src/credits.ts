import mongoose, { Types } from "mongoose";
import WorkerUser from "./models/User";

export type DeductResult = { ok: true; balanceAfter: number } | { ok: false; reason: string };

/**
 * The high-concurrency job-spend deduction path (as opposed to the admin
 * "set an absolute balance" edit in the main app's PATCH /api/admin/users —
 * see lib/credits.ts there). Atomic: the balance check and the decrement
 * happen in the same findOneAndUpdate, so two jobs finishing at once can
 * never both succeed past a balance neither could actually cover.
 */
export async function deductPaidCredits(params: {
  userId: Types.ObjectId;
  amount: number;
  relatedJob: Types.ObjectId;
  reason: string;
}): Promise<DeductResult> {
  if (params.amount <= 0) {
    return { ok: true, balanceAfter: -1 };
  }

  const updated = await WorkerUser.findOneAndUpdate(
    { _id: params.userId, "creditBalance.paid": { $gte: params.amount } },
    { $inc: { "creditBalance.paid": -params.amount } },
    { new: true }
  );

  if (!updated) {
    return { ok: false, reason: "Insufficient paid credit balance at completion time" };
  }

  await mongoose.connection.collection("credittransactions").insertOne({
    user: params.userId,
    type: "deduct",
    tier: "paid",
    amount: -params.amount,
    balanceAfter: updated.creditBalance.paid,
    relatedJob: params.relatedJob,
    reason: params.reason,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return { ok: true, balanceAfter: updated.creditBalance.paid };
}
