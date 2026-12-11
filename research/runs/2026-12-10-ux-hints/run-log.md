# Run log: UX help and hints, 2026-12-10

Eden asked (in chat) for UI/ergonomics research and help in the app: hint bars, ? tips, * with legends. Branch `research/ux-hints`, cut from `research/sign-industry-features` at 6724a43.

- 22:31 UX audit (research/ux/UX-AUDIT.md: 22 screens, 294 items) and help-pattern research (research/ux/notes-help-patterns.md) done.
- Decision: research prefers "(optional)" over asterisks, but Eden asked for asterisks with a legend, so * + legend it is. "?" uses tap-to-open toggletips (hover tooltips fail on phones). Intro bars are dismissible and remembered.
- Tasks U1-U9 added to TASKS.md.
- 22:34 U1 built, tested, reviewed: Add help building blocks: ? tips, page intro bars, required-field asterisks and legend
- 22:38 U2 built, tested, reviewed (1 fix: removed the 'Coming soon' placeholder card): jobs help + next step strip
- 22:42 U3 built, tested, reviewed (1 fix round: Locked tip wording, material name * only when there's no product list): proof builder help
- 22:43 U6 built, tested, reviewed (first attempt reformatted 15 whole files with prettier; rolled back and redone with small edits): materials and orders help
- 22:45 U5 built, tested, reviewed: settings, onboarding and team help
- 22:47 U4 built, tested, reviewed: quote, deposit, job materials and proofs-list help
- 22:49 U8 built, tested, reviewed: Help page with job flow, glossary and page-tips reset
- 22:50 U7 built, tested, reviewed (2 fix rounds: put back the approval page's tap behaviour; 3 wording fixes): customers, login and customer approval page help
- 22:52 U9 built, tested, reviewed: Add a Get started checklist for owners on the jobs board
- 22:52 All U1-U9 done. Final: npm test 48 files / 319 tests pass, typecheck and lint clean. Not clicked through in a browser.

## Round 2 (2026-12-11): ergonomics U10-U15, see UX-AUDIT section 5
- 05:23 U12 done: confirms on 5 risky buttons (components/confirm-button.tsx). Reviewed diff myself.
- 05:23 U15/R12 done: quote check (markup share %, $0 labour / 0% markup warnings), lib/quotes/quote-check.ts. Reviewed diff myself.
- 05:23 U10+U11 done: current-page menu marker, friendly error + not-found pages (not-found wording tweaked for customers). Reviewed diff myself.
- 05:23 U13+U14/R11 done: status colours (lib/jobs/status-style.ts), overdue/due-soon badges (lib/jobs/due.ts) on board + job page. Reviewed diff myself.
- 05:24 Round 2 done. Final: 52 files / 344 tests pass, typecheck and lint clean.
- 05:51 R13 done: delivery docket PDF (shared page writer in job-sheet-pdf.ts). Reviewed diff myself.
- 05:52 R9+R10 done: Repeat this job (added shop_id scoping to the lookup in review).
- 05:52 R14 done: starter material list download (25 generic AU materials, placeholder supplier).
- 05:52 R15+R16 done: customers and jobs CSV downloads (formula-injection guard).
- 05:52 R17 done: materials quoted vs ordered on the job page.
- 12:42 Design round B1-B18 done. Security review fixes: photos/sign-off RLS limited to jobs the user can see (can_see_job), storage paths checked per job, bucket limited to 10 MB JPEG/PNG, unique photo paths, offline cache cleared on /auth/callback. Final: 75 files / 582 tests, typecheck, lint and npm run build pass.
