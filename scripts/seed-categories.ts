import { config } from "dotenv";
config({ path: ".env.local" });

import mongoose from "mongoose";
import { connectDB } from "../lib/db";
import Category from "../models/Category";

const DEFAULTS: { value: string; label: string; subCategories?: string[] }[] = [
  { value: "restaurant", label: "Restaurants", subCategories: ["Italian", "Indian", "Fast food", "Cafe"] },
  { value: "retail", label: "Retail", subCategories: ["Clothing", "Electronics", "Grocery"] },
  {
    value: "professional_services",
    label: "Professional Services",
    subCategories: ["Accounting", "Legal", "Marketing"],
  },
  { value: "health", label: "Health & Wellness", subCategories: ["Dentist", "Gym", "Physiotherapy"] },
  { value: "home_services", label: "Home Services", subCategories: ["Plumber", "Electrician", "Cleaning"] },
  { value: "automotive", label: "Automotive", subCategories: ["Garage", "Car wash", "Dealership"] },
  { value: "grocery_shop", label: "Grocery Shop" },
  { value: "travel_agent", label: "Travel Agent" },
  { value: "mobile_phone_shop", label: "Mobile Phone Shop" },
  { value: "estate_agent", label: "Estate Agent" },
  { value: "letting_agent", label: "Letting Agent" },
  { value: "law_firm", label: "Law Firm" },
  { value: "recruitment_agency", label: "Recruitment Agency" },
];

async function main() {
  await connectDB();

  for (const d of DEFAULTS) {
    const existing = await Category.findOne({ value: d.value });
    if (existing) {
      console.log(`Category "${d.value}" already exists — skipping.`);
      continue;
    }
    await Category.create({ ...d, subCategories: d.subCategories ?? [], active: true });
    console.log(`Created category: ${d.label} (${d.value})`);
  }

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
