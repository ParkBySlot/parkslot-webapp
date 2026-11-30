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

export const VENUE_TYPES: { value: VenueType; label: string; emoji: string; blurb: string }[] = [
  { value: "metro", label: "Metro stations", emoji: "🚇", blurb: "Park and ride without circling for a spot" },
  { value: "mall", label: "Malls", emoji: "🛍️", blurb: "Weekend shopping, no basement queues" },
  { value: "theatre", label: "Theatres", emoji: "🎬", blurb: "Make the opening scene, every time" },
  { value: "event_venue", label: "Events", emoji: "🎤", blurb: "Concerts and matches, a spot held for you" },
];

export const VENUE_TYPE_LABEL: Record<VenueType, string> = {
  metro: "Metro",
  mall: "Mall",
  theatre: "Theatre",
  event_venue: "Events",
  other: "Parking",
};

export const SLOT_TYPE_LABEL: Record<SlotType, string> = {
  standard: "Car",
  compact: "Compact car",
  large: "Large / SUV",
  ev: "EV charging",
  accessible: "Accessible",
  two_wheeler: "Bike / scooter",
};

export const STATUS_STYLE: Record<BookingStatus, { label: string; className: string }> = {
  pending: { label: "Awaiting payment", className: "bg-amber-100 text-amber-800" },
  confirmed: { label: "Confirmed", className: "bg-teal-100 text-teal-800" },
  active: { label: "Parked", className: "bg-blue-100 text-blue-800" },
  completed: { label: "Completed", className: "bg-slate-100 text-slate-700" },
  cancelled: { label: "Cancelled", className: "bg-rose-100 text-rose-700" },
  expired: { label: "Expired", className: "bg-slate-100 text-slate-500" },
};
