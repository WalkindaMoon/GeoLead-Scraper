import { connectDB } from "@/lib/db";
import CategoryModel from "@/models/Category";

// Categories are admin-editable (see /admin/settings -> Business Categories,
// backed by models/Category.ts) — this file is now just the shared type plus
// a couple of server-only helpers, not a static list. See
// scripts/seed-categories.ts for the starting set.
export type Category = {
  value: string;
  label: string;
  subCategories?: string[];
};

export async function isValidCategory(value: string): Promise<boolean> {
  await connectDB();
  const doc = await CategoryModel.findOne({ value, active: true });
  return Boolean(doc);
}
