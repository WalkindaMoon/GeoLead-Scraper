import { Schema, model, models, Document, Types, Model } from "mongoose";

export type PricingScrapeType = "maps_basic" | "maps_with_enrichment" | "places_text_search";
export type PricingUnit = "per_result" | "per_job";

export interface IPricingTariff extends Document {
  id: string;
  tier: "free" | "paid";
  scrapeType: PricingScrapeType;
  unit: PricingUnit;
  creditsPerUnit: number;
  active: boolean;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PricingTariffSchema = new Schema<IPricingTariff>(
  {
    tier: { type: String, enum: ["free", "paid"], required: true },
    scrapeType: {
      type: String,
      enum: ["maps_basic", "maps_with_enrichment", "places_text_search"],
      required: true,
    },
    unit: { type: String, enum: ["per_result", "per_job"], default: "per_result" },
    creditsPerUnit: { type: Number, required: true },
    active: { type: Boolean, default: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, collection: "pricingtariffs" }
);

PricingTariffSchema.index({ tier: 1, scrapeType: 1 }, { unique: true });

const PricingTariff =
  (models.PricingTariff as Model<IPricingTariff>) || model<IPricingTariff>("PricingTariff", PricingTariffSchema);
export default PricingTariff;
