"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/apiFetch";

type EventRow = {
  _id: string;
  type: "signup" | "login";
  outcome: "success" | "failed" | "blocked" | "rate_limited";
  ip?: string;
  deviceId?: string;
  email?: string;
  countryCode?: string;
  reason?: string;
  createdAt: string;
};

type BlockRow = {
  _id: string;
  type: "ip" | "device" | "email" | "country";
  value: string;
  reason: string;
  source: "auto" | "admin";
  createdBy?: { email?: string };
  createdAt: string;
  expiresAt?: string;
};

const OUTCOME_BADGE: Record<EventRow["outcome"], string> = {
  success: "done",
  failed: "failed",
  blocked: "failed",
  rate_limited: "pending",
};

export default function AdminSecurityPage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [blocks, setBlocks] = useState<BlockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({ type: "ip", value: "", reason: "", durationHours: "" });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/api/admin/security");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load security data");
      setEvents(data.events ?? []);
      setBlocks(data.blocks ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load security data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleBlock(e: FormEvent) {
    e.preventDefault();
    if (!form.value.trim() || !form.reason.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      const res = await apiFetch("/api/admin/security/block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: form.type,
          value: form.value.trim(),
          reason: form.reason.trim(),
          durationHours: form.durationHours ? Number(form.durationHours) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create block");
      setForm({ type: "ip", value: "", reason: "", durationHours: "" });
      await load();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Failed to create block");
    } finally {
      setCreating(false);
    }
  }

  async function handleUnblock(id: string) {
    if (!confirm("Remove this block?")) return;
    await apiFetch(`/api/admin/security/block/${id}`, { method: "DELETE" });
    await load();
  }

  if (loading) return <p>Loading…</p>;

  const flaggedCount = events.filter((e) => e.outcome !== "success").length;

  return (
    <div>
      <h1>Security</h1>
      <p style={{ color: "var(--text-muted)", marginBottom: 20 }}>
        Signup and login attempts, and IP/device/email/country blocks — auto-blocks are temporary (1 hour);
        blocks you add here can be permanent.
      </p>
      {error && <p style={{ color: "var(--danger)" }}>{error}</p>}

      <div
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14, marginBottom: 24 }}
      >
        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.8125rem", marginBottom: 4 }}>
            Flagged events (last 100)
          </div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800 }}>{flaggedCount}</div>
        </div>
        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.8125rem", marginBottom: 4 }}>Active blocks</div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800 }}>{blocks.length}</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24, maxWidth: 560 }}>
        <h2 style={{ marginBottom: 12 }}>Add a manual block</h2>
        <form onSubmit={handleBlock} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="ip">IP address</option>
              <option value="device">Device</option>
              <option value="email">Email</option>
              <option value="country">Country code</option>
            </select>
            <input
              placeholder={form.type === "country" ? "e.g. BD" : "Value to block"}
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              style={{ flex: 1, minWidth: 160 }}
            />
          </div>
          <input
            placeholder="Reason"
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
          />
          <input
            type="number"
            min={0}
            placeholder="Duration in hours (blank = permanent)"
            value={form.durationHours}
            onChange={(e) => setForm({ ...form, durationHours: e.target.value })}
          />
          {createError && <p style={{ color: "var(--danger)", margin: 0, fontSize: "0.875rem" }}>{createError}</p>}
          <button type="submit" className="btn btn-primary btn-sm" disabled={creating} style={{ alignSelf: "start" }}>
            {creating ? "Adding…" : "Add block"}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ marginBottom: 12 }}>Current blocks</h2>
        {blocks.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>Nothing currently blocked.</p>
        ) : (
          <div className="table-wrap" style={{ boxShadow: "none", border: "none" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Value</th>
                  <th>Reason</th>
                  <th>Source</th>
                  <th>Expires</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {blocks.map((b) => (
                  <tr key={b._id}>
                    <td>{b.type}</td>
                    <td>{b.value}</td>
                    <td>{b.reason}</td>
                    <td>
                      <span className={`badge badge-${b.source === "auto" ? "pending" : "paid"}`}>
                        {b.source === "admin" && b.createdBy?.email ? b.createdBy.email : b.source}
                      </span>
                    </td>
                    <td>{b.expiresAt ? new Date(b.expiresAt).toLocaleString() : "Never"}</td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleUnblock(b._id)}>
                        Unblock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h2 style={{ marginBottom: 12 }}>Recent signup &amp; login activity</h2>
        {events.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>Nothing logged yet.</p>
        ) : (
          <div className="table-wrap" style={{ boxShadow: "none", border: "none" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Type</th>
                  <th>Outcome</th>
                  <th>Email</th>
                  <th>IP</th>
                  <th>Country</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e._id}>
                    <td>{new Date(e.createdAt).toLocaleString()}</td>
                    <td>{e.type}</td>
                    <td>
                      <span className={`badge badge-${OUTCOME_BADGE[e.outcome]}`}>{e.outcome}</span>
                    </td>
                    <td>{e.email ?? "—"}</td>
                    <td>{e.ip ?? "—"}</td>
                    <td>{e.countryCode ?? "—"}</td>
                    <td>{e.reason ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
