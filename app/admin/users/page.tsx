"use client";

import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from "react";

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

const th: CSSProperties = { textAlign: "left", borderBottom: "1px solid #ddd", padding: 8 };
const td: CSSProperties = { padding: 8, borderBottom: "1px solid #eee", verticalAlign: "middle" };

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

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/admin/users");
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
      const res = await fetch("/api/admin/users", {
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
    await fetch(`/api/admin/users/${user.id}`, {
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
    await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    await load();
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
        <button type="submit" disabled={creating}>
          {creating ? "Creating…" : "Create user"}
        </button>
        {createError && <span style={{ color: "crimson" }}>{createError}</span>}
      </form>

      {loadError && <p style={{ color: "crimson" }}>{loadError}</p>}

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={th}>Email</th>
            <th style={th}>Role</th>
            <th style={th}>Status</th>
            <th style={th}>Free credits</th>
            <th style={th}>Paid credits</th>
            <th style={th}>Free tier</th>
            <th style={th}>Paid tier</th>
            <th style={th}>Max results/job</th>
            <th style={th}></th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td style={td}>{u.email}</td>
              <td style={td}>{u.role}</td>
              <td style={td}>
                <select
                  value={u.status}
                  onChange={(e) => updateUser(u.id, { status: e.target.value as UserRow["status"] })}
                >
                  <option value="active">active</option>
                  <option value="suspended">suspended</option>
                  <option value="invited">invited</option>
                </select>
              </td>
              <td style={td}>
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
              <td style={td}>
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
              <td style={td}>
                <input
                  type="checkbox"
                  checked={u.features.allowFreeTier}
                  onChange={(e) =>
                    updateUser(u.id, { features: { ...u.features, allowFreeTier: e.target.checked } })
                  }
                />
              </td>
              <td style={td}>
                <input
                  type="checkbox"
                  checked={u.features.allowPaidTier}
                  onChange={(e) =>
                    updateUser(u.id, { features: { ...u.features, allowPaidTier: e.target.checked } })
                  }
                />
              </td>
              <td style={td}>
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
              <td style={td}>
                <button onClick={() => handleSave(u)}>Save</button>{" "}
                <button onClick={() => handleDelete(u.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
