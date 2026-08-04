"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useParams } from "next/navigation";

type Job = {
  _id: string;
  tier: string;
  status: "pending" | "processing" | "done" | "failed" | "cancelled";
  search: { category: string; subCategory?: string };
  enrichmentRequested: boolean;
  progress: { scanned: number; matched: number; enriched: number; percent: number };
  resultCount: number;
  error?: { message: string };
};

type ResultRow = {
  _id: string;
  businessName?: string;
  address?: string;
  phone?: string;
  rating?: number;
  enrichment?: { attempted: boolean; ownerName?: string; ownerEmail?: string };
};

const TERMINAL_STATUSES = new Set(["done", "failed", "cancelled"]);
const POLL_INTERVAL_MS = 3000;

const th: CSSProperties = { textAlign: "left", borderBottom: "1px solid #ddd", padding: 8 };
const td: CSSProperties = { padding: 8, borderBottom: "1px solid #eee" };

export default function JobDetailPage() {
  const params = useParams<{ jobId: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const statusRef = useRef<Job["status"] | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/jobs/${params.jobId}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to load job");
      return;
    }
    setJob(data.job);
    statusRef.current = data.job.status;

    if (data.job.resultCount > 0) {
      const resultsRes = await fetch(`/api/jobs/${params.jobId}/results?limit=25`);
      const resultsData = await resultsRes.json();
      setResults(resultsData.results ?? []);
    }
  }, [params.jobId]);

  useEffect(() => {
    load();
    const interval = setInterval(() => {
      if (statusRef.current && TERMINAL_STATUSES.has(statusRef.current)) {
        clearInterval(interval);
        return;
      }
      load();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [load]);

  if (error) return <p style={{ color: "crimson" }}>{error}</p>;
  if (!job) return <p>Loading…</p>;

  return (
    <div>
      <h1>
        {job.search.category}
        {job.search.subCategory ? ` / ${job.search.subCategory}` : ""}
      </h1>
      <p>
        Status: <strong>{job.status}</strong>
      </p>
      <p>
        Progress: {job.progress.scanned}/{job.progress.matched} scanned ({job.progress.percent}%)
      </p>
      {job.status === "failed" && job.error && (
        <p style={{ color: "crimson" }}>Error: {job.error.message}</p>
      )}

      {results.length > 0 && (
        <>
          <h2>Preview ({job.resultCount} total)</h2>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={th}>Business</th>
                <th style={th}>Address</th>
                <th style={th}>Phone</th>
                <th style={th}>Rating</th>
                {job.enrichmentRequested && <th style={th}>Owner Contact (Best-Effort)</th>}
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r._id}>
                  <td style={td}>{r.businessName}</td>
                  <td style={td}>{r.address}</td>
                  <td style={td}>{r.phone}</td>
                  <td style={td}>{r.rating ?? "-"}</td>
                  {job.enrichmentRequested && (
                    <td style={td}>
                      {r.enrichment?.attempted
                        ? [r.enrichment.ownerName, r.enrichment.ownerEmail].filter(Boolean).join(" · ") || "—"
                        : "—"}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {job.status === "done" && job.resultCount > 0 && (
        <p style={{ marginTop: 16 }}>
          {job.resultCount} results saved —{" "}
          <a href={`/api/jobs/${job._id}/export?format=csv`}>Download CSV</a>
          {" · "}
          <a href={`/api/jobs/${job._id}/export?format=xlsx`}>Download XLSX</a>
        </p>
      )}
    </div>
  );
}
