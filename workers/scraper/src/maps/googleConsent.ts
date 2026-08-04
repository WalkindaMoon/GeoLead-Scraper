import type { Page } from "playwright";

/**
 * Google's EU/UK cookie-consent interstitial (consent.google.com) intercepts
 * the first navigation to Maps in a fresh browser context — confirmed live
 * against the VPS's UK IP, which hit it on every single run before this fix
 * (searchMaps was landing on "Before you continue to Google Maps" instead of
 * any actual search results, silently returning zero listings). Accepting it
 * once persists via cookies for the rest of this page/context, so callers
 * only need this right after the first goto().
 */
export async function acceptGoogleConsentIfPresent(page: Page): Promise<void> {
  if (!page.url().includes("consent.google.com")) return;

  const acceptButton = page.getByRole("button", { name: "Accept all" }).first();
  await acceptButton.click({ timeout: 10000 }).catch(() => {});
  await page
    .waitForURL((u) => !u.toString().includes("consent.google.com"), { timeout: 15000 })
    .catch(() => {});
}
