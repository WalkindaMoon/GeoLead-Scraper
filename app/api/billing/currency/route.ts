import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/activity";
import { detectCountryCode, currencyForCountry } from "@/lib/geo/detectCountry";

// Public (no auth) -- used to pre-select a currency on both the logged-out
// marketing pricing page and the logged-in billing page.
export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const countryCode = await detectCountryCode(ip);
  return NextResponse.json({ countryCode, currency: currencyForCountry(countryCode) });
}
