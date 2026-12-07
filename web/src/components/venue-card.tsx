import Link from "next/link";
import { formatINR } from "@/lib/format";
import { venuePhoto } from "@/lib/photos";
import { VENUE_TYPE_LABEL, type VenueWithSlots } from "@/lib/types";
import { formatHours, lowestPrice } from "@/lib/venues";

export function VenueCard({ venue, query }: { venue: VenueWithSlots; query?: string }) {
  const from = lowestPrice(venue);
  const bikes = venue.slots.some((s) => s.slot_type === "two_wheeler");
  const ev = venue.slots.some((s) => s.slot_type === "ev");
  const href = venue.slug ? `/venues/${venue.slug}${query ? `?${query}` : ""}` : "/venues";

  return (
    <Link href={href} className="group block">
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-paper-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={venuePhoto(venue)}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
      <div className="mt-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          {VENUE_TYPE_LABEL[venue.venue_type]} · {venue.address.split(",").pop()?.trim()}
        </p>
        <p className="mt-1 font-semibold group-hover:underline">{venue.name}</p>
        <p className="mt-0.5 text-sm text-ink-2">{formatHours(venue)}</p>
        <div className="mt-2 flex items-center justify-between">
          <p className="text-sm">
            {from ? (
              <>
                <span className="text-muted">from </span>
                <span className="font-semibold">{formatINR(from)}</span>
                <span className="text-muted"> / hour</span>
              </>
            ) : (
              <span className="font-semibold">Free</span>
            )}
          </p>
          <p className="flex gap-1.5 text-xs text-ink-2">
            {bikes && <span className="rounded bg-soft px-1.5 py-0.5">Bikes</span>}
            {ev && <span className="rounded bg-soft px-1.5 py-0.5">EV</span>}
          </p>
        </div>
      </div>
    </Link>
  );
}
