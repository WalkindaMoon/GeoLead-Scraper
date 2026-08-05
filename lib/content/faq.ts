export type FaqEntry = {
  slug: string;
  question: string;
  /** Plain paragraphs — first one should stand alone as a direct answer (AEO/featured-snippet friendly). */
  answer: string[];
  category: "Legal & data" | "Pricing" | "Using GeoLead" | "Payments";
};

export const FAQ_ENTRIES: FaqEntry[] = [
  {
    slug: "is-scraping-google-maps-legal",
    question: "Is scraping Google Maps legal?",
    category: "Legal & data",
    answer: [
      "Scraping publicly visible business listings (name, address, phone, category, rating) is generally legal in most jurisdictions, but it does go against Google's own Terms of Service, which is a real risk you should know about, not a technicality to ignore.",
      "GeoLead's free tier scrapes Google Maps' public listing pages directly, which carries the ToS risk described above — it's why the free tier exists at no cost, with the tradeoff that Google can change its page markup or rate-limit scraping activity at any time. For a fully compliant, officially-supported alternative, GeoLead's paid tier uses the official Google Places API instead, which is ToS-safe and billed per request rather than free.",
      "Separately, if you plan to use scraped contact details for marketing outreach, you're responsible for complying with data-protection and marketing-communication laws in your own jurisdiction (e.g. GDPR/PECR in the UK/EU, CAN-SPAM in the US) — GeoLead labels any best-effort personal contact data clearly so you always know what's verified core data versus unverified enrichment.",
    ],
  },
  {
    slug: "what-is-a-google-maps-scraper",
    question: "What is a Google Maps scraper, and what data can I get?",
    category: "Using GeoLead",
    answer: [
      "A Google Maps scraper is a tool that searches Google Maps for businesses matching a category and location, then extracts their public listing data into a structured, downloadable format instead of you copying it out by hand.",
      "For every business GeoLead finds, you can request: business name, category, address, phone number, website, star rating, review count, price level, opening hours, map coordinates, and the Google Maps listing URL. You choose exactly which fields you want per search — GeoLead only collects what you've requested.",
      "Optionally, GeoLead can also attempt best-effort contact enrichment: visiting the business's own website to look for an owner/contact name, personal email, phone, address, and social media profile links (Facebook, Instagram, LinkedIn, X/Twitter, TikTok, YouTube). This is never guaranteed — Google Maps itself has no owner-identity field at all — so enrichment results are always labeled separately from core listing data, with a confidence level.",
    ],
  },
  {
    slug: "free-vs-paid-google-maps-data",
    question: "What's the difference between GeoLead's free-tier scraping and the paid Google Places API tier?",
    category: "Pricing",
    answer: [
      "The free (standard) tier scrapes Google Maps' own listing pages directly and is what every account uses by default — it's fast, covers all the core fields, and is priced per lead in credits (see the pricing page). The paid tier instead calls Google's official Places API, which is more reliable and fully within Google's Terms of Service, but costs more per result since it's billed through Google.",
      "Most customers only ever need the standard tier. The Places API tier is available on request for teams that need guaranteed data-source compliance for their own business reasons — contact us to enable it on your account.",
    ],
  },
  {
    slug: "how-many-free-leads-do-i-get",
    question: "How many free leads do I get when I sign up?",
    category: "Pricing",
    answer: [
      "Every new GeoLead account gets 50 free leads, one time, no card required — enough to run a real search and see exactly what the exported data looks like before you decide to buy credits.",
      "Once your 50 free leads are used, you can top up with a credit pack (500, 2,000, or 10,000 credits) at any time from your dashboard's Billing page. Credits never expire.",
    ],
  },
  {
    slug: "how-much-does-it-cost-per-lead",
    question: "How much does GeoLead cost per lead?",
    category: "Pricing",
    answer: [
      "GeoLead's standard tier costs $0.012 per lead (about 1.2 cents), pay-as-you-go — 1 credit equals 1 scraped business result. There's no subscription and no minimum spend; you buy a credit pack and it's used as you run search jobs.",
      "For customers in Bangladesh, pricing is shown in BDT instead of USD at a fixed rate set by GeoLead, so you always know the exact taka cost before paying — no live exchange-rate guessing.",
    ],
  },
  {
    slug: "how-to-export-leads-to-csv",
    question: "How do I export my leads to CSV or Excel?",
    category: "Using GeoLead",
    answer: [
      "Once a search job finishes, open it from your Jobs list and click \"Download CSV\" or \"Download XLSX\" — both are generated on demand and include exactly the fields you requested when you set up the search, plus any enrichment columns (clearly labeled \"Best-Effort\") if you turned enrichment on.",
      "Exports are streamed directly from the database, so even large result sets download reliably without timing out.",
    ],
  },
  {
    slug: "what-is-owner-contact-enrichment",
    question: "What is owner-contact enrichment, and how accurate is it?",
    category: "Legal & data",
    answer: [
      "Owner-contact enrichment is an optional, best-effort extra step: GeoLead visits a business's own website (homepage plus common contact/about pages) and tries to find an owner or contact name, a personal email and phone number, a personal address, and social media profile links.",
      "This is never a guaranteed field — Google Maps has no owner-identity data at all, so everything here comes from whatever the business happens to publish on its own site. Results carry a confidence level (low/medium/high) and are always shown and exported in columns clearly marked \"(Best-Effort)\", separate from core listing data, so you never mistake an educated guess for verified information.",
      "Enrichment can fail to find anything (no website, an unreachable site, or a site with no contact info) without affecting the rest of your search results — it's an optional add-on, never a requirement for a job to complete.",
    ],
  },
  {
    slug: "how-accurate-is-scraped-business-data",
    question: "How accurate is the business data GeoLead scrapes?",
    category: "Legal & data",
    answer: [
      "Core listing fields (name, address, phone, website, rating, review count, hours) come directly from Google Maps' own public listing pages, so accuracy tracks whatever Google itself currently shows for that business — generally reliable, though any source can lag behind a business's real-world changes (a moved location, a disconnected phone number, etc.).",
      "Owner-contact enrichment is a separate, best-effort layer with materially lower and variable accuracy — see \"What is owner-contact enrichment\" above for how that's labeled and scored.",
    ],
  },
  {
    slug: "can-i-search-a-specific-area-or-radius",
    question: "Can I search a specific area, city, or radius?",
    category: "Using GeoLead",
    answer: [
      "Yes. You can either drop a pin and set a radius directly on the map, or type a location (country, then state/region, then a specific area) and GeoLead will resolve it to a map position for you, with suggested search radii sized to how wide or narrow your typed area actually is.",
      "This means you can search anything from a single neighbourhood up to an entire city or region, and combine that with any business category to target exactly the leads you want.",
    ],
  },
  {
    slug: "how-do-i-pay-from-bangladesh",
    question: "How can I pay from Bangladesh?",
    category: "Payments",
    answer: [
      "Customers in Bangladesh see pricing in BDT and can pay by card, bKash, Nagad, or Rocket, all through one secure checkout page — you don't need a separate account with each wallet provider, just pick your preferred method on the payment screen.",
      "Everyone outside Bangladesh pays in USD by card or PayPal instead. GeoLead detects your likely location automatically to show the right pricing, but you can always switch currency manually on the Billing page.",
    ],
  },
  {
    slug: "is-my-payment-information-secure",
    question: "Is my payment information secure?",
    category: "Payments",
    answer: [
      "Yes — GeoLead never sees or stores your card number, bKash/Nagad/Rocket PIN, or any other payment credential. All payments are handled entirely by our payment providers (Stripe, PayPal, or SSLCommerz for Bangladeshi payment methods) on their own secure, PCI-compliant checkout pages.",
      "GeoLead only ever receives a confirmation that a payment succeeded, independently verified with the provider before any credits are added to your account — never taken on trust from a redirect alone.",
    ],
  },
  {
    slug: "how-long-does-a-scrape-job-take",
    question: "How long does a scrape job take to complete?",
    category: "Using GeoLead",
    answer: [
      "Most jobs of a few dozen results finish within several minutes; larger searches with hundreds of results, or with owner-contact enrichment turned on (which visits each business's website individually), take proportionally longer.",
      "You can watch live progress on the job's page — it updates as businesses are found and processed — and you'll get an in-app and browser notification (plus a short sound) the moment it's done.",
    ],
  },
];

export function getFaqEntry(slug: string): FaqEntry | undefined {
  return FAQ_ENTRIES.find((f) => f.slug === slug);
}
