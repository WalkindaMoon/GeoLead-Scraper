// Deliberately duplicated from ../../../../models/ScrapeJob.ts, not imported —
// the worker is a separate deployable with its own package.json/node_modules
// (its Docker build context is workers/scraper only, so it can't reach the
// root models/ directory at build time). Keep this schema in sync with the
// main app's copy by hand; see docs/architecture.md for the known tradeoff.
import { Schema, model, models, Document, Types, Model } from "mongoose";

export type JobTier = "free" | "paid";
export type JobStatus = "pending" | "processing" | "done" | "failed" | "cancelled";
export type SearchMode = "area" | "text";

export interface IScrapeJobSearch {
  mode: SearchMode;
  query?: string;
  category: string;
  subCategory?: string;
  center?: { lat: number; lng: number };
  radiusMeters?: number;
}

export interface IScrapeJobProgress {
  scanned: number;
  matched: number;
  enriched: number;
  percent: number;
}

export interface IScrapeJobCost {
  creditsEstimated?: number;
  creditsCharged?: number;
  tariffSnapshot?: unknown;
}

export interface IScrapeJobError {
  message: string;
  stack?: string;
  at: Date;
}

export interface IScrapeJob extends Document {
  id: string;
  owner: Types.ObjectId;
  tier: JobTier;
  status: JobStatus;
  search: IScrapeJobSearch;
  requestedFields: string[];
  enrichmentRequested: boolean;
  limits: { maxResults: number };
  progress: IScrapeJobProgress;
  resultCount: number;
  cost: IScrapeJobCost;
  error?: IScrapeJobError;
  workerId?: string;
  claimedAt?: Date;
  startedAt?: Date;
  finishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ScrapeJobSchema = new Schema<IScrapeJob>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tier: { type: String, enum: ["free", "paid"], required: true },
    status: {
      type: String,
      enum: ["pending", "processing", "done", "failed", "cancelled"],
      default: "pending",
      index: true,
    },
    search: {
      mode: { type: String, enum: ["area", "text"], required: true },
      query: String,
      category: { type: String, required: true },
      subCategory: String,
      center: { lat: Number, lng: Number },
      radiusMeters: Number,
    },
    requestedFields: { type: [String], required: true },
    enrichmentRequested: { type: Boolean, default: false },
    limits: { maxResults: { type: Number, required: true } },
    progress: {
      scanned: { type: Number, default: 0 },
      matched: { type: Number, default: 0 },
      enriched: { type: Number, default: 0 },
      percent: { type: Number, default: 0 },
    },
    resultCount: { type: Number, default: 0 },
    cost: {
      creditsEstimated: Number,
      creditsCharged: Number,
      tariffSnapshot: Schema.Types.Mixed,
    },
    error: { message: String, stack: String, at: Date },
    workerId: String,
    claimedAt: Date,
    startedAt: Date,
    finishedAt: Date,
  },
  { timestamps: true, collection: "scrapejobs" }
);

const ScrapeJob = (models.ScrapeJob as Model<IScrapeJob>) || model<IScrapeJob>("ScrapeJob", ScrapeJobSchema);
export default ScrapeJob;
