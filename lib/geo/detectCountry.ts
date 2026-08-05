const TIMEOUT_MS = 2500;

/**
 * Best-effort IP -> ISO country code, used only to *pre-select* a currency
 * default on the billing page — never a hard gate. Any failure (timeout,
 * private/local IP in dev, provider down) falls back to "US"/USD, and the
 * customer can always override the currency manually.
 */
export async function detectCountryCode(ip: string | undefined): Promise<string> {
  if (!ip || ip === "127.0.0.1" || ip === "::1" || ip.startsWith("192.168.") || ip.startsWith("10.")) {
    return "US";
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=countryCode`, {
      signal: controller.signal,
    });
    if (!res.ok) return "US";
    const data: unknown = await res.json();
    const code = (data as { countryCode?: string })?.countryCode;
    return typeof code === "string" && code.length === 2 ? code : "US";
  } catch {
    return "US";
  } finally {
    clearTimeout(timeout);
  }
}

export function currencyForCountry(countryCode: string): "USD" | "BDT" {
  return countryCode === "BD" ? "BDT" : "USD";
}
