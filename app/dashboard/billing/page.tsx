"use client";

import { useEffect, useState, type CSSProperties } from "react";

type TransactionRow = {
  _id: string;
  type: "grant" | "deduct" | "adjustment" | "refund";
  tier?: "free" | "paid";
  amount: number;
  balanceAfter?: number;
  reason?: string;
  createdAt: string;
};

const th: CSSProperties = { textAlign: "left", borderBottom: "1px solid #ddd", padding: 8 };
const td: CSSProperties = { padding: 8, borderBottom: "1px solid #eee" };

export default function BillingPage() {
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/billing")
      .then((res) => res.json())
      .then((data) => setTransactions(data.transactions ?? []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h1>Billing</h1>
      {transactions.length === 0 ? (
        <p>No credit activity yet.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={th}>When</th>
              <th style={th}>Type</th>
              <th style={th}>Tier</th>
              <th style={th}>Amount</th>
              <th style={th}>Balance after</th>
              <th style={th}>Reason</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t._id}>
                <td style={td}>{new Date(t.createdAt).toLocaleString()}</td>
                <td style={td}>{t.type}</td>
                <td style={td}>{t.tier ?? "—"}</td>
                <td style={{ ...td, color: t.amount < 0 ? "crimson" : "green" }}>
                  {t.amount > 0 ? "+" : ""}
                  {t.amount}
                </td>
                <td style={td}>{t.balanceAfter ?? "—"}</td>
                <td style={td}>{t.reason ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
