import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { VenueCard } from "@/components/venue-card";
import { VENUE_TYPES, type VenueType } from "@/lib/types";
import { listVenues } from "@/lib/venues";

export const metadata: Metadata = { title: "Find parking in Bengaluru" };

type Search = { q?: string; type?: string; city?: string; date?: string; from?: string; to?: string };

export default function VenuesPage({ searchParams }: PageProps<"/venues">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </div>
  );
}

const isVenueType = (t?: string): t is VenueType =>
  !!t && ["metro", "mall", "theatre", "event_venue", "other"].includes(t);

async function Results({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const type = isVenueType(sp.type) ? sp.type : undefined;
  const q = sp.q?.trim().toLowerCase() ?? "";

  const { venues: all, source, error } = await listVenues({ type, city: sp.city || "Bengaluru" });
  const venues = q
    ? all.filter((v) => `${v.name} ${v.address} ${v.city}`.toLowerCase().includes(q))
    : all;

  // Keep the visitor's date/time when they open a venue or switch filters.
  const carry = new URLSearchParams();
  for (const k of ["date", "from", "to"] as const) if (sp[k]) carry.set(k, sp[k]!);
  const chipHref = (t?: VenueType) => {
    const p = new URLSearchParams(carry);
    if (t) p.set("type", t);
    if (sp.q) p.set("q", sp.q);
    return `/venues${p.size ? `?${p}` : ""}`;
  };

  const typeLabel = VENUE_TYPES.find((t) => t.value === type)?.label;

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {typeLabel ? `${typeLabel} parking` : "Parking"} in Bengaluru
      </h1>
      <p className="mt-1 text-ink-2">
        {venues.length} {venues.length === 1 ? "place" : "places"}
        {sp.q ? ` matching “${sp.q}”` : ""}
        {sp.date ? ` · ${sp.date}${sp.from ? `, ${sp.from}–${sp.to ?? ""}` : ""}` : ""}
      </p>

      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        <Chip href={chipHref()} active={!type}>All</Chip>
        {VENUE_TYPES.map((t) => (
          <Chip key={t.value} href={chipHref(t.value)} active={type === t.value}>
            {t.label}
          </Chip>
        ))}
      </div>

      {source === "demo" && (
        <p className="mt-4 rounded-lg bg-mark-tint px-4 py-2.5 text-sm text-ink-2">
          Showing sample venues. Connect Supabase in <code>web/.env.local</code> to see live data.
        </p>
      )}
      {error && <p className="mt-4 rounded-lg bg-stop-tint px-4 py-2.5 text-sm text-stop">{error}</p>}

      {venues.length ? (
        <div className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {venues.map((v) => (
            <VenueCard key={v.id} venue={v} query={carry.toString()} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed border-rule-strong px-6 py-14 text-center">
          <p className="font-semibold">No parking found</p>
          <p className="mt-1 text-ink-2">
            Try another name, or <Link href="/venues" className="text-brand hover:underline">see all places</Link>.
          </p>
        </div>
      )}
    </>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm ${
        active ? "border-ink bg-ink text-white" : "border-rule-strong text-ink-2 hover:border-ink hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
}

function ResultsSkeleton() {
  return (
    <div>
      <div className="h-8 w-72 rounded bg-paper-2" />
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="aspect-[4/3] rounded-xl bg-paper-2" />
        ))}
      </div>
    </div>
  );
}
