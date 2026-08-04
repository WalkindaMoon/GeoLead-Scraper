// Starter taxonomy — Phase 3's picker UI can expand this list; job creation
// only needs `value` to be stable and validated against.
export type Category = {
  value: string;
  label: string;
  subCategories?: string[];
};

export const CATEGORIES: Category[] = [
  { value: "restaurant", label: "Restaurants", subCategories: ["Italian", "Indian", "Fast food", "Cafe"] },
  { value: "retail", label: "Retail", subCategories: ["Clothing", "Electronics", "Grocery"] },
  {
    value: "professional_services",
    label: "Professional Services",
    subCategories: ["Accounting", "Legal", "Marketing"],
  },
  { value: "health", label: "Health & Wellness", subCategories: ["Dentist", "Gym", "Physiotherapy"] },
  { value: "home_services", label: "Home Services", subCategories: ["Plumber", "Electrician", "Cleaning"] },
  { value: "automotive", label: "Automotive", subCategories: ["Garage", "Car wash", "Dealership"] },
];

export function isValidCategory(value: string): boolean {
  return CATEGORIES.some((c) => c.value === value);
}
