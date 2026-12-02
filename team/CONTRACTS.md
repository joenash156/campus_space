# CampusSpace — Shared Contracts (READ FIRST, DO NOT CHANGE WITHOUT TELLING JOSHUA)

Every member's AI agent must follow this file exactly. It lets four people build in parallel without waiting on each other.

## Team & branches

| Member | Role | Branch | Brief |
|---|---|---|---|
| Joshua | Lead: foundation, shared types, integration, deployment | `chore/foundation` → then merges PRs into `main` | [JOSHUA.md](JOSHUA.md) |
| David | Frontend & UI | `feat/frontend` | [DAVID.md](DAVID.md) |
| Prince | Backend & Database | `feat/backend` | [PRINCE.md](PRINCE.md) |
| Amy | AI, Turnstile, Resend, rate limiting | `feat/ai-integrations` | [AMY.md](AMY.md) |

## Git rules (all agents)

1. **Wait for Joshua's foundation commit on `main`** (Next.js scaffold, all deps installed, `src/types/index.ts`). Then:
   ```bash
   git checkout main && git pull origin main
   git checkout -b <your-branch>
   ```
2. **Only edit the files you own** (listed in your brief). If you need a change in someone else's file, tell that person and don't edit it yourself.
3. **Do not add npm packages.** Joshua installs everything up front. If you really need one, ask Joshua.
4. Commit small and often with descriptive messages, such as `feat(rooms): add GET /api/rooms with filters`.
5. Push your branch: `git push -u origin <your-branch>`. Open a PR into `main`. Joshua merges.
6. Before pushing: `npm run build` must pass. Never merge broken code.
7. Rebase on `main` often: `git pull --rebase origin main`.
8. Never commit `.env*` files (except `.env.example`) or secrets.

## Stack (fixed)

Next.js (App Router) + React + TypeScript + Tailwind + lucide-react · Route Handlers + Zod · MySQL + Drizzle ORM (UUID PKs) · OpenAI or Gemini (with deterministic fallback) · Resend · Cloudflare Turnstile · Vercel.

## Shared types: `src/types/index.ts` (owned by Joshua)

```ts
export type RoomType = "study_room" | "classroom" | "computer_lab";
export type AvailabilityStatus = "available" | "occupied" | "unavailable" | "unknown";
export type Facility = "wifi" | "computers" | "air_conditioning" | "power_outlets";

export interface Building {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
}

export interface Room {
  id: string;
  buildingId: string;
  buildingName: string;
  name: string;
  roomType: RoomType;
  floor: number;
  capacity: number;
  facilities: Facility[];
  status: AvailabilityStatus;        // effective status AFTER the freshness rule (stale → "unknown")
  rawStatus: AvailabilityStatus;     // last stored status, before the freshness rule
  isStale: boolean;                  // true if lastReportedAt is null or older than 15 minutes
  source: "student_report" | "official" | "none";
  lastReportedAt: string | null;     // ISO string
}

export interface AvailabilityReport {
  id: string;
  roomId: string;
  reportedStatus: Exclude<AvailabilityStatus, "unknown">;
  reportedAt: string;                // ISO string
}

export interface DashboardStats {
  total: number;
  available: number;
  occupied: number;
  recentlyReported: number;          // reports in the last 15 minutes
}

export interface Recommendation {
  room: Room;
  reason: string;                    // human-readable explanation
  score: number;                     // 0..100
}

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string } };
```

Freshness rule: a report is **fresh for 15 minutes**. Use `src/lib/freshness.ts` (Joshua) → `applyFreshness(rawStatus, lastReportedAt): { status, isStale }`.

## API contract (all responses use `ApiResponse<T>`)

| Method & path | Owner | Request | `data` on success |
|---|---|---|---|
| `GET /api/buildings` | Prince | none | `Building[]` |
| `GET /api/rooms` | Prince | query: `q`, `buildingId`, `roomType`, `minCapacity`, `facilities` (comma list), `status` | `Room[]` |
| `GET /api/rooms/[id]` | Prince | none | `{ room: Room; reports: AvailabilityReport[] }` (latest 10) |
| `POST /api/rooms/[id]/reports` | Prince | JSON `{ status: "available"\|"occupied"\|"unavailable", turnstileToken: string }` | `{ room: Room }` |
| `GET /api/stats` | Prince | none | `DashboardStats` |
| `POST /api/recommend` | Amy | JSON `{ query: string }` (max 500 chars) | `{ recommendations: Recommendation[]; source: "ai" \| "fallback" }` |
| `POST /api/subscriptions` | Amy | JSON `{ roomId: string, email: string, turnstileToken: string }` | `{ id: string }` |

Error codes: `VALIDATION_ERROR` (400), `NOT_FOUND` (404), `TURNSTILE_FAILED` (403), `RATE_LIMITED` (429), `DUPLICATE_REPORT` (409), `SERVER_ERROR` (500). Never leak raw DB or stack errors.

## Shared server helpers (who provides what)

| File | Owner | Exports |
|---|---|---|
| `src/lib/api-response.ts` | Joshua | `ok(data, init?)`, `fail(code, message, status)` → `NextResponse`, `getClientIp(request)` |
| `src/lib/freshness.ts` (extra) | Joshua | `isFresh(...)`, `timeAgo(iso)` → "4 min ago" (for UI) |
| `src/lib/freshness.ts` | Joshua | `FRESH_MINUTES = 15`, `applyFreshness(...)` |
| `src/lib/demo-data.ts` | Joshua | `demoBuildings`, `demoRooms: Room[]` (lets everyone build before the DB is live) |
| `src/lib/queries/rooms.ts` | Prince | `listRooms(filters)`, `getRoom(id)`, `listBuildings()`, `getStats()`, `createReport(roomId, status)` |
| `src/lib/turnstile.ts` | Amy | `verifyTurnstile(token: string, ip?: string): Promise<boolean>` (returns true when `TURNSTILE_SECRET_KEY` is unset in dev) |
| `src/lib/rate-limit.ts` | Amy | `rateLimit(key: string, limit: number, windowMs: number): boolean` (in-memory) |
| `src/components/turnstile-widget.tsx` | Amy | `<TurnstileWidget onToken={(t) => ...} />` |
| `src/components/assistant-panel.tsx` | Amy | `<AssistantPanel />` (calls `/api/recommend`) |
| `src/components/notify-form.tsx` | Amy | `<NotifyForm roomId={id} />` (calls `/api/subscriptions`) |

**Until a dependency is merged, stub it locally and don't commit the stub.** For example, Prince can temporarily use `async () => true` for `verifyTurnstile`, and David can fetch the real endpoints or use `demoRooms`.

## Environment variables (`.env.example`, owned by Joshua)

```
DATABASE_URL=mysql://user:pass@host:3306/campusspace
OPENAI_API_KEY=
GEMINI_API_KEY=
RESEND_API_KEY=
RESEND_FROM_EMAIL=
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
```

## Priorities (never sacrifice P0)

- **P0:** app runs, MySQL connected, seeded rooms, dashboard, search/filter, reporting, Vercel deploy.
- **P1:** AI recommendations or fallback, mobile layout, Turnstile, freshness indicators.
- **P2:** Resend notifications, then anything else.

## Next.js version note (important for AI agents)

The project runs **Next.js 16** (React 19, Tailwind v4). Some APIs differ from older training data, so read `AGENTS.md` and check `node_modules/next/dist/docs/` before using an unfamiliar API.
- `cacheComponents` is **disabled** in `next.config.ts` on purpose, so the classic model applies and `export const dynamic = "force-dynamic"` works in route handlers.
- Route params are async: `{ params }: { params: Promise<{ id: string }> }`, then `const { id } = await params`.
- Shared enum arrays (`ROOM_TYPES`, `FACILITIES`, `REPORTABLE_STATUSES`, …) are exported from `@/types`. Use them for Zod enums and filter UIs.
