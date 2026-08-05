export type SocialLinks = {
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  twitter?: string;
  tiktok?: string;
  youtube?: string;
};

const HREF_RE = /href\s*=\s*["']([^"']+)["']/gi;

// Share/embed/plugin URLs aren't the business's own profile — skip them so
// e.g. a Facebook "Like" button widget doesn't get mistaken for the
// business's actual Facebook page.
const NOISE_RE = /\/(sharer|share|intent|plugins|widget|embed)(\/|\?|$)/i;

const PLATFORM_MATCHERS: { key: keyof SocialLinks; re: RegExp }[] = [
  { key: "facebook", re: /(^|\.)facebook\.com/i },
  { key: "instagram", re: /(^|\.)instagram\.com/i },
  { key: "linkedin", re: /(^|\.)linkedin\.com/i },
  { key: "twitter", re: /(^|\.)(twitter\.com|x\.com)/i },
  { key: "tiktok", re: /(^|\.)tiktok\.com/i },
  { key: "youtube", re: /(^|\.)(youtube\.com|youtu\.be)/i },
];

/**
 * Best-effort: scans raw HTML (before tag-stripping) for <a href> links to
 * known social platforms. Run once per fetched page and merged across pages
 * by the caller — the first plausible link found for each platform wins.
 */
export function extractSocialLinks(html: string): SocialLinks {
  const result: SocialLinks = {};
  let match: RegExpExecArray | null;

  while ((match = HREF_RE.exec(html)) !== null) {
    const href = match[1];
    if (NOISE_RE.test(href)) continue;

    for (const { key, re } of PLATFORM_MATCHERS) {
      if (result[key]) continue;
      let hostname: string;
      try {
        hostname = new URL(href, "https://placeholder.invalid").hostname;
      } catch {
        continue;
      }
      if (re.test(hostname)) {
        result[key] = href;
      }
    }
  }

  return result;
}
