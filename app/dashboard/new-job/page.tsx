"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ALL_SCRAPE_FIELDS, FIELD_LABELS, type ScrapeField } from "@/lib/scrape/fields";

const MapPicker = dynamic(() => import("./MapPicker"), { ssr: false });

type Category = { value: string; label: string; subCategories?: string[] };

type Features = {
  allowFreeTier: boolean;
  allowPaidTier: boolean;
  allowedFields: string[];
  allowOwnerEnrichment: boolean;
  maxResultsPerJob: number;
  maxConcurrentJobs: number;
  rateLimitJobsPerDay: number;
};

type CreditBalance = { free: number; paid: number };

const DEFAULT_CENTER = { lat: 51.5074, lng: -0.1278 }; // London

export default function NewJobPage() {
  const router = useRouter();
  const [features, setFeatures] = useState<Features | null>(null);
  const [creditBalance, setCreditBalance] = useState<CreditBalance | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [tier, setTier] = useState<"free" | "paid">("free");
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [radiusMeters, setRadiusMeters] = useState(2000);
  const [category, setCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [selectedFields, setSelectedFields] = useState<ScrapeField[]>(["businessName", "address", "phone"]);
  const [enrichmentRequested, setEnrichmentRequested] = useState(false);
  const [maxResults, setMaxResults] = useState(50);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [locationQuery, setLocationQuery] = useState("");
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeResults, setGeocodeResults] = useState<{ lat: number; lng: number; displayName: string }[]>([]);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [meRes, catRes] = await Promise.all([fetch("/api/me"), fetch("/api/categories")]);
    const me = await meRes.json();
    const cats = await catRes.json();
    setFeatures(me.user?.features ?? null);
    setCreditBalance(me.user?.creditBalance ?? null);
    setCategories(cats.categories ?? []);
    if (me.user?.features?.maxResultsPerJob) {
      setMaxResults(Math.min(50, me.user.features.maxResultsPerJob));
    }
    if (!me.user?.features?.allowFreeTier && me.user?.features?.allowPaidTier) {
      setTier("paid");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const availableFields = useMemo(() => {
    if (!features || features.allowedFields.length === 0) return ALL_SCRAPE_FIELDS;
    return ALL_SCRAPE_FIELDS.filter((f) => features.allowedFields.includes(f));
  }, [features]);

  const currentCategory = categories.find((c) => c.value === category);

  function toggleField(field: ScrapeField) {
    setSelectedFields((prev) => (prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]));
  }

  async function handleLocationSearch(e: FormEvent) {
    e.preventDefault();
    if (!locationQuery.trim()) return;
    setGeocoding(true);
    setGeocodeError(null);
    setGeocodeResults([]);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(locationQuery.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Location search failed");
      if (!data.results || data.results.length === 0) {
        setGeocodeError("No matching location found — try a different search");
        return;
      }
      if (data.results.length === 1) {
        setCenter({ lat: data.results[0].lat, lng: data.results[0].lng });
      } else {
        setGeocodeResults(data.results);
      }
    } catch (err) {
      setGeocodeError(err instanceof Error ? err.message : "Location search failed");
    } finally {
      setGeocoding(false);
    }
  }

  function pickGeocodeResult(result: { lat: number; lng: number }) {
    setCenter({ lat: result.lat, lng: result.lng });
    setGeocodeResults([]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!category) {
      setError("Pick a category");
      return;
    }
    if (selectedFields.length === 0) {
      setError("Pick at least one field");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tier,
          search: { mode: "area", category, subCategory: subCategory || undefined, center, radiusMeters },
          requestedFields: selectedFields,
          enrichmentRequested,
          maxResults,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create job");
      router.push(`/dashboard/jobs/${data.job._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create job");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p>Loading…</p>;

  if (features && !features.allowFreeTier && !features.allowPaidTier) {
    return <p>Scraping isn&apos;t enabled for your account yet — contact your admin.</p>;
  }

  return (
    <div style={{ maxWidth: 720 }}>
      <h1>New scrape job</h1>
      {creditBalance && (
        <p style={{ color: "#666" }}>
          Credits — free: {creditBalance.free}, paid: {creditBalance.paid}
        </p>
      )}
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {features?.allowFreeTier && features?.allowPaidTier && (
          <label>
            Tier
            <select value={tier} onChange={(e) => setTier(e.target.value as "free" | "paid")}>
              <option value="free">Free — Google Maps scrape</option>
              <option value="paid">Paid — Google Places API (uses paid credits)</option>
            </select>
          </label>
        )}

        <div>
          <label>Search area</label>
          <div style={{ display: "flex", gap: 8, marginTop: 4, marginBottom: 8 }}>
            <input
              type="text"
              placeholder="Type a location, e.g. &quot;Manchester, UK&quot; or a postcode"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleLocationSearch(e);
              }}
              style={{ flex: 1 }}
            />
            <button type="button" onClick={handleLocationSearch} disabled={geocoding}>
              {geocoding ? "Searching…" : "Search"}
            </button>
          </div>
          {geocodeError && <p style={{ color: "crimson", marginTop: 0 }}>{geocodeError}</p>}
          {geocodeResults.length > 0 && (
            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 8px", border: "1px solid #ddd" }}>
              {geocodeResults.map((r, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => pickGeocodeResult(r)}
                    style={{ display: "block", width: "100%", textAlign: "left", padding: 8 }}
                  >
                    {r.displayName}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p style={{ color: "#666", marginTop: 0, fontSize: 13 }}>
            Or click the map directly to move the pin.
          </p>
          <MapPicker center={center} radiusMeters={radiusMeters} onChange={setCenter} />
          <label style={{ display: "block", marginTop: 8 }}>
            Radius: {(radiusMeters / 1000).toFixed(1)} km
            <input
              type="range"
              min={200}
              max={20000}
              step={200}
              value={radiusMeters}
              onChange={(e) => setRadiusMeters(Number(e.target.value))}
              style={{ width: "100%" }}
            />
          </label>
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <label style={{ flex: 1 }}>
            Category
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSubCategory("");
              }}
              required
            >
              <option value="">Select…</option>
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label style={{ flex: 1 }}>
            Sub-category
            <select
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
              disabled={!currentCategory?.subCategories?.length}
            >
              <option value="">Any</option>
              {currentCategory?.subCategories?.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>

        <fieldset>
          <legend>Data fields</legend>
          {availableFields.map((field) => (
            <label key={field} style={{ display: "block" }}>
              <input
                type="checkbox"
                checked={selectedFields.includes(field)}
                onChange={() => toggleField(field)}
              />{" "}
              {FIELD_LABELS[field]}
            </label>
          ))}
        </fieldset>

        {features?.allowOwnerEnrichment && (
          <label>
            <input
              type="checkbox"
              checked={enrichmentRequested}
              onChange={(e) => setEnrichmentRequested(e.target.checked)}
            />{" "}
            Try to find owner contact details (best-effort, AI-assisted — not guaranteed)
          </label>
        )}

        <label>
          Max results
          <input
            type="number"
            min={1}
            max={features?.maxResultsPerJob ?? 100}
            value={maxResults}
            onChange={(e) => setMaxResults(Number(e.target.value))}
          />
          {features && <span> (account limit: {features.maxResultsPerJob})</span>}
        </label>

        {error && <p style={{ color: "crimson" }}>{error}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? "Starting…" : "Start job"}
        </button>
      </form>
    </div>
  );
}
