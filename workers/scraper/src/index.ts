// Atomic job-claim poll loop.
// Phase 2 fills this in: connect to Mongo, poll `ScrapeJob` for status:'pending',
// atomically claim one via findOneAndUpdate, hand off to jobRunner, repeat.
// Enforces concurrency=1 in code (see concurrency.ts) regardless of container replicas.

async function main() {
  console.log("geolead-scraper worker starting (stub — Phase 2 implements the poll loop)");
}

main();
