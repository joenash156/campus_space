# Amy — AI & Integrations (Turnstile, Rate Limiting, AI, Resend)

**Branch:** `feat/ai-integrations`
**Read first:** [CONTRACTS.md](CONTRACTS.md) and [../spec.md](../spec.md) (sections 5E, 5F, and 8)

## Instructions for your AI agent

You are Amy's coding agent on the CampusSpace hackathon (30 minutes in total). You own security helpers, the AI recommendation feature, and email notifications. **Ship the security helpers first**, because Prince's report endpoint depends on them.

### Setup
Wait until Joshua says the foundation is on `main`, then:
```bash
git checkout main && git pull origin main
git checkout -b feat/ai-integrations
```
Get the Turnstile, OpenAI or Gemini, and Resend keys privately from Joshua and put them in `.env.local` (never commit them).

### Build (in this order)
1. **Security helpers. Push these first, in their own commit, and tell Prince.**
   - `src/lib/turnstile.ts`: `verifyTurnstile(token: string, ip?: string): Promise<boolean>`. POST to `https://challenges.cloudflare.com/turnstile/v0/siteverify` with `secret`, `response`, and `remoteip`. If `TURNSTILE_SECRET_KEY` is unset **and** `NODE_ENV !== "production"`, return `true` (dev bypass). Server-side only.
   - `src/lib/rate-limit.ts`: `rateLimit(key, limit, windowMs): boolean`, an in-memory sliding window using a `Map`. It's fine for an MVP; add a comment that it's per serverless instance.
   - `src/components/turnstile-widget.tsx` (`"use client"`): loads the Cloudflare script, renders the widget with `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, and calls `onToken(token)`. If there's no site key, call `onToken("dev")` immediately.
2. **AI recommendations (P1)**
   - `src/lib/recommend/fallback.ts`: a deterministic recommender. Parse the query with keyword and regex rules for capacity (for example "for six people" or "6 people"), room type, and facilities (wifi, computers, AC, outlets/power), with "quiet" pointing to `study_room`. Score real rooms (available > unknown > occupied, then capacity fit, then facility matches) and return the top 3 `Recommendation`s with a `reason` string.
   - `src/lib/recommend/ai.ts`: if `OPENAI_API_KEY` (or `GEMINI_API_KEY`) is set, send the query **plus the real room list as JSON** to the model, and ask for JSON `{ picks: [{ roomId, reason }] }`. **Validate that every `roomId` exists** and drop invented ones, because the AI must never invent rooms. On any error or timeout (8 seconds), fall back to the deterministic recommender.
   - `src/app/api/recommend/route.ts` for `POST`: Zod `{ query: string().min(3).max(500) }`, `rateLimit(\`ai:${ip}\`, 10, 60_000)`, and room data from Prince's `listRooms({})` in `@/lib/queries/rooms` (use `demoRooms` until that merges). Return `{ recommendations, source: "ai" | "fallback" }`.
   - `src/components/assistant-panel.tsx` (`"use client"`): a textarea with the example placeholder "Find me a quiet study room for six people with Wi-Fi and power outlets", a submit button, a loading state, and result cards that link to `/rooms/[id]` and show the reason plus a small "AI" or "Smart match" label. Use lucide icons and Tailwind that match David's style; reuse his `src/components/ui/*` once it's merged.
3. **Email notifications (P2, only after 1 and 2 are pushed)**
   - `src/lib/email.ts`: a Resend client with `sendRoomAvailableEmail(to, room)`. It's a no-op when `RESEND_API_KEY` is unset.
   - `src/app/api/subscriptions/route.ts` for `POST`: Zod `{ roomId: uuid, email: email, turnstileToken }`, then Turnstile and rate limit, then insert into `notification_subscriptions` (Prince's schema in `@/db/schema`). A duplicate returns 409.
   - Tell Prince to call `notifySubscribers(roomId)` (export it from `src/lib/email.ts`) inside his report route when the status becomes `available`. It sends to unnotified subscribers and sets `notified_at`.
   - `src/components/notify-form.tsx`: an email input, the Turnstile widget, a "Notify me" button, and toasts via `sonner`.

### Ship
```bash
npm run build
git add -A && git commit -m "feat(ai): turnstile, rate limit, recommendations with fallback, notifications"
git pull --rebase origin main
git push -u origin feat/ai-integrations
```
Open a PR into `main` and tell Joshua. Push the step 1 security helpers as early as possible.

## Files you own
`src/lib/turnstile.ts`, `src/lib/rate-limit.ts`, `src/lib/email.ts`, `src/lib/recommend/**`, `src/app/api/recommend/**`, `src/app/api/subscriptions/**`, `src/components/turnstile-widget.tsx`, `src/components/assistant-panel.tsx`, `src/components/notify-form.tsx`.

**Do not edit:** `src/types/**`, `src/db/**` (ask Prince for schema changes), `package.json` (ask Joshua), or David's pages and UI components. David places your components on the pages.

## Definition of done
Turnstile verifies on the server; write endpoints are rate-limited; `/api/recommend` returns real rooms with reasons (AI or fallback) and never an invented room; the notify flow works if time allows.
