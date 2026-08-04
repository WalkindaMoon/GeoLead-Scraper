import type { NextRequest } from "next/server";
import { Types } from "mongoose";
import ActivityLog from "@/models/ActivityLog";

export function getClientIp(req: NextRequest): string | undefined {
  // We're behind nginx on the VPS (see docs/deployment.md) — trust
  // x-forwarded-for from that known proxy.
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
}

/** Never throws — a failed audit-log write must not break the operation it's attached to. */
export async function logActivity(params: {
  actor?: Types.ObjectId | string;
  action: string;
  target?: string;
  meta?: unknown;
  ip?: string;
}): Promise<void> {
  try {
    await ActivityLog.create({
      actor: params.actor,
      action: params.action,
      target: params.target,
      meta: params.meta,
      ip: params.ip,
    });
  } catch (err) {
    console.error("Failed to write activity log:", err);
  }
}
