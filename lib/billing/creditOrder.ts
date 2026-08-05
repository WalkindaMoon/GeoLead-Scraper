import { Types } from "mongoose";
import Order from "@/models/Order";
import User from "@/models/User";
import CreditTransaction from "@/models/CreditTransaction";

/**
 * Idempotent: the pending->paid flip is a single atomic findOneAndUpdate
 * filtered on status:"pending", so a webhook firing twice for the same
 * order finds nothing to match on its second call and safely no-ops rather
 * than double-crediting. Same atomic-mutation discipline as the job-credit
 * deduction path in workers/scraper/src/credits.ts.
 */
export async function markOrderPaidAndCredit(orderId: string | Types.ObjectId): Promise<{ credited: boolean }> {
  const order = await Order.findOneAndUpdate({ _id: orderId, status: "pending" }, { status: "paid" }, { new: true });
  if (!order) return { credited: false };

  const updatedUser = await User.findOneAndUpdate(
    { _id: order.user },
    { $inc: { "creditBalance.free": order.credits } },
    { new: true }
  );

  await CreditTransaction.create({
    user: order.user,
    type: "grant",
    tier: "free",
    amount: order.credits,
    balanceAfter: updatedUser?.creditBalance.free,
    reason: `Credit purchase via ${order.provider} (${order.currency} ${order.amount})`,
  });

  return { credited: true };
}
