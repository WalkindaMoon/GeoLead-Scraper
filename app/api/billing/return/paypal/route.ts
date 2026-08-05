import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import { capturePayPalOrder } from "@/lib/billing/providers/paypal";
import { markOrderPaidAndCredit } from "@/lib/billing/creditOrder";

/**
 * PayPal redirects the customer's browser here after approval, with a
 * `token` query param equal to the PayPal order id. This calls PayPal's
 * real capture API and only credits on a genuine "COMPLETED" response --
 * a forged orderId here just fails a real capture call against our PayPal
 * account, it can't conjure a credited balance. The webhook handler
 * (app/api/billing/webhook/paypal) covers the case where the browser never
 * makes it back here.
 */
export async function GET(req: NextRequest) {
  const orderId = req.nextUrl.searchParams.get("orderId");
  const origin = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;

  if (!orderId) {
    return NextResponse.redirect(`${origin}/dashboard/billing?checkout=failed`);
  }

  await connectDB();
  const order = await Order.findById(orderId);
  if (!order || order.provider !== "paypal" || !order.providerRef) {
    return NextResponse.redirect(`${origin}/dashboard/billing?checkout=failed`);
  }

  const capture = await capturePayPalOrder(order.providerRef);
  if (capture?.status === "COMPLETED") {
    await markOrderPaidAndCredit(order.id);
    return NextResponse.redirect(`${origin}/dashboard/billing?checkout=success`);
  }

  return NextResponse.redirect(`${origin}/dashboard/billing?checkout=failed`);
}
