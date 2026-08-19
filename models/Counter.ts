import { Schema, model, models, Document, Model } from "mongoose";

// Generic atomic-sequence counter (MongoDB has no native auto-increment).
// One document per named counter, incremented via findOneAndUpdate's atomic
// $inc -- safe under concurrent writers, which matters here since up to 3
// worker containers can be inserting ScrapeResult docs at the same time.
// See lib/scrape/nextSerialNumber.ts for the current (only) consumer.
export interface ICounter extends Document {
  name: string;
  value: number;
}

const CounterSchema = new Schema<ICounter>(
  {
    name: { type: String, required: true, unique: true },
    value: { type: Number, required: true, default: 0 },
  },
  { collection: "counters" }
);

const Counter = (models.Counter as Model<ICounter>) || model<ICounter>("Counter", CounterSchema);
export default Counter;
