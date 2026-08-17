type JobSearchLocation = {
  locationLabel?: string;
  center?: { lat: number; lng: number };
};

// Prefers the human-readable place name resolved by the geocoder at job
// creation time; falls back to raw coordinates for jobs created before this
// field existed, or where the pin was placed by a raw map click rather than
// the address search box.
export function jobLocationLabel(search: JobSearchLocation): string {
  if (search.locationLabel) return search.locationLabel;
  if (search.center) return `${search.center.lat.toFixed(4)}, ${search.center.lng.toFixed(4)}`;
  return "—";
}
