import { extractSocialLinks, SocialLinks } from "./extractSocialLinks";

const MAX_BYTES = 500_000; // per-page cap, keeps memory and n8n prompt size bounded
const TIMEOUT_MS = 8000;
const PATHS_TO_TRY = ["", "/contact", "/contact-us", "/about", "/about-us"];

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchOnePageHtml(url: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal, redirect: "follow" });
    if (!res.ok) return "";

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) return "";

    const reader = res.body?.getReader();
    if (!reader) return "";

    const decoder = new TextDecoder();
    let html = "";
    let bytes = 0;
    while (bytes < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      html += decoder.decode(value, { stream: true });
    }
    reader.cancel().catch(() => {});

    return html;
  } catch {
    // Missing page, timeout, network error, non-HTML — just skip this path.
    return "";
  } finally {
    clearTimeout(timeout);
  }
}

export type WebsiteFetchResult = {
  text: string;
  socialLinks: SocialLinks;
};

/**
 * Fetches a business's homepage plus a few common contact/about paths.
 * Social links are pulled from each page's *raw* HTML (hrefs) before the
 * tag-stripped text is combined for the regex/AI enrichment passes below —
 * stripping tags loses href attributes entirely, so this has to happen
 * first. Never throws — a fully unreachable site just returns empty
 * results, which callers treat as "nothing found," not an error.
 */
export async function fetchWebsiteText(baseUrl: string): Promise<WebsiteFetchResult> {
  let combinedText = "";
  let socialLinks: SocialLinks = {};

  for (const path of PATHS_TO_TRY) {
    if (combinedText.length > MAX_BYTES) break;
    try {
      const url = new URL(path, baseUrl).toString();
      const html = await fetchOnePageHtml(url);
      if (!html) continue;

      socialLinks = { ...extractSocialLinks(html), ...socialLinks };
      const text = stripHtml(html);
      if (text) combinedText += text + "\n";
    } catch {
      // Malformed base URL etc. — skip this path, keep trying the others.
      continue;
    }
  }

  return { text: combinedText.slice(0, MAX_BYTES), socialLinks };
}
