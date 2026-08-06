import { Schema, model, models, Document, Types, Model } from "mongoose";

export type UserRole = "admin" | "customer";
export type UserStatus = "active" | "suspended" | "invited";

export interface IUserFeatures {
  allowFreeTier: boolean;
  allowPaidTier: boolean;
  allowedFields: string[];
  allowOwnerEnrichment: boolean;
  maxResultsPerJob: number;
  maxConcurrentJobs: number;
  rateLimitJobsPerDay: number;
}

export interface IRefreshToken {
  tokenHash: string;
  createdAt: Date;
  expiresAt: Date;
  userAgent?: string;
  revoked: boolean;
}

export interface IUser extends Document {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  name?: string;
  company?: string;
  status: UserStatus;
  creditBalance: { free: number; paid: number };
  features: IUserFeatures;
  refreshTokens: Types.DocumentArray<IRefreshToken & Document>;
  lastLoginAt?: Date;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RefreshTokenSchema = new Schema<IRefreshToken>(
  {
    tokenHash: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    userAgent: String,
    revoked: { type: Boolean, default: false },
  },
  { _id: false }
);

// Concretely implements "admin sets customized features per customer" — every
// job/export request reads this live, so it's a data-driven admin operation,
// never a code change. See CLAUDE.md constraint 7.
const FeaturesSchema = new Schema<IUserFeatures>(
  {
    allowFreeTier: { type: Boolean, default: true },
    allowPaidTier: { type: Boolean, default: false },
    allowedFields: { type: [String], default: [] },
    allowOwnerEnrichment: { type: Boolean, default: true },
    maxResultsPerJob: { type: Number, default: 100 },
    // A 2nd job submitted while the 1st is still running is accepted and
    // queued as "pending" (shown to the customer as "Waiting") rather than
    // rejected outright — the existing worker poll loop's atomic claim
    // already picks it up the moment either worker frees up, so no new
    // queue logic was needed, just room for a 2nd job to actually exist.
    maxConcurrentJobs: { type: Number, default: 2 },
    rateLimitJobsPerDay: { type: Number, default: 5 },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["admin", "customer"], default: "customer", index: true },
    name: String,
    company: String,
    status: { type: String, enum: ["active", "suspended", "invited"], default: "active" },
    creditBalance: {
      free: { type: Number, default: 0 },
      paid: { type: Number, default: 0 },
    },
    features: { type: FeaturesSchema, default: () => ({}) },
    refreshTokens: { type: [RefreshTokenSchema], default: [] },
    lastLoginAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  // Explicit name: the worker has its own minimal duplicate of this schema
  // (workers/scraper/src/models/User.ts, credit fields only) for atomic
  // credit deduction — pin both to the same collection.
  { timestamps: true, collection: "users" }
);

const User = (models.User as Model<IUser>) || model<IUser>("User", UserSchema);
export default User;
