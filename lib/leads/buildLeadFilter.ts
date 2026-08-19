import type { QueryFilter } from "mongoose";
import { Types } from "mongoose";
import type { IScrapeResult } from "@/models/ScrapeResult";

export interface LeadFilterParams {
  address?: string;
  road?: string;
  city?: string;
  category?: string;
  subcontinental?: "true" | "false";
  owner?: string;
  // Free-text, partial-match search across category + business name --
  // lets e.g. "grocery" find every category containing that word (Indian
  // Grocery Shop, Wholesale grocer, Grocery delivery service, ...) without
  // needing an exact category value, per user feedback that the category
  // dropdown has no single "Grocery" entry.
  keyword?: string;
  // Inclusive range over the permanent serialNumber (see models/ScrapeResult.ts)
  // -- lets an admin re-download only leads scraped since a prior export
  // (e.g. "serialFrom=3342" after having already downloaded 1-3341) without
  // re-pulling duplicates.
  serialFrom?: number;
  serialTo?: number;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Shared by the admin leads list route (app/api/admin/leads/route.ts) and the
 * admin leads export route's "filtered" mode (app/api/admin/leads/export/route.ts)
 * — both MUST build the identical filter from identical params, or "download
 * everything matching the current filters" can silently diverge from what's
 * actually on screen.
 */
export function buildLeadFilter(params: LeadFilterParams): QueryFilter<IScrapeResult> {
  const filter: QueryFilter<IScrapeResult> = {};

  if (params.address) filter.address = { $regex: escapeRegExp(params.address), $options: "i" };
  if (params.road) filter.road = { $regex: escapeRegExp(params.road), $options: "i" };
  if (params.city) filter.city = { $regex: escapeRegExp(params.city), $options: "i" };

  // Exact match: category is already fairly granular per lead (e.g. "Indian
  // Grocery Shop"), and the admin UI's category dropdown is populated from
  // real distinct() values, so substring matching would just add ambiguity.
  if (params.category) filter.category = params.category;

  if (params.subcontinental === "true") filter.subcontinentalGrocery = true;
  else if (params.subcontinental === "false") filter.subcontinentalGrocery = { $ne: true };

  if (params.owner && Types.ObjectId.isValid(params.owner)) {
    filter.owner = new Types.ObjectId(params.owner);
  }

  if (params.keyword) {
    const re = { $regex: escapeRegExp(params.keyword), $options: "i" };
    filter.$or = [{ category: re }, { businessName: re }];
  }

  if (params.serialFrom != null || params.serialTo != null) {
    filter.serialNumber = {
      ...(params.serialFrom != null ? { $gte: params.serialFrom } : {}),
      ...(params.serialTo != null ? { $lte: params.serialTo } : {}),
    };
  }

  return filter;
}

export function parseLeadFilterParams(searchParams: URLSearchParams): LeadFilterParams {
  const subcontinental = searchParams.get("subcontinental");
  const serialFromRaw = searchParams.get("serialFrom");
  const serialToRaw = searchParams.get("serialTo");
  const serialFrom = serialFromRaw != null && serialFromRaw !== "" ? Number(serialFromRaw) : undefined;
  const serialTo = serialToRaw != null && serialToRaw !== "" ? Number(serialToRaw) : undefined;
  return {
    address: searchParams.get("address") ?? undefined,
    road: searchParams.get("road") ?? undefined,
    city: searchParams.get("city") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    subcontinental: subcontinental === "true" || subcontinental === "false" ? subcontinental : undefined,
    owner: searchParams.get("owner") ?? undefined,
    keyword: searchParams.get("keyword") ?? undefined,
    serialFrom: serialFrom != null && !Number.isNaN(serialFrom) ? serialFrom : undefined,
    serialTo: serialTo != null && !Number.isNaN(serialTo) ? serialTo : undefined,
  };
}
