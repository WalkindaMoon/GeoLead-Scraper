import "dotenv/config";
import { connectDB } from "./db";
import ScrapeJob from "./models/ScrapeJob";
import { runJob } from "./jobRunner";
import { withLock } from "./concurrency";

const POLL_INTERVAL_MS = Number(process.env.POLL_INTERVAL_MS) || 5000;
// HOSTNAME is Docker's short container ID — unique per worker container,
// unlike process.pid which is typically 1 in every container and would
// otherwise make two concurrent workers indistinguishable in job records/logs.
const WORKER_ID = `worker-${process.env.HOSTNAME || process.pid}-${Date.now()}`;

let shuttingDown = false;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pollOnce(): Promise<void> {
  const job = await ScrapeJob.findOneAndUpdate(
    { status: "pending" },
    { status: "processing", claimedAt: new Date(), workerId: WORKER_ID },
    { sort: { createdAt: 1 }, returnDocument: "after" }
  );

  if (!job) return;

  await withLock(() => runJob(job));
}

async function main(): Promise<void> {
  await connectDB();
  console.log(`geolead-scraper worker started (${WORKER_ID}), polling every ${POLL_INTERVAL_MS}ms`);

  process.on("SIGTERM", () => {
    shuttingDown = true;
  });
  process.on("SIGINT", () => {
    shuttingDown = true;
  });

  // A sequential while-loop (not setInterval) — awaiting each poll fully
  // before scheduling the next is what actually guarantees one job at a time,
  // since a real scrape job easily runs longer than POLL_INTERVAL_MS and
  // setInterval would happily overlap calls.
  while (!shuttingDown) {
    try {
      await pollOnce();
    } catch (err) {
      console.error("Poll error:", err);
    }
    await sleep(POLL_INTERVAL_MS);
  }

  console.log("Worker shutting down.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
