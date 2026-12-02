# CampusSpace

**Find your space. Focus on what matters.**

CampusSpace shows which study rooms, classrooms and computer labs on campus are free right now, so students stop walking from building to building during exam season. Students report a room's status in one tap; reports count as current for 15 minutes, after which the room is shown as *Unverified* instead of pretending to know.

## Features

- **Dashboard:** live counts (spaces listed, free now, in use, reports in the last 15 minutes) and a campus directory with free rooms per building.
- **Room discovery:** search by name or building, and filter by building, room type, minimum seats, facilities (Wi-Fi, computers, air conditioning, power outlets) and status. All filters combine.
- **Room page:** building, floor, capacity, facilities, current status with where it came from (student report or staff), and the last 10 reports.
- **Availability reporting:** "It's free", "It's in use" or "It's closed". Protected by Cloudflare Turnstile, a per-IP rate limit (5 a minute) and duplicate prevention (one report per room per person every 2 minutes).
- **AI room finder:** ask in plain language ("quiet room for six with Wi-Fi and power outlets"). Gemini (or OpenAI) picks from the real room list only, and any room ID it invents is discarded. Without an AI key, or if the AI call fails, a deterministic keyword matcher answers instead.
- **Email alerts (Resend):** get one email the next time a room is reported free.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · lucide-react · Zod 4 · MySQL + Drizzle ORM (UUID keys) · Gemini / OpenAI · Resend · Cloudflare Turnstile · Vercel.

## Getting started

```bash
npm install
cp .env.example .env.local      # then fill in the values
npm run db:push                 # create tables
npm run db:seed                 # 5 buildings, 26 rooms, sample reports (re-run before a demo: timestamps are relative to "now")
npm run dev
```

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | `mysql://user:pass@host:3306/campusspace` |
| `DATABASE_SSL` | for managed DBs | `true` to connect over TLS with certificate verification |
| `DATABASE_CA_CERT` / `DATABASE_CA_CERT_PATH` | Aiven | The provider CA certificate: PEM text (use this on Vercel) or a path to `ca.pem` (local) |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | optional | AI recommendations (default model `gemini-3.5-flash-lite`) |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | optional | Used if no Gemini key (default `gpt-4o-mini`) |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | optional | Email alerts; without a key, sign-ups are saved but no email is sent |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | yes in production | Bot protection on reports and alerts. If both are unset in development, verification is skipped |

Never commit `.env` or `.env.local`; they are gitignored.

## Architecture

```
src/
  app/                 pages and API route handlers
    page.tsx           dashboard (server-loads initial data, then client filtering)
    rooms/[id]/        room page
    api/               route handlers (Zod-validated, return ApiResponse<T>)
  components/          UI (dashboard, filters, room card, room detail, report form, assistant, notify form)
  components/ui/       shared primitives
  db/                  Drizzle schema, connection pool, seed script
  lib/
    queries/rooms.ts   all room/report database access
    recommend/         AI recommender + deterministic fallback
    turnstile.ts       server-side Turnstile verification
    rate-limit.ts      in-memory sliding-window limiter (per serverless instance)
    email.ts           Resend alerts and subscriptions
    freshness.ts       15-minute freshness rule
  types/               shared types and API contracts
```

Database operations run only on the server. Secrets are read from environment variables, and API errors never expose internal details.

### API

| Method & path | Body / query | Returns |
|---|---|---|
| `GET /api/rooms` | `q`, `buildingId`, `roomType`, `minCapacity`, `facilities` (comma list), `status` | `Room[]` |
| `GET /api/rooms/:id` | | `{ room, reports }` |
| `POST /api/rooms/:id/reports` | `{ status, turnstileToken }` | `{ room }` |
| `GET /api/buildings` | | buildings with total and free room counts |
| `GET /api/stats` | | `{ total, available, occupied, recentlyReported }` |
| `POST /api/recommend` | `{ query }` | `{ recommendations, source: "ai" \| "fallback" }` |
| `POST /api/subscriptions` | `{ roomId, email, turnstileToken }` | `{ id }` |

All responses are `{ ok: true, data }` or `{ ok: false, error: { code, message } }`.

## Deploying to Vercel

1. Create a managed MySQL database (a local MySQL instance is not reachable from Vercel).
2. Import the GitHub repo in Vercel and add every environment variable above, including `DATABASE_SSL=true` if your provider needs TLS.
3. Add your Vercel domain to the Turnstile widget's allowed hostnames in Cloudflare.
4. From your machine, with `DATABASE_URL` pointing at the production DB: `npm run db:push && npm run db:seed`.
5. Deploy, then check the live site by filtering rooms, submitting a report and asking the AI finder.

## Data honesty

Room statuses are **student-reported** unless marked as staff-verified, and the seed data is simulated. A report is trusted for 15 minutes; after that the room shows as *Unverified*.
