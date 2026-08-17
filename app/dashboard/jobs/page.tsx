"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/apiFetch";
import { jobStatusLabel } from "@/lib/scrape/jobStatusLabel";
import { jobLocationLabel } from "@/lib/scrape/jobLocationLabel";

type JobRow = {
  _id: string;
  tier: "free" | "paid";
  status: "pending" | "processing" | "done" | "failed" | "cancelled";
  search: {
    category: string;
    subCategory?: string;
    locationLabel?: string;
    center?: { lat: number; lng: number };
  };
  resultCount: number;
  progress: { percent: number };
  createdAt: string;
};

export default function JobsListPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/jobs")
      .then((res) => res.json())
      .then((data) => setJobs(data.jobs ?? []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h1>Jobs</h1>
      <p style={{ marginBottom: 16 }}>
        <Link href="/dashboard/new-job" className="btn btn-primary">
          + New job
        </Link>
      </p>
      {jobs.length === 0 ? (
        <div className="card">
          <p>No jobs yet — start your first scrape.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Location</th>
                <th>Tier</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Results</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j._id}>
                  <td>
                    <Link href={`/dashboard/jobs/${j._id}`}>
                      {j.search.category}
                      {j.search.subCategory ? ` / ${j.search.subCategory}` : ""}
                    </Link>
                  </td>
                  <td>{jobLocationLabel(j.search)}</td>
                  <td>
                    <span className={`badge badge-${j.tier}`}>{j.tier}</span>
                  </td>
                  <td>
                    <span className={`badge badge-${j.status}`}>{jobStatusLabel(j.status)}</span>
                  </td>
                  <td>{j.progress?.percent ?? 0}%</td>
                  <td>{j.resultCount}</td>
                  <td>{new Date(j.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
