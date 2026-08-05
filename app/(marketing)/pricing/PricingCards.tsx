"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CREDIT_PACKS } from "@/lib/billing/packs";

type Currency = "USD" | "BDT";

export default function PricingCards() {
  const [currency, setCurrency] = useState<Currency>("USD");
  const [rates, setRates] = useState({ usdPerCredit: 0.012, bdtPerCredit: 1.5 });

  useEffect(() => {
    fetch("/api/billing/currency")
      .then((res) => res.json())
      .then((data) => setCurrency(data.currency === "BDT" ? "BDT" : "USD"))
      .catch(() => {});
    fetch("/api/billing/rates")
      .then((res) => res.json())
      .then((data) => setRates({ usdPerCredit: data.usdPerCredit ?? 0.012, bdtPerCredit: data.bdtPerCredit ?? 1.5 }))
      .catch(() => {});
  }, []);

  function priceFor(credits: number): string {
    return currency === "BDT"
      ? `৳${Math.round(credits * rates.bdtPerCredit).toLocaleString()}`
      : `$${(credits * rates.usdPerCredit).toFixed(2)}`;
  }

  function perLead(): string {
    return currency === "BDT" ? `৳${rates.bdtPerCredit.toFixed(2)}` : `$${rates.usdPerCredit.toFixed(3)}`;
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "center", gap: 4, marginBottom: 28 }}>
        {(["USD", "BDT"] as Currency[]).map((c) => (
          <button
            key={c}
            type="button"
            className={`btn btn-sm ${currency === c ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setCurrency(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="feature-grid" style={{ maxWidth: 900, margin: "0 auto" }}>
        <div className="card pricing-card">
          <h3 style={{ fontSize: "1rem" }}>Free trial</h3>
          <div className="pricing-card-price">50 leads</div>
          <div className="pricing-card-credits">One-time, no card required</div>
          <Link href="/register" className="btn btn-primary" style={{ width: "100%" }}>
            Get started free
          </Link>
        </div>

        {CREDIT_PACKS.map((pack, i) => (
          <div className={`card pricing-card ${i === 1 ? "featured" : ""}`} key={pack.id}>
            {i === 1 && <span className="pricing-card-badge">Most popular</span>}
            <h3 style={{ fontSize: "1rem" }}>{pack.label}</h3>
            <div className="pricing-card-price">{priceFor(pack.credits)}</div>
            <div className="pricing-card-credits">{pack.credits.toLocaleString()} credits</div>
            <Link href="/register" className="btn btn-primary" style={{ width: "100%" }}>
              Get started
            </Link>
          </div>
        ))}
      </div>

      <p style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.875rem", marginTop: 24 }}>
        1 credit = 1 lead = {perLead()}. Credits never expire. Buy more anytime from your dashboard.
      </p>
    </div>
  );
}
