import type { VenueType } from "./types";

/**
 * Placeholder photos from Unsplash (free licence) until operators upload their
 * own (venues.image_url). Replace with real venue photos before launch.
 */
const u = (id: string, w = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;

export const PHOTOS = {
  hero: u("photo-1741199902535-a8deabd013ab", 1400), // covered car park
  operator: u("photo-1662021163989-f0d185a5442d"), // open parking lot
};

export const TYPE_PHOTO: Record<VenueType, string> = {
  metro: u("photo-1596796679119-7cf1a9e5448b", 900), // Namma Metro train
  mall: u("photo-1708151056663-560af1115ca6", 900), // mall with car park
  theatre: u("photo-1489599849927-2ee91cede3ba", 900), // cinema seats
  event_venue: u("photo-1730739628981-6537b299aea3", 900), // cricket stadium
  other: u("photo-1662021163989-f0d185a5442d", 900),
};

export function venuePhoto(v: { image_url?: string | null; venue_type: VenueType }) {
  return v.image_url || TYPE_PHOTO[v.venue_type];
}
