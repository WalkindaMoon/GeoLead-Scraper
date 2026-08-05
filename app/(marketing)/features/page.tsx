import Link from "next/link";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/meta";

export const metadata: Metadata = buildMetadata({
  title: "Features",
  description:
    "Map and typed-location search, any business category, custom field selection, best-effort owner-contact enrichment, and CSV/Excel export.",
  path: "/features",
});

const SECTIONS = [
  {
    heading: "Search & discovery",
    items: [
      {
        title: "Map or typed-location search",
        desc: "Drop a pin and set a radius directly on the map, or type a location — country, then state/region, then a specific area — and GeoLead resolves it with a suggested search radius sized to how wide or narrow that area is.",
      },
      {
        title: "Any business category",
        desc: "Search restaurants, law firms, estate/letting agents, travel agents, recruitment agencies, mobile phone shops, and more. Categories are admin-editable, so new ones can be added without a code change.",
      },
      {
        title: "Live progress",
        desc: "Watch a job's scanned/matched counts and percentage update in real time on its job page, instead of wondering whether it's still running.",
      },
    ],
  },
  {
    heading: "Data & export",
    items: [
      {
        title: "Choose exactly the fields you want",
        desc: "Business name, category, address, phone, website, rating, review count, price level, opening hours, coordinates, and the Google Maps listing URL — request only what you'll actually use.",
      },
      {
        title: "CSV & Excel export",
        desc: "Download finished jobs as CSV or XLSX, streamed directly from the database so even large result sets export reliably. Columns match exactly what you requested.",
      },
      {
        title: "Formula-injection safe",
        desc: "Every exported value is sanitized against spreadsheet formula injection before it ever reaches your file — a detail most scrapers skip.",
      },
    ],
  },
  {
    heading: "Best-effort contact enrichment",
    items: [
      {
        title: "Owner name, email, phone & address",
        desc: "Optionally, GeoLead visits a business's own website looking for an owner or contact name, personal email, phone number, and address — Google Maps has no owner-identity field at all, so this is always a best-effort extra, never core data.",
      },
      {
        title: "Social media profile links",
        desc: "Facebook, Instagram, LinkedIn, X/Twitter, TikTok, and YouTube links found on the business's own site, when present.",
      },
      {
        title: "Clearly labeled, always",
        desc: "Every enrichment field carries a confidence level and is visually and structurally separate from core scraped data — in the UI and in every export — so you never mistake a best-effort guess for verified information.",
      },
    ],
  },
  {
    heading: "Notifications & workflow",
    items: [
      {
        title: "In-app + browser notifications",
        desc: "Get notified the moment a job finishes — an in-app toast, a browser notification, and a short completion sound for successful jobs.",
      },
      {
        title: "Job history",
        desc: "Every search you've ever run stays in your Jobs list with its status, progress, and result count, so you can revisit or re-download past exports anytime.",
      },
    ],
  },
];

export default function FeaturesPage() {
  return (
    <>
      <section className="marketing-section-tight">
        <div className="marketing-container">
          <div className="marketing-eyebrow">Features</div>
          <h1>Everything you need to turn Google Maps into a lead list</h1>
          <p className="marketing-lede">
            From search to spreadsheet — see exactly what GeoLead does at every step.
          </p>
        </div>
      </section>

      {SECTIONS.map((section) => (
        <section className="marketing-section-tight" key={section.heading}>
          <div className="marketing-container">
            <h2>{section.heading}</h2>
            <div className="feature-grid" style={{ marginTop: 20 }}>
              {section.items.map((item) => (
                <div className="card feature-card" key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      <section className="marketing-section">
        <div className="marketing-container">
          <div className="cta-band">
            <h2>Try it with 50 free leads</h2>
            <p>No card required — see the exported data for yourself.</p>
            <Link href="/register" className="btn btn-secondary btn-lg" style={{ color: "var(--brand-dark)" }}>
              Get started free
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
