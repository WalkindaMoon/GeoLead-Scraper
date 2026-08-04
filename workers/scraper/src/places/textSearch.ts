const PLACES_BASE = "https://places.googleapis.com/v1";
const PAGE_TOKEN_DELAY_MS = 2000; // Google requires a short delay before a pageToken becomes valid

export type PlaceSearchResult = {
  placeId: string;
  displayName?: string;
};

/**
 * Google Places API (New) Text Search. Not yet exercised against a live key
 * in this dev environment (no GOOGLE_PLACES_API_KEY configured) — verify
 * field names against Google's current docs and a real key before relying
 * on this in production; flag anything mismatched to bug-fixer.
 */
export async function searchPlacesText(params: {
  query: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  maxResults: number;
}): Promise<PlaceSearchResult[]> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) throw new Error("GOOGLE_PLACES_API_KEY is not set");

  const results: PlaceSearchResult[] = [];
  let pageToken: string | undefined;

  while (results.length < params.maxResults) {
    const res = await fetch(`${PLACES_BASE}/places:searchText`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "places.id,places.displayName,nextPageToken",
      },
      body: JSON.stringify({
        textQuery: params.query,
        locationBias: {
          circle: {
            center: { latitude: params.lat, longitude: params.lng },
            radius: params.radiusMeters,
          },
        },
        ...(pageToken ? { pageToken } : {}),
      }),
    });

    if (!res.ok) {
      throw new Error(`Places Text Search failed: ${res.status} ${await res.text()}`);
    }

    const data: { places?: { id: string; displayName?: { text?: string } }[]; nextPageToken?: string } =
      await res.json();

    for (const place of data.places ?? []) {
      results.push({ placeId: place.id, displayName: place.displayName?.text });
      if (results.length >= params.maxResults) break;
    }

    if (!data.nextPageToken || results.length >= params.maxResults) break;
    pageToken = data.nextPageToken;
    await new Promise((resolve) => setTimeout(resolve, PAGE_TOKEN_DELAY_MS));
  }

  return results.slice(0, params.maxResults);
}
