import { Schema, model, models, Document, Types, Model } from "mongoose";

export type OrderProvider = "stripe" | "paypal" | "sslcommerz";
export type OrderCurrency = "USD" | "BDT";
export type OrderStatus = "pending" | "paid" | "failed";

/**
 * Audit trail for a credit top-up *attempt* — distinct from CreditTransaction,
 * which only records the resulting ledger effect once a payment is actually
 * confirmed. A pending Order that never gets paid just sits there; it never
 * touches creditBalance on its own.
 */
export interface IOrder extends Document {
  id: string;
  user: Types.ObjectId;
  credits: number;
  currency: OrderCurrency;
  amount: number; // in the given currency's minor-unit-free display value (dollars/taka, not cents/poisha)
  provider: OrderProvider;
  providerRef?: string; // session/order/transaction id from the provider — the idempotency key
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    credits: { type: Number, required: true },
    currency: { type: String, enum: ["USD", "BDT"], required: true },
    amount: { type: Number, required: true },
    provider: { type: String, enum: ["stripe", "paypal", "sslcommerz"], required: true },
    providerRef: { type: String, index: true },
    status: { type: String, enum: ["pending", "paid", "failed"], default: "pending", index: true },
  },
  { timestamps: true, collection: "orders" }
);

const Order = (models.Order as Model<IOrder>) || model<IOrder>("Order", OrderSchema);
export default Order;
