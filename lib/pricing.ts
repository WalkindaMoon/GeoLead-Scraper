import PricingTariff, { PricingScrapeType } from "@/models/PricingTariff";

export function getTariff(tier: "free" | "paid", scrapeType: PricingScrapeType) {
  return PricingTariff.findOne({ tier, scrapeType, active: true });
}
