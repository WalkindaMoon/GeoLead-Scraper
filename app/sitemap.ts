import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/meta";
import { FAQ_ENTRIES } from "@/lib/content/faq";

const STATIC_PATHS = [
  { path: "/", priority: 1, changeFrequency: "weekly" as const },
  { path: "/features", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/pricing", priority: 0.9, changeFrequency: "monthly" as const },
  { path: "/faq", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/login", priority: 0.3, changeFrequency: "yearly" as const },
  { path: "/register", priority: 0.9, changeFrequency: "yearly" as const },
  { path: "/legal/privacy", priority: 0.2, changeFrequency: "yearly" as const },
  { path: "/legal/terms", priority: 0.2, changeFrequency: "yearly" as const },
  { path: "/legal/cookies", priority: 0.2, changeFrequency: "yearly" as const },
  { path: "/legal/refund", priority: 0.2, changeFrequency: "yearly" as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticEntries = STATIC_PATHS.map((p) => ({
    url: `${SITE_URL}${p.path === "/" ? "" : p.path}`,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));

  const faqEntries = FAQ_ENTRIES.map((f) => ({
    url: `${SITE_URL}/faq/${f.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticEntries, ...faqEntries];
}
