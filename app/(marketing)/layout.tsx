import Link from "next/link";
import type { Metadata } from "next";
import { SITE_NAME, SITE_URL, SITE_TAGLINE } from "@/lib/seo/meta";
import JsonLd from "@/lib/seo/JsonLd";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — ${SITE_TAGLINE}`, template: `%s — ${SITE_NAME}` },
  description:
    "Search Google Maps by category and area, scrape verified business leads, and export to CSV or Excel in minutes. 50 free leads on signup.",
};

const NAV_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
];

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: SITE_NAME,
          url: SITE_URL,
          logo: `${SITE_URL}/logo-mark.svg`,
          description: SITE_TAGLINE,
        }}
      />

      <div className="announcement-bar">
        🎉 New: get 50 free leads when you sign up — no card required.{" "}
        <Link href="/register">Get started →</Link>
      </div>

      <header className="marketing-header">
        <div className="marketing-header-inner">
          <Link href="/" className="marketing-logo">
            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, no benefit from next/image */}
            <img src="/logo-mark.svg" alt="" />
            Geo<span style={{ color: "var(--brand)" }}>Lead</span>
          </Link>
          <nav className="marketing-nav">
            {NAV_LINKS.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="marketing-header-actions">
            <Link href="/login" className="btn btn-secondary btn-sm">
              Log in
            </Link>
            <Link href="/register" className="btn btn-primary btn-sm">
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="marketing-footer">
        <div className="marketing-container">
          <div className="marketing-footer-grid">
            <div>
              <div className="marketing-logo" style={{ color: "#fff", marginBottom: 10 }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, no benefit from next/image */}
                <img src="/logo-mark.svg" alt="" />
                GeoLead
              </div>
              <p style={{ fontSize: "0.875rem", maxWidth: 260 }}>
                Google Maps business leads, scraped and exported in minutes. Built for sales, marketing, and
                agency teams.
              </p>
            </div>
            <div>
              <h4>Product</h4>
              <ul>
                <li>
                  <Link href="/features">Features</Link>
                </li>
                <li>
                  <Link href="/pricing">Pricing</Link>
                </li>
                <li>
                  <Link href="/faq">FAQ</Link>
                </li>
                <li>
                  <Link href="/register">Get started</Link>
                </li>
              </ul>
            </div>
            <div>
              <h4>Legal</h4>
              <ul>
                <li>
                  <Link href="/legal/privacy">Privacy Policy</Link>
                </li>
                <li>
                  <Link href="/legal/terms">Terms of Service</Link>
                </li>
                <li>
                  <Link href="/legal/cookies">Cookie Policy</Link>
                </li>
                <li>
                  <Link href="/legal/refund">Refund Policy</Link>
                </li>
              </ul>
            </div>
            <div>
              <h4>Contact</h4>
              <ul>
                <li>
                  <a href="mailto:support@agentvue.co.uk">support@agentvue.co.uk</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="marketing-footer-bottom">
            <span>© {new Date().getFullYear()} GeoLead. All rights reserved.</span>
            <span>Built on scraper.agentvue.co.uk</span>
          </div>
        </div>
      </footer>
    </>
  );
}
