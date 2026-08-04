import { config } from "dotenv";
config({ path: ".env.local" });

import mongoose from "mongoose";
import { connectDB } from "../lib/db";
import PricingTariff, { PricingScrapeType } from "../models/PricingTariff";

const DEFAULTS: { tier: "free" | "paid"; scrapeType: PricingScrapeType; creditsPerUnit: number }[] = [
  { tier: "free", scrapeType: "maps_basic", creditsPerUnit: 0 },
  { tier: "free", scrapeType: "maps_with_enrichment", creditsPerUnit: 0 },
  { tier: "paid", scrapeType: "places_text_search", creditsPerUnit: 2 },
];

async function main() {
  await connectDB();

  for (const d of DEFAULTS) {
    const existing = await PricingTariff.findOne({ tier: d.tier, scrapeType: d.scrapeType });
    if (existing) {
      console.log(`Tariff ${d.tier}/${d.scrapeType} already exists — skipping.`);
      continue;
    }
    await PricingTariff.create({ ...d, unit: "per_result", active: true });
    console.log(`Created tariff ${d.tier}/${d.scrapeType} = ${d.creditsPerUnit} credits/result`);
  }

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
