// Recomputes ScrapeResult.subcontinentalGrocery for every lead using the
// current classifySubcontinentalBusiness logic (lib/scrape/leadEnrichment.ts).
// Separate from scripts/backfill-lead-fields.ts because this has different
// idempotency semantics: address/postcode parsing is stable once computed
// (gated on addressParsedAt so it's never re-run), but the subcontinental
// classification rule itself can change over time (it already has once --
// originally grocery-only, broadened to any business per user feedback), and
// each run should reflect whatever the current rule is, not the rule that
// was in effect the first time a given lead was processed. Always
// recomputes every doc -- cheap (string ops only, no address re-parsing).
//
// Usage: npx tsx scripts/reclassify-subcontinental.ts
import { config } from "dotenv";
config({ path: ".env.local" });

import mongoose, { type AnyBulkWriteOperation } from "mongoose";
import { connectDB } from "../lib/db";
import ScrapeResult, { type IScrapeResult } from "../models/ScrapeResult";
import { classifySubcontinentalBusiness } from "../lib/scrape/leadEnrichment";

const BATCH_SIZE = 500;

async function main() {
  await connectDB();

  const cursor = ScrapeResult.find({}).select("_id category businessName subcontinentalGrocery").cursor();

  let scanned = 0;
  let changed = 0;
  let subcontinentalCount = 0;
  let ops: AnyBulkWriteOperation<IScrapeResult>[] = [];

  async function flush() {
    if (ops.length === 0) return;
    await ScrapeResult.bulkWrite(ops, { ordered: false });
    ops = [];
  }

  for await (const doc of cursor) {
    scanned++;
    const subcontinentalGrocery = classifySubcontinentalBusiness(doc.category, doc.businessName);
    if (subcontinentalGrocery) subcontinentalCount++;
    if (subcontinentalGrocery !== Boolean(doc.subcontinentalGrocery)) {
      changed++;
      ops.push({
        updateOne: {
          filter: { _id: doc._id },
          update: { $set: { subcontinentalGrocery } },
        },
      });
    }

    if (ops.length >= BATCH_SIZE) {
      await flush();
      console.log(`...${scanned} scanned, ${changed} changed so far`);
    }
  }
  await flush();

  console.log("\n=== Reclassification summary ===");
  console.log(`Scanned: ${scanned}`);
  console.log(`Changed: ${changed}`);
  console.log(`Now marked subcontinentalGrocery=true: ${subcontinentalCount}`);

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
