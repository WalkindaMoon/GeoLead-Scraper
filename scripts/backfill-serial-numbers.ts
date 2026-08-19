// Assigns a permanent, sequential serialNumber (1, 2, 3, ...) to existing
// ScrapeResult docs that don't have one yet, in the order they were
// actually scraped (createdAt ascending) -- so "serial 1" is the very first
// lead ever scraped, matching how an admin would intuitively expect to
// pick up "everything after N" later. Idempotent: only touches docs missing
// serialNumber, and starts numbering from (current max + 1) rather than
// always 1, so it's safe to re-run (e.g. if new leads were scraped in
// between runs).
//
// IMPORTANT: run this with no scrape jobs actively in progress (check
// `db.scrapejobs.countDocuments({status:{$in:["pending","processing"]}})`
// is 0 first). New leads scraped concurrently would call
// lib/scrape/nextSerialNumber.ts's atomic counter directly and could
// collide with numbers this script is about to hand out to older,
// not-yet-numbered docs -- this script does not itself coordinate with
// that counter mid-run.
//
// Usage: npx tsx scripts/backfill-serial-numbers.ts
import { config } from "dotenv";
config({ path: ".env.local" });

import mongoose, { type AnyBulkWriteOperation } from "mongoose";
import { connectDB } from "../lib/db";
import ScrapeResult, { type IScrapeResult } from "../models/ScrapeResult";
import Counter from "../models/Counter";

const BATCH_SIZE = 500;
const SERIAL_COUNTER_NAME = "scrapeResultSerial";

async function main() {
  await connectDB();

  const [highest] = await ScrapeResult.find({ serialNumber: { $exists: true } })
    .sort({ serialNumber: -1 })
    .limit(1)
    .select("serialNumber");
  let next = (highest?.serialNumber ?? 0) + 1;
  const startingAt = next;

  const cursor = ScrapeResult.find({ serialNumber: { $exists: false } })
    .sort({ createdAt: 1 })
    .select("_id")
    .cursor();

  let assigned = 0;
  let ops: AnyBulkWriteOperation<IScrapeResult>[] = [];

  async function flush() {
    if (ops.length === 0) return;
    await ScrapeResult.bulkWrite(ops, { ordered: false });
    ops = [];
  }

  for await (const doc of cursor) {
    ops.push({
      updateOne: {
        filter: { _id: doc._id },
        update: { $set: { serialNumber: next } },
      },
    });
    next++;
    assigned++;

    if (ops.length >= BATCH_SIZE) {
      await flush();
      console.log(`...${assigned} assigned so far (next: ${next})`);
    }
  }
  await flush();

  // Move the atomic counter up to the last number handed out, so the next
  // live scrape (via nextSerialNumber()) continues from here rather than
  // colliding with what this backfill just assigned. $max, not $set --
  // never lower it if it's already ahead for some reason.
  const finalValue = next - 1;
  if (finalValue > 0) {
    await Counter.findOneAndUpdate(
      { name: SERIAL_COUNTER_NAME },
      { $max: { value: finalValue } },
      { upsert: true }
    );
  }

  console.log("\n=== Serial number backfill summary ===");
  console.log(`Assigned: ${assigned} (serial ${startingAt} through ${finalValue})`);
  console.log(`Counter "${SERIAL_COUNTER_NAME}" now at: ${finalValue}`);

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
