import { chromium } from "playwright";
import mongoose, { Types } from "mongoose";
import ScrapeJob, { IScrapeJob } from "./models/ScrapeJob";
import ScrapeResult, { IScrapeResultEnrichment } from "./models/ScrapeResult";
import { searchMaps } from "./maps/searchMaps";
import { scrapeListing } from "./maps/scrapeListing";
import { enrichListing } from "./enrichment/enrichListing";
import { searchPlacesText } from "./places/textSearch";
import { getPlaceDetails } from "./places/placeDetails";
import { deductCredits } from "./credits";

export async function runJob(job: IScrapeJob): Promise<void> {
  try {
    // status was already flipped to 'processing' by the atomic claim in
    // index.ts's poll loop — just record when actual work started. This save
    // (and everything else) now lives INSIDE the try: if it throws, the job
    // must still end up marked 'failed', not stuck in 'processing' forever.
    job.startedAt = new Date();
    await job.save();

    let created: number;
    if (job.tier === "paid") {
      created = await runPaidTierJob(job);
    } else {
      created = await runFreeTierJob(job);
    }

    await chargeForResults(job, created);

    job.status = "done";
    job.finishedAt = new Date();
    await job.save();
    await logJobCompletion(job);
  } catch (err) {
    job.status = "failed";
    job.error = {
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
      at: new Date(),
    };
    job.finishedAt = new Date();

    try {
      await job.save();
    } catch (saveErr) {
      // The hydrated document's own save() is what's failing now — fall back
      // to a raw, minimal update so this job can never stay stuck in
      // 'processing' even if something about the full document is the
      // problem (this is the actual fix for the "jobs stuck forever" bug).
      console.error(`job.save() failed while marking job ${job.id} failed; forcing raw update:`, saveErr);
      try {
        await ScrapeJob.updateOne(
          { _id: job._id },
          { $set: { status: "failed", finishedAt: job.finishedAt, error: job.error } }
        );
      } catch (rawErr) {
        console.error(`Raw update also failed for job ${job.id} — job will remain stuck:`, rawErr);
      }
    }

    await logJobCompletion(job);
  }
}

async function runFreeTierJob(job: IScrapeJob): Promise<number> {
  const center = job.search.center;
  if (!center) throw new Error("Job is missing a search center");

  // Only the free tier ever launches a browser — the paid tier is pure HTTP
  // (Places API), which matters on this box's tight RAM budget.
  //
  // --disable-dev-shm-usage: defense-in-depth alongside the compose-level
  // shm_size bump. Docker's default /dev/shm is only 64MB, which Chromium's
  // renderer reliably exhausts on JS-heavy SPAs like Google Maps, crashing
  // pages mid-scrape ("Page crashed") — this makes Chromium fall back to
  // disk-backed /tmp instead of shm if shm is ever undersized again.
  const browser = await chromium.launch({
    headless: true,
    args: ["--disable-dev-shm-usage"],
  });
  try {
    const page = await browser.newPage();

    // Block heavy, unneeded asset types by resource type (Maps' asset URLs
    // rarely have clean extensions, so matching on Playwright's resourceType
    // is more reliable than a URL regex) — cuts Chromium's per-page memory
    // footprint and page-load time; we only ever read text/attributes.
    await page.route("**/*", (route) => {
      const type = route.request().resourceType();
      if (type === "image" || type === "font" || type === "media") {
        return route.abort();
      }
      return route.continue();
    });

    const query =
      [job.search.subCategory, job.search.category].filter(Boolean).join(" ") || job.search.category;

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

    return created;
  } finally {
    await browser.close();
  }
}

async function runPaidTierJob(job: IScrapeJob): Promise<number> {
  const center = job.search.center;
  if (!center) throw new Error("Job is missing a search center");

  const query = [job.search.subCategory, job.search.category].filter(Boolean).join(" ") || job.search.category;

  const searchResults = await searchPlacesText({
    query,
    lat: center.lat,
    lng: center.lng,
    radiusMeters: job.search.radiusMeters ?? 5000,
    maxResults: job.limits.maxResults,
  });

  job.progress.matched = searchResults.length;
  await job.save();

  let scanned = 0;
  let created = 0;

  for (const result of searchResults) {
    try {
      const details = await getPlaceDetails(result.placeId, job.requestedFields);

      let enrichment: IScrapeResultEnrichment = { attempted: false };
      if (job.enrichmentRequested && details.website) {
        enrichment = await enrichListing({ businessName: details.businessName, website: details.website });
        if (enrichment.attempted) {
          job.progress.enriched += 1;
        }
      }

      await ScrapeResult.create({
        job: job._id,
        owner: job.owner,
        source: "places_api",
        businessName: details.businessName,
        category: details.category,
        address: details.address,
        phone: details.phone,
        website: details.website,
        rating: details.rating,
        reviewCount: details.reviewCount,
        priceLevel: details.priceLevel,
        location: details.location,
        googleMapsUrl: details.googleMapsUrl,
        placeId: details.placeId,
        enrichment,
      });
      created++;
    } catch (err) {
      console.error(`Failed to fetch place details for ${result.placeId}:`, err);
    }

    scanned++;
    job.progress.scanned = scanned;
    job.progress.percent = searchResults.length > 0 ? Math.round((scanned / searchResults.length) * 100) : 100;
    job.resultCount = created;
    await job.save();
  }

  return created;
}

/**
 * Charges for what was actually delivered, not the pre-flight estimate
 * computed at job-creation time. Shared by both tiers: free-tier tariffs
 * default to 0 credits/result (deductCredits no-ops on amount<=0), but if an
 * admin sets a nonzero free-tier rate via /admin/pricing to cap usage, this
 * is what actually enforces it — without this call that cap was silently
 * unenforced (the earlier bug this fixes).
 */
async function chargeForResults(job: IScrapeJob, created: number): Promise<void> {
  const tariffSnapshot = job.cost?.tariffSnapshot as { creditsPerUnit?: number } | undefined;
  const creditsPerUnit = tariffSnapshot?.creditsPerUnit ?? 0;
  const creditsCharged = creditsPerUnit * created;
  job.cost.creditsCharged = creditsCharged;

  if (creditsCharged <= 0) return;

  const deduction = await deductCredits({
    userId: job.owner,
    tier: job.tier,
    amount: creditsCharged,
    relatedJob: job._id as Types.ObjectId,
    reason: `${job.tier === "paid" ? "Paid" : "Free"}-tier scrape job (${created} results)`,
  });

  if (!deduction.ok) {
    // Results are already saved and legitimately produced — don't discard
    // them. Rare edge case (balance passed the pre-flight check at creation
    // but ran out before this job's own completion, e.g. another job for the
    // same customer finished first). Surface it clearly so an admin can
    // reconcile the balance manually.
    console.error(`Credit deduction failed for job ${job.id}: ${deduction.reason}`);
    job.error = {
      message: `Job completed but credit deduction failed: ${deduction.reason}`,
      at: new Date(),
    };
  }
}

/**
 * Raw collection insert rather than a duplicated Mongoose ActivityLog model —
 * matches the pattern already used for credittransactions in credits.ts,
 * since this is a simple insert-only write, not worth a full schema copy.
 */
async function logJobCompletion(job: IScrapeJob): Promise<void> {
  try {
    await mongoose.connection.collection("activitylogs").insertOne({
      actor: job.owner,
      action: job.status === "done" ? "job.complete" : "job.failed",
      target: `ScrapeJob:${job.id}`,
      meta: { tier: job.tier, resultCount: job.resultCount, error: job.error?.message },
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  } catch (err) {
    console.error("Failed to write activity log:", err);
  }
}
