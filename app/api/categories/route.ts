import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Category from "@/models/Category";

export async function GET() {
  await connectDB();
  const categories = await Category.find({ active: true }).sort({ label: 1 });
  return NextResponse.json({
    categories: categories.map((c) => ({ value: c.value, label: c.label, subCategories: c.subCategories })),
  });
}
