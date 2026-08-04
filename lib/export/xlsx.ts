import ExcelJS from "exceljs";
import { PassThrough } from "stream";
import type { HydratedDocument } from "mongoose";
import ScrapeResult, { type IScrapeResult } from "@/models/ScrapeResult";
import { buildExportColumns, buildExportRow } from "./columns";

/**
 * True streaming (ExcelJS's WorkbookWriter, not the buffer-then-send xlsx
 * package) so a large result set doesn't get held in memory on the way out.
 */
export function streamResultsAsXlsx(
  jobId: string,
  requestedFields: string[],
  enrichmentRequested: boolean
): PassThrough {
  const columns = buildExportColumns(requestedFields, enrichmentRequested);
  const stream = new PassThrough();

  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ stream });
  const sheet = workbook.addWorksheet("Results");
  sheet.columns = columns.map((c) => ({ header: c.header, key: c.key, width: 24 }));

  const cursor = ScrapeResult.find({ job: jobId }).sort({ createdAt: 1 }).cursor();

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
