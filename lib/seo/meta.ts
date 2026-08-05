import type { Metadata } from "next";

export const SITE_NAME = "GeoLead";
export const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://scraper.agentvue.co.uk";
export const SITE_TAGLINE = "Google Maps business leads, exported in minutes";

/**
 * Shared per-page metadata builder — every marketing page uses this so
 * title/description/canonical/OG/Twitter stay consistent without each page
 * hand-rolling the same boilerplate. `path` is the route without the
 * domain, e.g. "/pricing" or "/" for the homepage.
 */
export function buildMetadata(params: { title: string; description: string; path: string }): Metadata {
  const url = `${SITE_URL}${params.path === "/" ? "" : params.path}`;
  const fullTitle = params.path === "/" ? `${SITE_NAME} — ${params.title}` : `${params.title} — ${SITE_NAME}`;

  return {
    title: fullTitle,
    description: params.description,
    alternates: { canonical: url },
    openGraph: {
      title: fullTitle,
      description: params.description,
      url,
      siteName: SITE_NAME,
      type: "website",
    },
    twitter: {
      card: "summary",
      title: fullTitle,
      description: params.description,
    },
  };
}
