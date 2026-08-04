import { stringify } from "csv-stringify";
import type { HydratedDocument } from "mongoose";
import ScrapeResult, { type IScrapeResult } from "@/models/ScrapeResult";
import { buildExportColumns, buildExportRow } from "./columns";

/** Streams straight from a Mongo cursor — never buffers the full result set in memory. */
export function streamResultsAsCsv(jobId: string, requestedFields: string[], enrichmentRequested: boolean) {
  const columns = buildExportColumns(requestedFields, enrichmentRequested);
  const cursor = ScrapeResult.find({ job: jobId }).sort({ createdAt: 1 }).cursor();

  const stringifier = stringify({
    header: true,
    columns: columns.map((c) => ({ key: c.key, header: c.header })),
  });

  (async () => {
    try {
      for await (const doc of cursor) {
        stringifier.write(buildExportRow(doc as HydratedDocument<IScrapeResult>, columns));
      }
      stringifier.end();
    } catch (err) {
      stringifier.destroy(err instanceof Error ? err : new Error(String(err)));
    }
  })();

  return stringifier;
}
