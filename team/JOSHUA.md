# Joshua — Lead: Foundation, Integration & Deployment

**Branch:** `chore/foundation` (first), then integrate on `main` via PRs
**Read first:** [CONTRACTS.md](CONTRACTS.md) and [../spec.md](../spec.md)

## Instructions for your AI agent

You are Joshua's coding agent on the CampusSpace hackathon (30 minutes in total). Three teammates are blocked until the foundation is on `main`, so **ship step 1 within about 5 minutes**.

### Step 1: Foundation (minutes 0–5, push to `main` ASAP)

```bash
git checkout -b chore/foundation
npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
npm i drizzle-orm mysql2 zod lucide-react resend openai @google/generative-ai sonner
npm i -D drizzle-kit tsx
```

(If `create-next-app` refuses because the folder isn't empty, scaffold into a temp folder and move the files in. Keep `spec.md` and `team/`.)

Create these files (you own them):
- `src/types/index.ts`: copy the types exactly from CONTRACTS.md.
- `src/lib/api-response.ts`: `ok(data, init?)` and `fail(code, message, status)` returning `NextResponse.json(ApiResponse)`.
- `src/lib/freshness.ts`: `FRESH_MINUTES = 15` and `applyFreshness(rawStatus, lastReportedAt) → { status, isStale }`. A stale or null report gives `status: "unknown"`.
- `src/lib/demo-data.ts`: about 3 buildings and about 12 `Room` objects (realistic, mixed types and statuses) for UI work before the DB is live.
- `.env.example`: the variables from CONTRACTS.md. Confirm that `.gitignore` covers `.env*` but not `.env.example`.
- Folder skeleton (add a `.gitkeep` where empty): `src/components/ui`, `src/lib/queries`, `src/db`.
- `package.json` scripts: `"db:push": "drizzle-kit push"`, `"db:seed": "tsx src/db/seed.ts"`.

Run `npm run build`. It must pass. Then commit, push, and merge to `main`:
```bash
git add -A && git commit -m "chore: scaffold Next.js, deps, shared types and contracts"
git push -u origin chore/foundation
git checkout main && git merge chore/foundation && git push origin main
```
**Tell the team: "Foundation is on main, pull and branch."**

### Step 2: Infrastructure (minutes 5–15)
- Create the managed MySQL database (PlanetScale, TiDB Cloud, Aiven, or Railway), put `DATABASE_URL` in your local `.env.local`, and share it privately with Prince. **Don't commit it.**
- Create the Vercel project linked to the GitHub repo and add all env vars in Vercel.
- Get the Turnstile site and secret keys from Cloudflare, and the OpenAI or Gemini and Resend keys. Share them privately with Amy.

### Step 3: Integration (minutes 15–22)
- Review and merge PRs in this order: **Prince (`feat/backend`) → David (`feat/frontend`) → Amy (`feat/ai-integrations`)**.
- After each merge: `npm run build` and a quick smoke test (`npm run dev`, open `/`, open a room, submit a report).
- Fix glue issues (imports, type mismatches) yourself. Keep each fix minimal.
- Make sure David's UI hits the real API, not `demo-data`, once Prince's work is merged.

### Step 4: Deploy & verify (minutes 22–30)
- Run `npm run db:push && npm run db:seed` against production DB (or confirm Prince did).
- Push `main`, which makes Vercel deploy. Test the public URL: dashboard, filters, room details, report, AI recommend, and mobile width.
- Write `README.md`: what CampusSpace is, setup, env vars, architecture (folders and API table from CONTRACTS.md), deploy steps, and live URL.
- Don't claim that MySQL works in production until you've actually seen a report persist on the deployed URL.

## Files you own
`package.json`, `package-lock.json`, `tsconfig.json`, `next.config.*`, `eslint.config.*`, `postcss.config.*`, `.gitignore`, `.env.example`, `README.md`, `src/types/index.ts`, `src/lib/api-response.ts`, `src/lib/freshness.ts`, `src/lib/demo-data.ts`.

## Definition of done
Public Vercel URL works end-to-end with real MySQL data; README is complete; `main` builds cleanly.
