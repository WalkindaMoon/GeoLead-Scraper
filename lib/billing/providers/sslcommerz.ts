// Thin REST client -- no maintained official Node SDK exists. SSLCommerz is
// a payment aggregator that bundles bKash/Nagad/Rocket/local cards/mobile
// banking behind one integration, which is why it's used here instead of
// three separate direct bKash/Nagad/Rocket integrations (each needs its own
// merchant onboarding and signing scheme -- see docs/architecture.md).
const TIMEOUT_MS = 15000;

function baseUrl(): string {
  return process.env.SSLCOMMERZ_MODE === "live"
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";
}

export function isSslCommerzConfigured(): boolean {
  return Boolean(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD);
}

export async function createSslCommerzSession(params: {
  orderId: string;
  amountBdt: number;
  customerName: string;
  customerEmail: string;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl: string;
}): Promise<{ gatewayUrl: string } | null> {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  if (!storeId || !storePassword) return null;

  const body = new URLSearchParams({
    store_id: storeId,
    store_passwd: storePassword,
    total_amount: params.amountBdt.toFixed(2),
    currency: "BDT",
    tran_id: params.orderId,
    success_url: params.successUrl,
    fail_url: params.failUrl,
    cancel_url: params.cancelUrl,
    ipn_url: params.ipnUrl,
    cus_name: params.customerName,
    cus_email: params.customerEmail,
    // SSLCommerz requires these even for a digital product -- placeholder
    // shipping/phone fields are the documented approach for non-physical goods.
    cus_add1: "N/A",
    cus_phone: "N/A",
    shipping_method: "NO",
    product_name: "GeoLead credits",
    product_category: "Digital",
    product_profile: "general",
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${baseUrl()}/gwprocess/v4/api.php`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { status?: string; GatewayPageURL?: string };
    if (data.status !== "SUCCESS" || !data.GatewayPageURL) return null;
    return { gatewayUrl: data.GatewayPageURL };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * SSLCommerz's IPN (webhook) POST body is not itself trustworthy -- their
 * documented pattern is to re-validate the val_id server-to-server via this
 * Order Validation API before treating a payment as real.
 */
export async function validateSslCommerzTransaction(valId: string): Promise<{ verified: boolean; amount?: number }> {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  if (!storeId || !storePassword) return { verified: false };

  const params = new URLSearchParams({
    val_id: valId,
    store_id: storeId,
    store_passwd: storePassword,
    format: "json",
  });

  try {
    const res = await fetch(`${baseUrl()}/validator/api/validationserverAPI.php?${params.toString()}`);
    if (!res.ok) return { verified: false };
    const data = (await res.json()) as { status?: string; amount?: string };
    const verified = data.status === "VALID" || data.status === "VALIDATED";
    return { verified, amount: data.amount ? Number(data.amount) : undefined };
  } catch {
    return { verified: false };
  }
}
