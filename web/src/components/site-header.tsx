import Link from "next/link";
import { Suspense } from "react";
import { getCurrentProfile, homeFor } from "@/lib/auth";
import { Logo } from "./logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav className="flex items-center gap-1 text-sm sm:gap-3">
          <Link href="/venues" className="rounded-md px-2 py-1.5 text-slate-700 hover:bg-slate-100">
            Find parking
          </Link>
          <Suspense fallback={<div className="h-9 w-20 animate-pulse rounded-lg bg-slate-100" />}>
            <UserNav />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

async function UserNav() {
  const profile = await getCurrentProfile();

  if (!profile) {
    return (
      <Link
        href="/login"
        className="rounded-lg bg-teal-700 px-3 py-2 font-medium text-white hover:bg-teal-800"
      >
        Sign in
      </Link>
    );
  }

  const label =
    profile.role === "admin" ? "Admin" : profile.role === "operator" ? "My venues" : "My bookings";

  return (
    <>
      <Link
        href={homeFor(profile.role)}
        className="rounded-md px-2 py-1.5 font-medium text-teal-800 hover:bg-teal-50"
      >
        {label}
      </Link>
      <form action="/auth/signout" method="post">
        <button className="rounded-md px-2 py-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800">
          Sign out
        </button>
      </form>
    </>
  );
}
