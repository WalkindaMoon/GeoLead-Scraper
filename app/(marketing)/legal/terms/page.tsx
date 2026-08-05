import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/meta";
import { LEGAL_LAST_UPDATED, LEGAL_REVIEW_NOTICE } from "@/lib/content/legalMeta";

export const metadata: Metadata = buildMetadata({
  title: "Terms of Service",
  description: "The terms that apply to using GeoLead's Google Maps lead-scraping service.",
  path: "/legal/terms",
});

export default function TermsPage() {
  return (
    <section className="marketing-section-tight">
      <div className="marketing-container" style={{ maxWidth: 760 }}>
        <h1>Terms of Service</h1>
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

        <h2>1. Acceptance</h2>
        <p>
          By creating a GeoLead account or using the service, you agree to these Terms. If you&apos;re using GeoLead
          on behalf of a company, you&apos;re confirming you have authority to bind that company to these Terms.
        </p>

        <h2>2. The service</h2>
        <p>
          GeoLead lets you search Google Maps by business category and area, and export the resulting business
          data. GeoLead offers two data sources: a standard tier that scrapes Google Maps&apos; own public listing
          pages, and an optional Google Places API tier that uses Google&apos;s official, paid API. Optionally, you
          can request best-effort owner-contact enrichment for results with a website.
        </p>

        <h2>3. Accounts and credits</h2>
        <p>
          New accounts receive a one-time bonus of 50 free credits. 1 credit is consumed per scraped lead on
          the standard tier. Additional credits can be purchased in packs; credits do not expire but are
          non-transferable between accounts. You&apos;re responsible for keeping your account credentials secure.
        </p>

        <h2>4. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul style={{ paddingLeft: 20, marginBottom: 16 }}>
          <li>Use GeoLead to build a competing scraping service, or resell raw access to the scraper itself.</li>
          <li>
            Attempt to circumvent rate limits, credit checks, or account restrictions, or use the service to
            attack, overload, or gain unauthorized access to Google Maps, GeoLead, or any third-party system.
          </li>
          <li>
            Use scraped data — especially best-effort owner-contact data — in a way that breaches applicable
            data-protection or marketing-communication law (e.g. sending unsolicited marketing where consent or
            a lawful basis is legally required). You are responsible for how you use exported data, including
            compliance with laws in the jurisdictions where your recipients are located.
          </li>
          <li>Use the service for any unlawful purpose.</li>
        </ul>

        <h2>5. Data accuracy — no guarantee</h2>
        <p>
          GeoLead is a data-discovery tool, not a data-verification service. Scraped listing data reflects
          whatever Google Maps currently shows and may be outdated or inaccurate. Owner-contact enrichment is
          explicitly best-effort and may be incomplete, outdated, or wrong. GeoLead makes no warranty as to the
          accuracy, completeness, or fitness for any particular purpose of any data provided through the
          service.
        </p>

        <h2>6. The standard-tier ToS risk</h2>
        <p>
          The standard tier scrapes Google Maps&apos; own listing pages directly, which is against Google&apos;s own
          Terms of Service. We built it this way so you can use GeoLead&apos;s standard tier at low cost; the
          tradeoff is that Google may change its site or restrict scraping activity at any time without notice,
          which could affect data quality or availability. The Google Places API tier is the compliant
          alternative if this risk matters for your use case.
        </p>

        <h2>7. Payments and refunds</h2>
        <p>
          Credit purchases are processed by Stripe, PayPal, or SSLCommerz depending on your payment method.
          See our <a href="/legal/refund">Refund Policy</a> for when refunds are available.
        </p>

        <h2>8. Suspension and termination</h2>
        <p>
          We may suspend or terminate an account that violates these Terms, engages in abusive or fraudulent
          use, or poses a security risk to the service. You may stop using GeoLead and close your account at
          any time by contacting us.
        </p>

        <h2>9. Limitation of liability</h2>
        <p>
          To the maximum extent permitted by law, GeoLead is provided &quot;as is&quot; without warranties of any kind,
          and GeoLead&apos;s total liability arising from your use of the service is limited to the amount you paid
          us in the 12 months before the claim arose.
        </p>

        <h2>10. Changes to these terms</h2>
        <p>
          We may update these Terms from time to time. Continued use of GeoLead after an update constitutes
          acceptance of the revised Terms.
        </p>

        <h2>11. Governing law</h2>
        <p>These Terms are governed by the law of England and Wales.</p>

        <h2>12. Contact</h2>
        <p>
          Questions about these Terms? Email <a href="mailto:support@agentvue.co.uk">support@agentvue.co.uk</a>.
        </p>
      </div>
    </section>
  );
}
