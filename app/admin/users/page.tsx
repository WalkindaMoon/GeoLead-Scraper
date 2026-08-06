"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/apiFetch";

type FeaturesState = {
  allowFreeTier: boolean;
  allowPaidTier: boolean;
  allowOwnerEnrichment: boolean;
  allowedFields: string[];
  maxResultsPerJob: number;
  maxConcurrentJobs: number;
  rateLimitJobsPerDay: number;
};

type UserRow = {
  id: string;
  email: string;
  role: "admin" | "customer";
  status: "active" | "suspended" | "invited";
  name?: string;
  creditBalance: { free: number; paid: number };
  features: FeaturesState;
};

type ApiUser = Omit<UserRow, "id"> & { _id: string };

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [newUser, setNewUser] = useState({
    email: "",
    password: "",
    name: "",
    role: "customer" as "admin" | "customer",
  });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiFetch("/api/admin/users");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load users");
      setUsers((data.users as ApiUser[]).map((u) => ({ ...u, id: u._id })));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const res = await apiFetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create user");
      setNewUser({ email: "", password: "", name: "", role: "customer" });
      await load();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Failed to create user");
    } finally {
      setCreating(false);
    }
  }

  async function handleSave(user: UserRow) {
    await apiFetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: user.status,
        creditBalance: user.creditBalance,
        features: user.features,
      }),
    });
    await load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this user? This cannot be undone.")) return;
    await apiFetch(`/api/admin/users/${id}`, { method: "DELETE" });
    await load();
  }

  function openResetModal(user: UserRow) {
    setResetTarget(user);
    setResetPassword("");
    setResetError(null);
    setResetSuccess(false);
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPassword.length < 8) {
      setResetError("Password must be at least 8 characters");
      return;
    }
    setResetting(true);
    setResetError(null);
    try {
      const res = await apiFetch(`/api/admin/users/${resetTarget.id}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: resetPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to reset password");
      setResetSuccess(true);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : "Failed to reset password");
    } finally {
      setResetting(false);
    }
  }

  function updateUser(id: string, patch: Partial<UserRow>) {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h1>Users</h1>

      <form
        onSubmit={handleCreate}
        className="card"
        style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 24, flexWrap: "wrap" }}
      >
        <input
          placeholder="Email"
          type="email"
          required
          value={newUser.email}
          onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
        />
        <input
          placeholder="Temp password (min 8 chars)"
          type="password"
          required
          minLength={8}
          value={newUser.password}
          onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
        />
        <input
          placeholder="Name"
          value={newUser.name}
          onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
        />
        <select
          value={newUser.role}
          onChange={(e) => setNewUser({ ...newUser, role: e.target.value as "admin" | "customer" })}
        >
          <option value="customer">Customer</option>
          <option value="admin">Admin</option>
        </select>
        <button type="submit" className="btn btn-primary" disabled={creating}>
          {creating ? "Creating…" : "+ Create user"}
        </button>
        {createError && <span style={{ color: "var(--danger)" }}>{createError}</span>}
      </form>

      {loadError && <p style={{ color: "var(--danger)" }}>{loadError}</p>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Free credits</th>
              <th>Paid credits</th>
              <th>Free tier</th>
              <th>Paid tier</th>
              <th>Max results/job</th>
              <th>Concurrent jobs</th>
              <th>Jobs/day</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.email}</td>
                <td>
                  <span className={`badge badge-${u.role === "admin" ? "paid" : "free"}`}>{u.role}</span>
                </td>
                <td>
                  <select
                    value={u.status}
                    onChange={(e) => updateUser(u.id, { status: e.target.value as UserRow["status"] })}
                  >
                    <option value="active">active</option>
                    <option value="suspended">suspended</option>
                    <option value="invited">invited</option>
                  </select>
                </td>
                <td>
                  <input
                    type="number"
                    min={0}
                    style={{ width: 70 }}
                    value={u.creditBalance.free}
                    onChange={(e) =>
                      updateUser(u.id, { creditBalance: { ...u.creditBalance, free: Number(e.target.value) } })
                    }
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={0}
                    style={{ width: 70 }}
                    value={u.creditBalance.paid}
                    onChange={(e) =>
                      updateUser(u.id, { creditBalance: { ...u.creditBalance, paid: Number(e.target.value) } })
                    }
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    checked={u.features.allowFreeTier}
                    onChange={(e) =>
                      updateUser(u.id, { features: { ...u.features, allowFreeTier: e.target.checked } })
                    }
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    checked={u.features.allowPaidTier}
                    onChange={(e) =>
                      updateUser(u.id, { features: { ...u.features, allowPaidTier: e.target.checked } })
                    }
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={1}
                    style={{ width: 70 }}
                    value={u.features.maxResultsPerJob}
                    onChange={(e) =>
                      updateUser(u.id, {
                        features: { ...u.features, maxResultsPerJob: Number(e.target.value) },
                      })
                    }
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={1}
                    style={{ width: 60 }}
                    value={u.features.maxConcurrentJobs}
                    onChange={(e) =>
                      updateUser(u.id, {
                        features: { ...u.features, maxConcurrentJobs: Number(e.target.value) },
                      })
                    }
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={0}
                    style={{ width: 60 }}
                    value={u.features.rateLimitJobsPerDay}
                    onChange={(e) =>
                      updateUser(u.id, {
                        features: { ...u.features, rateLimitJobsPerDay: Number(e.target.value) },
                      })
                    }
                  />
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleSave(u)}>
                    Save
                  </button>{" "}
                  <button className="btn btn-secondary btn-sm" onClick={() => openResetModal(u)}>
                    Reset password
                  </button>{" "}
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(u.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {resetTarget && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
          }}
          onClick={() => setResetTarget(null)}
        >
          <div className="card" style={{ width: 360 }} onClick={(e) => e.stopPropagation()}>
            <h2>Reset password</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: 12 }}>
              For {resetTarget.email}. They&apos;ll be signed out everywhere and need this new password to log
              back in.
            </p>
            <form onSubmit={handleResetPassword} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <label className="field">
                New password
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                />
              </label>
              {resetError && <p style={{ color: "var(--danger)", margin: 0, fontSize: "0.875rem" }}>{resetError}</p>}
              {resetSuccess && (
                <p style={{ color: "var(--success)", margin: 0, fontSize: "0.875rem" }}>Password reset.</p>
              )}
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setResetTarget(null)}>
                  Close
                </button>
                <button type="submit" className="btn btn-primary" disabled={resetting}>
                  {resetting ? "Resetting…" : "Reset password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
