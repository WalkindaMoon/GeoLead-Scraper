// The poll loop in index.ts is already sequential (it awaits each job to
// completion before scheduling the next poll), which is what actually
// enforces one-job-at-a-time. This lock is a defensive second layer so that
// stays true even through a future refactor that makes the loop concurrent.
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
