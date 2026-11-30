import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CardSkeleton, EmptyState, PageShell } from "@/components/page-shell";
import { requireRole } from "@/lib/auth";
import { formatINR, formatWindow } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { SLOT_TYPE_LABEL, STATUS_STYLE, type BookingStatus, type SlotType } from "@/lib/types";

export const metadata: Metadata = { title: "My bookings" };

type BookingRow = {
  id: string;
  booking_code: string;
  status: BookingStatus;
  start_time: string;
  end_time: string;
  total_amount: number;
  vehicle_number: string | null;
  venues: { name: string; city: string | null } | null;
  slots: { label: string; slot_type: SlotType } | null;
};

export default function BookingsPage() {
  return (
    <PageShell
      title="My bookings"
      subtitle="Show the booking code at the gate."
      action={
        <Link href="/venues" className="rounded-lg bg-teal-700 px-4 py-2.5 font-medium text-white hover:bg-teal-800">
          Book parking
        </Link>
      }
    >
      <Suspense fallback={<CardSkeleton />}>
        <BookingList />
      </Suspense>
    </PageShell>
  );
}

async function BookingList() {
  const profile = await requireRole(["driver"], "/bookings");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(
      "id, booking_code, status, start_time, end_time, total_amount, vehicle_number, venues(name, city), slots(label, slot_type)",
    )
    .eq("driver_id", profile.id)
    .order("start_time", { ascending: false })
    .limit(50)
    .overrideTypes<BookingRow[], { merge: false }>();

  if (error) return <p className="text-rose-700">Couldn&apos;t load bookings: {error.message}</p>;

  if (!data.length) {
    return (
      <EmptyState title="No bookings yet">
        <Link href="/venues" className="font-medium text-teal-700 underline underline-offset-4">
          Find parking near you
        </Link>
      </EmptyState>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.map((b) => {
        const status = STATUS_STYLE[b.status];
        return (
          <li key={b.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{b.venues?.name}</p>
                <p className="text-sm text-slate-500">{b.venues?.city}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}>
                {status.label}
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-700">{formatWindow(b.start_time, b.end_time)}</p>
            <p className="mt-1 text-sm text-slate-500">
              Slot {b.slots?.label} · {b.slots ? SLOT_TYPE_LABEL[b.slots.slot_type] : ""} · {b.vehicle_number}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="font-mono text-lg font-semibold tracking-widest">{b.booking_code}</span>
              <span className="font-medium">{formatINR(b.total_amount)}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
