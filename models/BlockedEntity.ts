import { Schema, model, models, Document, Types, Model } from "mongoose";

export type BlockedEntityType = "ip" | "device" | "email" | "country";
export type BlockedEntitySource = "auto" | "admin";

/**
 * The single blocklist checked at the top of /api/auth/register and
 * /api/auth/login (see lib/security/blocklist.ts). Auto-blocks (source:
 * "auto") always carry an expiresAt — a permanent block from one flood of
 * attempts would itself be a DoS vector against a legitimate shared IP.
 * Admin-created blocks may be permanent (expiresAt unset).
 */
export interface IBlockedEntity extends Document {
  id: string;
  type: BlockedEntityType;
  value: string;
  reason: string;
  source: BlockedEntitySource;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;
}

const BlockedEntitySchema = new Schema<IBlockedEntity>(
  {
    type: { type: String, enum: ["ip", "device", "email", "country"], required: true },
    value: { type: String, required: true },
    reason: { type: String, required: true },
    source: { type: String, enum: ["auto", "admin"], required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    expiresAt: Date,
  },
  { timestamps: true, collection: "blockedentities" }
);

BlockedEntitySchema.index({ type: 1, value: 1 });

const BlockedEntity =
  (models.BlockedEntity as Model<IBlockedEntity>) || model<IBlockedEntity>("BlockedEntity", BlockedEntitySchema);
export default BlockedEntity;
