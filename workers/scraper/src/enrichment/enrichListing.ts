import { fetchWebsiteText } from "./fetchWebsite";
import { extractContactInfo } from "./extractRegex";
import { callN8nEnrichment } from "./callN8n";
import type { IScrapeResultEnrichment } from "../models/ScrapeResult";

/**
 * Best-effort "Contact Enrichment" — never throws. A business with no
 * website, or one that's unreachable, or an n8n call that times out, all
 * just come back as `{ attempted: false }` or a partially-filled result with
 * low confidence. Callers must keep this visibly separate from core scraped
 * fields (UI heading, export column header) — see CLAUDE.md's two-tier note.
 */
export async function enrichListing(params: {
  businessName?: string;
  website?: string;
}): Promise<IScrapeResultEnrichment> {
  if (!params.website) {
    return { attempted: false };
  }

  try {
    const { text: pageText, socialLinks } = await fetchWebsiteText(params.website);
    const hasSocialLinks = Object.keys(socialLinks).length > 0;

    if (!pageText && !hasSocialLinks) {
      return { attempted: true, source: "none" };
    }

    const result: IScrapeResultEnrichment = {
      attempted: true,
      sourceUrl: params.website,
      rawSnippet: pageText.slice(0, 300),
      extractedAt: new Date(),
      socialLinks: hasSocialLinks ? socialLinks : undefined,
    };

    const regexResult = extractContactInfo(pageText);
    if (regexResult.emails.length > 0) {
      result.generalEmail = regexResult.emails[0];
      result.source = "website_regex";
      result.confidence = "low";
    }

    const aiResult = await callN8nEnrichment({
      businessName: params.businessName,
      websiteUrl: params.website,
      pageText,
    });

    if (aiResult && (aiResult.ownerName || aiResult.ownerEmail || aiResult.ownerPhone || aiResult.ownerAddress)) {
      result.ownerName = aiResult.ownerName;
      result.ownerEmail = aiResult.ownerEmail;
      result.ownerPhone = aiResult.ownerPhone;
      result.ownerAddress = aiResult.ownerAddress;
      result.confidence = aiResult.confidence ?? "medium";
      result.source = "website_ai";
    }

    return result;
  } catch (err) {
    console.error(`Enrichment failed for ${params.website}:`, err);
    return { attempted: true, source: "none" };
  }
}
