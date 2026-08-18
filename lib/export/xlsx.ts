import ExcelJS from "exceljs";
import { PassThrough } from "stream";
import type { QueryFilter, HydratedDocument } from "mongoose";
import ScrapeResult, { type IScrapeResult } from "@/models/ScrapeResult";
import { buildExportColumns, buildExportRow } from "./columns";

/**
 * True streaming (ExcelJS's WorkbookWriter, not the buffer-then-send xlsx
 * package) so a large result set doesn't get held in memory on the way out.
 *
 * `filter` is an arbitrary Mongo filter rather than a single job id so this
 * can serve both the per-job customer export (`{ job: id }`, see
 * app/api/jobs/[id]/export/route.ts) and the admin cross-customer leads
 * export (see app/api/admin/leads/export/route.ts).
 */
export function streamResultsAsXlsx(
  filter: QueryFilter<IScrapeResult>,
  requestedFields: string[],
  enrichmentRequested: boolean,
  includeDerivedFields = false
): PassThrough {
  const columns = buildExportColumns(requestedFields, enrichmentRequested, includeDerivedFields);
  const stream = new PassThrough();

  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ stream });
  const sheet = workbook.addWorksheet("Results");
  sheet.columns = columns.map((c) => ({ header: c.header, key: c.key, width: 24 }));

  const cursor = ScrapeResult.find(filter).sort({ createdAt: 1 }).cursor();

  (async () => {
    try {
      for await (const doc of cursor) {
        sheet.addRow(buildExportRow(doc as HydratedDocument<IScrapeResult>, columns)).commit();
      }
      sheet.commit();
      await workbook.commit();
    } catch (err) {
      stream.destroy(err instanceof Error ? err : new Error(String(err)));
    }
  })();

  return stream;
}
