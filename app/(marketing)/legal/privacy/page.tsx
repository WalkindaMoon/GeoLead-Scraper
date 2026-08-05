import Link from "next/link";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/meta";
import { LEGAL_LAST_UPDATED, LEGAL_REVIEW_NOTICE } from "@/lib/content/legalMeta";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy",
  description: "How GeoLead collects, uses, and protects account data and scraped business data.",
  path: "/legal/privacy",
});

export default function PrivacyPolicyPage() {
  return (
    <section className="marketing-section-tight">
      <div className="marketing-container" style={{ maxWidth: 760 }}>
        <h1>Privacy Policy</h1>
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

        <h2>1. Who we are</h2>
        <p>
          GeoLead is operated at scraper.agentvue.co.uk. This policy explains what data we collect when you use
          GeoLead, why, and what your rights are. It&apos;s governed by the law of England and Wales.
        </p>

        <h2>2. Two kinds of data GeoLead handles</h2>
        <p>
          It&apos;s important to distinguish between two different kinds of data, because they&apos;re treated
          differently:
        </p>
        <p>
          <strong>(a) Your account data</strong> — information about you as a GeoLead customer: your email,
          name, company name (optional), a hashed password, credit balance, billing/payment records, search
          jobs you&apos;ve run, and activity logs (IP address, action, timestamp) kept for security and audit
          purposes.
        </p>
        <p>
          <strong>(b) Scraped business data</strong> — the results of searches you run: public Google Maps
          business listings (name, address, phone, website, rating, etc.), and, if you opt in, best-effort
          &quot;owner contact enrichment&quot; (a name, personal email/phone/address, and social media links
          found on a business&apos;s own public website). This data is about third parties — the businesses you
          search for — not about you. GeoLead surfaces it as a search result;{" "}
          <strong>
            you, the customer, are responsible for complying with applicable data-protection and
            marketing-communication law
          </strong>{" "}
          (e.g. UK GDPR, PECR) when you use it, particularly for marketing outreach. Enrichment data is always
          best-effort and clearly labeled as such — see our{" "}
          <Link href="/faq/what-is-owner-contact-enrichment">FAQ on owner-contact enrichment</Link>.
        </p>

        <h2>3. What we collect and why</h2>
        <ul style={{ paddingLeft: 20, marginBottom: 16 }}>
          <li>Account details (email, name, company, password hash) — to create and secure your account.</li>
          <li>Search parameters and job history — to run your searches and let you revisit past results.</li>
          <li>
            Credit balance and payment records (amount, currency, provider, status) — to operate the credit
            system. We never store your card number, PayPal credentials, or mobile-wallet PIN — those are
            handled entirely by our payment providers (Stripe, PayPal, SSLCommerz).
          </li>
          <li>IP address and basic request metadata — for security, fraud prevention, and currency detection.</li>
          <li>Activity logs — an audit trail of account and admin actions, kept for security purposes.</li>
        </ul>

        <h2>4. Cookies</h2>
        <p>
          GeoLead uses essential cookies only, to keep you signed in — see our{" "}
          <Link href="/legal/cookies">Cookie Policy</Link> for details. We don&apos;t currently use advertising
          or third-party analytics cookies.
        </p>

        <h2>5. Who we share data with</h2>
        <p>
          We share the minimum necessary data with: our hosting provider (to run the service), MongoDB (our
          database), our payment providers (Stripe, PayPal, SSLCommerz — only for processing the specific
          payment you make), and, only for the AI-based owner-contact enrichment step you opt into,
          Google&apos;s Gemini API (via our own automation platform) to extract structured contact details from
          a business&apos;s publicly published website text. We do not sell your data to anyone.
        </p>

        <h2>6. Data retention</h2>
        <p>
          We keep account and job data for as long as your account is active. If you close your account,
          we&apos;ll delete or anonymize your personal account data within a reasonable period, except where
          we&apos;re required to retain records (e.g. payment records) for legal or accounting purposes.
        </p>

        <h2>7. Your rights</h2>
        <p>
          Depending on your location, you may have the right to access, correct, export, or delete your
          personal data, and to object to certain processing. To exercise any of these rights, email{" "}
          <a href="mailto:support@agentvue.co.uk">support@agentvue.co.uk</a>.
        </p>

        <h2>8. Contact</h2>
        <p>
          Questions about this policy? Email <a href="mailto:support@agentvue.co.uk">support@agentvue.co.uk</a>.
        </p>
      </div>
    </section>
  );
}
