@AGENTS.md

# SignOff

## What this app is
Quoting and proofing software for sign shops. Staff enter a job (sign type, size, materials, vinyl, labour), get an accurate quote, generate a visual proof for the customer, and track approval. Users are busy sign shop staff, not tech people, so every screen must be obvious without training.

## Stack
- Next.js 16 (App Router) + React 19 + TypeScript strict + Tailwind 4. Read `node_modules/next/dist/docs/` before Next-specific code.
- Supabase (Postgres + Row Level Security, auth, storage). Migrations in `supabase/migrations/`. Zod for every input.
- PDFs in the browser (pdf-lib, pdfjs-dist); canvas with Konva. Email via Resend. Hosted on Vercel.
- Run: `npm run dev` → http://localhost:3000
- Tests: `npm test` (Vitest unit, `tests/unit/`). Also `npm run typecheck`, `npm run lint`. DB/browser tests (`npm run test:db`, `npm run test:e2e`) need local Supabase/Playwright: run in CI.

## Project rules
- The owner (Eden) is an apprentice signwriter, not a developer: explain in plain language, give exact Windows PowerShell commands.
- Pricing/material maths lives in `lib/calc/` as pure functions. Money is integer minor units (cents), lengths are mm.
- Every business table has `shop_id` and Row Level Security.
- Keep PROGRESS.md up to date.
- Competitor research lives in `research/` (its own CLAUDE.md has the rules). `/research-competitor` researches, `/build-from-research` builds the safe results.

## Decide on your own
- If two approaches work, pick the simpler one.
- Match existing style and structure.
- Every pricing/quote calculation gets a test with real numbers.
- Fix small bugs in code you're already touching.

## Always stop and ask first
- Adding any new dependency, library, API or paid service.
- Changing how quotes are priced or rounded.
- Deleting or migrating customer/job data (including any new migration that alters existing tables).
- Anything touching login, accounts or payments.
- Any task bigger than about 1 hour: split it in TASKS.md instead.

## Quality bar
- No dead code, no leftover debug logs, no TODO placeholders in finished features.
- Error messages tell the user what happened and what to do.
- `npm test` must pass before a task is marked done.

## Token rules
- One task at a time.
- Only open files the task needs; search before reading whole folders.
- Keep this file short.
