import { chromium } from "playwright";
import { IScrapeJob } from "./models/ScrapeJob";
import ScrapeResult, { IScrapeResultEnrichment } from "./models/ScrapeResult";
import { searchMaps } from "./maps/searchMaps";
import { scrapeListing } from "./maps/scrapeListing";
import { enrichListing } from "./enrichment/enrichListing";

export async function runJob(job: IScrapeJob): Promise<void> {
  // status was already flipped to 'processing' by the atomic claim in
  // index.ts's poll loop — just record when actual work started.
  job.startedAt = new Date();
  await job.save();

  if (job.tier === "paid") {
    // Places API integration lands in Phase 5 — nothing should reach here yet
    // since /api/jobs rejects paid-tier job creation until then.
    job.status = "failed";
    job.error = { message: "Paid tier is not implemented yet", at: new Date() };
    job.finishedAt = new Date();
    await job.save();
    return;
  }

  const center = job.search.center;
  if (!center) {
    job.status = "failed";
    job.error = { message: "Job is missing a search center", at: new Date() };
    job.finishedAt = new Date();
    await job.save();
    return;
  }

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();

    const query = [job.search.subCategory, job.search.category].filter(Boolean).join(" ") || job.search.category;

    const listings = await searchMaps(page, {
      query,
      lat: center.lat,
      lng: center.lng,
      maxResults: job.limits.maxResults,
    });

    job.progress.matched = listings.length;
    await job.save();

    let scanned = 0;
    let created = 0;

    for (const listing of listings) {
      try {
        const scraped = await scrapeListing(page, listing.href);

        let enrichment: IScrapeResultEnrichment = { attempted: false };
        if (job.enrichmentRequested && scraped.website) {
          // enrichListing never throws (see its own doc comment) — a broken
          // enrichment attempt must never take down the parent scrape job.
          enrichment = await enrichListing({
            businessName: scraped.businessName,
            website: scraped.website,
          });
          if (enrichment.attempted) {
            job.progress.enriched += 1;
          }
        }

        await ScrapeResult.create({
          job: job._id,
          owner: job.owner,
          source: "maps_scrape",
          ...scraped,
          enrichment,
        });
        created++;
      } catch (err) {
        // A single broken listing shouldn't fail the whole job — log and move on.
        console.error(`Failed to scrape listing ${listing.href}:`, err);
      }

      scanned++;
      job.progress.scanned = scanned;
      job.progress.percent = listings.length > 0 ? Math.round((scanned / listings.length) * 100) : 100;
      job.resultCount = created;
      await job.save();
    }

    job.status = "done";
    job.finishedAt = new Date();
    await job.save();
  } catch (err) {
    job.status = "failed";
    job.error = {
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
      at: new Date(),
    };
    job.finishedAt = new Date();
    await job.save();
  } finally {
    await browser.close();
  }
}
