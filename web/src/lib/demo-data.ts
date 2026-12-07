import type { Slot, SlotType, VenueWithSlots } from "./types";

/**
 * Mirrors supabase/seed.sql. Used only when Supabase keys are missing, so the
 * UI can be built and reviewed without a database. Pages label it as demo data.
 */
let n = 0;
function slot(label: string, slot_type: SlotType, price_per_hour: number, floor: string | null): Slot {
  n += 1;
  return { id: `demo-slot-${n}`, label, slot_type, price_per_hour, floor, status: "available" };
}

export const DEMO_VENUES: VenueWithSlots[] = [
  {
    id: "demo-metro",
    name: "MG Road Metro Station",
    slug: "mg-road-metro-bengaluru",
    venue_type: "metro",
    description: "Park and ride. Covered parking next to the metro entrance.",
    address: "MG Road, Shivaji Nagar",
    city: "Bengaluru",
    state: "Karnataka",
    postal_code: "560001",
    opens_at: "05:00:00",
    closes_at: "23:30:00",
    latitude: 12.975526,
    longitude: 77.606934,
    slots: [
      slot("C-1", "standard", 30, "G"),
      slot("C-2", "standard", 30, "G"),
      slot("B-1", "two_wheeler", 10, "G"),
      slot("B-2", "two_wheeler", 10, "G"),
    ],
  },
  {
    id: "demo-mall",
    name: "Orion Mall",
    slug: "orion-mall-bengaluru",
    venue_type: "mall",
    description: "Basement parking with EV charging, direct lift to the mall.",
    address: "Dr Rajkumar Rd, Rajajinagar",
    city: "Bengaluru",
    state: "Karnataka",
    postal_code: "560055",
    opens_at: "09:00:00",
    closes_at: "23:59:00",
    latitude: 13.011,
    longitude: 77.555,
    slots: [
      slot("P1-01", "standard", 40, "P1"),
      slot("P1-02", "compact", 40, "P1"),
      slot("P1-EV", "ev", 60, "P1"),
      slot("P1-AC", "accessible", 0, "P1"),
      slot("B-01", "two_wheeler", 20, "P1"),
    ],
  },
  {
    id: "demo-theatre",
    name: "Galaxy Cinemas",
    slug: "galaxy-cinemas-bengaluru",
    venue_type: "theatre",
    description: "Reserved parking for movie-goers. Arrive 30 minutes early.",
    address: "Brigade Rd",
    city: "Bengaluru",
    state: "Karnataka",
    postal_code: "560025",
    opens_at: "08:00:00",
    closes_at: "02:00:00",
    latitude: 12.97,
    longitude: 77.607,
    slots: [
      slot("T-1", "standard", 50, "G"),
      slot("T-2", "standard", 50, "G"),
      slot("TB-1", "two_wheeler", 20, "G"),
    ],
  },
  {
    id: "demo-stadium",
    name: "City Stadium Grounds",
    slug: "city-stadium-bengaluru",
    venue_type: "event_venue",
    description: "Event parking for concerts and matches.",
    address: "Queens Rd",
    city: "Bengaluru",
    state: "Karnataka",
    postal_code: "560001",
    opens_at: null,
    closes_at: null,
    latitude: 12.9788,
    longitude: 77.5996,
    slots: [
      slot("E-01", "standard", 50, null),
      slot("E-02", "standard", 50, null),
      slot("E-03", "large", 80, null),
      slot("EB-01", "two_wheeler", 20, null),
    ],
  },
];
