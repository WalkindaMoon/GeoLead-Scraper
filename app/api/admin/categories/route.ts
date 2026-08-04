import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Category from "@/models/Category";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";
import { logActivity, getClientIp } from "@/lib/activity";

function slugify(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export async function GET(req: NextRequest) {
  try {
    await requireRole(req, "admin");
    await connectDB();
    const categories = await Category.find().sort({ label: 1 });
    return NextResponse.json({ categories });
  } catch (err) {
    return authErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole(req, "admin");

    const body = await req.json().catch(() => null);
    const label = typeof body?.label === "string" ? body.label.trim() : "";
    const subCategories: string[] = Array.isArray(body?.subCategories)
      ? body.subCategories.filter((s: unknown): s is string => typeof s === "string" && s.trim().length > 0).map((s: string) => s.trim())
      : [];

    if (!label) {
      return NextResponse.json({ error: "Label is required" }, { status: 400 });
    }

    const value = slugify(label);
    if (!value) {
      return NextResponse.json({ error: "Label must contain at least one letter or number" }, { status: 400 });
    }

    await connectDB();
    const existing = await Category.findOne({ value });
    if (existing) {
      return NextResponse.json({ error: "A category with this name already exists" }, { status: 409 });
    }

    const category = await Category.create({ value, label, subCategories, createdBy: admin.id });

    await logActivity({
      actor: admin.id,
      action: "admin.category.create",
      target: `Category:${category.id}`,
      meta: { value, label },
      ip: getClientIp(req),
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    return authErrorResponse(err);
  }
}
