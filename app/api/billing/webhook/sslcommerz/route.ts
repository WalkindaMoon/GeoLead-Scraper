import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { validateSslCommerzTransaction } from "@/lib/billing/providers/sslcommerz";
import { markOrderPaidAndCredit } from "@/lib/billing/creditOrder";

/**
 * SSLCommerz posts form-encoded IPN data, which is not itself trustworthy --
 * their documented pattern is to re-validate val_id server-to-server before
 * treating a payment as real (see lib/billing/providers/sslcommerz.ts).
 */
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Invalid IPN payload" }, { status: 400 });
  }

  const tranId = form.get("tran_id")?.toString();
  const valId = form.get("val_id")?.toString();
  if (!tranId || !valId) {
    return NextResponse.json({ error: "Missing tran_id/val_id" }, { status: 400 });
  }

  const { verified } = await validateSslCommerzTransaction(valId);
  if (!verified) {
    return NextResponse.json({ error: "Transaction could not be verified" }, { status: 400 });
  }

  await connectDB();
  await markOrderPaidAndCredit(tranId);

  return NextResponse.json({ received: true });
}
