"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";

type JobRow = {
  _id: string;
  tier: string;
  status: string;
  search: { category: string; subCategory?: string };
  resultCount: number;
  progress: { percent: number };
  createdAt: string;
};

const th: CSSProperties = { textAlign: "left", borderBottom: "1px solid #ddd", padding: 8 };
const td: CSSProperties = { padding: 8, borderBottom: "1px solid #eee" };

export default function JobsListPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/jobs")
      .then((res) => res.json())
      .then((data) => setJobs(data.jobs ?? []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h1>Jobs</h1>
      <p>
        <Link href="/dashboard/new-job">+ New job</Link>
      </p>
      {jobs.length === 0 ? (
        <p>No jobs yet.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={th}>Category</th>
              <th style={th}>Tier</th>
              <th style={th}>Status</th>
              <th style={th}>Progress</th>
              <th style={th}>Results</th>
              <th style={th}>Created</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j._id}>
                <td style={td}>
                  <Link href={`/dashboard/jobs/${j._id}`}>
                    {j.search.category}
                    {j.search.subCategory ? ` / ${j.search.subCategory}` : ""}
                  </Link>
                </td>
                <td style={td}>{j.tier}</td>
                <td style={td}>{j.status}</td>
                <td style={td}>{j.progress?.percent ?? 0}%</td>
                <td style={td}>{j.resultCount}</td>
                <td style={td}>{new Date(j.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
