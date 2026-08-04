// A deliberately minimal, partial view of ../../../../models/User.ts — the
// worker only ever needs to read/atomically-decrement creditBalance.paid, not
// auth fields, features, etc. strict:false so this never clobbers fields it
// doesn't know about on save (we only ever use findOneAndUpdate here anyway).
import { Schema, model, models, Document, Model } from "mongoose";

export interface IWorkerUser extends Document {
  creditBalance: { free: number; paid: number };
}

const WorkerUserSchema = new Schema<IWorkerUser>(
  {
    creditBalance: {
      free: { type: Number, default: 0 },
      paid: { type: Number, default: 0 },
    },
  },
  { collection: "users", strict: false }
);

const WorkerUser = (models.User as Model<IWorkerUser>) || model<IWorkerUser>("User", WorkerUserSchema);
export default WorkerUser;
