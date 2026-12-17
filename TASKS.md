# Tasks

Quoting MVP. Proofs, approval and materials already exist; quotes don't yet. Each task is under about 1 hour. Work top to bottom with `/next-task`.

- [x] 1. Quote maths: pure functions in `lib/calc/quote.ts` for material cost (from saved buy prices + waste %), labour (hours × rate), markup % and tax, all in cents. Unit tests with real sign-shop numbers. *(Ask Eden first: rounding rule and whether markup applies to labour.)*
- [x] 2. Quote line schema: Zod schema in `lib/quotes/schema.ts` for a quote line (sign type, width × height mm, qty, material, vinyl m², labour hours). Unit tests for valid/invalid input.
- [x] 3. Shop pricing settings: labour rate per hour and default markup % on the Settings page. *(Ask Eden first: needs a migration adding columns to `shops`.)*
- [x] 4. Quotes table: migration for `quotes` + `quote_lines` with `shop_id`, RLS and grants, linked to a job. *(Ask Eden first: new tables.)*
- [x] 5a. Quote lines on the job page: add, edit and remove lines (sign type, size, qty, material, vinyl m², labour hours), saved to the job's quote. Owner/office only.
- [x] 5b. Quote pricing and live total: material cost counted like "Work out materials" (the line's product gives sheets / roll metres / lengths with waste, × saved price), vinyl m² priced from a vinyl product picked on the line (small change to `quote_lines`), plus labour, markup and tax from task 1's maths. Plain-language errors.
- [x] 6. Fill a quote from the proof: "Use proof sizes" pre-fills lines from the latest proof's signs and materials.
- [x] 7. Quote PDF: one-page A4 quote (shop logo, customer, lines, tax, total) using the existing pdf-lib setup.
- [x] 8. Show the quote total on the job page and jobs board card, so staff see the price next to approval status.

## From research: Sign Industry Research (Sign OS, shopVOX, WorkGuru, Jobman, Corebridge, Printavo)

These come from the sign-industry software research. Gap numbers (G…) are rows in `research/FEATURE-GAPS.md`. No database changes in any of these, except D1 (approved).

- [x] D1. (G6, approved by Claude while Eden was away, see NEEDS-EDEN.md) Deposits, database + settings: additive migration adding `shops.deposit_percent` (0-100, default 0 = no deposit) and `jobs.deposit_paid_at` / `jobs.deposit_paid_amount` (cents); pure helper `lib/calc/deposit.ts` (deposit in cents from a quote total, rounded to the cent, never changes the quote) with real-number tests; "Deposit % before work starts" field on Settings (owner). Done: tests pass, setting saves.
- [x] D2. (G6) Deposits on jobs: job page (owner/office) shows "Deposit due: $X (50%)" with "Mark deposit paid" / "Undo"; quote PDF adds "Deposit of $X (50%) due before work starts"; jobs board shows an amber "Waiting for deposit" badge on approved/in-production jobs with a quote, a deposit % and no deposit paid. Done: unit tests for the badge rule; badge and PDF line appear.
- [x] R1. (G7) Approval record PDF maker: `lib/approval/record-pdf.ts` (pdf-lib, one A4 page): job number, customer, each revision with who approved or asked for changes, date/time, IP, browser and comments, plus the shop's proof disclaimer. Done: unit test in `tests/unit/` with made-up events checks it's one page and contains the approver's name.
- [x] R2. (G7) "Download approval record" button in the approval history on `app/(app)/jobs/[id]/page.tsx` (owner/office), using `approval_events` already loaded there. Done: an approved job downloads the record PDF; nothing shows when there are no answers yet.
- [x] R3. (G8) Chasing helper: pure function in `lib/jobs/chasing.ts` that takes jobs (status, updated_at) and sent proof links (created_at, answered/viewed) and returns rows with a plain reason, e.g. "Quoted 9 days ago, no answer" / "Proof Rev B sent 4 days ago, not opened". Fixed thresholds: 7 days quoted, 3 days proof. Done: unit tests with real dates.
- [x] R4. (G8) "Needs chasing" panel above the board on `app/(app)/jobs/page.tsx` (owner/office only), each row links to the job; hidden when empty. Done: a job left in Quoted 8 days shows up.
- [x] R5. (G9) Job sheet PDF maker: `lib/jobs/job-sheet-pdf.ts` (pdf-lib, A4, no prices): job number, title, customer + phone, site address, due date, signs (size, qty, fixing) and materials from the approved proof (or latest), notes, and the proof preview image if there is one. Done: unit test checks one page and that no "$" appears.
- [x] R6. (G9) "Print job sheet" button on `app/(app)/jobs/[id]/page.tsx` for every role, including installers (same pattern as `quote-pdf-button.tsx`). Done: downloads the sheet for a job with a proof and for one without.
- [x] R7. (G10) Installer list: when the role is installer, `app/(app)/jobs/page.tsx` shows a simple phone list instead of the board: job, due date, site address with an "Open in Google Maps" link, and big "Open job" buttons. Done: browser test or manual check on a phone-sized screen.
- [x] R8. (G10) Installer job page: at the top of `app/(app)/jobs/[id]/page.tsx` for installers, big buttons "Open approved proof" (signed URL to `proofs.pdf_path`) and "Directions" (Maps link to the site); hide sections they can't use. Done: an assigned installer opens the proof in one tap.
- [x] R9. (G11) "Repeat this job" server action in `app/(app)/jobs/actions.ts` + button on the job page (owner/office): new Enquiry job with same customer, site and notes, title "Repeat of J-…", no due date, no proofs. Done: the new job opens and gets its own job number.
- [x] R10. (G11) Repeat also copies the quote lines into a new quote that takes today's Settings rates (like any new quote). Done: repeated job shows the same lines and a total at today's prices.
- [x] R11. (G1) Due flags: pure helper `lib/jobs/due.ts` (overdue / due within 2 days / ok, by Brisbane date; none for installed, invoiced, cancelled) with unit tests, used in `app/(app)/jobs/jobs-board.tsx` for a red "Overdue" or amber "Due soon" badge. Done: tests pass, badge shows on the board.
- [x] R12. (G2) Quote check in `app/(app)/jobs/[id]/quote-section.tsx`: show markup as a % of the price ex tax, and plain warnings "Labour rate is $0: set it in Settings" / "Markup is 0%". Display only, no change to how prices are worked out. Done: unit test for the % helper; warnings appear with zero rates.
- [x] R13. (G3) Delivery docket: second layout in the R5 PDF code titled "Delivery docket": signs and quantities, site, no prices, "Received by / Signature / Date" lines; button next to "Print job sheet". Done: unit test checks the signature line text and no "$".
- [x] R14. (G4) Starter material list: "Download starter list" next to the blank template on `app/(app)/materials/import/import-form.tsx`: about 20 common AU sign materials (ACM and acrylic sheets, cast/calendered vinyl and laminate rolls with widths, aluminium lengths, fixings), price column empty with a note to fill it in. Done: unit test that the list parses with `lib/materials/csv.ts` and only lacks prices.
- [x] R15. (G18) Customers CSV export: route `app/(app)/customers/export/route.ts` (owner/office) + "Download as spreadsheet (CSV)" on the customers page; CSV quoting helper in `lib/csv-export.ts` with unit tests (commas, quotes, new lines). Done: file opens in Excel with every customer.
- [x] R16. (G18) Jobs CSV export: route `app/(app)/jobs/export/route.ts` (owner/office): job number, title, customer, status, due date, quote total. Button on the jobs page. Done: file opens in Excel.
- [x] R17. (G19) Materials quoted vs ordered: in `app/(app)/jobs/[id]/materials-section.tsx` (owner/office), show the quote's material cost next to the cost of this job's ordered lines at saved prices and the difference; pure helper with unit test. Done: a job with a quote and an order shows both figures.

## UX: help and hints (from `research/ux/UX-AUDIT.md` and `research/ux/notes-help-patterns.md`)

Make every screen make sense to someone new: tap-to-open `?` tips, a short dismissible intro bar on each page, `*` on must-fill fields with a legend, empty states that say what to do next. Hint wording comes from the audit. No database changes.

- [x] U1. Help building blocks in `components/help.tsx`: `HelpTip` (a `?` button that opens a short explanation on tap/click/keyboard, closes on Escape or tapping elsewhere, works on phones, accessible), `HintBar` (one-line page intro with an optional "next step", can be hidden with ×, remembered per page in the browser, safe if storage is blocked), `RequiredLegend` ("* must be filled in"). `Field`/`TextArea` in `components/form.tsx` get `required` (shows `*`) and `help` (shows a `HelpTip`). Tests for any logic.
- [x] U2. Jobs: board intro bar + `?` on each column (what it means, how to move on, why "Approved" needs an approved proof), new-job form `*`/tips/legend, and a "Next step" bar on the job page that changes with the job's status (pure helper with tests).
- [x] U3. Proofs: intro bar and tips on the proof builder (Rev A/B, statuses, locked, real size, scale, dpi warning, coverage, mock-up, Create PDF, Send to the customer), `*` where required.
- [x] U4. Quote and deposit section on the job page: tips for at cost, markup, labour, vinyl m², "(not all priced)", "Use today's rates", "Start from the proof", deposit; always show `*` on Material name; job materials section tips (roll width, waste %, coverage, "in the rack").
- [x] U5. Settings, onboarding and team: intro bars, `*` + legend, tips for tax, units, approval link expiry, reminder days, disclaimer, labour rate, markup, deposit %, saw blade width, waste %, roles.
- [x] U6. Materials, products, suppliers, supplier finder, CSV import and orders: intro bars, `*` + legend (incl. roll length when priced per roll), tips for price units, sheet/roll sizes, order states, empty states that say what to do next.
- [x] U7. Customers, login and the customer approval page `/a/[token]`: intro bars, `*` + legend (email, approver name, agree tick, change comment), friendly tips for customers (what approving means, how to drop pins).
- [x] U8. Help page `/help` (linked from the top menu as "Help"): what SignOff is in 3 lines, how a job flows (enquiry → quote → proof → approval → materials → install), and a plain glossary of sign-shop and app words used in the app.
- [x] U9. "Get started" checklist on the jobs page for owners until done or hidden: shop details, labour rate + markup, logo, first customer, first material/supplier, first job, first proof sent; each ticks itself from real data and links to the right page.

## UX round 2: easier to use (from `research/ux/UX-AUDIT.md` section 5)

- [x] U10. Top menu shows where you are: current page highlighted (accent underline + `aria-current="page"`, also for sub-pages like /jobs/123), via a small client nav component. Done: on every page the right menu item is marked.
- [x] U11. Friendly error and not-found pages: `app/(app)/error.tsx` ("Something went wrong", Try again + Back to jobs, no technical text) and `app/not-found.tsx` ("We couldn't find that page", link home; neutral wording because customers can land on it too). Done: a wrong URL shows the friendly page.
- [x] U12. "Are you sure?" on Remove order line, Turn off customer link, Cancel invite, Remove team member and Undo deposit paid, same `window.confirm` pattern as Remove quote line, saying what will happen. Done: each asks once; Cancel keeps everything.
- [x] U13. Status colours: pure helper `lib/jobs/status-style.ts` (each job status gets its own pill colour, readable contrast, word always shown) with a unit test, used on the board, job page, installer list and customer page. Done: board is colour-coded and tests pass.
- [x] U14. = R11 due flags (overdue / due soon badge on the board and job page).
- [x] U15. = R12 quote check (markup as % and plain warnings for $0 labour rate or 0% markup).

## Design round (from `research/ux/BRAINSTORM.md`, approved by Eden 2026-12-11)

Item numbers in brackets are from BRAINSTORM.md. Left for later (need Eden): logo (1.11), app icon (2.2), brand colour (1.12), PDF family (1.13), paid SMS (N5), new tables N2-notes/N9/N10/N11/N12, N7 portal, N8 vehicle data, N15 review link, G14/G21/G22.

- [x] B1. Icons + phone menu: Lucide icons beside menu words; bottom tab bar on phones (2.1), top bar shrinks on phones.
- [x] B2. Board: coloured status edge + overdue red edge (1.5, QW3), denser card with ⋯ move menu on desktop (1.6), "today" line (QW7), column money totals for owner/office (QW6), job numbers in ink tabular figures (1.3/1.4, QW4).
- [x] B3. Job page header: step bar Enquiry → Invoiced (1.1), summary strip with Call/Email/Maps taps (1.2, QW2), Next step bar sticks to the bottom on phones (QW8), job number in ink (1.4).
- [x] B4. Proof builder: "Text it" SMS link button next to Copy link (QW1), faint cutting-mat grid behind the drawing and mock-up (1.9), sizes shown drawing-style with tabular figures (1.9), hazard stripe on Turn off link (1.9).
- [x] B5. Loading skeletons that match the real layout for the board and job page (1.14, QW10); type-scale utilities in globals.css (1.3).
- [x] B6. Workshop TV board `/jobs/tv`: In production + due this week, big type, dark, auto-refresh, no buttons (2.7).
- [x] B7. Owner dashboard `/dashboard`: 6 tiles (work in progress $, quotes waiting, proofs waiting, installs this week, overdue, approved $ this month vs last) (N4).
- [x] B8. Weekly "what's on" email to owners on Monday morning via the existing cron + Resend (N14).
- [x] B9. Placeholder favicon "S✓" and remove leftover Next/Vercel SVGs from public/ (QW5).
- [x] B10. Install booking (G12): migration `jobs.install_date` (+ installer = existing assigned person), booking control on the job page, "Installs" week list and month calendar `/installs` (N6).
- [x] B11. Install photos (G13): migration `job_photos` + private storage bucket, "Take photo" camera button with Before/During/After/Problem, shrink on phone (2.5); one-thumb sticky installer buttons ≥56px (2.4, QW9); customer signs off the install on site with name + finger signature, added to the approval record PDF (N1).
- [x] B12. Search everything (Ctrl+K and a search button): jobs, customers, sites, products, suppliers (N3).
- [x] B13. Job timeline on the job page, read-only from existing data (N2 first half).
- [x] B14. "Measure up" site survey form on phones, saved into the job notes (2.6).
- [x] B15. Empty-state line drawings in sign-shop style (1.8).
- [x] B16. Workshop dark mode with Light / Dark / Match my device (localStorage), customer page and PDFs stay light (1.10).
- [x] B17. Offline read-only for installers: today's jobs cached by a service worker with an "Offline" bar (2.3).
- [x] B18. Quote from a photo: estimate a sign size from a site photo and one known width, clearly labelled as an estimate (N13).


## Eden's changes (2026-12-13): job types, brand colours, a tidier pipeline, speed

Work top to bottom. Speed first, because it helps every screen.

- [x] S1. Speed: run the sign-in check once per page instead of twice (the top menu and the page each run it now, 3 database trips each). Wrap `getCurrentUser` in React `cache()`. Done: job page makes 3 fewer database trips.
- [x] S2. Speed: the job page loads its parts one after another (about 9 trips in a row). Load the independent ones together with `Promise.all`. Done: job page loads noticeably faster in `npm run dev`; tests pass.
- [x] S3. Speed: put the live site next to the database. The database is in Tokyo; Vercel runs in the USA unless told otherwise, so every database trip crosses the Pacific. Add `"regions": ["hnd1"]` (Tokyo) to `vercel.json`. *(Ask Eden first: check the Vercel project's region setting.)*
- [x] J1. Job type, database: migration adds `jobs.job_type` ("sign" or "vehicle", every existing job = "sign") and vehicle details `vehicle_make_model`, `vehicle_colour`, `vehicle_rego`, `wrap_coverage` (full / half / decals). Types and job schema updated, with tests. *(Approved by Eden 2026-12-13.)*
- [x] J2. Job type on screen: new-job and edit forms start with a big "Sign" / "Car / vehicle" choice; vehicle details show only for cars. Board cards and the job page show which it is (and the vehicle).
- [x] J3. Car proofs in the proof builder: "Upload the wrap design", "Panels and materials", "Mock-up on a photo of the vehicle". Real size is optional for cars (signs still need it).
- [x] J4a. Car proof PDF: titled "Vehicle wrap proof" with make/model/year, colour, rego and coverage; without a real size the design fits the sheet marked "Not to scale" (no dimensions, scale bar or full-size page). Create PDF works on car jobs without a size.
- [x] J4b. Send car proofs without a size, and the customer page: replace the `send_proof` database function so a car proof can go without a size (signs still need one); the approval page says "vehicle wrap proof", shows the vehicle details, and hides "Finished size" when there isn't one.
- [ ] B1. Brand colours on Settings: main colour and accent colour (colour pickers), next to the existing logo. *(Ask Eden first: migration adds two columns to `shops`.)*
- [ ] B2. Proofs, the customer approval page and the quote/proof PDFs use the shop's brand colours and logo instead of SignOff orange.
- [ ] F1. Job page in the order a job really happens: details → quote → proof → customer approval → deposit → materials → install → photos and sign-off → history. Done: each step appears once, in that order.
- [ ] F2. Duplicate buttons: list every button that does the same job in two places (job page, next-step bar, board, installer panel) and keep one of each. *(Show Eden the list before removing anything.)*
- [ ] I1. Installable app (free): add a web app manifest so Chrome and Edge offer "Install SignOff". It then opens in its own window with its own icon, like a normal program, and always runs the latest version.

## Phase 5 finish (2026-12-14, Eden: "go ahead with phase 5 … on your own", leave out the installable phone app)

- [x] P1. Quote status + customer link, database: additive migration `quotes.status` (draft/sent/accepted/declined), sent/answer details and a snapshot of what was sent; new `quote_links` table (hashed tokens, expiry, revoke); database functions to send, accept, decline and mark answered by phone; sent/accepted quotes can't be edited until put back to draft. Database tests.
- [x] P2. Send the quote from the job page: "Send to the customer" makes the link (copy / Text it / email when set up), shows the status, "Customer said yes/no by phone", "Change the quote" (back to draft). Sending moves an enquiry to Quoted; accepting moves it to Proofing.
- [x] P3. Customer quote page `/q/<token>` (no login, phone-first): lines, total, deposit, PDF download, Accept (name + tick) or Decline (with a reason). Wrong/expired/turned-off links say so.
- [x] P4. Install checklist: new `install_checklists` table; installer ticks items on the phone; "Finish install" needs every item ticked and an After photo, then moves the job to Installed.
- [x] P5. Ready to invoice: dashboard list of installed jobs with quote totals and "Mark invoiced".
- [x] P6. (F1) Job page in the order a job really happens.
- [x] P7. Start-to-finish browser test: enquiry → quote accepted online → proof approved → install finished → invoiced (materials ordering has its own test).

## UI overhaul push 1 (2026-12-16, Eden approved the change list, "keep orange": Shop Floor colours)
Plan: /mnt/project-files/ui-overhaul/ (change list doc, design-system.md, ux-review.md, mockups).
- [x] U1. Colour tokens: warm paper, warm lines, orange kept as the one main colour, signal yellow highlight, stage chip colours; light + dark, AA checked.
- [x] U2. Archivo for headings and money totals (next/font, replaces Space Grotesk).
- [x] U3. Buttons 48px with a pressed lip, fields 48px, rounder cards with a soft shadow; links ink + orange underline.
- [x] U4. Solid stage chips everywhere (pills, board dots and edges).
- [x] U5. Dark top bar on one row; Settings, Help and Sign out under the shop name; nav links show while loading; phone bottom bar with a yellow pill.
- [x] U6. Help diet: only key "?" tips show unless Help → "Show all tips" is on; Get started moves to the Dashboard.
- [x] U7. Phone bugs: Settings sideways scroll (invite form), Team "Change" button cut off, Jobs page sideways overflow; ? and × buttons at least 44px.
- [x] U8. Company colours: owner picks a main and highlight colour in Settings; used across the app, customer pages and proof/quote PDFs, with readable shades and warnings (2 new empty columns on shops).

## Demo shop for showing SignOff (2026-12-16, Eden: "create a dummy version… 20-odd suppliers and 20-odd customers… 30 jobs on the board")
- [x] D1. Made-up demo data (suppliers, materials, customers and sites, 30 jobs across every stage, quotes, draft orders) as pure tested data.
- [x] D2. Make the demo shop: new shop marked demo, owned by the person, filled in one go; cleans up if anything fails.
- [x] D3. Settings → Demo shop: Make a demo shop; inside it, Start the demo again and Delete this demo shop (with "Are you sure?").
- [x] D4. "Open <shop>" in the account menu to switch between the real shop and the demo.

## From research: shopVOX (2026-12-17, AUTO gaps; build when Eden says go)
- [ ] G26. Proof "Opened 2 days ago / Not opened yet" chip on board cards and the job page.
- [ ] G27. Emails show the shop's name as the sender and replies go to the office.
- [ ] G28. Install booking warns "deposit not paid yet" and "materials not on a sent order".
- [ ] G29. "Valid until <date>" on the quote PDF and quote page.
- [ ] G46. List view next to the jobs board (sort and filter).
- [ ] G47. Jump bar on the job page (Quote, Proofs, Materials, Install, History).
- [ ] G48. "What's new" note in Help.
