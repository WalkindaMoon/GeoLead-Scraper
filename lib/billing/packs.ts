// Fixed preset pack sizes rather than a free-form "enter any amount" or an
// admin-managed pack collection — simplest thing that works for V1; easy to
// turn into DB-driven packs later if pricing experiments call for it.
export type CreditPack = { id: string; credits: number; label: string };

export const CREDIT_PACKS: CreditPack[] = [
  { id: "starter", credits: 500, label: "Starter" },
  { id: "growth", credits: 2000, label: "Growth" },
  { id: "scale", credits: 10000, label: "Scale" },
];

export function getCreditPack(id: string): CreditPack | undefined {
  return CREDIT_PACKS.find((p) => p.id === id);
}
