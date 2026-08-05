/**
 * Renders a JSON-LD <script> tag. `data` should be a plain JSON-serializable
 * object built by the caller (Organization, SoftwareApplication, FAQPage,
 * BreadcrumbList, etc.) — kept generic here rather than typing out every
 * schema.org shape.
 */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  // JSON-LD requires a raw <script> tag; `data` is always developer-authored
  // content (never user/scrape input), so there's no injection surface here.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
