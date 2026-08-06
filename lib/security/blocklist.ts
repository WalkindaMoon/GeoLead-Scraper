import { Types } from "mongoose";
import BlockedEntity, { BlockedEntityType, BlockedEntitySource } from "@/models/BlockedEntity";

export async function isBlocked(params: {
  ip?: string;
  deviceId?: string;
  email?: string;
  countryCode?: string;
}): Promise<{ blocked: boolean; reason?: string }> {
  const clauses: { type: BlockedEntityType; value: string }[] = [];
  if (params.ip) clauses.push({ type: "ip", value: params.ip });
  if (params.deviceId) clauses.push({ type: "device", value: params.deviceId });
  if (params.email) clauses.push({ type: "email", value: params.email.toLowerCase() });
  if (params.countryCode) clauses.push({ type: "country", value: params.countryCode });
  if (clauses.length === 0) return { blocked: false };

  const now = new Date();
  const hit = await BlockedEntity.findOne({
    $and: [{ $or: clauses }, { $or: [{ expiresAt: { $exists: false } }, { expiresAt: { $gt: now } }] }],
  });

  return hit ? { blocked: true, reason: hit.reason } : { blocked: false };
}

export async function createBlock(params: {
  type: BlockedEntityType;
  value: string;
  reason: string;
  source: BlockedEntitySource;
  createdBy?: Types.ObjectId | string;
  durationMs?: number; // omit for a permanent block (admin-only in practice)
}): Promise<void> {
  await BlockedEntity.create({
    type: params.type,
    value: params.type === "email" ? params.value.toLowerCase() : params.value,
    reason: params.reason,
    source: params.source,
    createdBy: params.createdBy,
    expiresAt: params.durationMs ? new Date(Date.now() + params.durationMs) : undefined,
  });
}
