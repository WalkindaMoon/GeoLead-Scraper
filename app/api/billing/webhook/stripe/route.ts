import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { verifyStripeWebhook } from "@/lib/billing/providers/stripe";
import { markOrderPaidAndCredit } from "@/lib/billing/creditOrder";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const event = verifyStripeWebhook(rawBody, signature);
  if (!event) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as {
      client_reference_id?: string | null;
      metadata?: Record<string, string> | null;
    };
    const orderId = session.client_reference_id || session.metadata?.orderId;
    if (orderId) {
      await connectDB();
      await markOrderPaidAndCredit(orderId);
    }
  }

  return NextResponse.json({ received: true });
}
