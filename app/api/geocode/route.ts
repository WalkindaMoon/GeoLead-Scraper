import { NextRequest, NextResponse } from "next/server";
import { requireUser, authErrorResponse } from "@/lib/auth/guard";

type GeocodeResult = { lat: number; lng: number; displayName: string };

async function geocodeViaLocationIq(query: string, apiKey: string): Promise<GeocodeResult[]> {
  const url = `https://us1.locationiq.com/v1/search?key=${apiKey}&q=${encodeURIComponent(query)}&format=json&limit=5`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data: { lat: string; lon: string; display_name: string }[] = await res.json();
  return data.map((d) => ({ lat: parseFloat(d.lat), lng: parseFloat(d.lon), displayName: d.display_name }));
}

// Dev/low-volume fallback when LOCATIONIQ_API_KEY isn't set — same pattern as
// the MapTiler/OSM tile fallback in MapPicker.tsx. Nominatim's usage policy
// caps this at ~1 req/sec and requires a real User-Agent; fine for a site
// owner manually testing the wizard, NOT for production customer traffic at
// any real volume. Set LOCATIONIQ_API_KEY before this goes to real customers.
async function geocodeViaNominatim(query: string): Promise<GeocodeResult[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`;
  const res = await fetch(url, {
    headers: { "User-Agent": "GeoLead-Scraper/0.1 (dev fallback; set LOCATIONIQ_API_KEY for production)" },
  });
  if (!res.ok) return [];
  const data: { lat: string; lon: string; display_name: string }[] = await res.json();
  return data.map((d) => ({ lat: parseFloat(d.lat), lng: parseFloat(d.lon), displayName: d.display_name }));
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
