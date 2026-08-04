// Same fragility caveat as searchMaps.ts — selectors here are best-effort and
// will need upkeep as Google changes its markup.
import type { Page } from "playwright";
import { acceptGoogleConsentIfPresent } from "./googleConsent";

export type ScrapedListing = {
  businessName?: string;
  category?: string;
  address?: string;
  phone?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
  googleMapsUrl: string;
  placeId?: string;
  location?: { lat: number; lng: number };
};

async function attrOrUndefined(page: Page, selector: string, attr: string): Promise<string | undefined> {
  const value = await page
    .locator(selector)
    .first()
    .getAttribute(attr)
    .catch(() => null);
  return value?.trim() || undefined;
}

export async function scrapeListing(page: Page, url: string): Promise<ScrapedListing> {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  // Defensive — searchMaps already accepts this once per page/context, but
  // cheap to guard here too in case cookies didn't persist for some reason.
  await acceptGoogleConsentIfPresent(page);
  await page.waitForSelector("h1", { timeout: 15000 }).catch(() => null);

  const businessName = (await page.locator("h1").first().textContent().catch(() => null))?.trim() || undefined;

  const category =
    (await page.locator('button[jsaction*="category"]').first().textContent().catch(() => null))?.trim() ||
    undefined;

  const ratingLabel = await attrOrUndefined(page, 'span[role="img"][aria-label*="star"]', "aria-label");
  const rating = ratingLabel ? parseFloat(ratingLabel.replace(",", ".")) : undefined;

  const reviewLabel = await attrOrUndefined(page, 'button[aria-label*="review"]', "aria-label");
  const reviewCountMatch = reviewLabel?.match(/([\d,]+)/);
  const reviewCount = reviewCountMatch ? parseInt(reviewCountMatch[1].replace(/,/g, ""), 10) : undefined;

  const addressLabel = await attrOrUndefined(page, 'button[data-item-id="address"]', "aria-label");
  const address = addressLabel?.replace(/^Address:\s*/i, "").trim() || undefined;

  const phoneLabel = await attrOrUndefined(page, 'button[data-item-id^="phone:tel:"]', "aria-label");
  const phone = phoneLabel?.replace(/^Phone:\s*/i, "").trim() || undefined;

  const website = await attrOrUndefined(page, 'a[data-item-id="authority"]', "href");

  const currentUrl = page.url();
  const placeIdMatch = currentUrl.match(/!1s([^!]+)!/);
  const placeId = placeIdMatch ? placeIdMatch[1] : undefined;

  const coordMatch = currentUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  const location = coordMatch ? { lat: parseFloat(coordMatch[1]), lng: parseFloat(coordMatch[2]) } : undefined;

  return {
    businessName,
    category,
    address,
    phone,
    website,
    rating,
    reviewCount,
    googleMapsUrl: url,
    placeId,
    location,
  };
}
