import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Category from "@/models/Category";
import { requireRole, authErrorResponse } from "@/lib/auth/guard";
import { logActivity, getClientIp } from "@/lib/activity";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireRole(req, "admin");
    const { id } = await params;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    await connectDB();
    const category = await Category.findById(id);
    if (!category) return NextResponse.json({ error: "Category not found" }, { status: 404 });

    if (typeof body.label === "string" && body.label.trim()) {
      category.label = body.label.trim();
    }
    if (Array.isArray(body.subCategories)) {
      category.subCategories = body.subCategories
        .filter((s: unknown): s is string => typeof s === "string" && s.trim().length > 0)
        .map((s: string) => s.trim());
    }
    if (typeof body.active === "boolean") {
      category.active = body.active;
    }

    await category.save();

    await logActivity({
      actor: admin.id,
      action: "admin.category.update",
      target: `Category:${category.id}`,
      ip: getClientIp(req),
    });

    return NextResponse.json({ category });
  } catch (err) {
    return authErrorResponse(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireRole(req, "admin");
    const { id } = await params;

    await connectDB();
    await Category.findByIdAndDelete(id);

    await logActivity({
      actor: admin.id,
      action: "admin.category.delete",
      target: `Category:${id}`,
      ip: getClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return authErrorResponse(err);
  }
}
