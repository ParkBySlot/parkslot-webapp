export type UserRole = "driver" | "operator" | "admin";
export type VenueType = "metro" | "mall" | "theatre" | "event_venue" | "other";
export type SlotType = "standard" | "compact" | "large" | "ev" | "accessible" | "two_wheeler";
export type BookingStatus = "pending" | "confirmed" | "active" | "completed" | "cancelled" | "expired";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
};

export type Slot = {
  id: string;
  label: string;
  slot_type: SlotType;
  price_per_hour: number;
  floor: string | null;
  status: "available" | "occupied" | "maintenance";
};

export type Venue = {
  id: string;
  name: string;
  slug: string | null;
  venue_type: VenueType;
  description: string | null;
  address: string;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  opens_at: string | null;
  closes_at: string | null;
  latitude: number | null;
  longitude: number | null;
  image_url?: string | null;
};

export type VenueWithSlots = Venue & { slots: Slot[] };

export const VENUE_TYPES: { value: VenueType; label: string; blurb: string }[] = [
  { value: "metro", label: "Metro stations", blurb: "Park, then ride. No circling the station lot." },
  { value: "mall", label: "Malls", blurb: "Skip the basement queue on weekends." },
  { value: "theatre", label: "Theatres", blurb: "Reach your seat before the trailers end." },
  { value: "event_venue", label: "Events", blurb: "Concerts and matches, a bay held in your name." },
];

export const VENUE_TYPE_LABEL: Record<VenueType, string> = {
  metro: "Metro",
  mall: "Mall",
  theatre: "Theatre",
  event_venue: "Event ground",
  other: "Parking",
};

export const SLOT_TYPE_LABEL: Record<SlotType, string> = {
  standard: "Car",
  compact: "Compact car",
  large: "SUV / large",
  ev: "EV charging",
  accessible: "Accessible",
  two_wheeler: "Bike / scooter",
};

export const STATUS_STYLE: Record<
  BookingStatus,
  { label: string; tone: "neutral" | "go" | "stop" | "mark" | "sign" }
> = {
  pending: { label: "Awaiting payment", tone: "mark" },
  confirmed: { label: "Confirmed", tone: "go" },
  active: { label: "Parked", tone: "sign" },
  completed: { label: "Completed", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "stop" },
  expired: { label: "Expired", tone: "neutral" },
};
