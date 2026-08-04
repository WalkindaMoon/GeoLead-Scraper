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

async function fetchOnePage(url: string): Promise<string> {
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

    return stripHtml(html);
  } catch {
    // Missing page, timeout, network error, non-HTML — just skip this path.
    return "";
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetches a business's homepage plus a few common contact/about paths and
 * returns their combined, tag-stripped text. Never throws — a fully
 * unreachable site just returns an empty string, which callers treat as
 * "nothing found," not an error.
 */
export async function fetchWebsiteText(baseUrl: string): Promise<string> {
  let combined = "";

  for (const path of PATHS_TO_TRY) {
    if (combined.length > MAX_BYTES) break;
    try {
      const url = new URL(path, baseUrl).toString();
      const text = await fetchOnePage(url);
      if (text) combined += text + "\n";
    } catch {
      // Malformed base URL etc. — skip this path, keep trying the others.
      continue;
    }
  }

  return combined.slice(0, MAX_BYTES);
}
