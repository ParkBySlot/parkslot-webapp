import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <p>ParkBySlot: your parking spot, booked before you leave.</p>
        <div className="flex gap-4">
          <Link href="/venues" className="hover:text-slate-800">Find parking</Link>
          <Link href="/login?role=operator" className="hover:text-slate-800">List your parking</Link>
        </div>
      </div>
    </footer>
  );
}
