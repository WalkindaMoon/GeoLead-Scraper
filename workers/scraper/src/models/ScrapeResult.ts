// Deliberately duplicated from ../../../../models/ScrapeResult.ts — see the
// header comment in ./ScrapeJob.ts for why.
import { Schema, model, models, Document, Types, Model } from "mongoose";

export type ResultSource = "maps_scrape" | "places_api";
export type EnrichmentConfidence = "low" | "medium" | "high";
export type EnrichmentSource = "website_regex" | "website_ai" | "none";

export interface IScrapeResultSocialLinks {
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  twitter?: string;
  tiktok?: string;
  youtube?: string;
}

export interface IScrapeResultEnrichment {
  attempted: boolean;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  ownerAddress?: string;
  generalEmail?: string;
  socialLinks?: IScrapeResultSocialLinks;
  confidence?: EnrichmentConfidence;
  source?: EnrichmentSource;
  sourceUrl?: string;
  rawSnippet?: string;
  extractedAt?: Date;
}

export interface IScrapeResult extends Document {
  id: string;
  job: Types.ObjectId;
  owner: Types.ObjectId;
  source: ResultSource;

  // Global, permanent, sequential (1, 2, 3, ...) across ALL customers'
  // leads, assigned once at creation and never reassigned -- see the header
  // comment in ../../../../models/ScrapeResult.ts for the full rationale.
  // Assigned atomically via ./enrichment/nextSerialNumber.ts.
  serialNumber: number;

  businessName?: string;
  category?: string;
  address?: string;
  phone?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
  priceLevel?: string;
  hours?: unknown;
  location?: { lat: number; lng: number };
  googleMapsUrl?: string;
  placeId?: string;

  // Derived from `address` (road/city/postcode) and from `category`+
  // `businessName` (subcontinentalGrocery) -- see
  // src/enrichment/leadClassification.ts. `addressParsedAt` is a deliberate
  // marker (not inferred from the other fields being set) so a backfill pass
  // can tell "not yet processed" apart from "processed, but this address had
  // no parseable UK postcode."
  road?: string;
  city?: string;
  postcode?: string;
  subcontinentalGrocery?: boolean;
  addressParsedAt?: Date;

  enrichment: IScrapeResultEnrichment;
  raw?: unknown;

  createdAt: Date;
  updatedAt: Date;
}

const ScrapeResultSchema = new Schema<IScrapeResult>(
  {
    job: { type: Schema.Types.ObjectId, ref: "ScrapeJob", required: true, index: true },
    owner: { type: Schema.Types.ObjectId, ref: "User", index: true },
    source: { type: String, enum: ["maps_scrape", "places_api"], required: true },

    serialNumber: { type: Number, unique: true, sparse: true },

    businessName: String,
    category: String,
    address: String,
    phone: String,
    website: String,
    rating: Number,
    reviewCount: Number,
    priceLevel: String,
    hours: Schema.Types.Mixed,
    location: { lat: Number, lng: Number },
    googleMapsUrl: String,
    placeId: String,

    road: String,
    city: String,
    postcode: String,
    subcontinentalGrocery: Boolean,
    addressParsedAt: Date,

    enrichment: {
      attempted: { type: Boolean, default: false },
      ownerName: String,
      ownerEmail: String,
      ownerPhone: String,
      ownerAddress: String,
      generalEmail: String,
      socialLinks: {
        facebook: String,
        instagram: String,
        linkedin: String,
        twitter: String,
        tiktok: String,
        youtube: String,
      },
      confidence: { type: String, enum: ["low", "medium", "high"] },
      source: { type: String, enum: ["website_regex", "website_ai", "none"] },
      sourceUrl: String,
      rawSnippet: String,
      extractedAt: Date,
    },

    raw: Schema.Types.Mixed,
  },
  { timestamps: true, collection: "scraperesults" }
);

// Kept in sync with ../../../../models/ScrapeResult.ts -- see this file's
// header comment. Supports the admin "Scraped Leads" list/filter/export view.
ScrapeResultSchema.index({ owner: 1, category: 1, createdAt: -1 });
ScrapeResultSchema.index({ subcontinentalGrocery: 1 });
ScrapeResultSchema.index({ city: 1 });

const ScrapeResult =
  (models.ScrapeResult as Model<IScrapeResult>) || model<IScrapeResult>("ScrapeResult", ScrapeResultSchema);
export default ScrapeResult;
