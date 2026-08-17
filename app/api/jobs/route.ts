import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ScrapeJob from "@/models/ScrapeJob";
import { requireUser, authErrorResponse } from "@/lib/auth/guard";
import { isValidField } from "@/lib/scrape/fields";
import { isValidCategory } from "@/lib/scrape/categories";
import { getTariff } from "@/lib/pricing";
import type { PricingScrapeType } from "@/models/PricingTariff";
import { logActivity, getClientIp } from "@/lib/activity";
import { sanitizeJobForResponse } from "@/lib/jobs";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    await connectDB();
    const jobs = await ScrapeJob.find({ owner: user.id }).sort({ createdAt: -1 }).limit(100);
    const isAdmin = user.role === "admin";
    return NextResponse.json({ jobs: jobs.map((j) => sanitizeJobForResponse(j, isAdmin)) });
  } catch (err) {
    return authErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(req);

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const tier = body.tier === "paid" ? "paid" : "free";
    if (tier === "paid" && !user.features.allowPaidTier) {
      return NextResponse.json(
        { error: "Paid-tier scraping is not enabled for this account" },
        { status: 403 }
      );
    }
    if (tier === "free" && !user.features.allowFreeTier) {
      return NextResponse.json(
        { error: "Free-tier scraping is not enabled for this account" },
        { status: 403 }
      );
    }

    const search = body.search;
    if (!search || search.mode !== "area") {
      return NextResponse.json(
        {
          error:
            "Only mode:'area' search is supported for now — typed-location search arrives with the geocoding integration in Phase 3",
        },
        { status: 400 }
      );
    }

    const category = typeof search.category === "string" ? search.category : "";
    if (!(await isValidCategory(category))) {
      return NextResponse.json({ error: "Unknown category" }, { status: 400 });
    }

    const center = search.center;
    const radiusMeters = Number(search.radiusMeters);
    if (
      !center ||
      typeof center.lat !== "number" ||
      typeof center.lng !== "number" ||
      !Number.isFinite(radiusMeters) ||
      radiusMeters <= 0
    ) {
      return NextResponse.json({ error: "A valid center and radiusMeters are required" }, { status: 400 });
    }

    const requestedFields: string[] = Array.isArray(body.requestedFields)
      ? body.requestedFields.filter((f: unknown): f is string => typeof f === "string" && isValidField(f))
      : [];
    if (requestedFields.length === 0) {
      return NextResponse.json({ error: "At least one valid field must be requested" }, { status: 400 });
    }
    if (
      user.features.allowedFields.length > 0 &&
      requestedFields.some((f) => !user.features.allowedFields.includes(f))
    ) {
      return NextResponse.json(
        { error: "One or more requested fields are not enabled for this account" },
        { status: 403 }
      );
    }

    const enrichmentRequested = Boolean(body.enrichmentRequested) && user.features.allowOwnerEnrichment;

    const requestedMax = Number(body.maxResults) || user.features.maxResultsPerJob;
    const maxResults = Math.min(Math.max(1, requestedMax), user.features.maxResultsPerJob);

    await connectDB();

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const jobsToday = await ScrapeJob.countDocuments({
      owner: user.id,
      createdAt: { $gte: startOfDay },
    });
    if (jobsToday >= user.features.rateLimitJobsPerDay) {
      return NextResponse.json({ error: "Daily job limit reached for this account" }, { status: 429 });
    }

    const concurrentJobs = await ScrapeJob.countDocuments({
      owner: user.id,
      status: { $in: ["pending", "processing"] },
    });
    if (concurrentJobs >= user.features.maxConcurrentJobs) {
      return NextResponse.json({ error: "Too many jobs already running for this account" }, { status: 429 });
    }

    // Pre-flight credit check. Free-tier tariffs default to 0 credits/result
    // (genuinely free) unless an admin has set a nonzero rate via
    // /admin/pricing to cap usage; paid tier always requires a configured,
    // nonzero-capable tariff — see docs/architecture.md's pipeline section.
    const scrapeType: PricingScrapeType =
      tier === "paid" ? "places_text_search" : enrichmentRequested ? "maps_with_enrichment" : "maps_basic";
    const tariff = await getTariff(tier, scrapeType);

    if (tier === "paid" && !tariff) {
      return NextResponse.json(
        { error: "Paid-tier pricing hasn't been configured yet — contact your admin" },
        { status: 503 }
      );
    }

    const creditsPerUnit = tariff?.creditsPerUnit ?? 0;
    const creditsEstimated = creditsPerUnit * maxResults;

    if (creditsEstimated > 0) {
      const balance = tier === "paid" ? user.creditBalance.paid : user.creditBalance.free;
      if (balance < creditsEstimated) {
        return NextResponse.json(
          { error: `Insufficient ${tier} credit balance for this job (needs ~${creditsEstimated})` },
          { status: 402 }
        );
      }
    }

    const job = await ScrapeJob.create({
      owner: user.id,
      tier,
      status: "pending",
      search: {
        mode: "area",
        category,
        subCategory: typeof search.subCategory === "string" ? search.subCategory : undefined,
        center,
        radiusMeters,
        locationLabel:
          typeof search.locationLabel === "string" ? search.locationLabel.slice(0, 300) : undefined,
      },
      requestedFields,
      enrichmentRequested,
      limits: { maxResults },
      cost: {
        creditsEstimated,
        tariffSnapshot: { scrapeType, unit: tariff?.unit ?? "per_result", creditsPerUnit },
      },
    });

    await logActivity({
      actor: user.id,
      action: "job.create",
      target: `ScrapeJob:${job.id}`,
      meta: { tier, category, subCategory: job.search.subCategory, maxResults, enrichmentRequested },
      ip: getClientIp(req),
    });

    return NextResponse.json({ job }, { status: 201 });
  } catch (err) {
    return authErrorResponse(err);
  }
}
