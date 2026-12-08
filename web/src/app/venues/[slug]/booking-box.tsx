"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatINR } from "@/lib/format";
import type { SlotType } from "@/lib/types";

export type SlotOption = { type: SlotType; label: string; price: number; count: number };

const input =
  "mt-1 w-full rounded-lg border border-rule-strong bg-white px-3 py-2.5 text-[0.95rem] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

const TIMES = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 ? "30" : "00";
  return {
    value: `${String(h).padStart(2, "0")}:${m}`,
    label: `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? "am" : "pm"}`,
  };
});

const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export function BookingBox({
  venuePath,
  options,
  signedIn,
  initial,
}: {
  venuePath: string;
  options: SlotOption[];
  signedIn: boolean;
  initial: { date: string; from: string; to: string };
}) {
  const [type, setType] = useState<SlotType | undefined>(options[0]?.type);
  const [date, setDate] = useState(initial.date);
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [vehicle, setVehicle] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const chosen = options.find((o) => o.type === type);
  const minutes = toMinutes(to) - toMinutes(from);
  const hours = Math.ceil(minutes / 60);
  const total = useMemo(() => (chosen && minutes > 0 ? chosen.price * hours : 0), [chosen, minutes, hours]);

  const problem = !date
    ? "Pick a date"
    : minutes <= 0
      ? "End time must be after start time"
      : vehicle.trim().length < 6
        ? "Enter your vehicle number"
        : null;

  const loginHref = `/login?next=${encodeURIComponent(`${venuePath}?date=${date}&from=${from}&to=${to}`)}`;

  return (
    <div className="rounded-xl border border-rule p-5 shadow-[0_2px_12px_rgba(0,0,0,0.06)]">
      <p className="text-lg font-semibold">Book a slot</p>

      <fieldset className="mt-4">
        <legend className="text-sm font-medium">Vehicle</legend>
        <div className="mt-1.5 grid gap-2">
          {options.map((o) => (
            <label
              key={o.type}
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-[0.95rem] ${
                type === o.type ? "border-brand bg-brand-tint" : "border-rule-strong hover:border-ink-2"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <input
                  type="radio"
                  name="type"
                  checked={type === o.type}
                  onChange={() => setType(o.type)}
                  className="accent-brand"
                />
                {o.label}
              </span>
              <span className="text-ink-2">{o.price ? `${formatINR(o.price)}/hr` : "Free"}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-4 block text-sm font-medium">
        Date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} />
      </label>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">
          From
          <select value={from} onChange={(e) => setFrom(e.target.value)} className={input}>
            {TIMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Until
          <select value={to} onChange={(e) => setTo(e.target.value)} className={input}>
            {TIMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
      </div>

      <label className="mt-3 block text-sm font-medium">
        Vehicle number
        <input
          value={vehicle}
          onChange={(e) => setVehicle(e.target.value.toUpperCase().replace(/\s+/g, ""))}
          placeholder="KA01AB1234"
          className={`${input} uppercase`}
        />
      </label>

      <div className="mt-5 flex items-baseline justify-between border-t border-rule pt-4">
        <span className="text-ink-2">
          Total{minutes > 0 ? ` · ${hours} ${hours === 1 ? "hour" : "hours"}` : ""}
        </span>
        <span className="text-2xl font-bold">{chosen?.price === 0 && minutes > 0 ? "Free" : formatINR(total)}</span>
      </div>

      {signedIn ? (
        <button
          onClick={() => setSubmitted(true)}
          disabled={!!problem}
          className="mt-4 w-full rounded-lg bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-rule-strong"
        >
          {problem ?? "Reserve and pay"}
        </button>
      ) : (
        <Link
          href={loginHref}
          className="mt-4 block w-full rounded-lg bg-brand py-3 text-center font-semibold text-white hover:bg-brand-dark"
        >
          Log in to book
        </Link>
      )}

      {submitted && (
        <p className="mt-3 rounded-lg bg-mark-tint px-3 py-2 text-sm text-ink-2">
          Booking and payment are being connected next. Nothing was charged.
        </p>
      )}
      <p className="mt-3 text-center text-xs text-muted">Your slot is held for 15 minutes while you pay.</p>
    </div>
  );
}
