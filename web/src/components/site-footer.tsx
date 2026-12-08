import Link from "next/link";
import { Logo } from "./logo";

const COLUMNS = [
  {
    title: "Parking",
    links: [
      ["Metro stations", "/venues?type=metro"],
      ["Malls", "/venues?type=mall"],
      ["Theatres", "/venues?type=theatre"],
      ["Events", "/venues?type=event_venue"],
    ],
  },
  {
    title: "Your account",
    links: [
      ["My bookings", "/bookings"],
      ["Log in", "/login"],
    ],
  },
  {
    title: "Business",
    links: [
      ["List your parking", "/login?role=operator"],
      ["Operator dashboard", "/operator"],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-rule bg-soft">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">
            Book parking ahead at metro stations, malls, theatres and events.
          </p>
        </div>
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <p className="text-sm font-semibold">{c.title}</p>
            <ul className="mt-3 space-y-2 text-sm text-ink-2">
              {c.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="hover:text-ink hover:underline">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-rule">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-5 text-xs text-muted">
          <p>© ParkBySlot, Bengaluru</p>
          <p>Prices in ₹, inclusive of GST</p>
        </div>
      </div>
    </footer>
  );
}
