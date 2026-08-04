const PLACES_BASE = "https://places.googleapis.com/v1";

export type PlaceDetails = {
  placeId: string;
  businessName?: string;
  address?: string;
  phone?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
  priceLevel?: string;
  location?: { lat: number; lng: number };
  googleMapsUrl?: string;
  category?: string;
};

// Maps our ScrapeField names to Places API (New) field-mask paths.
const FIELD_MASK_BY_REQUESTED: Record<string, string> = {
  businessName: "displayName",
  address: "formattedAddress",
  phone: "internationalPhoneNumber",
  website: "websiteUri",
  rating: "rating",
  reviewCount: "userRatingCount",
  priceLevel: "priceLevel",
  location: "location",
  googleMapsUrl: "googleMapsUri",
  category: "primaryTypeDisplayName",
};

type PlaceDetailsResponse = {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  location?: { latitude: number; longitude: number };
  googleMapsUri?: string;
  primaryTypeDisplayName?: { text?: string };
};

/**
 * Google Places API (New) Place Details, with the fieldMask restricted to
 * exactly what the customer requested — Places (New) bills by field group,
 * so this directly controls cost. Same "untested against a live key" caveat
 * as textSearch.ts.
 */
export async function getPlaceDetails(placeId: string, requestedFields: string[]): Promise<PlaceDetails> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) throw new Error("GOOGLE_PLACES_API_KEY is not set");

  const maskFields = requestedFields
    .map((f) => FIELD_MASK_BY_REQUESTED[f])
    .filter((f): f is string => Boolean(f));
  const fieldMask = ["id", ...new Set(maskFields)].join(",");

  const res = await fetch(`${PLACES_BASE}/places/${placeId}`, {
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": fieldMask,
    },
  });

  if (!res.ok) {
    throw new Error(`Place Details failed: ${res.status} ${await res.text()}`);
  }

  const data: PlaceDetailsResponse = await res.json();

  return {
    placeId: data.id,
    businessName: data.displayName?.text,
    address: data.formattedAddress,
    phone: data.internationalPhoneNumber,
    website: data.websiteUri,
    rating: data.rating,
    reviewCount: data.userRatingCount,
    priceLevel: data.priceLevel,
    location: data.location ? { lat: data.location.latitude, lng: data.location.longitude } : undefined,
    googleMapsUrl: data.googleMapsUri,
    category: data.primaryTypeDisplayName?.text,
  };
}
