"use client";

import { Suspense, useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";
import BuyCredits from "./BuyCredits";

type TransactionRow = {
  _id: string;
  type: "grant" | "deduct" | "adjustment" | "refund";
  tier?: "free" | "paid";
  amount: number;
  balanceAfter?: number;
  reason?: string;
  createdAt: string;
};

export default function BillingPage() {
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/billing")
      .then((res) => res.json())
      .then((data) => setTransactions(data.transactions ?? []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h1>Billing</h1>
      <Suspense fallback={null}>
        <BuyCredits />
      </Suspense>
      <h2>History</h2>
      {transactions.length === 0 ? (
        <div className="card">
          <p>No credit activity yet.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Type</th>
                <th>Tier</th>
                <th>Amount</th>
                <th>Balance after</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t._id}>
                  <td>{new Date(t.createdAt).toLocaleString()}</td>
                  <td>{t.type}</td>
                  <td>{t.tier ? <span className={`badge badge-${t.tier}`}>{t.tier}</span> : "—"}</td>
                  <td style={{ color: t.amount < 0 ? "var(--danger)" : "var(--success)", fontWeight: 600 }}>
                    {t.amount > 0 ? "+" : ""}
                    {t.amount}
                  </td>
                  <td>{t.balanceAfter ?? "—"}</td>
                  <td>{t.reason ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
