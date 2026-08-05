import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import { requireUser, authErrorResponse } from "@/lib/auth/guard";
import { getBillingSettings } from "@/lib/billingSettings";
import { getCreditPack } from "@/lib/billing/packs";
import { createStripeCheckoutSession, isStripeConfigured } from "@/lib/billing/providers/stripe";
import { createPayPalOrder, isPayPalConfigured } from "@/lib/billing/providers/paypal";
import { createSslCommerzSession, isSslCommerzConfigured } from "@/lib/billing/providers/sslcommerz";

const VALID_PROVIDERS = ["stripe", "paypal", "sslcommerz"] as const;

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const body = await req.json().catch(() => null);

    const packId = typeof body?.packId === "string" ? body.packId : "";
    const provider = body?.provider;
    if (!VALID_PROVIDERS.includes(provider)) {
      return NextResponse.json({ error: "Invalid payment provider" }, { status: 400 });
    }

    const pack = getCreditPack(packId);
    if (!pack) {
      return NextResponse.json({ error: "Invalid credit pack" }, { status: 400 });
    }

    // Currency is derived from the provider, never trusted from the client:
    // sslcommerz is BDT-only (its own hosted page then offers card/bKash/
    // Nagad/Rocket/mobile-banking as tabs), stripe/paypal are USD-only.
    const currency = provider === "sslcommerz" ? "BDT" : "USD";

    await connectDB();
    const settings = await getBillingSettings();
    const amount = currency === "BDT" ? pack.credits * settings.bdtPerCredit : pack.credits * settings.usdPerCredit;

    const order = await Order.create({
      user: user.id,
      credits: pack.credits,
      currency,
      amount,
      provider,
      status: "pending",
    });

    const origin = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
    const successUrl = `${origin}/dashboard/billing?checkout=success`;
    const cancelUrl = `${origin}/dashboard/billing?checkout=cancelled`;

    if (provider === "stripe") {
      if (!isStripeConfigured()) {
        return NextResponse.json({ error: "Card payments aren't configured yet — contact support" }, { status: 503 });
      }
      const session = await createStripeCheckoutSession({
        orderId: order.id,
        credits: pack.credits,
        amountUsd: amount,
        successUrl,
        cancelUrl,
      });
      if (!session) {
        return NextResponse.json({ error: "Could not start checkout — please try again" }, { status: 502 });
      }
      return NextResponse.json({ redirectUrl: session.url });
    }

    if (provider === "paypal") {
      if (!isPayPalConfigured()) {
        return NextResponse.json({ error: "PayPal isn't configured yet — contact support" }, { status: 503 });
      }
      const result = await createPayPalOrder({
        orderId: order.id,
        amountUsd: amount,
        returnUrl: `${origin}/api/billing/return/paypal?orderId=${order.id}`,
        cancelUrl,
      });
      if (!result) {
        return NextResponse.json({ error: "Could not start checkout — please try again" }, { status: 502 });
      }
      order.providerRef = result.paypalOrderId;
      await order.save();
      return NextResponse.json({ redirectUrl: result.approveUrl });
    }

    // sslcommerz
    if (!isSslCommerzConfigured()) {
      return NextResponse.json(
        { error: "Bangladesh payment methods aren't configured yet — contact support" },
        { status: 503 }
      );
    }
    const session = await createSslCommerzSession({
      orderId: order.id,
      amountBdt: amount,
      customerName: user.name || user.email,
      customerEmail: user.email,
      successUrl,
      failUrl: `${origin}/dashboard/billing?checkout=failed`,
      cancelUrl,
      ipnUrl: `${origin}/api/billing/webhook/sslcommerz`,
    });
    if (!session) {
      return NextResponse.json({ error: "Could not start checkout — please try again" }, { status: 502 });
    }
    return NextResponse.json({ redirectUrl: session.gatewayUrl });
  } catch (err) {
    return authErrorResponse(err);
  }
}
