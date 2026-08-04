import { Schema, model, models, Document, Types, Model } from "mongoose";

export type TransactionType = "grant" | "deduct" | "adjustment" | "refund";

export interface ICreditTransaction extends Document {
  id: string;
  user: Types.ObjectId;
  type: TransactionType;
  tier?: "free" | "paid";
  amount: number; // signed: +grant/+adjustment-up, -deduct/-adjustment-down
  balanceAfter?: number;
  relatedJob?: Types.ObjectId;
  reason?: string;
  performedBy?: Types.ObjectId; // admin who made the change, or unset for system-generated
  createdAt: Date;
  updatedAt: Date;
}

const CreditTransactionSchema = new Schema<ICreditTransaction>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["grant", "deduct", "adjustment", "refund"], required: true },
    tier: { type: String, enum: ["free", "paid"] },
    amount: { type: Number, required: true },
    balanceAfter: Number,
    relatedJob: { type: Schema.Types.ObjectId, ref: "ScrapeJob" },
    reason: String,
    performedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, collection: "credittransactions" }
);

CreditTransactionSchema.index({ user: 1, createdAt: -1 });

const CreditTransaction =
  (models.CreditTransaction as Model<ICreditTransaction>) ||
  model<ICreditTransaction>("CreditTransaction", CreditTransactionSchema);
export default CreditTransaction;
