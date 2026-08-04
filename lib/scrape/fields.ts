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
