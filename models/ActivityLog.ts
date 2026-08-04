import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IActivityLog extends Document {
  id: string;
  actor?: Types.ObjectId;
  action: string;
  target?: string;
  meta?: unknown;
  ip?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User" },
    action: { type: String, required: true, index: true },
    target: String,
    meta: Schema.Types.Mixed,
    ip: String,
  },
  { timestamps: true, collection: "activitylogs" }
);

ActivityLogSchema.index({ createdAt: -1 });

const ActivityLog =
  (models.ActivityLog as Model<IActivityLog>) || model<IActivityLog>("ActivityLog", ActivityLogSchema);
export default ActivityLog;
