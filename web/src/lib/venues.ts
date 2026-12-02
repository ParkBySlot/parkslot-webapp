import { DEMO_VENUES } from "./demo-data";
import { isSupabaseConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";
import type { VenueType, VenueWithSlots } from "./types";

export type Source = "live" | "demo";

const VENUE_COLUMNS =
  "id, name, slug, venue_type, description, address, city, state, postal_code, opens_at, closes_at, latitude, longitude, image_url, slots(id, label, slot_type, price_per_hour, floor, status)";

/** Active venues, optionally filtered by type and city. Falls back to demo data without Supabase. */
export async function listVenues(filter: { type?: VenueType; city?: string } = {}): Promise<{
  venues: VenueWithSlots[];
  source: Source;
  error?: string;
}> {
  if (!isSupabaseConfigured()) {
    const venues = DEMO_VENUES.filter(
      (v) =>
        (!filter.type || v.venue_type === filter.type) &&
        (!filter.city || v.city?.toLowerCase() === filter.city.toLowerCase()),
    );
    return { venues, source: "demo" };
  }

  const supabase = await createClient();
  let query = supabase
    .from("venues")
    .select(VENUE_COLUMNS)
    .eq("is_active", true)
    .eq("slots.is_active", true)
    .order("name");
  if (filter.type) query = query.eq("venue_type", filter.type);
  if (filter.city) query = query.ilike("city", filter.city);

  const { data, error } = await query.overrideTypes<VenueWithSlots[], { merge: false }>();
  if (error) return { venues: [], source: "live", error: error.message };
  return { venues: data.map(normalise), source: "live" };
}

export async function getVenueBySlug(
  slug: string,
): Promise<{ venue: VenueWithSlots | null; source: Source }> {
  if (!isSupabaseConfigured()) {
    return { venue: DEMO_VENUES.find((v) => v.slug === slug) ?? null, source: "demo" };
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("venues")
    .select(VENUE_COLUMNS)
    .eq("slug", slug)
    .eq("is_active", true)
    .eq("slots.is_active", true)
    .maybeSingle()
    .overrideTypes<VenueWithSlots | null, { merge: false }>();

  return { venue: data ? normalise(data) : null, source: "live" };
}

/** Postgres numerics arrive as strings; slots sorted by floor then label. */
function normalise(v: VenueWithSlots): VenueWithSlots {
  return {
    ...v,
    slots: (v.slots ?? [])
      .map((s) => ({ ...s, price_per_hour: Number(s.price_per_hour) }))
      .sort((a, b) => (a.floor ?? "").localeCompare(b.floor ?? "") || a.label.localeCompare(b.label)),
  };
}

export function lowestPrice(v: VenueWithSlots) {
  // Ignore free (e.g. accessible) bays so "from ₹X" reflects what most drivers pay.
  const prices = v.slots.map((s) => s.price_per_hour);
  const paid = prices.filter((p) => p > 0);
  if (paid.length) return Math.min(...paid);
  return prices.length ? 0 : null;
}

export function formatHours(v: { opens_at: string | null; closes_at: string | null }) {
  if (!v.opens_at || !v.closes_at) return "Event days only";
  const t = (s: string) => {
    const [h, m] = s.split(":").map(Number);
    const suffix = h >= 12 && h < 24 ? "pm" : "am";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return m ? `${h12}:${String(m).padStart(2, "0")} ${suffix}` : `${h12} ${suffix}`;
  };
  if (v.closes_at.startsWith("23:59")) return `${t(v.opens_at)} – midnight`;
  return `${t(v.opens_at)} – ${t(v.closes_at)}`;
}
