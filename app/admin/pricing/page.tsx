"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";

type Tariff = {
  _id: string;
  tier: "free" | "paid";
  scrapeType: "maps_basic" | "maps_with_enrichment" | "places_text_search";
  unit: string;
  creditsPerUnit: number;
  active: boolean;
};

const SCRAPE_TYPES: { tier: "free" | "paid"; scrapeType: Tariff["scrapeType"]; label: string }[] = [
  { tier: "free", scrapeType: "maps_basic", label: "Free — Maps scrape (core fields)" },
  { tier: "free", scrapeType: "maps_with_enrichment", label: "Free — Maps scrape + owner enrichment" },
  { tier: "paid", scrapeType: "places_text_search", label: "Paid — Google Places API" },
];

const th: CSSProperties = { textAlign: "left", borderBottom: "1px solid #ddd", padding: 8 };
const td: CSSProperties = { padding: 8, borderBottom: "1px solid #eee" };

export default function AdminPricingPage() {
  const [tariffs, setTariffs] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const key = (tier: string, scrapeType: string) => `${tier}:${scrapeType}`;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/pricing");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load pricing");
      const map: Record<string, number> = {};
      for (const t of data.tariffs as Tariff[]) {
        map[key(t.tier, t.scrapeType)] = t.creditsPerUnit;
      }
      setTariffs(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load pricing");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(tier: string, scrapeType: string) {
    const k = key(tier, scrapeType);
    setSavingKey(k);
    try {
      await fetch("/api/admin/pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier, scrapeType, creditsPerUnit: tariffs[k] ?? 0 }),
      });
      await load();
    } finally {
      setSavingKey(null);
    }
  }

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h1>Pricing</h1>
      <p>Credits charged per result. Free-tier rows default to 0 — set above 0 to cap usage.</p>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      <table style={{ width: "100%", borderCollapse: "collapse", maxWidth: 640 }}>
        <thead>
          <tr>
            <th style={th}>Scrape type</th>
            <th style={th}>Credits / result</th>
            <th style={th}></th>
          </tr>
        </thead>
        <tbody>
          {SCRAPE_TYPES.map(({ tier, scrapeType, label }) => {
            const k = key(tier, scrapeType);
            return (
              <tr key={k}>
                <td style={td}>{label}</td>
                <td style={td}>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    style={{ width: 90 }}
                    value={tariffs[k] ?? 0}
                    onChange={(e) => setTariffs({ ...tariffs, [k]: Number(e.target.value) })}
                  />
                </td>
                <td style={td}>
                  <button onClick={() => handleSave(tier, scrapeType)} disabled={savingKey === k}>
                    {savingKey === k ? "Saving…" : "Save"}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
