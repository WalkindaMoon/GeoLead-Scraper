// Direct REST calls (Orders API v2 + webhook signature verification), no
// SDK -- consistent with how LocationIQ/Places API are called elsewhere in
// this codebase.
const TIMEOUT_MS = 15000;

function baseUrl(): string {
  return process.env.PAYPAL_MODE === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
}

export function isPayPalConfigured(): boolean {
  return Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
}

async function getAccessToken(): Promise<string | null> {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${baseUrl()}/v1/oauth2/token`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string };
    return data.access_token ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function createPayPalOrder(params: {
  orderId: string;
  amountUsd: number;
  returnUrl: string;
  cancelUrl: string;
}): Promise<{ approveUrl: string; paypalOrderId: string } | null> {
  const token = await getAccessToken();
  if (!token) return null;

  const res = await fetch(`${baseUrl()}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: params.orderId,
          amount: { currency_code: "USD", value: params.amountUsd.toFixed(2) },
        },
      ],
      application_context: {
        return_url: params.returnUrl,
        cancel_url: params.cancelUrl,
        user_action: "PAY_NOW",
      },
    }),
  }).catch(() => null);

  if (!res || !res.ok) return null;
  const data = (await res.json()) as { id: string; links?: { rel: string; href: string }[] };
  const approveLink = data.links?.find((l) => l.rel === "approve")?.href;
  return approveLink ? { approveUrl: approveLink, paypalOrderId: data.id } : null;
}

export async function capturePayPalOrder(paypalOrderId: string): Promise<{ status: string } | null> {
  const token = await getAccessToken();
  if (!token) return null;

  const res = await fetch(`${baseUrl()}/v2/checkout/orders/${paypalOrderId}/capture`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  }).catch(() => null);

  if (!res || !res.ok) return null;
  const data = (await res.json()) as { status: string };
  return { status: data.status };
}

/**
 * PayPal's server-side webhook signature check -- POSTs the transmission
 * headers + raw event body to PayPal, which confirms whether it really sent
 * this webhook. Returns false (reject) on any failure, never assumes valid.
 */
export async function verifyPayPalWebhook(headers: Headers, rawBody: string): Promise<boolean> {
  const token = await getAccessToken();
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!token || !webhookId) return false;

  const res = await fetch(`${baseUrl()}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      transmission_id: headers.get("paypal-transmission-id"),
      transmission_time: headers.get("paypal-transmission-time"),
      cert_url: headers.get("paypal-cert-url"),
      auth_algo: headers.get("paypal-auth-algo"),
      transmission_sig: headers.get("paypal-transmission-sig"),
      webhook_id: webhookId,
      webhook_event: JSON.parse(rawBody),
    }),
  }).catch(() => null);

  if (!res || !res.ok) return false;
  const data = (await res.json()) as { verification_status?: string };
  return data.verification_status === "SUCCESS";
}
