import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/meta";
import { LEGAL_LAST_UPDATED, LEGAL_REVIEW_NOTICE } from "@/lib/content/legalMeta";

export const metadata: Metadata = buildMetadata({
  title: "Refund Policy",
  description: "When credit purchases are eligible for a refund.",
  path: "/legal/refund",
});

export default function RefundPolicyPage() {
  return (
    <section className="marketing-section-tight">
      <div className="marketing-container" style={{ maxWidth: 760 }}>
        <h1>Refund Policy</h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: 24 }}>
          Last updated: {LEGAL_LAST_UPDATED}
        </p>
        <p
          style={{
            background: "var(--warning-light)",
            color: "#92400e",
            padding: "12px 16px",
            borderRadius: "var(--radius-sm)",
            fontSize: "0.875rem",
            marginBottom: 32,
          }}
        >
          {LEGAL_REVIEW_NOTICE}
        </p>

        <h2>Unused credits</h2>
        <p>
          If you&apos;ve purchased a credit pack and haven&apos;t used any of those credits yet, you can request a full
          refund within 14 days of purchase by emailing{" "}
          <a href="mailto:support@agentvue.co.uk">support@agentvue.co.uk</a> with your account email and order
          details.
        </p>

        <h2>Partially used credits</h2>
        <p>
          If some credits from a pack have already been spent running searches, we&apos;ll refund the unused portion
          at the price you paid, minus any payment-provider processing fees that aren&apos;t refundable to us.
        </p>

        <h2>The free signup bonus</h2>
        <p>
          The 50 free leads granted on signup are not a purchase and aren&apos;t eligible for a cash refund — they&apos;re
          simply removed if unused when an account is closed.
        </p>

        <h2>Failed or duplicate charges</h2>
        <p>
          If you&apos;re charged but never received the corresponding credits (e.g. a payment succeeded but the
          credits didn&apos;t appear in your account), contact us immediately — this is treated as a service error,
          not a standard refund request, and we&apos;ll fix your balance or refund the charge, whichever you prefer.
        </p>

        <h2>How refunds are issued</h2>
        <p>
          Approved refunds are returned to your original payment method (card, PayPal, or the Bangladeshi
          payment method used) and can take several business days to appear, depending on your provider.
        </p>

        <h2>Contact</h2>
        <p>
          To request a refund, email <a href="mailto:support@agentvue.co.uk">support@agentvue.co.uk</a> with
          your account email and, if possible, the approximate date of purchase.
        </p>
      </div>
    </section>
  );
}
