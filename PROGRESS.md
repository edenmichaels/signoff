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

### Phase 2: Proof builder. DONE 2026-12-08 (live). Proof sheet layout is a placeholder until Eden describes the shop's own design.
- Each job has a Proofs list. "Start a proof" makes Rev A; later revisions are B, C … Z, AA, and copy the previous one.
- Upload artwork: PDF, AI (saved PDF-compatible), SVG, PNG, JPG up to 100 MB (50 MB is the Supabase free-plan limit). CorelDRAW files get a plain "export as PDF or SVG" message.
- Set the real size (mm or inches; keep-shape lock). Low-resolution images (under 72 dpi at full size) get a warning.
- To-scale drawing with dimension lines and a scale bar, using the same standard scale (1:1 … 1:500) as the printed proof.
- Signs (size, qty, fixing) and their materials (coverage, colour code) for the title block.
- Optional mock-up: drag/resize/rotate the artwork on a site photo.
- "Create PDF": A3 landscape proof sheet with title block (logo, job, customer, site, revision, date, signs, materials, disclaimer), the mock-up page, and a last page with the artwork at its exact real size.
- Approved revisions are locked by the database and can never be edited (approval itself comes in Phase 3).
- Shop logo upload in Settings (owner only).
- Database: migration `20261208000000_phase2_proofs.sql` (proofs, sign items, materials, file storage buckets with shop-only access, grants).
- Tests: 93 unit, 33 database, 3 full browser tests (including making a proof and checking the PDF page sizes).
- Later: match the proof sheet layout to Eden's shop design (Eden will describe it).

### Phase 3: Customer approval. Built on branch `phase-3-approval`, not live yet.
- "Send to the customer" on a proof makes a private link (32 random bytes; only a SHA-256 hash is stored). It's shown once to copy or share, and can be emailed. Links expire after the shop's set days and can be turned off.
- Sending makes the PDF from what's on screen and freezes the revision: sent proofs can't be edited, only replaced by a new revision. Sending a newer revision replaces older unanswered ones and turns off their links.
- Customer page `/a/<token>` (no login, phone-first): proof, finished size, signs and materials, mock-up, PDF download, changes asked for on earlier revisions. Approve = full name + tick + button (3 taps). Ask for changes = tap the proof to drop numbered pins, write comments.
- Approving locks the revision forever, replaces every earlier revision, and moves the job to Approved. Approving a replaced, expired, turned-off or already-answered revision is refused by the database.
- Approval history (views, approvals with name/time/IP/browser, change requests) can't be changed or deleted, even by an admin. Shown on the job page.
- Emails (Resend): link to the customer, notice to the shop's owner/office/designers, one reminder to the customer after N days (Settings, 0 = off), run daily at 8 am Brisbane by Vercel Cron. Without RESEND_API_KEY nothing is emailed and the shop copies the link instead.
- Needs on Vercel: SUPABASE_SECRET_KEY (required), RESEND_API_KEY + EMAIL_FROM + CRON_SECRET (for email).
- Database: migration `20261209000000_phase3_approval.sql` (approval_links, approval_events, shops.approval_reminder_days, tighter proof rules).
- Tests: 122 unit, 48 database, 5 full browser tests (including asking for changes on Rev A and approving Rev B on a phone).

## Fixes
- 2026-12-07: Creating a shop looped back to the set-up page on the live site. Cause: hosted Supabase doesn't let the app reach new tables until they're explicitly granted (local test copies did). Fixed with migration `20261207000000_grant_api_access.sql`, and local Supabase now has `auto_expose_new_tables: false` so tests catch this in future. Each looped attempt created an extra empty shop.

## Decisions
- 2026-12-08: The customer page talks to the database through the server with the secret key; the approval functions can't be called with the public key, so the IP address saved with an approval is the one the server saw.
- 2026-12-08: Approval tokens aren't stored, so a lost link can't be shown again: make a new one. Reminders carry a fresh link for the same proof with the same expiry.
- 2026-12-08: Shops have no time zone setting yet; shop-side times show in Brisbane time, customer-side times in the customer's own phone time. Add a shop time zone before other shops join.
- 2026-12-07: PDFs are made in the browser (no server cost, works offline once loaded). SVG artwork is turned into a 150 dpi image for the PDF because PDFs can't hold SVG directly; PDF/AI artwork stays vector.
- 2026-12-07: Unitless SVG sizes are read as screen pixels (96 per inch) for a starting size; the user always confirms the real size.
- 2026-12-05: Use Supabase's **publishable key** (`sb_publishable_…`) rather than the legacy anon key.
- 2026-12-05: Use the hosted Supabase project for development on Windows (no Docker needed). Tests use a throwaway local Supabase on GitHub.
- 2026-12-05: Free plans for now. Supabase free projects pause after a week idle and have no backups; Vercel Hobby is non-commercial. Revisit before the Phase 6 trial.
- 2026-12-06: Supabase project is in Tokyo (ap-northeast-1), not Sydney. Works fine; slightly slower from Brisbane. Left as is.
- 2026-12-06: Job moves allowed: one column forward or back, enquiry can skip to proofing, anything open can be cancelled, cancelled reopens as enquiry. Easy to change in `lib/jobs/status.ts` + the database function `job_status_move_allowed`.
- 2026-12-06: "Approved proof" check is a placeholder that always says "no" until proofs exist (Phase 2/3), so for now no job can reach Approved.
- 2026-12-06: Invites don't send an email yet (Resend comes in Phase 3). The owner tells the person to sign in with the invited email.
- 2026-12-06: Installers can see the customer and site of jobs assigned to them (needed for the job sheet), but not the customer list.
- 2026-12-06: Shop members store a copy of their email so teammates can see who's who.
