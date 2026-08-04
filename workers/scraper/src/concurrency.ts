// The poll loop in index.ts is already sequential (it awaits each job to
// completion before scheduling the next poll), which is what actually
// enforces one-job-at-a-time *per process*. This lock is a defensive second
// layer so that stays true even through a future refactor that makes the
// loop concurrent within a single process.
//
// System-wide concurrency (currently capped at 2) is achieved by running
// two independent instances of this same single-job worker as separate
// containers (see docker-compose.prod.yml's worker1/worker2 services), not
// by this file — each instance still only ever runs one job at a time, and
// the atomic findOneAndUpdate claim in index.ts's pollOnce() is what
// prevents both instances from ever claiming the same job.
let busy = false;

export function isBusy(): boolean {
  return busy;
}

export async function withLock<T>(fn: () => Promise<T>): Promise<T> {
  if (busy) {
    throw new Error("Worker is already processing a job — refusing to start a second one");
  }
  busy = true;
  try {
    return await fn();
  } finally {
    busy = false;
  }
}
