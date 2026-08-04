"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/apiFetch";

type CategoryRow = {
  _id: string;
  value: string;
  label: string;
  subCategories: string[];
  active: boolean;
};

export default function CategoryManager() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newLabel, setNewLabel] = useState("");
  const [newSubCategories, setNewSubCategories] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/api/admin/categories");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load categories");
      setCategories(data.categories ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      const subCategories = newSubCategories
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiFetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newLabel.trim(), subCategories }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create category");
      setNewLabel("");
      setNewSubCategories("");
      await load();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Failed to create category");
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(cat: CategoryRow) {
    await apiFetch(`/api/admin/categories/${cat._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !cat.active }),
    });
    await load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this category? Existing jobs that used it are unaffected.")) return;
    await apiFetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    await load();
  }

  if (loading) return <p style={{ color: "var(--text-muted)" }}>Loading…</p>;

  return (
    <div className="card">
      <h2>Business Categories</h2>
      <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: 14 }}>
        These populate the category dropdown customers see when starting a job. Sub-categories are optional and
        comma-separated.
      </p>

      <form onSubmit={handleCreate} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        <input
          type="text"
          placeholder="Category name, e.g. Travel Agent"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          style={{ flex: 1, minWidth: 180 }}
        />
        <input
          type="text"
          placeholder="Sub-categories, comma-separated (optional)"
          value={newSubCategories}
          onChange={(e) => setNewSubCategories(e.target.value)}
          style={{ flex: 1, minWidth: 220 }}
        />
        <button type="submit" className="btn btn-primary" disabled={creating}>
          {creating ? "Adding…" : "+ Add category"}
        </button>
      </form>
      {createError && <p style={{ color: "var(--danger)", marginBottom: 12 }}>{createError}</p>}
      {error && <p style={{ color: "var(--danger)", marginBottom: 12 }}>{error}</p>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Sub-categories</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c._id}>
                <td>{c.label}</td>
                <td style={{ color: "var(--text-muted)", fontSize: "0.8125rem" }}>
                  {c.subCategories.length > 0 ? c.subCategories.join(", ") : "—"}
                </td>
                <td>
                  <span className={`badge badge-${c.active ? "done" : "cancelled"}`}>
                    {c.active ? "active" : "hidden"}
                  </span>
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => toggleActive(c)}>
                    {c.active ? "Hide" : "Unhide"}
                  </button>{" "}
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c._id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
