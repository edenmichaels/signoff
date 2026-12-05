# SignOff progress

## Current phase: 0 (Setup)

### Done
- Next.js 16 (App Router) + TypeScript strict + Tailwind 4 project.
- Supabase connection with email magic-link login (`/login`, `/auth/callback`, `/auth/error`).
- Every page except the login pages requires a signed-in user (`proxy.ts`).
- Blank signed-in home page with sign-out.
- Design tokens: off-white `#FAFAF7`, near-black `#1C1917`, accent `#C2410C`, Space Grotesk headings, Inter body, 44 px minimum buttons.
- Tests written first: 27 unit tests (settings check, login redirects, safe redirects, email validation) and 4 end-to-end tests run on desktop and phone sizes. All pass.
- GitHub Actions CI: type check, lint, unit tests, end-to-end tests on every push.
- `.env.example`, README with Windows setup steps.
- Supabase CLI set up, baseline migration (pgcrypto).

### Waiting on Eden
- [ ] Clone, add `.env.local`, run locally and sign in.
- [ ] Set Supabase redirect URLs, push the migration.
- [ ] Deploy to Vercel and sign in on the live URL. (Phase 0 is done when this works.)

### Next: Phase 1 (Shops, users, jobs, customers)
Not started. Waiting for Eden's OK on Phase 0.

## Decisions
- 2026-12-05: Use Supabase's new **publishable key** (`sb_publishable_…`) rather than the legacy anon key.
- 2026-12-05: Use the hosted Supabase project for development (no Docker needed on Windows). Local Supabase can be added later if wanted.
- 2026-12-05: Anyone can request a login link for now. In Phase 1, a signed-in user with no shop will be asked to create one or wait for an invite.
- 2026-12-05: Free plans for now. Supabase free projects pause after a week idle and have no backups; Vercel Hobby is non-commercial. Revisit before the Phase 6 trial (Supabase Pro ~US$25/mo, Vercel Pro US$20/mo).
