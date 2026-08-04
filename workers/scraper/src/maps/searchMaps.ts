// Scrapes Google Maps' own search UI directly (the free tier). This is
// against Google's Terms of Service and WILL break when Google changes its
// markup — accepted risk, documented in CLAUDE.md and docs/architecture.md.
// When it breaks, that's a bug-fixer job: reproduce against a failed
// ScrapeJob's error field, then adjust the selectors below.
import type { Page } from "playwright";
import { acceptGoogleConsentIfPresent } from "./googleConsent";

export type MapsSearchResult = {
  href: string;
  name: string;
};

export async function searchMaps(
  page: Page,
  params: { query: string; lat: number; lng: number; zoom?: number; maxResults: number }
): Promise<MapsSearchResult[]> {
  const { query, lat, lng, zoom = 14, maxResults } = params;
  const url = `https://www.google.com/maps/search/${encodeURIComponent(query)}/@${lat},${lng},${zoom}z`;

  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  await acceptGoogleConsentIfPresent(page);

  const feedSelector = 'div[role="feed"]';
  await page.waitForSelector(feedSelector, { timeout: 15000 }).catch(() => null);

  const results: MapsSearchResult[] = [];
  const seen = new Set<string>();
  let stagnantRounds = 0;

  // Google Maps lazily loads more results as the feed panel scrolls, so we
  // scroll it repeatedly and stop once a few rounds in a row add nothing new.
  while (results.length < maxResults && stagnantRounds < 4) {
    const links = await page.$$eval(`${feedSelector} a[href*="/maps/place/"]`, (els) =>
      els.map((el) => ({
        href: (el as HTMLAnchorElement).href,
        name: el.getAttribute("aria-label") || "",
      }))
    );

    let added = 0;
    for (const link of links) {
      if (seen.has(link.href)) continue;
      seen.add(link.href);
      results.push(link);
      added++;
      if (results.length >= maxResults) break;
    }

    stagnantRounds = added === 0 ? stagnantRounds + 1 : 0;
    if (results.length >= maxResults) break;

    await page.evaluate((sel) => {
      const feed = document.querySelector(sel);
      if (feed) feed.scrollTop = feed.scrollHeight;
    }, feedSelector);
    await page.waitForTimeout(1200);
  }

  return results.slice(0, maxResults);
}
