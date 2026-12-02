# Prince — Backend & Database

**Branch:** `feat/backend`
**Read first:** [CONTRACTS.md](CONTRACTS.md) and [../spec.md](../spec.md) (sections 5D, 6, 8, and 13)

## Instructions for your AI agent

You are Prince's coding agent on the CampusSpace hackathon (30 minutes in total). You own MySQL, Drizzle, seed data, and the core API routes. This is **P0**, the most critical path, so ship the read endpoints first.

### Setup
Wait until Joshua says the foundation is on `main`, then:
```bash
git checkout main && git pull origin main
git checkout -b feat/backend
```
Get `DATABASE_URL` privately from Joshua and put it in `.env.local` (never commit it).

### Build (in this order)
1. **Connection** in `src/db/index.ts`: Drizzle with `mysql2`, using a pool that's safe for serverless (reuse one global pool across hot reloads).
2. **Schema** in `src/db/schema.ts` (UUID `varchar(36)` primary keys, `$defaultFn(() => crypto.randomUUID())`):
   - `buildings`: id, name, description, location, created_at
   - `rooms`: id, building_id (FK → buildings), name, room_type (enum), floor, capacity, facilities (JSON array of `Facility`), availability_status (enum, default `unknown`), status_source (`student_report|official|none`), last_reported_at, created_at, updated_at. Index `building_id`, `availability_status`, and `room_type`.
   - `availability_reports`: id, room_id (FK → rooms, cascade), reported_status (enum), reported_at, reporter_hash (hashed IP, for duplicate prevention). Index `(room_id, reported_at)`.
   - `notification_subscriptions`: id, room_id (FK), email, created_at, notified_at (nullable). Unique `(room_id, email)`. Amy uses this table.
   - `drizzle.config.ts` at the repo root (you own it).
3. **Seed** in `src/db/seed.ts`: 4 to 5 realistic buildings (for example the Main Library, Engineering Block, Science Complex, and Business School) and about 25 rooms across study rooms, classrooms, and computer labs, with varied capacity and facilities. Give a few rooms fresh reports and leave some stale or unknown, so the demo looks alive. The seed must be idempotent (clear tables, then insert). Run `npm run db:push && npm run db:seed`.
4. **Query layer** in `src/lib/queries/rooms.ts` (no DB code in routes or components):
   - `listRooms(filters)`, `getRoom(id)` (room plus latest 10 reports), `listBuildings()`, `getStats()`, and `createReport(roomId, status, reporterHash)`.
   - Map DB rows to the `Room` type from `@/types` and apply `applyFreshness` from `@/lib/freshness` (15-minute rule).
   - Facility filtering: the room must have **all** requested facilities.
5. **API routes** (Zod-validate every input, return through `ok()` and `fail()` from `@/lib/api-response`):
   - `src/app/api/buildings/route.ts` for `GET`
   - `src/app/api/rooms/route.ts` for `GET` with query filters
   - `src/app/api/rooms/[id]/route.ts` for `GET`
   - `src/app/api/stats/route.ts` for `GET`
   - `src/app/api/rooms/[id]/reports/route.ts` for `POST`: validate the body, then `verifyTurnstile(token, ip)` from `@/lib/turnstile` (Amy) giving 403 on failure, then `rateLimit(\`report:${ip}\`, 5, 60_000)` from `@/lib/rate-limit` (Amy) giving 429. Reject a duplicate (same reporter hash and same room within 2 minutes) with 409. Insert the report, update the room's `availability_status`, `status_source = "student_report"`, and `last_reported_at`, and return the updated `Room`.
   - Until Amy's helpers merge, create **local uncommitted stubs** or import guards, and don't commit your own versions of her files.
6. Wrap DB calls in try/catch → `fail("SERVER_ERROR", "Something went wrong", 500)`. Never return raw errors. Add `export const dynamic = "force-dynamic"` on GET routes so data stays live.

**Push the read endpoints (steps 1–4 plus the GET routes) as soon as they work**, because David is waiting on them. Then push reporting.

### Ship
```bash
npm run build
git add -A && git commit -m "feat(db): drizzle schema, seed, rooms/buildings/stats API, reporting"
git pull --rebase origin main
git push -u origin feat/backend
```
Open a PR into `main` and tell Joshua. Your PR merges **first**.

## Files you own
`drizzle.config.ts`, `src/db/**`, `src/lib/queries/**`, `src/app/api/buildings/**`, `src/app/api/rooms/**`, `src/app/api/stats/**`.

**Do not edit:** `src/types/**`, `src/lib/api-response.ts`, `src/lib/freshness.ts`, `package.json` (ask Joshua), UI files, or Amy's files.

## Definition of done
All five endpoints return real MySQL data in the `ApiResponse` shape, reports persist and update room status, and the seed runs cleanly against the production DB.
