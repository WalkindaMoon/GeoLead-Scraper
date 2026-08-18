export type ScrapeField =
  | "businessName"
  | "category"
  | "address"
  | "phone"
  | "website"
  | "rating"
  | "reviewCount"
  | "priceLevel"
  | "hours"
  | "location"
  | "googleMapsUrl";

export const ALL_SCRAPE_FIELDS: ScrapeField[] = [
  "businessName",
  "category",
  "address",
  "phone",
  "website",
  "rating",
  "reviewCount",
  "priceLevel",
  "hours",
  "location",
  "googleMapsUrl",
];

export const FIELD_LABELS: Record<ScrapeField, string> = {
  businessName: "Business name",
  category: "Category",
  address: "Address",
  phone: "Phone",
  website: "Website",
  rating: "Rating",
  reviewCount: "Review count",
  priceLevel: "Price level",
  hours: "Opening hours",
  location: "Coordinates",
  googleMapsUrl: "Google Maps URL",
};

export function isValidField(x: string): x is ScrapeField {
  return (ALL_SCRAPE_FIELDS as string[]).includes(x);
}

// Derived fields (computed from `address`/`category`/`businessName`, see
// lib/scrape/leadEnrichment.ts) -- deliberately NOT part of ScrapeField.
// ScrapeField gates what a customer can pick as a "field to scrape" in the
// job wizard (app/dashboard/new-job/page.tsx); these aren't independently
// scraped, they're always derived automatically, so they must never appear
// as a selectable checkbox there. Only the admin cross-customer leads export
// (app/api/admin/leads/export/route.ts) uses these.
export type DerivedField = "road" | "city" | "postcode" | "subcontinentalGrocery";

export const ALL_DERIVED_FIELDS: DerivedField[] = ["road", "city", "postcode", "subcontinentalGrocery"];

// The field/type name "subcontinentalGrocery" is historical -- the
// classification itself (lib/scrape/leadEnrichment.ts's
// classifySubcontinentalBusiness) now covers ANY South Asian-run business,
// not just groceries, per user feedback. Kept the DB field/type name as-is
// to avoid an unnecessary schema rename; only the user-facing label changed.
export const DERIVED_FIELD_LABELS: Record<DerivedField, string> = {
  road: "Road",
  city: "City",
  postcode: "State (Postcode)",
  subcontinentalGrocery: "Sub-continental Business?",
};
