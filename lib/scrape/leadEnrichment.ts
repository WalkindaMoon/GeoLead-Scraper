// Derives road/city/postcode from a Google-Maps-formatted UK address string,
// and a best-effort "is this an Indian/Pakistani/Bangladeshi grocery
// business?" classification from category + business name.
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

// Categories where Google's own label is too generic on its own (e.g. plain
// "Supermarket") to say anything about ethnic focus -- fall back to scanning
// the business name for South Asian community cues in these cases only.
const GROCERY_CATEGORIES = new Set([
  "supermarket",
  "convenience store",
  "grocery delivery service",
  "off licence",
  "wholesale grocer",
  "greengrocer",
  "organic food shop",
  "fruit and vegetable shop",
  "market",
  "shop",
  "gourmet grocery shop",
  "asian grocery shop",
  "indian grocery shop",
  "chinese supermarket",
]);

// Categories where Google's own label already says so directly.
const DIRECT_CATEGORY_RE = /indian|pakistani|bangladeshi|bengali/i;

const NAME_KEYWORD_RE =
  /\b(halal|desi|bangla|bengali|indian|pakistani|punjab\w*|sylhet|dhaka|karachi|lahore|kashmir\w*|gujarat\w*|hindustan|bharat|masala|tandoor\w*|south\s*asian|asian\s*food)\b/i;

// Known limitation, already surfaced to and accepted by the requester: this
// undercounts real South Asian-run shops that use generic English names with
// no textual signal at all (e.g. "Buy Foods Supermarket") -- there's no
// reliable way to catch those from category+name text alone. What this
// function DOES mark should be accurate; it just won't catch everything.
export function classifySubcontinentalGrocery(category?: string, businessName?: string): boolean {
  const cat = (category ?? "").toLowerCase().trim();
  if (DIRECT_CATEGORY_RE.test(cat)) return true;
  if (GROCERY_CATEGORIES.has(cat) && NAME_KEYWORD_RE.test(businessName ?? "")) return true;
  return false;
}
