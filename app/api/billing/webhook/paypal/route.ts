import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import { verifyPayPalWebhook } from "@/lib/billing/providers/paypal";
import { markOrderPaidAndCredit } from "@/lib/billing/creditOrder";

/**
 * Redundant with the return-URL capture flow (app/api/billing/return/paypal)
 * -- markOrderPaidAndCredit's atomic pending->paid flip makes it safe for
 * both paths to fire for the same order without double-crediting.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();

  const verified = await verifyPayPalWebhook(req.headers, rawBody);
  if (!verified) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    event_type?: string;
    resource?: { id?: string; supplementary_data?: { related_ids?: { order_id?: string } } };
  };

  const paypalOrderId =
    event.resource?.supplementary_data?.related_ids?.order_id ??
    (event.event_type === "CHECKOUT.ORDER.APPROVED" ? event.resource?.id : undefined);

  if (paypalOrderId && (event.event_type === "PAYMENT.CAPTURE.COMPLETED" || event.event_type === "CHECKOUT.ORDER.APPROVED")) {
    await connectDB();
    const order = await Order.findOne({ provider: "paypal", providerRef: paypalOrderId });
    if (order) {
      await markOrderPaidAndCredit(order.id);
    }
  }

  return NextResponse.json({ received: true });
}
