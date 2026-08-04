import type { HydratedDocument } from "mongoose";
import type { IScrapeResult } from "@/models/ScrapeResult";
import { ALL_SCRAPE_FIELDS, FIELD_LABELS, type ScrapeField } from "@/lib/scrape/fields";

export type ExportColumn = { key: string; header: string };

/**
 * Columns are built from `job.requestedFields`, in the app's canonical field
 * order (not whatever order they happened to be requested in). Owner-
 * enrichment columns, when present, are appended last and always carry
 * "(Best-Effort)" in the header — never let them read as equivalent in
 * reliability to the core scraped fields. See CLAUDE.md's two-tier note.
 */
export function buildExportColumns(requestedFields: string[], enrichmentRequested: boolean): ExportColumn[] {
  const fields = ALL_SCRAPE_FIELDS.filter((f) => requestedFields.includes(f));
  const columns: ExportColumn[] = fields.map((f) => ({ key: f, header: FIELD_LABELS[f] }));

  if (enrichmentRequested) {
    columns.push(
      { key: "enrichment.ownerName", header: "Owner Name (Best-Effort)" },
      { key: "enrichment.ownerEmail", header: "Owner Email (Best-Effort)" },
      { key: "enrichment.ownerPhone", header: "Owner Phone (Best-Effort)" },
      { key: "enrichment.confidence", header: "Confidence (Best-Effort)" }
    );
  }

  return columns;
}

function coreFieldValue(result: HydratedDocument<IScrapeResult>, field: ScrapeField): string {
  switch (field) {
    case "location":
      return result.location ? `${result.location.lat},${result.location.lng}` : "";
    case "hours":
      return result.hours ? JSON.stringify(result.hours) : "";
    default:
      return result[field] != null ? String(result[field]) : "";
  }
}

export function buildExportRow(
  result: HydratedDocument<IScrapeResult>,
  columns: ExportColumn[]
): Record<string, string> {
  const row: Record<string, string> = {};

  for (const col of columns) {
    switch (col.key) {
      case "enrichment.ownerName":
        row[col.key] = result.enrichment?.ownerName ?? "";
        break;
      case "enrichment.ownerEmail":
        row[col.key] = result.enrichment?.ownerEmail ?? "";
        break;
      case "enrichment.ownerPhone":
        row[col.key] = result.enrichment?.ownerPhone ?? "";
        break;
      case "enrichment.confidence":
        row[col.key] = result.enrichment?.confidence ?? "";
        break;
      default:
        row[col.key] = coreFieldValue(result, col.key as ScrapeField);
    }
  }

  return row;
}
