import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton, EmptyState, PageShell } from "@/components/page-shell";
import { requireRole } from "@/lib/auth";
import { formatINR } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { VENUE_TYPE_LABEL, type VenueType } from "@/lib/types";

export const metadata: Metadata = { title: "My venues" };

type VenueRow = {
  id: string;
  name: string;
  venue_type: VenueType;
  city: string | null;
  is_active: boolean;
  slots: { count: number }[];
};

export default function OperatorPage() {
  return (
    <PageShell title="My venues" subtitle="Your parking locations, slots and today's activity.">
      <Suspense fallback={<CardSkeleton />}>
        <OperatorOverview />
      </Suspense>
    </PageShell>
  );
}

async function OperatorOverview() {
  const profile = await requireRole(["operator"], "/operator");
  const supabase = await createClient();

  const startOfDayIST = new Date(
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) + "T00:00:00+05:30",
  );
  const endOfDayIST = new Date(startOfDayIST.getTime() + 24 * 60 * 60 * 1000);

  const [venuesRes, todayRes] = await Promise.all([
    supabase
      .from("venues")
      .select("id, name, venue_type, city, is_active, slots(count)")
      .eq("operator_id", profile.id)
      .order("name")
      .overrideTypes<VenueRow[], { merge: false }>(),
    supabase
      .from("bookings")
      .select("total_amount, status, venues!inner(operator_id)")
      .eq("venues.operator_id", profile.id)
      .gte("start_time", startOfDayIST.toISOString())
      .lt("start_time", endOfDayIST.toISOString())
      .in("status", ["confirmed", "active", "completed"]),
  ]);

  if (venuesRes.error) return <p className="text-rose-700">{venuesRes.error.message}</p>;

  const venues = venuesRes.data;
  const today = todayRes.data ?? [];
  const totalSlots = venues.reduce((sum, v) => sum + (v.slots[0]?.count ?? 0), 0);
  const revenueToday = today.reduce((sum, b) => sum + Number(b.total_amount), 0);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Venues" value={venues.length} />
        <Stat label="Slots" value={totalSlots} />
        <Stat label="Bookings today" value={today.length} />
        <Stat label="Revenue today" value={formatINR(revenueToday)} />
      </div>

      {venues.length === 0 ? (
        <EmptyState title="You haven't added a venue yet">
          Venue setup is coming next. Meanwhile, contact us to list your parking.
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {venues.map((v) => (
            <li key={v.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{v.name}</p>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    v.is_active ? "bg-teal-100 text-teal-800" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {v.is_active ? "Live" : "Hidden"}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {VENUE_TYPE_LABEL[v.venue_type]} · {v.city}
              </p>
              <p className="mt-4 text-sm text-slate-700">{v.slots[0]?.count ?? 0} slots</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}
