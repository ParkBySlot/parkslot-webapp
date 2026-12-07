import Link from "next/link";
import { Suspense } from "react";
import { VenueCard } from "@/components/venue-card";
import { DEMO_VENUES } from "@/lib/demo-data";
import { PHOTOS, TYPE_PHOTO } from "@/lib/photos";
import { VENUE_TYPES } from "@/lib/types";
import { listVenues } from "@/lib/venues";

const input =
  "mt-1 w-full rounded-lg border border-rule-strong bg-white px-3 py-2.5 text-[0.95rem] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

const TIMES = Array.from({ length: 36 }, (_, i) => {
  const mins = 6 * 60 + i * 30; // 6:00 am to 11:30 pm
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const label = `${h % 12 === 0 ? 12 : h % 12}:${m ? "30" : "00"} ${h < 12 ? "am" : "pm"}`;
  return { value: `${String(h).padStart(2, "0")}:${m ? "30" : "00"}`, label };
});

export default function Home() {
  return (
    <>
      <Hero />
      <Popular />
      <Categories />
      <HowItWorks />
      <ForOperators />
      <Faq />
    </>
  );
}

function Hero() {
  return (
    <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pb-12 pt-10 lg:grid-cols-2 lg:pb-16 lg:pt-14">
      <div>
        <h1 className="text-[2.1rem] font-bold leading-tight tracking-tight sm:text-[2.75rem]">
          Book your parking before you leave home
        </h1>
        <p className="mt-3 text-lg text-ink-2">
          Metro stations, malls, theatres and event grounds in Bengaluru.
        </p>

        <form action="/venues" className="mt-7 rounded-xl border border-rule bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.06)]">
          <label className="block text-sm font-medium">
            Where are you going?
            <input
              name="q"
              list="venue-list"
              placeholder="e.g. Orion Mall, MG Road Metro"
              className={input}
            />
            <datalist id="venue-list">
              {DEMO_VENUES.map((v) => (
                <option key={v.id} value={v.name} />
              ))}
            </datalist>
          </label>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="col-span-2 block text-sm font-medium sm:col-span-1">
              Date
              <input type="date" name="date" className={input} />
            </label>
            <label className="block text-sm font-medium">
              From
              <select name="from" defaultValue="10:00" className={input}>
                {TIMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Until
              <select name="to" defaultValue="12:00" className={input}>
                {TIMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
          </div>

          <button className="mt-5 w-full rounded-lg bg-brand py-3 font-semibold text-white hover:bg-brand-dark">
            Find parking
          </button>
        </form>

        <p className="mt-4 text-sm text-muted">Pay with UPI, card or netbanking. Show your booking code at the gate.</p>
      </div>

      <div className="hidden overflow-hidden rounded-2xl lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PHOTOS.hero} alt="Cars parked in a covered car park" className="aspect-[4/3.6] w-full object-cover" />
      </div>
    </section>
  );
}

function Popular() {
  return (
    <section className="border-t border-rule">
      <div className="mx-auto w-full max-w-6xl px-4 py-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-bold tracking-tight">Popular in Bengaluru</h2>
          <Link href="/venues" className="text-sm font-medium text-brand hover:underline">See all</Link>
        </div>
        <Suspense fallback={<CardsSkeleton />}>
          <PopularVenues />
        </Suspense>
      </div>
    </section>
  );
}

async function PopularVenues() {
  const { venues } = await listVenues({ city: "Bengaluru" });
  return (
    <div className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
      {venues.slice(0, 4).map((v) => (
        <VenueCard key={v.id} venue={v} />
      ))}
    </div>
  );
}

function CardsSkeleton() {
  return (
    <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i}>
          <div className="aspect-[4/3] rounded-xl bg-paper-2" />
          <div className="mt-3 h-4 w-2/3 rounded bg-paper-2" />
        </div>
      ))}
    </div>
  );
}

function Categories() {
  return (
    <section className="bg-soft">
      <div className="mx-auto w-full max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-bold tracking-tight">Where do you need to park?</h2>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {VENUE_TYPES.map((t) => (
            <Link
              key={t.value}
              href={`/venues?type=${t.value}`}
              className="group relative block aspect-[4/3] overflow-hidden rounded-xl"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={TYPE_PHOTO[t.value]}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="font-semibold">{t.label}</p>
                <p className="mt-0.5 hidden text-sm text-white/85 sm:block">{t.blurb}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ["Search", "Pick the place and the time you'll be there. We show the slots still free for that window."],
  ["Book and pay", "Choose a car, bike or EV slot and pay online. Your slot is held while you pay."],
  ["Park", "Show the booking code at the entry gate. The attendant checks you in."],
];

function HowItWorks() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-14">
      <h2 className="text-2xl font-bold tracking-tight">How it works</h2>
      <div className="mt-8 grid gap-8 sm:grid-cols-3">
        {STEPS.map(([title, body], i) => (
          <div key={title}>
            <span className="grid size-9 place-items-center rounded-full bg-brand-tint font-semibold text-brand">
              {i + 1}
            </span>
            <h3 className="mt-3 font-semibold">{title}</h3>
            <p className="mt-1 text-[0.95rem] leading-relaxed text-ink-2">{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function ForOperators() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-14">
      <div className="grid overflow-hidden rounded-2xl border border-rule md:grid-cols-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PHOTOS.operator} alt="An open-air parking lot" loading="lazy" className="h-56 w-full object-cover md:h-full" />
        <div className="p-7 sm:p-10">
          <p className="text-sm font-medium text-brand">For parking owners</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Run a mall, metro or event car park?</h2>
          <p className="mt-3 text-ink-2">
            List your parking on ParkBySlot. Drivers book and pay in advance, your staff check them in with a
            code, and you see every booking and payment in one dashboard.
          </p>
          <ul className="mt-5 space-y-2 text-[0.95rem] text-ink-2">
            <li>• Set your own hourly rates, or a flat fee for events</li>
            <li>• Separate prices for cars, bikes and EV slots</li>
            <li>• Unpaid bookings are released automatically</li>
          </ul>
          <Link
            href="/login?role=operator"
            className="mt-7 inline-block rounded-lg bg-ink px-5 py-3 font-medium text-white hover:bg-asphalt-2"
          >
            List your parking
          </Link>
        </div>
      </div>
    </section>
  );
}

const FAQ = [
  ["Is my slot guaranteed?", "Yes. Once your booking is confirmed, that slot is reserved for you for the time you picked."],
  ["How long is a slot held while I pay?", "15 minutes. If payment isn't completed by then, the slot is released for others."],
  ["Can I park a bike or scooter?", "Yes, most venues have two-wheeler slots, usually at a lower rate than cars."],
  ["What do I show at the gate?", "Your 8-character booking code, from My bookings. The attendant enters it to check you in."],
  ["Can I cancel?", "Yes, you can cancel from My bookings before your booking starts."],
];

function Faq() {
  return (
    <section className="border-t border-rule">
      <div className="mx-auto w-full max-w-3xl px-4 py-14">
        <h2 className="text-2xl font-bold tracking-tight">Frequently asked questions</h2>
        <div className="mt-6 divide-y divide-rule border-y border-rule">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {q}
                <span className="text-xl leading-none text-muted transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-ink-2">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
