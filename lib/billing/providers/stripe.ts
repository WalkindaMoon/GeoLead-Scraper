import Stripe from "stripe";

// Card payments, global/USD. The official SDK is a deliberate exception to
// this codebase's otherwise dependency-light style (see LocationIQ/Places
// API, both called via plain fetch) -- webhook signature verification
// (stripe.webhooks.constructEvent) is security-sensitive enough that
// reimplementing the HMAC check by hand isn't worth the risk.
function getClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key);
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export async function createStripeCheckoutSession(params: {
  orderId: string;
  credits: number;
  amountUsd: number;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ url: string } | null> {
  const stripe = getClient();
  if (!stripe) return null;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: Math.round(params.amountUsd * 100),
          product_data: { name: `${params.credits.toLocaleString()} GeoLead credits` },
        },
        quantity: 1,
      },
    ],
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    client_reference_id: params.orderId,
    metadata: { orderId: params.orderId },
  });

  return session.url ? { url: session.url } : null;
}

/** Returns null on any verification failure -- callers must treat that as "reject the webhook," never "trust it anyway." */
export function verifyStripeWebhook(rawBody: string, signature: string): Stripe.Event | null {
  const stripe = getClient();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return null;
  try {
    return stripe.webhooks.constructEvent(rawBody, signature, secret);
  } catch {
    return null;
  }
}
