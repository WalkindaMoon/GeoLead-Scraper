import Link from "next/link";
import type { Metadata } from "next";
import { buildMetadata, SITE_NAME, SITE_URL } from "@/lib/seo/meta";
import JsonLd from "@/lib/seo/JsonLd";
import { FAQ_ENTRIES } from "@/lib/content/faq";

export const metadata: Metadata = buildMetadata({
  title: "Google Maps business leads, exported in minutes",
  description:
    "Search Google Maps by category and area, scrape verified business leads with phone/email/website, and export to CSV or Excel. 50 free leads on signup, then $0.012/lead.",
  path: "/",
});

const FEATURES = [
  {
    icon: "📍",
    title: "Map or typed-location search",
    desc: "Drop a pin and set a radius, or type a country → state → area and let GeoLead resolve it with a suggested search width.",
  },
  {
    icon: "🏷️",
    title: "Any business category",
    desc: "Search any category — restaurants, law firms, estate agents, travel agents, and more — with admin-editable categories for custom needs.",
  },
  {
    icon: "🧾",
    title: "Pick exactly the fields you need",
    desc: "Name, address, phone, website, rating, reviews, hours, coordinates — request only what you'll actually use.",
  },
  {
    icon: "🔎",
    title: "Best-effort owner contact",
    desc: "Optionally look for an owner name, personal email/phone/address, and social profiles on the business's own site — always labeled Best-Effort.",
  },
  {
    icon: "📤",
    title: "CSV & Excel export",
    desc: "Download results as CSV or XLSX the moment a job finishes, streamed directly so even large exports are reliable.",
  },
  {
    icon: "🔔",
    title: "Live progress + notifications",
    desc: "Watch jobs progress in real time and get notified — in-app, browser notification, and a sound — the moment they finish.",
  },
];

const STEPS = [
  {
    title: "Search",
    desc: "Pick a category and an area — drop a pin or type a location — and choose which data fields you want.",
  },
  {
    title: "Scrape",
    desc: "GeoLead searches Google Maps, visits each matching business, and writes results as they're found.",
  },
  {
    title: "Export",
    desc: "Download the finished list as CSV or Excel, ready to import into your CRM or outreach tool.",
  },
];

export default function HomePage() {
  const previewFaqs = FAQ_ENTRIES.slice(0, 4);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: SITE_NAME,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: SITE_URL,
          offers: {
            "@type": "Offer",
            price: "0.012",
            priceCurrency: "USD",
            description: "Pay-as-you-go, $0.012 per lead. 50 free leads on signup.",
          },
        }}
      />

      <section className="hero">
        <div className="marketing-container">
          <h1>Find Google Maps business leads and export them in minutes</h1>
          <p>
            Search any category in any area, scrape verified business details, and download a ready-to-use CSV
            or Excel file — no browser extensions, no manual copy-pasting.
          </p>
          <div className="hero-actions">
            <Link href="/register" className="btn btn-primary btn-lg">
              Get 50 free leads
            </Link>
            <Link href="/pricing" className="btn btn-on-dark btn-lg">
              See pricing
            </Link>
          </div>
          <p className="hero-note">No credit card required · 1 credit = 1 lead · Credits never expire</p>

          <div className="stat-row">
            <div>
              <strong>50</strong>
              <span>free leads on signup</span>
            </div>
            <div>
              <strong>$0.012</strong>
              <span>per lead after that</span>
            </div>
            <div>
              <strong>CSV / XLSX</strong>
              <span>export formats</span>
            </div>
          </div>
        </div>
      </section>

      <section className="marketing-section">
        <div className="marketing-container">
          <div className="marketing-eyebrow">How it works</div>
          <h2>From search to spreadsheet in three steps</h2>
          <p className="marketing-lede">No setup, no software to install — it runs entirely in your browser.</p>
          <div className="steps-row">
            {STEPS.map((step, i) => (
              <div className="step-card" key={step.title}>
                <div className="step-number">{i + 1}</div>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="marketing-section-tight" style={{ background: "var(--bg)" }}>
        <div className="marketing-container">
          <div className="marketing-eyebrow">Features</div>
          <h2>Everything you need to build a lead list</h2>
          <p className="marketing-lede">
            <Link href="/features">See the full feature list →</Link>
          </p>
          <div className="feature-grid">
            {FEATURES.map((f) => (
              <div className="card feature-card" key={f.title}>
                <div className="feature-card-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="marketing-section">
        <div className="marketing-container">
          <div className="marketing-eyebrow">FAQ</div>
          <h2>Common questions</h2>
          <p className="marketing-lede">
            <Link href="/faq">See all FAQs →</Link>
          </p>
          <div className="card">
            {previewFaqs.map((faq) => (
              <div className="faq-item" key={faq.slug}>
                <h3>{faq.question}</h3>
                <p>{faq.answer[0]}</p>
                <Link href={`/faq/${faq.slug}`} style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                  Read more →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="marketing-section">
        <div className="marketing-container">
          <div className="cta-band">
            <h2>Start building your lead list today</h2>
            <p>50 free leads, no card required. Upgrade whenever you&apos;re ready.</p>
            <Link href="/register" className="btn btn-secondary btn-lg" style={{ color: "var(--brand-dark)" }}>
              Get started free
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
