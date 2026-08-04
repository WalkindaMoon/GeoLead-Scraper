"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";

type LogRow = {
  _id: string;
  actor?: { email?: string; role?: string } | string;
  action: string;
  target?: string;
  meta?: unknown;
  ip?: string;
  createdAt: string;
};

function actorLabel(actor: LogRow["actor"]): string {
  if (!actor) return "system";
  if (typeof actor === "string") return actor;
  return actor.email ?? "unknown";
}

export default function AdminActivityPage() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/admin/activity")
      .then((res) => res.json())
      .then((data) => setLogs(data.logs ?? []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h1>Activity</h1>
      {logs.length === 0 ? (
        <div className="card">
          <p>Nothing logged yet.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Target</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l._id}>
                  <td>{new Date(l.createdAt).toLocaleString()}</td>
                  <td>{actorLabel(l.actor)}</td>
                  <td>{l.action}</td>
                  <td>{l.target ?? "—"}</td>
                  <td>{l.ip ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
