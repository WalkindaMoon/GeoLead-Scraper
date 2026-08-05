const TIMEOUT_MS = 15000;

export type N8nEnrichmentResult = {
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  ownerAddress?: string;
  confidence?: "low" | "medium" | "high";
};

/**
 * Scoped to exactly one thing: asking the existing n8n instance's
 * Gemini-backed workflow to structure owner-contact info out of raw page
 * text. Never on the critical path for core scraping — returns null on any
 * failure (unset webhook, timeout, non-2xx, malformed response) rather than
 * throwing, so a down/misconfigured n8n never fails the parent job.
 */
export async function callN8nEnrichment(params: {
  businessName?: string;
  websiteUrl: string;
  pageText: string;
}): Promise<N8nEnrichmentResult | null> {
  const webhookUrl = process.env.N8N_ENRICHMENT_WEBHOOK_URL;
  if (!webhookUrl) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const sharedSecret = process.env.N8N_ENRICHMENT_SHARED_SECRET;
    const res = await fetch(webhookUrl, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(sharedSecret ? { "X-Shared-Secret": sharedSecret } : {}),
      },
      body: JSON.stringify({
        businessName: params.businessName,
        websiteUrl: params.websiteUrl,
        // Keep the prompt small/cheap — this is text extraction, not a
        // full-document summarization task.
        pageText: params.pageText.slice(0, 12000),
      }),
    });

    if (!res.ok) return null;

    const data: unknown = await res.json();
    if (!data || typeof data !== "object") return null;
    const d = data as Record<string, unknown>;

    const confidence =
      d.confidence === "low" || d.confidence === "medium" || d.confidence === "high" ? d.confidence : "medium";

    return {
      ownerName: typeof d.ownerName === "string" ? d.ownerName : undefined,
      ownerEmail: typeof d.ownerEmail === "string" ? d.ownerEmail : undefined,
      ownerPhone: typeof d.ownerPhone === "string" ? d.ownerPhone : undefined,
      ownerAddress: typeof d.ownerAddress === "string" ? d.ownerAddress : undefined,
      confidence,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
