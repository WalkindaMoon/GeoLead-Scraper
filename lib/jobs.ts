import type { HydratedDocument } from "mongoose";
import type { IScrapeJob } from "@/models/ScrapeJob";

/**
 * Strips the server stack trace from a job before it's sent to a non-admin
 * caller (even the job's own owner) — `error.message` is still useful to a
 * customer, `error.stack` just leaks server file paths/internals.
 */
export function sanitizeJobForResponse(job: HydratedDocument<IScrapeJob>, isAdmin: boolean) {
  const plain = job.toObject();
  if (!isAdmin && plain.error) {
    delete plain.error.stack;
  }
  return plain;
}
