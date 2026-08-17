"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ALL_SCRAPE_FIELDS, FIELD_LABELS, type ScrapeField } from "@/lib/scrape/fields";
import type { GeocodeResult } from "@/app/api/geocode/route";
import { COUNTRIES } from "@/lib/geo/countries";
import { STATES_BY_COUNTRY } from "@/lib/geo/states";
import { apiFetch } from "@/lib/apiFetch";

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

  const [country, setCountry] = useState("");
  const [stateRegion, setStateRegion] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeResults, setGeocodeResults] = useState<GeocodeResult[]>([]);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);
  const [selectedLocationLabel, setSelectedLocationLabel] = useState<string | null>(null);
  const [selectedDisplayName, setSelectedDisplayName] = useState<string | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const statesForCountry = country ? STATES_BY_COUNTRY[country] : undefined;

  const load = useCallback(async () => {
    const [meRes, catRes] = await Promise.all([apiFetch("/api/me"), apiFetch("/api/categories")]);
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

  // Country/state narrow the search rather than replacing it — the actual
  // geocoder call is still one free-text query built from all three, e.g.
  // "Plaistow, New York, United States". This matters most for the US/Canada/
  // Australia, where a place name (Springfield, Manhattan, ...) is ambiguous
  // across states but a free-text neighbourhood/borough name like "Plaistow"
  // usually isn't a recognized "city" in Nominatim's stricter structured
  // search — so building one combined text query is more reliable than
  // Nominatim's structured city/state/country parameters.
  const buildLocationQuery = useCallback(() => {
    return [locationQuery.trim(), stateRegion.trim(), country].filter(Boolean).join(", ");
  }, [locationQuery, stateRegion, country]);

  const runGeocodeSearch = useCallback(async (query: string) => {
    if (query.trim().length < 3) {
      setGeocodeResults([]);
      return;
    }
    setGeocoding(true);
    setGeocodeError(null);
    try {
      const res = await apiFetch(`/api/geocode?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Location search failed");
      if (!data.results || data.results.length === 0) {
        setGeocodeError(
          "No matching location found — try a neighbourhood or town name instead of just a street " +
            "(e.g. \"Upton Park\" rather than \"Green Street\")"
        );
        setGeocodeResults([]);
        return;
      }
      setGeocodeResults(data.results);
    } catch (err) {
      setGeocodeError(err instanceof Error ? err.message : "Location search failed");
    } finally {
      setGeocoding(false);
    }
  }, []);

  // Debounced search-as-you-type — waits for a pause in typing/selecting
  // (and at least 3 combined characters) before calling /api/geocode, so
  // picking somewhere like "Barking" or "New York > Manhattan" doesn't need
  // a separate button click. Manual Enter/click (handleLocationSearch below)
  // bypasses the debounce for an instant lookup. Re-fires on country/state
  // changes too, so picking a state re-narrows an area name already typed.
  useEffect(() => {
    const fullQuery = buildLocationQuery();
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    if (selectedLocationLabel && fullQuery === selectedLocationLabel) return; // just picked, don't re-search
    debounceTimer.current = setTimeout(() => {
      runGeocodeSearch(fullQuery);
    }, 500);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runGeocodeSearch is stable (useCallback, no deps)
  }, [buildLocationQuery, selectedLocationLabel]);

  function handleLocationSearch(e: FormEvent) {
    e.preventDefault();
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    runGeocodeSearch(buildLocationQuery());
  }

  function pickGeocodeResult(result: GeocodeResult) {
    setCenter({ lat: result.lat, lng: result.lng });
    setRadiusMeters(result.suggestedRadiusMeters);
    // Gates the debounce effect (compared against buildLocationQuery()'s
    // output, not the geocoder's full address) so picking a result doesn't
    // immediately trigger a redundant re-search.
    setSelectedLocationLabel(buildLocationQuery());
    setSelectedDisplayName(result.displayName);
    setGeocodeResults([]);
  }

  function clearSelection() {
    setSelectedLocationLabel(null);
    setSelectedDisplayName(null);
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
      const res = await apiFetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tier,
          search: {
            mode: "area",
            category,
            subCategory: subCategory || undefined,
            center,
            radiusMeters,
            locationLabel: selectedDisplayName ?? undefined,
          },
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
    <div style={{ maxWidth: 760 }}>
      <h1>New scrape job</h1>
      {creditBalance && (
        <p style={{ color: "var(--text-muted)", marginBottom: 16, marginTop: -8 }}>
          Credits — <strong>free: {creditBalance.free}</strong>, <strong>paid: {creditBalance.paid}</strong>
        </p>
      )}
      <form onSubmit={handleSubmit} className="card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {features?.allowFreeTier && features?.allowPaidTier && (
          <label className="field">
            Tier
            <select value={tier} onChange={(e) => setTier(e.target.value as "free" | "paid")}>
              <option value="free">Free — Google Maps scrape</option>
              <option value="paid">Paid — Google Places API (uses paid credits)</option>
            </select>
          </label>
        )}

        <div className="field" style={{ position: "relative" }}>
          Search area
          <p style={{ color: "var(--text-muted)", marginTop: 0, marginBottom: 6, fontSize: 13, fontWeight: 400 }}>
            Narrow by country/state first if the area name is common (e.g. more than one &quot;Manhattan&quot;).
          </p>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <select
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setStateRegion("");
                clearSelection();
              }}
              style={{ flex: 1 }}
            >
              <option value="">Any country</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {statesForCountry ? (
              <select
                value={stateRegion}
                onChange={(e) => {
                  setStateRegion(e.target.value);
                  clearSelection();
                }}
                style={{ flex: 1 }}
              >
                <option value="">Any state/province</option>
                {statesForCountry.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                placeholder="State/region (optional)"
                value={stateRegion}
                onChange={(e) => {
                  setStateRegion(e.target.value);
                  clearSelection();
                }}
                style={{ flex: 1 }}
              />
            )}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 4, marginBottom: 4 }}>
            <input
              type="text"
              placeholder="Town, neighbourhood, or postcode — e.g. &quot;Barking&quot;, &quot;Plaistow&quot;"
              value={locationQuery}
              onChange={(e) => {
                setLocationQuery(e.target.value);
                clearSelection();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleLocationSearch(e);
              }}
              style={{ flex: 1 }}
              autoComplete="off"
            />
            <button type="button" className="btn btn-secondary" onClick={handleLocationSearch} disabled={geocoding}>
              {geocoding ? "Searching…" : "Search"}
            </button>
          </div>
          {geocodeError && <p style={{ color: "var(--danger)", margin: 0, fontWeight: 400 }}>{geocodeError}</p>}
          {selectedDisplayName && geocodeResults.length === 0 && !geocodeError && (
            <p style={{ color: "var(--success)", margin: "0 0 8px", fontSize: 13, fontWeight: 400 }}>
              ✓ Selected: {selectedDisplayName} — radius auto-set to fit this area, adjust below if needed.
            </p>
          )}
          {geocodeResults.length > 0 && (
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                margin: "0 0 4px",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-sm)",
                overflow: "hidden",
                maxHeight: 220,
                overflowY: "auto",
                position: "absolute",
                zIndex: 10,
                width: "100%",
                background: "var(--surface)",
                boxShadow: "var(--shadow-lg)",
              }}
            >
              {geocodeResults.map((r, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => pickGeocodeResult(r)}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: 10,
                      border: "none",
                      borderBottom: i < geocodeResults.length - 1 ? "1px solid var(--border)" : "none",
                      background: "var(--surface)",
                      cursor: "pointer",
                      fontWeight: 400,
                      fontSize: "0.875rem",
                    }}
                  >
                    <div>{r.displayName}</div>
                    <div style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 2 }}>
                      ~{(r.suggestedRadiusMeters / 1000).toFixed(1)} km radius
                      {r.suggestedRadiusMeters <= 1500 ? " — likely a specific address, not a wide area" : ""}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p style={{ color: "var(--text-muted)", marginTop: 0, marginBottom: 8, fontSize: 13, fontWeight: 400 }}>
            Suggestions appear as you type (UK results prioritized) — or click the map directly to move the pin.
          </p>
          <div style={{ borderRadius: "var(--radius)", overflow: "hidden", border: "1px solid var(--border)" }}>
            <MapPicker center={center} radiusMeters={radiusMeters} onChange={setCenter} />
          </div>
          <label className="field" style={{ marginTop: 12, fontWeight: 400 }}>
            Radius: <strong>{(radiusMeters / 1000).toFixed(1)} km</strong>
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
          <label className="field" style={{ flex: 1 }}>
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
          <label className="field" style={{ flex: 1 }}>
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

        <fieldset style={{ border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: 14 }}>
          <legend style={{ fontWeight: 600, fontSize: "0.875rem", padding: "0 6px" }}>Data fields</legend>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 20px" }}>
            {availableFields.map((field) => (
              <label
                key={field}
                style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 400, fontSize: "0.875rem" }}
              >
                <input
                  type="checkbox"
                  checked={selectedFields.includes(field)}
                  onChange={() => toggleField(field)}
                />
                {FIELD_LABELS[field]}
              </label>
            ))}
          </div>
        </fieldset>

        {features?.allowOwnerEnrichment && (
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 400, fontSize: "0.875rem" }}>
            <input
              type="checkbox"
              checked={enrichmentRequested}
              onChange={(e) => setEnrichmentRequested(e.target.checked)}
            />
            Try to find owner contact details (best-effort, AI-assisted — not guaranteed)
          </label>
        )}

        <label className="field" style={{ maxWidth: 220 }}>
          Max results
          <input
            type="number"
            min={1}
            max={features?.maxResultsPerJob ?? 100}
            value={maxResults}
            onChange={(e) => setMaxResults(Number(e.target.value))}
          />
          {features && (
            <span style={{ fontWeight: 400, color: "var(--text-muted)" }}>
              account limit: {features.maxResultsPerJob}
            </span>
          )}
        </label>

        {error && <p style={{ color: "var(--danger)" }}>{error}</p>}

        <button type="submit" className="btn btn-primary" disabled={submitting} style={{ alignSelf: "flex-start" }}>
          {submitting ? "Starting…" : "Start job"}
        </button>
      </form>
    </div>
  );
}
