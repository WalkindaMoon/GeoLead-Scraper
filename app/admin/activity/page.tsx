"use client";

import { useEffect, useState, type CSSProperties } from "react";

type LogRow = {
  _id: string;
  actor?: { email?: string; role?: string } | string;
  action: string;
  target?: string;
  meta?: unknown;
  ip?: string;
  createdAt: string;
};

const th: CSSProperties = { textAlign: "left", borderBottom: "1px solid #ddd", padding: 8 };
const td: CSSProperties = { padding: 8, borderBottom: "1px solid #eee" };

function actorLabel(actor: LogRow["actor"]): string {
  if (!actor) return "system";
  if (typeof actor === "string") return actor;
  return actor.email ?? "unknown";
}

export default function AdminActivityPage() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/activity")
      .then((res) => res.json())
      .then((data) => setLogs(data.logs ?? []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h1>Activity</h1>
      {logs.length === 0 ? (
        <p>Nothing logged yet.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={th}>When</th>
              <th style={th}>Actor</th>
              <th style={th}>Action</th>
              <th style={th}>Target</th>
              <th style={th}>IP</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l._id}>
                <td style={td}>{new Date(l.createdAt).toLocaleString()}</td>
                <td style={td}>{actorLabel(l.actor)}</td>
                <td style={td}>{l.action}</td>
                <td style={td}>{l.target ?? "—"}</td>
                <td style={td}>{l.ip ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
