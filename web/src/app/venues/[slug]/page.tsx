import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCurrentProfile } from "@/lib/auth";
import { formatINR } from "@/lib/format";
import { venuePhoto } from "@/lib/photos";
import { SLOT_TYPE_LABEL, VENUE_TYPE_LABEL, type SlotType } from "@/lib/types";
import { formatHours, getVenueBySlug } from "@/lib/venues";
import { BookingBox, type SlotOption } from "./booking-box";

type Search = { date?: string; from?: string; to?: string };

export async function generateMetadata({ params }: PageProps<"/venues/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { venue } = await getVenueBySlug(slug);
  return { title: venue ? `Parking at ${venue.name}` : "Parking" };
}

export default function VenuePage({ params, searchParams }: PageProps<"/venues/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 w-full max-w-6xl px-4 py-8"><div className="h-full rounded-xl bg-paper-2" /></div>}>
      <Venue params={params} searchParams={searchParams as Promise<Search>} />
    </Suspense>
  );
}

async function Venue({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const [{ venue, source }, profile] = await Promise.all([getVenueBySlug(slug), getCurrentProfile()]);
  if (!venue) notFound();

  // One row per slot type: how many slots and the price per hour.
  const byType = new Map<SlotType, { count: number; price: number; floors: Set<string> }>();
  for (const s of venue.slots) {
    const row = byType.get(s.slot_type) ?? { count: 0, price: s.price_per_hour, floors: new Set() };
    row.count += 1;
    row.price = Math.min(row.price, s.price_per_hour);
    if (s.floor) row.floors.add(s.floor);
    byType.set(s.slot_type, row);
  }
  const options: SlotOption[] = [...byType].map(([type, r]) => ({
    type,
    label: SLOT_TYPE_LABEL[type],
    price: r.price,
    count: r.count,
  }));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <nav className="text-sm text-muted">
        <Link href="/venues" className="hover:text-ink hover:underline">Parking in Bengaluru</Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink-2">{venue.name}</span>
      </nav>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="aspect-[16/8] overflow-hidden rounded-xl bg-paper-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={venuePhoto(venue)} alt={venue.name} className="size-full object-cover" />
          </div>

          <p className="mt-5 text-sm font-medium uppercase tracking-wide text-muted">
            {VENUE_TYPE_LABEL[venue.venue_type]}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{venue.name}</h1>
          <p className="mt-1 text-ink-2">
            {venue.address}, {venue.city} {venue.postal_code}
          </p>
          {venue.latitude && venue.longitude && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${venue.latitude},${venue.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-sm font-medium text-brand hover:underline"
            >
              Open in Google Maps
            </a>
          )}

          <dl className="mt-6 grid gap-4 rounded-xl border border-rule p-5 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-muted">Open</dt>
              <dd className="mt-0.5 font-medium">{formatHours(venue)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Slots</dt>
              <dd className="mt-0.5 font-medium">{venue.slots.length}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Payment</dt>
              <dd className="mt-0.5 font-medium">UPI, card, netbanking</dd>
            </div>
          </dl>

          {venue.description && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold">About this parking</h2>
              <p className="mt-2 text-ink-2">{venue.description}</p>
            </section>
          )}

          <section className="mt-8">
            <h2 className="text-lg font-semibold">Prices</h2>
            <table className="mt-3 w-full text-left text-[0.95rem]">
              <thead className="border-b border-rule text-sm text-muted">
                <tr>
                  <th className="py-2 font-normal">Vehicle</th>
                  <th className="py-2 font-normal">Slots</th>
                  <th className="hidden py-2 font-normal sm:table-cell">Level</th>
                  <th className="py-2 text-right font-normal">Per hour</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {[...byType].map(([type, r]) => (
                  <tr key={type}>
                    <td className="py-3 font-medium">{SLOT_TYPE_LABEL[type]}</td>
                    <td className="py-3 text-ink-2">{r.count}</td>
                    <td className="hidden py-3 text-ink-2 sm:table-cell">{[...r.floors].join(", ") || "Ground"}</td>
                    <td className="py-3 text-right font-medium">{r.price ? formatINR(r.price) : "Free"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {source === "demo" && (
            <p className="mt-6 rounded-lg bg-mark-tint px-4 py-2.5 text-sm text-ink-2">
              Sample venue. Connect Supabase in <code>web/.env.local</code> to see live slots.
            </p>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <BookingBox
            venuePath={`/venues/${slug}`}
            options={options}
            signedIn={!!profile}
            initial={{ date: sp.date ?? "", from: sp.from ?? "10:00", to: sp.to ?? "12:00" }}
          />
        </aside>
      </div>
    </div>
  );
}
