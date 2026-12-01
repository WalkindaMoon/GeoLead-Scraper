"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/apiFetch";
import { CREDIT_PACKS } from "@/lib/billing/packs";

type Currency = "USD" | "BDT";
type Provider = "stripe" | "paypal" | "sslcommerz";

const CHECKOUT_STATUS_MESSAGE: Record<string, { text: string; tone: "success" | "danger" }> = {
  success: { text: "Payment received — your credits have been added.", tone: "success" },
  cancelled: { text: "Checkout was cancelled — no charge was made.", tone: "danger" },
  failed: { text: "Payment failed — please try again or use a different method.", tone: "danger" },
};

export default function BuyCredits() {
  const searchParams = useSearchParams();
  const [currency, setCurrency] = useState<Currency>("USD");
  const [rates, setRates] = useState({ usdPerCredit: 0.012, bdtPerCredit: 1.5 });
  const [startingProvider, setStartingProvider] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const checkoutStatus = searchParams.get("checkout");
  const statusMessage = checkoutStatus ? CHECKOUT_STATUS_MESSAGE[checkoutStatus] : undefined;

  function priceFor(credits: number): string {
    return currency === "BDT"
      ? `৳${Math.round(credits * rates.bdtPerCredit).toLocaleString()}`
      : `$${(credits * rates.usdPerCredit).toFixed(2)}`;
  }

  async function startCheckout(packId: string, provider: Provider) {
    setError(null);
    setStartingProvider(`${packId}:${provider}`);
    try {
      const res = await apiFetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId, provider }),
      });
      const data = await res.json();
      if (!res.ok || !data.redirectUrl) {
        setError(data.error ?? "Could not start checkout");
        setStartingProvider(null);
        return;
      }
      window.location.assign(data.redirectUrl);
    } catch {
      setError("Something went wrong — please try again.");
      setStartingProvider(null);
    }
  }

  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <h2 style={{ margin: 0 }}>Buy credits</h2>
        <div style={{ display: "flex", gap: 4 }}>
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
      </div>
      <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: 16 }}>
        1 credit = 1 lead. Credits never expire.
      </p>

      {statusMessage && (
        <p
          style={{
            color: statusMessage.tone === "success" ? "var(--success)" : "var(--danger)",
            marginBottom: 16,
            fontWeight: 600,
          }}
        >
          {statusMessage.text}
        </p>
      )}
      {error && <p style={{ color: "var(--danger)", marginBottom: 16 }}>{error}</p>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        {CREDIT_PACKS.map((pack) => (
          <div
            key={pack.id}
            style={{ border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 16 }}
          >
            <div style={{ fontWeight: 700, marginBottom: 2 }}>{pack.label}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: 8 }}>
              {pack.credits.toLocaleString()} credits
            </div>
            <div style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: 12 }}>{priceFor(pack.credits)}</div>

            {currency === "USD" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <button
                  className="btn btn-primary btn-sm"
                  disabled={startingProvider !== null}
                  onClick={() => startCheckout(pack.id, "stripe")}
                >
                  {startingProvider === `${pack.id}:stripe` ? "Redirecting…" : "Pay with card"}
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={startingProvider !== null}
                  onClick={() => startCheckout(pack.id, "paypal")}
                >
                  {startingProvider === `${pack.id}:paypal` ? "Redirecting…" : "Pay with PayPal"}
                </button>
              </div>
            ) : (
              <button
                className="btn btn-primary btn-sm"
                style={{ width: "100%" }}
                disabled={startingProvider !== null}
                onClick={() => startCheckout(pack.id, "sslcommerz")}
              >
                {startingProvider === `${pack.id}:sslcommerz`
                  ? "Redirecting…"
                  : "Pay (card, bKash, Nagad, Rocket)"}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
