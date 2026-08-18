import { stringify } from "csv-stringify";
import type { QueryFilter, HydratedDocument } from "mongoose";
import ScrapeResult, { type IScrapeResult } from "@/models/ScrapeResult";
import { buildExportColumns, buildExportRow } from "./columns";

/**
 * Streams straight from a Mongo cursor — never buffers the full result set in
 * memory. `filter` is an arbitrary Mongo filter rather than a single job id
 * so this can serve both the per-job customer export (`{ job: id }`) and the
 * admin cross-customer leads export.
 */
export function streamResultsAsCsv(
  filter: QueryFilter<IScrapeResult>,
  requestedFields: string[],
  enrichmentRequested: boolean,
  includeDerivedFields = false
) {
  const columns = buildExportColumns(requestedFields, enrichmentRequested, includeDerivedFields);
  const cursor = ScrapeResult.find(filter).sort({ createdAt: 1 }).cursor();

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
