// Derives road/city/postcode from a Google-Maps-formatted UK address string,
// and a best-effort "is this an Indian/Pakistani/Bangladeshi business?"
// classification from category + business name.
//
// NOTE: this exact logic is hand-duplicated at
// workers/scraper/src/enrichment/leadClassification.ts, since the worker is a
// separate deployable that can't import from the web app's lib/ (same
// tradeoff already accepted for the ScrapeResult schema itself -- see the
// header comment on workers/scraper/src/models/ScrapeResult.ts). Keep both
// copies in sync by hand.

export interface ParsedAddress {
  road?: string;
  city?: string;
  postcode?: string;
}

const UK_POSTCODE_RE = /([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})$/i;

export function parseUkAddress(address?: string): ParsedAddress {
  if (!address) return {};
  const parts = address
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return {};

  const last = parts[parts.length - 1];
  const road = parts.slice(0, -1).join(", ") || undefined;

  const match = last.match(UK_POSTCODE_RE);
  if (!match) return { road, city: last || undefined };

  const postcode = match[1].toUpperCase().replace(/\s+/g, " ").trim();
  const city = last.slice(0, match.index).trim() || undefined;
  return { road, city, postcode };
}

// Categories where Google's own label already says so directly (not
// restricted to grocery -- e.g. "Indian Restaurant" counts too).
const DIRECT_CATEGORY_RE = /indian|pakistani|bangladeshi|bengali/i;

const NAME_KEYWORD_RE =
  /\b(halal|desi|bangla|bengali|indian|pakistani|punjab\w*|sylhet|dhaka|karachi|lahore|kashmir\w*|gujarat\w*|hindustan|bharat|masala|tandoor\w*|south\s*asian|asian\s*food)\b/i;

// Any business category, not just grocery -- a South Asian name signal on a
// restaurant/travel agent/shop etc. counts the same as it would on a grocery
// store. Known limitation, already surfaced to and accepted by the
// requester: this undercounts real South Asian-run businesses that use
// generic English names with no textual signal at all (e.g. "Buy Foods
// Supermarket") -- there's no reliable way to catch those from category+name
// text alone. What this function DOES mark should be accurate; it just
// won't catch everything.
export function classifySubcontinentalBusiness(category?: string, businessName?: string): boolean {
  const cat = (category ?? "").toLowerCase().trim();
  if (DIRECT_CATEGORY_RE.test(cat)) return true;
  if (NAME_KEYWORD_RE.test(businessName ?? "")) return true;
  return false;
}
