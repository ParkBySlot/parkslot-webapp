import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton, PageShell } from "@/components/page-shell";
import { requireRole } from "@/lib/auth";
import { formatINR } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <PageShell title="Platform overview" subtitle="All users, venues and bookings across ParkBySlot.">
      <Suspense fallback={<CardSkeleton count={4} />}>
        <AdminStats />
      </Suspense>
    </PageShell>
  );
}

async function AdminStats() {
  await requireRole(["admin"], "/admin");
  const supabase = await createClient();

  const count = (table: string) => supabase.from(table).select("*", { count: "exact", head: true });

  const [users, venues, bookings, paid] = await Promise.all([
    count("users"),
    count("venues"),
    count("bookings"),
    supabase.from("payments").select("amount").eq("status", "succeeded"),
  ]);

  const gmv = (paid.data ?? []).reduce((sum, p) => sum + Number(p.amount), 0);

  const stats = [
    { label: "Users", value: users.count ?? 0 },
    { label: "Venues", value: venues.count ?? 0 },
    { label: "Bookings", value: bookings.count ?? 0 },
    { label: "Gross booking value", value: formatINR(gmv) },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">{s.label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">{s.value}</p>
        </div>
      ))}
    </div>
  );
}
