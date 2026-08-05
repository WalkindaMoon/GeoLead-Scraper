import { Schema, model, models, Document, Model } from "mongoose";

// Singleton doc (a single row, fetched via findOne({})) — admin-editable
// price-per-credit in each currency GeoLead sells in. Deliberately NOT a
// live FX conversion: fixed, predictable, no external dependency. See
// docs/architecture.md's self-serve commerce phase entry.
export interface IBillingSettings extends Document {
  id: string;
  usdPerCredit: number;
  bdtPerCredit: number;
  updatedAt: Date;
  createdAt: Date;
}

const BillingSettingsSchema = new Schema<IBillingSettings>(
  {
    usdPerCredit: { type: Number, required: true, default: 0.012 },
    bdtPerCredit: { type: Number, required: true, default: 1.5 },
  },
  { timestamps: true, collection: "billingsettings" }
);

const BillingSettings =
  (models.BillingSettings as Model<IBillingSettings>) ||
  model<IBillingSettings>("BillingSettings", BillingSettingsSchema);
export default BillingSettings;
