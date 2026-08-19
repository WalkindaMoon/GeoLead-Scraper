// Deliberately duplicated from ../../../../lib/scrape/nextSerialNumber.ts —
// see the header comment in ../models/ScrapeResult.ts for why. Keep both
// copies in sync by hand.
import Counter from "../models/Counter";

const SERIAL_COUNTER_NAME = "scrapeResultSerial";

// Atomically returns the next global serial number for a new ScrapeResult.
// Uses Counter's atomic $inc (findOneAndUpdate) rather than counting
// existing docs + 1, since up to 3 worker containers can be inserting leads
// concurrently -- a count-based approach would race and hand out duplicate
// numbers.
export async function nextSerialNumber(): Promise<number> {
  const counter = await Counter.findOneAndUpdate(
    { name: SERIAL_COUNTER_NAME },
    { $inc: { value: 1 } },
    { upsert: true, new: true }
  );
  return counter.value;
}
