# SignOff progress

## Current phase: 1 (Shops, users, jobs, customers), built on branch `phase-1-shops-jobs`, waiting for Eden

Phase 0 is done and live. Phase 1 is finished on its own branch and **not yet merged or applied to the real database**.

### Phase 0 (Setup): DONE 2026-12-07
Live at https://signoff-sq88.vercel.app. Eden signed in there with an email link.
- [x] Next.js 16 + TypeScript strict + Tailwind, Supabase magic-link login, CI, `.env.example`, README.
- [x] Code cloned on Eden's PC, `.env.local` filled in, Supabase redirect URL `http://localhost:3000/**` added.
- [x] Eden signed in.
- [x] Deployed to Vercel (project `signoff-sq88`), Supabase Site URL and redirect URLs set for it.
- [ ] `npm run db:push` failed on Eden's PC (error not seen yet). Needed before Phase 1 goes live.

### Phase 1: built and tested on the branch
- Shop set-up for new users (`/onboarding`): name, currency, tax, units. Creator becomes owner.
- Shop settings (`/settings`, owners only): name, address, currency, tax name/rate, units, approval link expiry, proof disclaimer.
- Team: invite by email with a role (owner/office/designer/installer). They join automatically when they sign in with that email. Change roles, remove people. The last owner can't be removed.
- Customers (`/customers`, owner/office): list with search, add, edit, sites, past jobs.
- Jobs: create (`/jobs/new`), job page (`/jobs/[id]`), numbering `J-2026-0001` per shop per year, made by the database so it never duplicates.
- Jobs board (`/jobs`): columns by status, drag between allowed columns (desktop) or "Move to…" (tablet/phone), search, filter by person, show/hide cancelled.
- Database rules (not just app code): Row Level Security on every table; other shops see nothing; installers only see jobs assigned to them; job can't move to Approved without an approved proof; no big status jumps; job numbers can't be edited; a job can't use another shop's customer or site.

### Tests
- 52 unit tests (`npm test`): status moves, job number format, mm/inch conversion, every form's validation.
- 18 database tests (`npm run test:db`, needs local Supabase): shop isolation, roles, invites, job numbers incl. 12 at once, status rules.
- 8 browser tests without a database (`npm run test:e2e`) and 2 full-flow browser tests with a database (`npm run test:e2e:db`):
  create customer → site → job → move across the board → blocked at Approved → another shop can't see it; invited installer only sees their job.
- GitHub runs all of these on every push (the database ones start a throwaway Supabase on GitHub's machine).

### Next: Phase 2 (Proof builder). Not started.

## Fixes
- 2026-12-07: Creating a shop looped back to the set-up page on the live site. Cause: hosted Supabase doesn't let the app reach new tables until they're explicitly granted (local test copies did). Fixed with migration `20261207000000_grant_api_access.sql`, and local Supabase now has `auto_expose_new_tables: false` so tests catch this in future. Each looped attempt created an extra empty shop.

## Decisions
- 2026-12-05: Use Supabase's **publishable key** (`sb_publishable_…`) rather than the legacy anon key.
- 2026-12-05: Use the hosted Supabase project for development on Windows (no Docker needed). Tests use a throwaway local Supabase on GitHub.
- 2026-12-05: Free plans for now. Supabase free projects pause after a week idle and have no backups; Vercel Hobby is non-commercial. Revisit before the Phase 6 trial.
- 2026-12-06: Supabase project is in Tokyo (ap-northeast-1), not Sydney. Works fine; slightly slower from Brisbane. Left as is.
- 2026-12-06: Job moves allowed: one column forward or back, enquiry can skip to proofing, anything open can be cancelled, cancelled reopens as enquiry. Easy to change in `lib/jobs/status.ts` + the database function `job_status_move_allowed`.
- 2026-12-06: "Approved proof" check is a placeholder that always says "no" until proofs exist (Phase 2/3), so for now no job can reach Approved.
- 2026-12-06: Invites don't send an email yet (Resend comes in Phase 3). The owner tells the person to sign in with the invited email.
- 2026-12-06: Installers can see the customer and site of jobs assigned to them (needed for the job sheet), but not the customer list.
- 2026-12-06: Shop members store a copy of their email so teammates can see who's who.
