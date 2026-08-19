// Deliberately duplicated from ../../../../models/Counter.ts — see the
// header comment in ./ScrapeResult.ts for why. Keep both copies in sync.
import { Schema, model, models, Document, Model } from "mongoose";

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
