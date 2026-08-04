const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_RE = /\+?\d[\d\s().-]{7,}\d/g;
const IMAGE_EXT_RE = /\.(png|jpe?g|gif|svg|webp)$/i;

export type RegexExtraction = {
  emails: string[];
  phones: string[];
};

/** Cheap, free, low-confidence first pass — run before the paid AI call. */
export function extractContactInfo(text: string): RegexExtraction {
  const emails = Array.from(new Set(text.match(EMAIL_RE) ?? []))
    .filter((e) => !IMAGE_EXT_RE.test(e))
    .slice(0, 5);

  const phones = Array.from(new Set((text.match(PHONE_RE) ?? []).map((p) => p.trim()))).slice(0, 5);

  return { emails, phones };
}
