import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/meta";
import { LEGAL_LAST_UPDATED, LEGAL_REVIEW_NOTICE } from "@/lib/content/legalMeta";

export const metadata: Metadata = buildMetadata({
  title: "Cookie Policy",
  description: "GeoLead uses only essential, functional cookies to keep you signed in.",
  path: "/legal/cookies",
});

const COOKIES = [
  {
    name: "geolead_access",
    purpose: "Keeps you signed in (short-lived access token).",
    duration: "15 minutes",
    type: "Essential",
  },
  {
    name: "geolead_refresh",
    purpose: "Lets your session renew automatically without logging in again.",
    duration: "30 days",
    type: "Essential",
  },
];

export default function CookiePolicyPage() {
  return (
    <section className="marketing-section-tight">
      <div className="marketing-container" style={{ maxWidth: 760 }}>
        <h1>Cookie Policy</h1>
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

        <h2>What we use cookies for</h2>
        <p>
          GeoLead uses a small number of strictly necessary cookies to keep you signed in. We don&apos;t currently
          use advertising cookies, third-party analytics/tracking cookies, or cross-site tracking of any kind.
          If that changes, we&apos;ll update this page and, where legally required, ask for your consent first.
        </p>

        <h2>Cookies we set</h2>
        <div className="table-wrap" style={{ marginBottom: 24 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Cookie</th>
                <th>Purpose</th>
                <th>Duration</th>
                <th>Type</th>
              </tr>
            </thead>
            <tbody>
              {COOKIES.map((c) => (
                <tr key={c.name}>
                  <td>
                    <code>{c.name}</code>
                  </td>
                  <td>{c.purpose}</td>
                  <td>{c.duration}</td>
                  <td>{c.type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Both cookies are <code>httpOnly</code> (not readable by page scripts) and used solely to operate your
          login session. Because they&apos;re strictly necessary for the service to function, they&apos;re set without a
          separate consent banner, consistent with UK PECR guidance on essential cookies.
        </p>

        <h2>Managing cookies</h2>
        <p>
          You can block or delete cookies through your browser&apos;s settings, but doing so will prevent you from
          staying signed in to GeoLead.
        </p>

        <h2>Contact</h2>
        <p>
          Questions about this policy? Email <a href="mailto:support@agentvue.co.uk">support@agentvue.co.uk</a>.
        </p>
      </div>
    </section>
  );
}
