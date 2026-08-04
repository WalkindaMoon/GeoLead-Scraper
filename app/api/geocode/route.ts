import { NextRequest, NextResponse } from "next/server";
import { requireUser, authErrorResponse } from "@/lib/auth/guard";

export type GeocodeResult = {
  lat: number;
  lng: number;
  displayName: string;
  /** Approximate radius (meters) to cover this place's own extent, derived from its bounding box. */
  suggestedRadiusMeters: number;
};

const MAX_RADIUS_M = 20000;
const DEFAULT_RADIUS_M = 2000;
// Floor for the *auto-suggested* radius specifically (the wizard's slider
// still allows going down to 200m manually). A bounding box from a precise
// street/POI match can be tiny, and this product's use case is area-level
// lead generation, not pinpoint address lookup -- auto-narrowing to fit a
// single street would silently work against "I want it wide to get more
// data," which is the whole point of picking an area in the first place.
const AREA_SEARCH_MIN_RADIUS_M = 1500;

// Soft bias toward the UK — most real usage so far is UK-focused (VPS, test
// data, the customer asking for this). `viewbox` without `bounded=1` is a
// *preference*, not a hard filter: a search for a place that only exists
// elsewhere still returns results, London-ish matches just rank first when
// the name is ambiguous (e.g. "Barking" existing in more than one country).
const UK_VIEWBOX = "-8.65,60.9,1.77,49.8"; // west,north,east,south

type NominatimRawResult = {
  lat: string;
  lon: string;
  display_name: string;
  boundingbox?: [string, string, string, string]; // [south, north, west, east]
};

function suggestedRadiusFromBoundingBox(boundingbox?: [string, string, string, string]): number {
  if (!boundingbox) return DEFAULT_RADIUS_M;
  const [southStr, northStr, westStr, eastStr] = boundingbox;
  const south = parseFloat(southStr);
  const north = parseFloat(northStr);
  const west = parseFloat(westStr);
  const east = parseFloat(eastStr);
  if ([south, north, west, east].some((n) => Number.isNaN(n))) return DEFAULT_RADIUS_M;

  const avgLatRad = ((south + north) / 2) * (Math.PI / 180);
  const metersPerDegLat = 111_320;
  const metersPerDegLon = 111_320 * Math.cos(avgLatRad);

  const heightM = Math.abs(north - south) * metersPerDegLat;
  const widthM = Math.abs(east - west) * metersPerDegLon;
  const diagonalM = Math.sqrt(heightM ** 2 + widthM ** 2);

  const radius = diagonalM / 2;
  if (!Number.isFinite(radius) || radius <= 0) return DEFAULT_RADIUS_M;
  return Math.min(MAX_RADIUS_M, Math.max(AREA_SEARCH_MIN_RADIUS_M, Math.round(radius)));
}

function mapResults(data: NominatimRawResult[]): GeocodeResult[] {
  const results = data.map((d) => ({
    lat: parseFloat(d.lat),
    lng: parseFloat(d.lon),
    displayName: d.display_name,
    suggestedRadiusMeters: suggestedRadiusFromBoundingBox(d.boundingbox),
  }));

  // Nominatim's own relevance ranking put a specific POI/street match (a
  // tiny bounding box) ahead of the actual district/neighbourhood entry for
  // the same search text in real testing (e.g. "Upton Park" matched a named
  // landmark on a specific street before the district itself). All of these
  // are already text-relevant hits for the query — re-ranking the relevant
  // set by size surfaces the "whole area" interpretation first, which is
  // what this product's lead-gen use case wants by default.
  return results.sort((a, b) => b.suggestedRadiusMeters - a.suggestedRadiusMeters);
}

async function geocodeViaLocationIq(query: string, apiKey: string): Promise<GeocodeResult[]> {
  const url =
    `https://us1.locationiq.com/v1/search?key=${apiKey}&q=${encodeURIComponent(query)}` +
    `&format=json&limit=5&viewbox=${UK_VIEWBOX}&bounded=0`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data: NominatimRawResult[] = await res.json();
  return mapResults(data);
}

// Dev/low-volume fallback when LOCATIONIQ_API_KEY isn't set — same pattern as
// the MapTiler/OSM tile fallback in MapPicker.tsx. Nominatim's usage policy
// caps this at ~1 req/sec and requires a real User-Agent; fine for a site
// owner manually testing the wizard, NOT for production customer traffic at
// any real volume. Set LOCATIONIQ_API_KEY before this goes to real customers.
async function geocodeViaNominatim(query: string): Promise<GeocodeResult[]> {
  const url =
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}` +
    `&limit=5&viewbox=${UK_VIEWBOX}&bounded=0`;
  const res = await fetch(url, {
    headers: { "User-Agent": "GeoLead-Scraper/0.1 (dev fallback; set LOCATIONIQ_API_KEY for production)" },
  });
  if (!res.ok) return [];
  const data: NominatimRawResult[] = await res.json();
  return mapResults(data);
}

export async function GET(req: NextRequest) {
  try {
    await requireUser(req);

    const query = new URL(req.url).searchParams.get("q")?.trim();
    if (!query) {
      return NextResponse.json({ error: "Missing query parameter 'q'" }, { status: 400 });
    }

    const apiKey = process.env.LOCATIONIQ_API_KEY;
    const results = apiKey ? await geocodeViaLocationIq(query, apiKey) : await geocodeViaNominatim(query);

    return NextResponse.json({ results, source: apiKey ? "locationiq" : "nominatim-fallback" });
  } catch (err) {
    return authErrorResponse(err);
  }
}
