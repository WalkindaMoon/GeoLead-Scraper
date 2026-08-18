// Backfills road/city/postcode/subcontinentalGrocery onto existing
// ScrapeResult docs scraped before these fields existed. Idempotent: only
// touches docs where addressParsedAt isn't set yet, so it's safe to re-run
// (e.g. after a partial run, or to pick up any docs that slipped through).
//
// Usage:
//   npx tsx scripts/backfill-lead-fields.ts            # runs for real
//   DRY_RUN=1 npx tsx scripts/backfill-lead-fields.ts   # logs computed values, writes nothing
import { config } from "dotenv";
config({ path: ".env.local" });

import mongoose, { Types, type AnyBulkWriteOperation } from "mongoose";
import { connectDB } from "../lib/db";
import ScrapeResult, { type IScrapeResult } from "../models/ScrapeResult";
import { parseUkAddress, classifySubcontinentalBusiness } from "../lib/scrape/leadEnrichment";

const BATCH_SIZE = 500;
const DRY_RUN = process.env.DRY_RUN === "1";

async function main() {
  await connectDB();

  const cursor = ScrapeResult.find({ addressParsedAt: { $exists: false } })
    .select("_id address category businessName")
    .cursor();

  let scanned = 0;
  let updated = 0;
  let subcontinentalCount = 0;
  let unparsedAddressCount = 0;
  const unparsedSamples: { businessName?: string; address?: string }[] = [];

  let ops: AnyBulkWriteOperation<IScrapeResult>[] = [];

  async function flush() {
    if (ops.length === 0) return;
    if (!DRY_RUN) {
      await ScrapeResult.bulkWrite(ops, { ordered: false });
    }
    updated += ops.length;
    ops = [];
  }

  for await (const doc of cursor) {
    scanned++;
    const parsed = parseUkAddress(doc.address);
    const subcontinentalGrocery = classifySubcontinentalBusiness(doc.category, doc.businessName);
    if (subcontinentalGrocery) subcontinentalCount++;

    if (doc.address && !parsed.postcode) {
      unparsedAddressCount++;
      if (unparsedSamples.length < 30) {
        unparsedSamples.push({ businessName: doc.businessName, address: doc.address });
      }
    }

    ops.push({
      updateOne: {
        filter: { _id: doc._id as Types.ObjectId },
        update: {
          $set: {
            ...parsed,
            subcontinentalGrocery,
            addressParsedAt: new Date(),
          },
        },
      },
    });

    if (ops.length >= BATCH_SIZE) {
      await flush();
      console.log(`...${scanned} scanned, ${updated} updated so far`);
    }
  }
  await flush();

  console.log("\n=== Backfill summary ===");
  console.log(`Mode: ${DRY_RUN ? "DRY RUN (no writes)" : "LIVE"}`);
  console.log(`Scanned: ${scanned}`);
  console.log(`Updated: ${updated}`);
  console.log(`Marked subcontinentalGrocery=true: ${subcontinentalCount}`);
  console.log(`Had an address but no parseable UK postcode: ${unparsedAddressCount}`);
  if (unparsedSamples.length > 0) {
    console.log("Sample unparsed addresses (data-quality check, not an error):");
    for (const s of unparsedSamples) {
      console.log(`  - ${s.businessName ?? "(no name)"}: ${s.address}`);
    }
  }

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
