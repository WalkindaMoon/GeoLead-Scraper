"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";
import { jobLocationLabel } from "@/lib/scrape/jobLocationLabel";

type Overview = {
  customers: { total: number; active: number; new7d: number };
  jobs: { today: number; active: number; byStatus: Record<string, number> };
  totalLeads: number;
  creditsInCirculation: number;
  revenue: { USD: number; BDT: number };
  recentJobs: {
    _id: string;
    status: string;
    tier: "free" | "paid";
    resultCount: number;
    search: {
      category: string;
      subCategory?: string;
      locationLabel?: string;
      center?: { lat: number; lng: number };
    };
    owner?: { email?: string };
    createdAt: string;
  }[];
  recentSignups: { _id: string; email: string; name?: string; company?: string; createdAt: string }[];
  recentActivity: {
    _id: string;
    actor?: { email?: string } | string;
    action: string;
    target?: string;
    createdAt: string;
  }[];
};

function actorLabel(actor: Overview["recentActivity"][number]["actor"]): string {
  if (!actor) return "system";
  if (typeof actor === "string") return actor;
  return actor.email ?? "unknown";
}

const JOB_STATUS_ORDER = ["pending", "processing", "done", "failed", "cancelled"] as const;

export default function AdminOverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/admin/overview")
      .then((res) => res.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load overview"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading…</p>;
  if (error) return <p style={{ color: "var(--danger)" }}>{error}</p>;
  if (!data) return null;

  return (
    <div>
      <h1>Overview</h1>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14, marginBottom: 24 }}>
        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.8125rem", marginBottom: 4 }}>Customers</div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800 }}>{data.customers.total}</div>
          <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
            {data.customers.active} active · +{data.customers.new7d} this week
          </div>
        </div>
        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.8125rem", marginBottom: 4 }}>Jobs today</div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800 }}>{data.jobs.today}</div>
          <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>{data.jobs.active} running now</div>
        </div>
        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.8125rem", marginBottom: 4 }}>Leads scraped</div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800 }}>{data.totalLeads.toLocaleString()}</div>
          <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>all-time</div>
        </div>
        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.8125rem", marginBottom: 4 }}>
            Credits in circulation
          </div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800 }}>{data.creditsInCirculation.toLocaleString()}</div>
          <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>across all customers</div>
        </div>
        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.8125rem", marginBottom: 4 }}>Revenue (paid)</div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800 }}>${data.revenue.USD.toFixed(2)}</div>
          <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>+ ৳{data.revenue.BDT.toFixed(0)}</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ marginBottom: 12 }}>Jobs by status</h2>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {JOB_STATUS_ORDER.map((s) => (
            <span key={s} className={`badge badge-${s}`} style={{ fontSize: "0.8125rem" }}>
              {s}: {data.jobs.byStatus[s] ?? 0}
            </span>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20, alignItems: "start" }}>
        <div className="card">
          <h2 style={{ marginBottom: 12 }}>Recent jobs</h2>
          {data.recentJobs.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>No jobs yet.</p>
          ) : (
            <div className="table-wrap" style={{ boxShadow: "none", border: "none" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Category</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Results</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentJobs.map((j) => (
                    <tr key={j._id}>
                      <td>{j.owner?.email ?? "—"}</td>
                      <td>
                        {j.search.category}
                        {j.search.subCategory ? ` / ${j.search.subCategory}` : ""}
                      </td>
                      <td>{jobLocationLabel(j.search)}</td>
                      <td>
                        <span className={`badge badge-${j.status}`}>{j.status}</span>
                      </td>
                      <td>{j.resultCount}</td>
                      <td>{new Date(j.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="card">
            <h2 style={{ marginBottom: 12 }}>Recent signups</h2>
            {data.recentSignups.length === 0 ? (
              <p style={{ color: "var(--text-muted)" }}>None yet.</p>
            ) : (
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
                {data.recentSignups.map((u) => (
                  <li key={u._id} style={{ fontSize: "0.875rem" }}>
                    <div style={{ fontWeight: 600 }}>{u.name || u.email}</div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                      {u.email} · {new Date(u.createdAt).toLocaleDateString()}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0 }}>Recent activity</h2>
              <Link href="/admin/activity" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
                View all →
              </Link>
            </div>
            {data.recentActivity.length === 0 ? (
              <p style={{ color: "var(--text-muted)" }}>Nothing logged yet.</p>
            ) : (
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
                {data.recentActivity.map((a) => (
                  <li key={a._id} style={{ fontSize: "0.875rem" }}>
                    <div>
                      <strong>{actorLabel(a.actor)}</strong> — {a.action}
                    </div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                      {new Date(a.createdAt).toLocaleString()}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
