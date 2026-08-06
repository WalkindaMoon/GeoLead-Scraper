// "pending" reads as "Waiting" to customers -- a queued 2nd/3rd job (see
// User.features.maxConcurrentJobs) isn't rejected, it's just waiting for a
// worker slot, and "Waiting" communicates that more clearly than the
// internal status name. The stored value and every badge-${status} CSS
// class stay "pending" — this is a display-only relabel.
const JOB_STATUS_LABELS: Record<string, string> = {
  pending: "Waiting",
};

export function jobStatusLabel(status: string): string {
  return JOB_STATUS_LABELS[status] ?? status;
}
