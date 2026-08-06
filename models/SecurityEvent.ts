import { Schema, model, models, Document, Model } from "mongoose";

export type SecurityEventType = "signup" | "login";
export type SecurityEventOutcome = "success" | "failed" | "blocked" | "rate_limited";

/**
 * Purpose-built log of every signup/login attempt, kept separate from the
 * general ActivityLog (which would get noisy fast and isn't indexed for
 * this) — indexed specifically for the rate-limit lookups in
 * lib/security/rateLimit.ts. See CLAUDE.md's fraud-protection constraint.
 */
export interface ISecurityEvent extends Document {
  id: string;
  type: SecurityEventType;
  outcome: SecurityEventOutcome;
  ip?: string;
  deviceId?: string;
  email?: string;
  countryCode?: string;
  reason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SecurityEventSchema = new Schema<ISecurityEvent>(
  {
    type: { type: String, enum: ["signup", "login"], required: true },
    outcome: { type: String, enum: ["success", "failed", "blocked", "rate_limited"], required: true },
    ip: String,
    deviceId: String,
    email: String,
    countryCode: String,
    reason: String,
  },
  { timestamps: true, collection: "securityevents" }
);

SecurityEventSchema.index({ type: 1, ip: 1, createdAt: -1 });
SecurityEventSchema.index({ type: 1, deviceId: 1, createdAt: -1 });
SecurityEventSchema.index({ createdAt: -1 });

const SecurityEvent =
  (models.SecurityEvent as Model<ISecurityEvent>) || model<ISecurityEvent>("SecurityEvent", SecurityEventSchema);
export default SecurityEvent;
