"use client";

import { useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/apiFetch";

type MeResponse = {
  email: string;
  role: "admin" | "customer";
  name?: string;
  creditBalance: { free: number; paid: number };
};

export default function SettingsPanel() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    apiFetch("/api/me")
      .then((res) => res.json())
      .then((data) => setMe(data.user ?? null))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation don't match");
      return;
    }

    setSaving(true);
    try {
      const res = await apiFetch("/api/me/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to change password");
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 480 }}>
      <div className="card">
        <h2>Account</h2>
        {me ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.9rem" }}>
            <div>
              <strong>Email:</strong> {me.email}
            </div>
            <div>
              <strong>Role:</strong> <span className={`badge badge-${me.role === "admin" ? "paid" : "free"}`}>{me.role}</span>
            </div>
            {me.role === "customer" && (
              <div style={{ marginTop: 4, color: "var(--text-muted)" }}>
                Credits — free: {me.creditBalance.free}, paid: {me.creditBalance.paid}
              </div>
            )}
          </div>
        ) : (
          <p style={{ color: "var(--text-muted)" }}>Loading…</p>
        )}
      </div>

      <div className="card">
        <h2>Change password</h2>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label className="field">
            Current password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </label>
          <label className="field">
            New password
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <label className="field">
            Confirm new password
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>
          {error && <p style={{ color: "var(--danger)", margin: 0, fontSize: "0.875rem" }}>{error}</p>}
          {success && (
            <p style={{ color: "var(--success)", margin: 0, fontSize: "0.875rem" }}>
              Password changed. Other sessions have been signed out.
            </p>
          )}
          <button type="submit" className="btn btn-primary" disabled={saving} style={{ alignSelf: "flex-start" }}>
            {saving ? "Saving…" : "Change password"}
          </button>
        </form>
      </div>
    </div>
  );
}
