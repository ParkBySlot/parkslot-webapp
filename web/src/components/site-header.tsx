import Link from "next/link";
import { Suspense } from "react";
import { getCurrentProfile, homeFor } from "@/lib/auth";
import { Logo } from "./logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-6 text-[0.95rem] text-ink-2 md:flex">
            <Link href="/venues" className="hover:text-ink">Find parking</Link>
            <Link href="/venues?type=event_venue" className="hover:text-ink">Events</Link>
            <Link href="/login?role=operator" className="hover:text-ink">List your parking</Link>
          </nav>
        </div>
        <Suspense fallback={<div className="h-9 w-24" />}>
          <UserNav />
        </Suspense>
      </div>
    </header>
  );
}

async function UserNav() {
  const profile = await getCurrentProfile();

  if (!profile) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" className="rounded-lg px-3 py-2 text-[0.95rem] font-medium text-ink hover:bg-soft">
          Log in
        </Link>
        <Link
          href="/login"
          className="rounded-lg bg-brand px-4 py-2 text-[0.95rem] font-medium text-white hover:bg-brand-dark"
        >
          Sign up
        </Link>
      </div>
    );
  }

  const label =
    profile.role === "admin" ? "Admin" : profile.role === "operator" ? "My venues" : "My bookings";

  return (
    <div className="flex items-center gap-1 text-[0.95rem]">
      <Link href={homeFor(profile.role)} className="rounded-lg px-3 py-2 font-medium hover:bg-soft">
        {label}
      </Link>
      <form action="/auth/signout" method="post">
        <button className="rounded-lg px-3 py-2 text-muted hover:bg-soft hover:text-ink">Log out</button>
      </form>
    </div>
  );
}
