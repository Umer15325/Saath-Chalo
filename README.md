# Saath Chalo — NED University Event Companion

A mobile-first **Next.js (App Router) + TypeScript + Tailwind CSS v4 + Supabase** web app where students of **NED University (Karachi)** find company for upcoming campus events (Qawali nights, tech talks, sports, society events, workshops).

---

## Key Architecture & Security Decisions (CE Notes)

1. **Split `profile_contacts` from `profiles`**: Postgres Row Level Security filters **rows**, not **columns**. Putting `whatsapp_number` in `profiles` would let any authenticated student query phone numbers directly via the Supabase API. Isolating WhatsApp numbers into `profile_contacts` guarantees unauthorized browsers **never receive** phone numbers.
2. **Atomic `respond_to_join_request()` RPC (`FOR UPDATE`)**: Accepting a request locks the parent `events` row inside a Postgres transaction before counting accepted members, preventing race conditions from overbooking `max_group_size`.
3. **Trigger-generated `notifications`**: Clients have **no `INSERT` policy** on `notifications`. Database triggers on `join_requests` generate alerts reliably so nobody can spoof notifications.
4. **Database-enforced rate limiting (Free Tier)**: `rate_limits` is checked inside `BEFORE INSERT` triggers (`5 events/24h`, `15 join requests/hr`, `5 reports/hr`). No Redis or Upstash account required.
5. **Karachi Time (`Asia/Karachi`, UTC+5)**: `event_starts_at_pkt()` ensures upcoming-only feeds expire at exact PKT time, even though Vercel servers run in UTC.
6. **Verified Server Sessions**: `src/proxy.ts` refreshes `@supabase/ssr` cookies and every Server Component / Action calls `supabase.auth.getUser()` (never trusting unverified `getSession()` alone).
7. **Bidirectional Blocking**: `is_blocked_between()` is wired into RLS policies on `events`, `join_requests`, and `profile_contacts`.

---

## 1. Prerequisites (100% Free Tier)

- Node.js 20+
- A free [Supabase](https://supabase.com) project
- A free [Vercel](https://vercel.com) account (for deployment)

---

## 2. Local Setup

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase Dashboard → **Project Settings → API → Project URL**
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — **Project Settings → API → anon public key**
- `NEXT_PUBLIC_APP_URL` — `http://localhost:3000` (set to your Vercel URL in prod)
- `ALLOWED_EMAIL_DOMAIN` — `@cloud.neduet.edu.pk`
- `ALLOW_DEV_TEST_EMAILS` — set `"true"` locally if you want to test with a personal inbox (e.g. Gmail). **Both dev overrides are automatically ignored when `NODE_ENV === "production"`.**
- `ADMIN_EMAILS` — comma-separated admin email(s), e.g. `"you@cloud.neduet.edu.pk"`

---

## 3. Supabase Database Migrations (Run in Order!)

Open **Supabase Dashboard → SQL Editor** and run these files in exact order:

1. `supabase/migrations/0001_profiles_contacts.sql` — Profiles, split `profile_contacts`, `rate_limits`, helpers, privileged column trigger
2. `supabase/migrations/0002_events.sql` — Events table, PKT timezone helper, creation rate limit, RLS
3. `supabase/migrations/0003_join_requests.sql` — Join requests, atomic `respond_to_join_request()`, `can_view_whatsapp()`
4. `supabase/migrations/0004_notifications.sql` — Trigger-based in-app notifications (no client INSERT)
5. `supabase/migrations/0005_moderation_limits.sql` — Blocks, reports, bidirectional block-aware RLS
6. *(Optional)* `supabase/migrations/0006_optional_auth_hook.sql` — Enables Auth-engine `@cloud.neduet.edu.pk` check under **Authentication → Hooks → Before User Created**

### Configure Supabase Auth Emails
1. **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000` (later your Vercel domain)
   - Redirect URLs: `http://localhost:3000/auth/callback` and `https://YOUR_APP.vercel.app/auth/callback`
2. **Authentication → Email Templates → Magic Link**:
   Include `{{ .Token }}` in the template body if you want both the clickable link **and** the 6-digit OTP code shown in the email.

### Promote Your Account to Admin
After completing onboarding once, run this in Supabase SQL Editor (so Postgres RLS `is_admin()` matches your `ADMIN_EMAILS` entry):

```sql
update public.profiles
set role = 'admin'
where email = 'your-email@cloud.neduet.edu.pk';
```

---

## 4. Run & Test Step by Step

Start the dev server:

```bash
npm run dev
```

Visit `http://localhost:3000`.

### Step 1 Test — Auth & Onboarding
- Try signing in with a disallowed email domain → verify the server rejects it.
- Sign in with an allowed email (`@cloud.neduet.edu.pk`, or a dev test email when `ALLOW_DEV_TEST_EMAILS=true`).
- Confirm magic link or 6-digit OTP redirects to `/onboarding`.
- Fill name, NED department, batch year, and WhatsApp (`03XX-XXXXXXX`) → verify it saves normalized as `+923XXXXXXXXX` in `profile_contacts`.
- Toggle light/dark mode in `/profile` and reload — no contrast flash.

### Step 2 Test — Events
- Post an event on `/events/new` with a future PKT date/time (try a past time → rejected).
- Verify it appears on `/` sorted by upcoming date/time; test search and category filter tabs.
- Edit and delete your event via `/events/[id]/edit`.
- Try posting 6 events within 24 hours → the 6th is blocked by `rate_limits`.

### Step 3 Test — Join Requests & WhatsApp Privacy
- Sign in as **Student B** (second browser/incognito profile) and send a join request on Student A's event.
- Before acceptance, confirm Student B **cannot** read Student A's `profile_contacts` row (neither in UI nor via DevTools).
- As **Student A** (host), open `/events/[id]` and tap **Accept**.
- Verify **both** Student A and Student B now see the `WhatsApp Chat` button opening `https://wa.me/923...`.
- Set `max_group_size = 1` and verify accepting a second request returns `"EVENT_FULL"`.

### Step 4 Test — Notifications
- Check `/notifications` and the unread count badge for Student A (new request) and Student B (accepted/rejected).
- Mark a single alert read and use **Sab Read Mark Karo**.

### Step 5 Test — Moderation & Admin
- From Student B, submit an event **Report** and confirm it appears in `/admin`.
- From `/admin`, test **Remove Post** (hidden from `/` feed), **Restore Post**, **Resolve / Dismiss**, and **Suspend User**.
- **Block** Student B from Student A's event queue → verify events, requests, and WhatsApp numbers between them disappear immediately, then **Unblock** from `/profile`.

---

## 5. Deploy to Vercel (Free Tier)

1. Push this repo to GitHub.
2. Import it in [Vercel](https://vercel.com/new) (Framework Preset: **Next.js**).
3. Add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` (your `https://<project>.vercel.app` URL)
   - `ALLOWED_EMAIL_DOMAIN=@cloud.neduet.edu.pk`
   - `ALLOW_DEV_TEST_EMAILS=false`
   - `ADMIN_EMAILS=you@cloud.neduet.edu.pk`
4. Deploy, then add `https://<project>.vercel.app/auth/callback` to Supabase **Authentication → URL Configuration → Redirect URLs**.
