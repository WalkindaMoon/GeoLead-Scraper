import CreditTransaction from "@/models/CreditTransaction";
import { Types } from "mongoose";

/**
 * Logs an admin-made balance edit as a ledger entry. This is the "set an
 * absolute new balance" path from the admin Users UI, not the high-
 * concurrency job-spend deduction path (that one lives in the worker,
 * workers/scraper/src/credits.ts, and uses an atomic balance-checked
 * findOneAndUpdate) — this just records what changed and by how much.
 */
export async function recordCreditAdjustment(params: {
  userId: Types.ObjectId | string;
  tier: "free" | "paid";
  delta: number;
  balanceAfter: number;
  performedBy: Types.ObjectId | string;
}): Promise<void> {
  if (params.delta === 0) return;
  await CreditTransaction.create({
    user: params.userId,
    type: "adjustment",
    tier: params.tier,
    amount: params.delta,
    balanceAfter: params.balanceAfter,
    performedBy: params.performedBy,
    reason: "Admin balance edit",
  });
}
