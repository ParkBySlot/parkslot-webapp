import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentProfile, homeFor } from "@/lib/auth";

/** Post-login landing: routes each role to its home. */
export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="p-8 text-slate-500">Loading…</p>}>
      <RoleRedirect />
    </Suspense>
  );
}

async function RoleRedirect() {
  const profile = await getCurrentProfile();
  redirect(profile ? homeFor(profile.role) : "/login");
  return null;
}
