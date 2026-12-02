# David — Frontend & UI

**Branch:** `feat/frontend`
**Read first:** [CONTRACTS.md](CONTRACTS.md) and [../spec.md](../spec.md) (sections 5A–5D and 7)

## Instructions for your AI agent

You are David's coding agent on the CampusSpace hackathon (30 minutes in total). You build every page and visual component. You do **not** write API routes, DB code, or AI/Turnstile logic.

### Setup
Wait until Joshua says the foundation is on `main`, then:
```bash
git checkout main && git pull origin main
git checkout -b feat/frontend
```

### Build (in this order, P0 first)
1. **Design system** in `src/components/ui/`: `Button`, `Card`, `Badge`, `Input`, `Select`, `Skeleton`, `StatusBadge`. `StatusBadge` colours: green = available, red = occupied, amber = unavailable, grey = unknown or stale. Use a clean, modern university-tech look with Tailwind and lucide-react icons. No emoji, no heavy gradients, subtle hover and transitions only.
2. **Layout & nav**: `src/app/layout.tsx` (header with the "CampusSpace" logo and the tagline "Find your space. Focus on what matters.", plus a `sonner` `<Toaster />`) and `src/components/nav.tsx`.
3. **Dashboard** at `src/app/page.tsx`:
   - Stat cards from `GET /api/stats`: total, available, occupied, recently reported.
   - Search bar and filters (building from `GET /api/buildings`, room type, min capacity, facility checkboxes, status). All filters combine and go to `GET /api/rooms` as query params.
   - Responsive grid of `RoomCard` (`src/components/room-card.tsx`) showing name, building and floor, type, capacity, facility icons, `StatusBadge`, and "Updated X min ago". Mark stale rooms as "Unverified", and student-reported rooms as "Student-reported".
   - Skeleton loading state, empty state ("No rooms match your filters" with a reset button), and error state with retry.
4. **Room details** at `src/app/rooms/[id]/page.tsx` from `GET /api/rooms/[id]`: all info, current status and last reported time, and a list of recent reports.
5. **Report form** at `src/components/report-form.tsx`: three buttons (Available, Occupied, Temporarily unavailable) that `POST /api/rooms/[id]/reports` with `{ status, turnstileToken }`. Show a success or error toast, refresh the room, and disable while submitting. Get the token from Amy's `<TurnstileWidget onToken={...} />`. Until that's merged, use `turnstileToken: "dev"`.
6. **Slots for Amy's components**: render `<AssistantPanel />` on the dashboard and `<NotifyForm roomId={id} />` on the room page. Until Amy's work merges, leave a clearly marked `{/* TODO: AssistantPanel (Amy) */}` instead of building them yourself.
7. **Responsive check** at 375px, 768px, and 1280px.

Data access: put fetch helpers in `src/lib/client-api.ts` (typed with `ApiResponse<T>` from `@/types`). If Prince's endpoints aren't merged yet, read from `demoRooms` in `@/lib/demo-data` temporarily, and switch to the real endpoints before opening your PR.

### Ship
```bash
npm run build
git add -A && git commit -m "feat(ui): dashboard, room cards, filters, room details, report form"
git pull --rebase origin main
git push -u origin feat/frontend
```
Open a PR into `main` and tell Joshua. Push small commits as you go; don't wait until the end.

## Files you own
`src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/app/rooms/**` (pages only, **not** `src/app/api/**`), `src/components/ui/**`, `src/components/nav.tsx`, `src/components/room-card.tsx`, `src/components/filters.tsx`, `src/components/stats-cards.tsx`, `src/components/report-form.tsx`, `src/lib/client-api.ts`.

**Do not edit:** `src/app/api/**`, `src/db/**`, `src/lib/queries/**`, `src/types/**`, `package.json`, or Amy's components.

## Definition of done
Dashboard, filters, room details, and reporting all work against the real API, look polished on mobile and desktop, and have loading, empty, and error states.
