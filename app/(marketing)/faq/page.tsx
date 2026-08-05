import Link from "next/link";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/meta";
import JsonLd from "@/lib/seo/JsonLd";
import { FAQ_ENTRIES, type FaqEntry } from "@/lib/content/faq";

export const metadata: Metadata = buildMetadata({
  title: "FAQ",
  description: "Answers to common questions about scraping Google Maps, pricing, data accuracy, and payments.",
  path: "/faq",
});

const CATEGORIES: FaqEntry["category"][] = ["Using GeoLead", "Pricing", "Legal & data", "Payments"];

export default function FaqHubPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ_ENTRIES.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer.join(" ") },
          })),
        }}
      />

      <section className="marketing-section-tight">
        <div className="marketing-container">
          <div className="marketing-eyebrow">FAQ</div>
          <h1>Frequently asked questions</h1>
          <p className="marketing-lede">
            Can&apos;t find what you&apos;re looking for? <a href="mailto:support@agentvue.co.uk">Email us</a>.
          </p>
        </div>
      </section>

      {CATEGORIES.map((category) => (
        <section className="marketing-section-tight" key={category}>
          <div className="marketing-container">
            <h2>{category}</h2>
            <div className="card" style={{ marginTop: 16 }}>
              {FAQ_ENTRIES.filter((f) => f.category === category).map((faq) => (
                <div className="faq-item" key={faq.slug}>
                  <h3>
                    <Link href={`/faq/${faq.slug}`}>{faq.question}</Link>
                  </h3>
                  <p>{faq.answer[0]}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
