# ParkBySlot — 7-day launch plan

**Goal:** a live, mobile-friendly web app where drivers pre-book parking at metro
stations, malls, theatres and events, pay via Razorpay (INR) when the slot isn't
free, and show a booking code at the gate.

## Decisions (locked)

| Topic       | Decision                                                              |
|-------------|-----------------------------------------------------------------------|
| Market      | India first — INR, Razorpay (UPI / cards / wallets), bikes + cars      |
| Frontend    | **One** Next.js web app, role-based screens (driver / operator / admin)|
| Backend     | Next.js route handlers + Supabase (replaces the separate Express app)  |
| Database    | Hosted Supabase project (free tier)                                    |
| Mobile      | Mobile-first responsive web app now; native app after launch           |
| Hosting     | Vercel (frontend + API) + Supabase                                     |

## Branches

| Branch | Purpose | Deploys to |
|--------|---------|------------|
| `dev`  | Daily work; every feature lands here first | Vercel preview + Supabase **dev** project |
| `prod` | Only tested code, merged from `dev` | Live domain + Supabase **prod** project |

`park_initial` is the original Stage 1 branch. Use two separate Supabase
projects (dev / prod) so test bookings and payments never touch real data.

## Built to sell and pitch

Two customer groups, and the app has to win both:

- **Drivers (free to use):** find parking in under 30 seconds, pay with UPI, show a QR at the gate.
  Revenue: a small **convenience fee per paid booking** (e.g. ₹5–₹15).
- **Operators (malls, metro, theatres, event organisers):** get bookings, plus advance payment and fewer gate queues.
  Revenue: **commission on bookings** (e.g. 10%) and later a monthly SaaS plan.

Features that make the pitch:
- Landing page with a clear value proposition and a **"List your parking"** sign-up for operators.
- Operator dashboard with **occupancy, revenue and peak-hour charts** (the numbers you show investors and venues).
- Public, Google-searchable venue and event pages (`/parking/orion-mall-bengaluru`) for organic reach.
- One-tap **WhatsApp share** of a booking or venue page, plus referral codes later.
- Admin metrics: total bookings, GMV (gross booking value), active venues, repeat users.

## Day by day

| Day | Focus | Done when |
|-----|-------|-----------|
| 1 | **Schema 1.5** — venue types, events, two-wheeler slots, vehicle number, booking code, 15-min payment hold, safe booking functions, RLS hardening. Create hosted Supabase project. | Migrations applied on Supabase; seed data visible |
| 2 | **App skeleton** — Next.js + Tailwind, Supabase auth (email OTP / magic link + phone later), role-based layout, deploy to Vercel. | Can sign up / log in on the live URL |
| 3 | **Driver: discover & book** — home search (city, venue type), venue page, date/time picker, available slots, create booking. | A driver can hold a slot |
| 4 | **Payments** — Razorpay order on booking, checkout, webhook → confirm booking; free slots confirm instantly; auto-expiry of unpaid holds. | Paid booking confirmed end-to-end (test mode) |
| 5 | **Driver: my bookings** — booking pass with QR code, cancel, history. **Operator** — my venues, slots, events, today's bookings, check-in by code/QR scan. | Operator can verify a driver at the gate |
| 6 | **Admin** — users, venues approval, bookings, revenue. Email confirmations. Public venue pages for Google search. | Admin can see everything |
| 7 | **Polish & launch** — mobile QA, error states, loading states, Razorpay live keys, domain, real venue data. | Public launch |

## After launch
- Native Android/iOS (Expo / React Native reusing the same Supabase backend)
- SMS / WhatsApp reminders
- Live slot occupancy (sensors / operator toggles), maps & navigation
- Dynamic pricing for events
