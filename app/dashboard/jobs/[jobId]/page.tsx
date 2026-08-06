"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/apiFetch";
import { jobStatusLabel } from "@/lib/scrape/jobStatusLabel";

type Job = {
  _id: string;
  tier: "free" | "paid";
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
  enrichment?: {
    attempted: boolean;
    ownerName?: string;
    ownerEmail?: string;
    socialLinks?: Partial<Record<"facebook" | "instagram" | "linkedin" | "twitter" | "tiktok" | "youtube", string>>;
  };
};

const SOCIAL_LABELS: Record<string, string> = {
  facebook: "FB",
  instagram: "IG",
  linkedin: "LI",
  twitter: "X",
  tiktok: "TT",
  youtube: "YT",
};

const TERMINAL_STATUSES = new Set(["done", "failed", "cancelled"]);
const POLL_INTERVAL_MS = 3000;

export default function JobDetailPage() {
  const params = useParams<{ jobId: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const statusRef = useRef<Job["status"] | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch(`/api/jobs/${params.jobId}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to load job");
      return;
    }
    setJob(data.job);
    statusRef.current = data.job.status;

    if (data.job.resultCount > 0) {
      const resultsRes = await apiFetch(`/api/jobs/${params.jobId}/results?limit=25`);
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

  if (error) return <p style={{ color: "var(--danger)" }}>{error}</p>;
  if (!job) return <p>Loading…</p>;

  return (
    <div>
      <h1>
        {job.search.category}
        {job.search.subCategory ? ` / ${job.search.subCategory}` : ""}
      </h1>

      <div className="card" style={{ marginBottom: 20, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span className={`badge badge-${job.status}`}>{jobStatusLabel(job.status)}</span>
          <span className={`badge badge-${job.tier}`}>{job.tier}</span>
          <span style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
            {job.progress.scanned}/{job.progress.matched} scanned ({job.progress.percent}%)
          </span>
        </div>
        {(job.status === "pending" || job.status === "processing") && (
          <div style={{ height: 6, background: "var(--border)", borderRadius: 999, overflow: "hidden" }}>
            <div
              style={{
                height: "100%",
                width: `${job.progress.percent}%`,
                background: "linear-gradient(90deg, var(--brand) 0%, var(--accent) 100%)",
                transition: "width 0.3s",
              }}
            />
          </div>
        )}
        {job.status === "failed" && job.error && (
          <p style={{ color: "var(--danger)", margin: 0 }}>Error: {job.error.message}</p>
        )}
        {job.status === "done" && job.resultCount > 0 && (
          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <a href={`/api/jobs/${job._id}/export?format=csv`} className="btn btn-primary btn-sm">
              Download CSV
            </a>
            <a href={`/api/jobs/${job._id}/export?format=xlsx`} className="btn btn-secondary btn-sm">
              Download XLSX
            </a>
          </div>
        )}
      </div>

      {results.length > 0 && (
        <>
          <h2>Preview ({job.resultCount} total)</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Business</th>
                  <th>Address</th>
                  <th>Phone</th>
                  <th>Rating</th>
                  {job.enrichmentRequested && (
                    <>
                      <th>Owner Contact (Best-Effort)</th>
                      <th>Social (Best-Effort)</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {results.map((r) => {
                  const socialEntries = Object.entries(r.enrichment?.socialLinks ?? {}).filter(([, url]) => url);
                  return (
                    <tr key={r._id}>
                      <td>{r.businessName}</td>
                      <td>{r.address}</td>
                      <td>{r.phone}</td>
                      <td>{r.rating ?? "-"}</td>
                      {job.enrichmentRequested && (
                        <>
                          <td>
                            {r.enrichment?.attempted
                              ? [r.enrichment.ownerName, r.enrichment.ownerEmail].filter(Boolean).join(" · ") || "—"
                              : "—"}
                          </td>
                          <td>
                            {socialEntries.length > 0
                              ? socialEntries.map(([platform, url]) => (
                                  <a
                                    key={platform}
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ marginRight: 8 }}
                                  >
                                    {SOCIAL_LABELS[platform] ?? platform}
                                  </a>
                                ))
                              : "—"}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
