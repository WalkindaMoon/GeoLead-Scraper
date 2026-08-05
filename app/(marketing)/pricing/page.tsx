import Link from "next/link";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/meta";
import PricingCards from "./PricingCards";

export const metadata: Metadata = buildMetadata({
  title: "Pricing",
  description:
    "50 free leads on signup, then $0.012 per lead, pay-as-you-go. USD by card/PayPal worldwide, or BDT by card/bKash/Nagad/Rocket in Bangladesh.",
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <>
      <section className="marketing-section-tight">
        <div className="marketing-container" style={{ textAlign: "center" }}>
          <div className="marketing-eyebrow">Pricing</div>
          <h1>Simple, pay-as-you-go pricing</h1>
          <p className="marketing-lede" style={{ margin: "0 auto 32px" }}>
            No subscription, no minimum spend. 1 credit = 1 lead. Start with 50 free leads, then top up whenever
            you need more.
          </p>
        </div>
      </section>

      <section className="marketing-section-tight">
        <div className="marketing-container">
          <PricingCards />
        </div>
      </section>

      <section className="marketing-section-tight" style={{ background: "var(--bg)" }}>
        <div className="marketing-container">
          <h2 style={{ textAlign: "center", marginBottom: 24 }}>How payment works</h2>
          <div className="feature-grid">
            <div className="card feature-card">
              <h3>Worldwide (USD)</h3>
              <p>Pay by card (Stripe) or PayPal. Pricing is shown in US dollars.</p>
            </div>
            <div className="card feature-card">
              <h3>Bangladesh (BDT)</h3>
              <p>
                Pay by card, bKash, Nagad, or Rocket through one secure checkout page. Pricing is shown in taka
                at a fixed rate.
              </p>
            </div>
            <div className="card feature-card">
              <h3>Secure by design</h3>
              <p>
                GeoLead never sees your card or wallet credentials — every payment is verified directly with the
                provider before credits are added.{" "}
                <Link href="/faq/is-my-payment-information-secure">Learn more →</Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="marketing-section">
        <div className="marketing-container">
          <div className="cta-band">
            <h2>Start with 50 free leads</h2>
            <p>No card required to get started.</p>
            <Link href="/register" className="btn btn-secondary btn-lg" style={{ color: "var(--brand-dark)" }}>
              Get started free
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
