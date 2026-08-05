import BillingSettings, { IBillingSettings } from "@/models/BillingSettings";
import type { HydratedDocument } from "mongoose";

/**
 * Get-or-create the single settings row. Uses an atomic upsert (not
 * find-then-create) so two requests racing on a fresh DB can never create
 * two rows.
 */
export async function getBillingSettings(): Promise<HydratedDocument<IBillingSettings>> {
  const doc = await BillingSettings.findOneAndUpdate(
    {},
    { $setOnInsert: {} },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return doc!;
}
