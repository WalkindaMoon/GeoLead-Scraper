"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";

type LeadRow = {
  _id: string;
  serialNumber?: number;
  businessName?: string;
  category?: string;
  address?: string;
  road?: string;
  city?: string;
  postcode?: string;
  subcontinentalGrocery?: boolean;
  phone?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
  googleMapsUrl?: string;
  createdAt: string;
  ownerInfo?: { email?: string; name?: string };
};

type Filters = {
  address: string;
  road: string;
  city: string;
  category: string;
  subcontinental: "" | "true" | "false";
  keyword: string;
  serialFrom: string;
  serialTo: string;
};

const EMPTY_FILTERS: Filters = {
  address: "",
  road: "",
  city: "",
  category: "",
  subcontinental: "",
  keyword: "",
  serialFrom: "",
  serialTo: "",
};
const PAGE_SIZES = [10, 25, 50, 100] as const;

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(EMPTY_FILTERS);

  const [categories, setCategories] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [exporting, setExporting] = useState<"selected" | "filtered" | null>(null);

  useEffect(() => {
    apiFetch("/api/admin/leads/filters")
      .then((res) => res.json())
      .then((data) => {
        setCategories(data.categories ?? []);
        setCities(data.cities ?? []);
      })
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));
      if (appliedFilters.address) params.set("address", appliedFilters.address);
      if (appliedFilters.road) params.set("road", appliedFilters.road);
      if (appliedFilters.city) params.set("city", appliedFilters.city);
      if (appliedFilters.category) params.set("category", appliedFilters.category);
      if (appliedFilters.subcontinental) params.set("subcontinental", appliedFilters.subcontinental);
      if (appliedFilters.keyword) params.set("keyword", appliedFilters.keyword);
      if (appliedFilters.serialFrom) params.set("serialFrom", appliedFilters.serialFrom);
      if (appliedFilters.serialTo) params.set("serialTo", appliedFilters.serialTo);

      const res = await apiFetch(`/api/admin/leads?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load leads");
      setLeads(data.leads ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load leads");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, appliedFilters]);

  useEffect(() => {
    load();
  }, [load]);

  function applyFilters() {
    setPage(1);
    setAppliedFilters(filters);
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
    setPage(1);
    setAppliedFilters(EMPTY_FILTERS);
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllOnPage() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      leads.forEach((l) => next.add(l._id));
      return next;
    });
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  async function exportSelected(format: "csv" | "xlsx") {
    if (selectedIds.size === 0) return;
    setExporting("selected");
    try {
      const res = await apiFetch("/api/admin/leads/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, mode: "selected", ids: Array.from(selectedIds) }),
      });
      if (!res.ok) throw new Error("Export failed");
      downloadBlob(await res.blob(), `geolead-selected-leads.${format}`);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(null);
    }
  }

  async function exportAllMatching(format: "csv" | "xlsx") {
    setExporting("filtered");
    try {
      const res = await apiFetch("/api/admin/leads/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          mode: "filtered",
          filters: {
            address: appliedFilters.address || undefined,
            road: appliedFilters.road || undefined,
            city: appliedFilters.city || undefined,
            category: appliedFilters.category || undefined,
            subcontinental: appliedFilters.subcontinental || undefined,
            keyword: appliedFilters.keyword || undefined,
            serialFrom: appliedFilters.serialFrom ? Number(appliedFilters.serialFrom) : undefined,
            serialTo: appliedFilters.serialTo ? Number(appliedFilters.serialTo) : undefined,
          },
        }),
      });
      if (!res.ok) throw new Error("Export failed");
      downloadBlob(await res.blob(), `geolead-all-leads.${format}`);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(null);
    }
  }

  const allOnPageSelected = leads.length > 0 && leads.every((l) => selectedIds.has(l._id));

  return (
    <div>
      <h1>Scraped Leads</h1>
      <p style={{ color: "var(--text-muted)", marginBottom: 16 }}>
        Every lead scraped across all customers — {total.toLocaleString()} total.
      </p>

      <div className="card" style={{ marginBottom: 16, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "end" }}>
        <label className="field" style={{ minWidth: 100 }}>
          Serial from
          <input
            type="number"
            min={1}
            value={filters.serialFrom}
            onChange={(e) => setFilters({ ...filters, serialFrom: e.target.value })}
            placeholder="e.g. 3342"
          />
        </label>
        <label className="field" style={{ minWidth: 100 }}>
          Serial to
          <input
            type="number"
            min={1}
            value={filters.serialTo}
            onChange={(e) => setFilters({ ...filters, serialTo: e.target.value })}
            placeholder="optional"
          />
        </label>
        <label className="field" style={{ minWidth: 160 }}>
          Address
          <input
            value={filters.address}
            onChange={(e) => setFilters({ ...filters, address: e.target.value })}
            placeholder="search address…"
          />
        </label>
        <label className="field" style={{ minWidth: 140 }}>
          Road
          <input
            value={filters.road}
            onChange={(e) => setFilters({ ...filters, road: e.target.value })}
            placeholder="search road…"
          />
        </label>
        <label className="field" style={{ minWidth: 140 }}>
          City
          <input list="admin-leads-cities" value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })} placeholder="search city…" />
          <datalist id="admin-leads-cities">
            {cities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label className="field" style={{ minWidth: 180 }}>
          Category (exact)
          <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="field" style={{ minWidth: 220 }}>
          Keyword (category or business name)
          <input
            value={filters.keyword}
            onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
            placeholder="e.g. grocery, restaurant, halal…"
          />
        </label>
        <label className="field" style={{ minWidth: 200 }}>
          Sub-continental business?
          <select
            value={filters.subcontinental}
            onChange={(e) => setFilters({ ...filters, subcontinental: e.target.value as Filters["subcontinental"] })}
          >
            <option value="">All</option>
            <option value="true">Sub-continental business only</option>
            <option value="false">Non-subcontinental only</option>
          </select>
        </label>
        <button className="btn btn-primary" onClick={applyFilters}>
          Apply filters
        </button>
        <button className="btn btn-secondary" onClick={clearFilters}>
          Clear
        </button>
      </div>

      <div className="card" style={{ marginBottom: 16, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span>{selectedIds.size} selected</span>
        <button className="btn btn-secondary btn-sm" onClick={selectAllOnPage}>
          Select all on this page
        </button>
        <button className="btn btn-secondary btn-sm" onClick={clearSelection} disabled={selectedIds.size === 0}>
          Clear selection
        </button>
        <span style={{ marginLeft: "auto" }} />
        <button
          className="btn btn-secondary btn-sm"
          disabled={selectedIds.size === 0 || exporting !== null}
          onClick={() => exportSelected("csv")}
        >
          {exporting === "selected" ? "Exporting…" : "Export selected (CSV)"}
        </button>
        <button
          className="btn btn-secondary btn-sm"
          disabled={selectedIds.size === 0 || exporting !== null}
          onClick={() => exportSelected("xlsx")}
        >
          Export selected (XLSX)
        </button>
        <button className="btn btn-primary btn-sm" disabled={exporting !== null} onClick={() => exportAllMatching("csv")}>
          {exporting === "filtered" ? "Exporting…" : `Export all matching (${total.toLocaleString()}) — CSV`}
        </button>
        <button className="btn btn-primary btn-sm" disabled={exporting !== null} onClick={() => exportAllMatching("xlsx")}>
          Export all matching — XLSX
        </button>
      </div>

      {loadError && <p style={{ color: "var(--danger)" }}>{loadError}</p>}

      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>
                  <input type="checkbox" checked={allOnPageSelected} onChange={() => (allOnPageSelected ? clearSelection() : selectAllOnPage())} />
                </th>
                <th>Serial</th>
                <th>Business</th>
                <th>Category</th>
                <th>Sub-continental Business?</th>
                <th>Road</th>
                <th>City</th>
                <th>State (Postcode)</th>
                <th>Phone</th>
                <th>Scraped By</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l._id} style={l.subcontinentalGrocery ? { background: "rgba(34,197,94,0.12)" } : undefined}>
                  <td>
                    <input type="checkbox" checked={selectedIds.has(l._id)} onChange={() => toggleRow(l._id)} />
                  </td>
                  <td>{l.serialNumber ?? "—"}</td>
                  <td>{l.businessName ?? "—"}</td>
                  <td>{l.category ?? "—"}</td>
                  <td>{l.subcontinentalGrocery ? "Yes" : "No"}</td>
                  <td>{l.road ?? "—"}</td>
                  <td>{l.city ?? "—"}</td>
                  <td>{l.postcode ?? "—"}</td>
                  <td>{l.phone ?? "—"}</td>
                  <td>{l.ownerInfo?.name ?? l.ownerInfo?.email ?? "—"}</td>
                  <td>{new Date(l.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {leads.length === 0 && (
                <tr>
                  <td colSpan={11} style={{ textAlign: "center", color: "var(--text-muted)" }}>
                    No leads match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 16, flexWrap: "wrap" }}>
        <label className="field" style={{ display: "flex", flexDirection: "row", gap: 6, alignItems: "center" }}>
          Per page
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value) as (typeof PAGE_SIZES)[number]);
              setPage(1);
            }}
          >
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          ← Prev
        </button>
        <span>
          Page {page} of {totalPages}
        </span>
        <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
          Next →
        </button>
      </div>
    </div>
  );
}
