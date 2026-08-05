import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/meta";
import JsonLd from "@/lib/seo/JsonLd";
import { FAQ_ENTRIES, getFaqEntry } from "@/lib/content/faq";

export function generateStaticParams() {
  return FAQ_ENTRIES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const faq = getFaqEntry(slug);
  if (!faq) return {};
  return buildMetadata({ title: faq.question, description: faq.answer[0], path: `/faq/${slug}` });
}

export default async function FaqAnswerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const faq = getFaqEntry(slug);
  if (!faq) notFound();

  const related = FAQ_ENTRIES.filter((f) => f.category === faq.category && f.slug !== faq.slug).slice(0, 3);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "QAPage",
          mainEntity: {
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer.join(" ") },
          },
        }}
      />

      <section className="marketing-section-tight">
        <div className="marketing-container" style={{ maxWidth: 720 }}>
          <p style={{ fontSize: "0.8125rem" }}>
            <Link href="/faq">FAQ</Link> / {faq.category}
          </p>
          <h1>{faq.question}</h1>
          <div style={{ marginTop: 20 }}>
            {faq.answer.map((para, i) => (
              <p key={i} style={{ color: "var(--text-muted)", marginBottom: 14, lineHeight: 1.65 }}>
                {para}
              </p>
            ))}
          </div>

          <div className="card" style={{ marginTop: 32 }}>
            <p style={{ marginBottom: 12, fontWeight: 600 }}>Ready to try it?</p>
            <Link href="/register" className="btn btn-primary">
              Get 50 free leads
            </Link>
          </div>

          {related.length > 0 && (
            <div style={{ marginTop: 40 }}>
              <h2 style={{ fontSize: "1.1rem", marginBottom: 12 }}>Related questions</h2>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 8 }}>
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/faq/${r.slug}`}>{r.question}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
