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
  /** Human-readable resolved place name (e.g. "Upton Park, London, England,
   * United Kingdom") from the geocoder at job-creation time — lets customers
   * see at a glance where a past job covered, so they can pick a new area
   * instead of accidentally re-scraping the same one. Absent for jobs
   * created before this field existed, or where the pin was placed by a
   * raw map click rather than the address search box. */
  locationLabel?: string;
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
      center: {
        lat: Number,
        lng: Number,
      },
      radiusMeters: Number,
      locationLabel: String,
    },
    requestedFields: { type: [String], required: true },
    enrichmentRequested: { type: Boolean, default: false },
    limits: {
      maxResults: { type: Number, required: true },
    },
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
    error: {
      message: String,
      stack: String,
      at: Date,
    },
    workerId: String,
    claimedAt: Date,
    startedAt: Date,
    finishedAt: Date,
  },
  // Explicit name: the worker (workers/scraper) has its own duplicated schema
  // in a separate mongoose install — pin both to the same collection so their
  // pluralization behavior can never silently drift apart.
  { timestamps: true, collection: "scrapejobs" }
);

// Worker poll: findOneAndUpdate({status:'pending'}, ..., {sort:{createdAt:1}})
ScrapeJobSchema.index({ status: 1, createdAt: 1 });
// Job list pages: find({owner}).sort({createdAt:-1})
ScrapeJobSchema.index({ owner: 1, createdAt: -1 });

const ScrapeJob = (models.ScrapeJob as Model<IScrapeJob>) || model<IScrapeJob>("ScrapeJob", ScrapeJobSchema);
export default ScrapeJob;
