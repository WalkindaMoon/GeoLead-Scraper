import Counter from "@/models/Counter";

const SERIAL_COUNTER_NAME = "scrapeResultSerial";

// Atomically returns the next global serial number for a new ScrapeResult.
// Uses Counter's atomic $inc (findOneAndUpdate) rather than counting
// existing docs + 1, since up to 3 worker containers can be inserting leads
// concurrently -- a count-based approach would race and hand out duplicate
// numbers. NOTE: this exact logic is hand-duplicated at
// workers/scraper/src/enrichment/nextSerialNumber.ts (the worker can't
// import from the web app's lib/, same tradeoff as everywhere else in this
// codebase) -- keep both copies in sync.
export async function nextSerialNumber(): Promise<number> {
  const counter = await Counter.findOneAndUpdate(
    { name: SERIAL_COUNTER_NAME },
    { $inc: { value: 1 } },
    { upsert: true, new: true }
  );
  return counter.value;
}
