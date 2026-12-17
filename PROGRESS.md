# SignOff progress

## Current: shopVOX research, every screen size, button check on branch `shopvox-research` (2026-12-17)
Eden meant "Shop Fox" = shopVOX (no sign product called ShopFox exists; "Shop Builder" not found, asked Eden). 5 researchers wrote research/competitors/shopvox/notes-*.md; gaps G26-G48 in research/FEATURE-GAPS.md, EDEN ones in research/NEEDS-EDEN.md.
- Screen sizes (checked 22 pages at 375, 393, 820, 1024, 1180, 1366, 1920, 3440 wide): below 1024 px (phones, iPad portrait) use the bottom bar; 1024-1279 the top bar drops icons, the Search word and the shop name (still read out to screen readers); full top bar from 1280. Jobs board and top bar go up to 2560 px so ultra-wide shows every column. `fieldset { min-width: 0 }` stops forms pushing phones sideways; scrollers holding hidden labels are `relative` so those labels can't widen the page.
- Button check (2 testers, 356 controls, reports in /mnt/project-files/button-check/): fixed supplier product-count link, price over $1,000,000 gives a plain message, datasheet must be a web address, changing a product's type resets its price unit, order note keeps what you typed on error, removing an order's last line goes back to Orders, "Make a new link" asks first, staff wording on "they said no", account menu closes after switching shop, dashboard "Installs this week" counts booked install days and opens Installs, customer quote/proof pages show times without a hydration error (`components/local-time.tsx`).
- Demo deposits are now about half of each quote (one showed a negative amount to invoice).

## Demo shop: LIVE (2026-12-17)
Eden asked for a dummy version to show the boss. Settings → Demo shop → **Make a demo shop** makes a separate shop (marked "(demo)") owned by the owner, filled with made-up data: 20 suppliers, 45 materials across 16 categories, 22 Brisbane customers with sites, 30 jobs across every stage (5 car/vehicle jobs, deposits, install dates around today, draft quotes that fully price), and 3 draft material orders. Emails use the reserved `.example` domain, so nothing can reach a real inbox.
- `lib/demo/data.ts` (pure, tested: counts, cents, enums, every quote prices with no warnings), `lib/demo/create.ts` (server only, admin client; removes a half-made shop if anything fails).
- In the demo shop, Settings has **Start the demo again** (fresh data) and **Delete this demo shop** (refuses real shops; owner only; also removes its uploaded files).
- The account menu (and phone "More" sheet) lists "Open <other shop>" when someone belongs to more than one shop.
- Migration `20261221000000_delete_whole_shop.sql`: changes one function only (no tables, no data). Approved proofs still can't be deleted on their own, but deleting a whole shop now takes them too. Needs `npm run db:push`. Without it, deleting a demo shop fails only after a proof in it was approved.
- No proofs in the demo data (they'd need artwork files). Add one live while showing it.
- Tests: unit `tests/unit/demo/data.test.ts`, db `tests/db/proofs.test.ts` (whole-shop delete), e2e `tests/e2e-db/demo-shop.spec.ts`.

## UI overhaul push 1 + company colours: LIVE (2026-12-16)
Phase 5 and the install-from-website phone app are live. Eden approved the overhaul change list with "keep orange" (Shop Floor colours: today's orange plus signal yellow, warm paper background, dark top bar). Push 1 (TASKS.md "UI overhaul push 1"):
- New colour tokens (light and dark) in `app/globals.css`, Archivo headings, 48px buttons and fields, rounder cards, ink links with an orange underline (`.link`).
- Solid stage colours (`bg-stage-*`); a unit test checks each one against white or ink text for contrast.
- Dark top bar: Settings, Help and Sign out moved under the shop name (`app/(app)/account-menu.tsx`); nav shows grey placeholders while loading; phone bottom bar has a yellow pill on the current tab.
- Help diet: `HelpTip essential` and `Field helpEssential` mark key tips (prices, scale, links, roles, customer pages). Others show only when Help → "Show all tips" is on (saved per device, `signoff:all-tips`). Get started moved to the Dashboard; the Jobs board shows a one-line "Set up your shop: X of Y done" link.
- Phone fixes: Settings invite form no longer scrolls sideways, Team list stacks on phones, the app wrapper clips sideways overflow, ? and × tap areas are 44px.
- Company colours (Eden asked 2026-12-16, chose "whole shop, also on PDFs"): Settings → Company colours sets a main and a highlight colour for the whole shop, with a live preview and plain warnings. `lib/brand/colours.ts` works out readable shades (same hue, darker on light pages, lighter in dark mode; WCAG AA checked in tests). Applied by `components/brand-style.tsx` in the app, the customer proof page `/a` and quote page `/q`; the proof PDF's logo block and top rule and the quote PDF's top bar, table line and total line use the main colour (black when none is set, like the shop's template).
- Database: migration `20261220000000_shop_colours.sql` adds two empty columns to shops (`brand_color`, `highlight_color`, hex only). Needs `npm run db:push` after merging. Screenshots: /mnt/project-files/ui-overhaul/push-1/.
- 2026-12-16 fixes after Eden's feedback (branch `ui-fixes`): headings use Inter like the body (Eden didn't like Archivo); "Off" in the SignOff name is plain coloured text, no box (`--color-accent-on-bar`, readable on the dark bar for any company colour); in dark mode a company colour either keeps white text or becomes a clear light shade with ink text at 7:1 (no more black text on a murky mid shade); customer page pins use the readable text colour. An automatic contrast check over every main page (light, dark, default and navy colours) found nothing below AA after the fixes.
- 2026-12-16: top bar links showed black on Eden's Chrome. Cause: a browser extension adds an unlayered `a { color }` rule, which beats Tailwind's layered colour classes. Fix: `:root a { color: revert-layer }` at the end of globals.css (checked in Eden's own Chrome).
Pushes 2 and 3 of the change list are still to do, each with Eden's OK.

Phases 0 to 4, the supplier finder and all the extras are live. Most of Phase 5 (quotes, deposits, install booking, photos, on-site sign-off) went live from the extras; the branch `phase-5-finish` adds the missing pieces below. The installable phone app is left for later (Eden wants a real App Store app).

### Extra: Install SignOff from the website (2026-12-14). Built on branch `install-app`, not live yet.
- Eden asked for a phone app installed from the SignOff website instead of the App Store, and chose "install from the website" for both iPhone and Android first. (Apple doesn't allow installing app files from websites in Australia before 1 March 2027 (court order, Apple appealing). Android app files work, but Google wants developers verified from 2027. Both can come later by wrapping this same app.)
- SignOff now has an app manifest (name, orange tick icon, opens full screen on Jobs) and an iPhone home-screen icon. On phones the jobs page shows "Put SignOff on your home screen": Android Chrome gets an Install SignOff button (the browser's own install box), iPhone gets the Share, then Add to Home Screen steps. Hide it with ×. Help has a "SignOff on your phone" section with the same steps. Placeholder icon until Eden designs a logo.
- No database change, no new library. Rules in `lib/pwa/`.

### Phase 5 finish (2026-12-14). Built on branch `phase-5-finish`, not live yet.
- Send the quote: under the quote, "Make the customer link" (or "Send the quote" when email is set up) freezes the quote exactly as it is, makes a private link (copy, Text it, or email) and moves an Enquiry to Quoted. While sent, lines can't be changed; "Change the quote" puts it back to draft and turns the link off. "Customer answered by phone or email" records a yes or no from the office.
- Customer quote page `/q/<link>` (no login, phone-first): shop logo, each sign, subtotal, GST, total, deposit, a PDF download, Accept (full name + tick) or Decline (needs a reason). Accepting moves the job to Proofing. The office gets an email when email is set up. Expired, turned-off and changed quotes say so. It shows the quote as sent, even if prices change later.
- Install checklist on the job page (Approved, In production, Installed): 6 standard items ticked on the phone. "Finish install" needs every tick and at least one After photo, then moves the job to Installed. Only the owner/office can open a finished install again. Designers can look but not tick.
- Dashboard "Ready to invoice": installed jobs with the amount to charge (the accepted quote's total, or today's quote if none was accepted online, less any deposit paid) and "Mark invoiced".
- Job page order now follows the job: quote, proofs and approval history, materials, then install (booking, photos, checklist, sign-off), then the timeline. Installers see the install part first. The "Next step" strip points to the new buttons.
- Database: migration `20261219000000_quote_acceptance.sql` (adds columns to `quotes`, new tables `quote_links` and `install_checklists`, new functions). Only adds; nothing existing is removed. Needs `npm run db:push`.
- Tests: 8 database tests, unit tests for the quote snapshot, emails, checklist and invoice amounts, and browser tests for the quote link and a whole job from enquiry to invoiced. Also fixed two older browser tests that had fallen behind the new screens.
- Not included: materials ordering in the start-to-finish browser test (it has its own test); installing SignOff as a phone app.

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

### Phase 4: Materials and ordering. Built on branch `phase-4-materials` (on top of Phase 3), not live yet.
- Materials page: products grouped by type (16 starting types: vinyl, print media, laminates, ACM, acrylic, aluminium lengths, LED, fixings…), filter by supplier, buy price with the date it last changed, hide old products. Designers can look, owner/office can change.
- Suppliers: name, branch, phone and orders email (both required), website, address, notes.
- Import from Excel (saved as CSV): suppliers and products, with a check screen that lists every row and why any would be skipped. Same name = update (so a new price list can be re-imported). Blank templates to download.
- Proof builder: materials can be picked from the product list (linked ones get counted; typed ones still print on the proof but aren't ordered).
- Jobs have "Where will the signs go?" (outdoors/indoors) and "Curved surface or vehicle?". The job page warns about indoor-only materials outdoors, printed media with no laminate outdoors, and calendered vinyl on curves.
- Job page Materials: "Work out materials" from the approved proof (or the latest if none approved yet): vinyl metres (roll width, lettering coverage %, waste % per type), sheets (cut layout), aluminium lengths (saw blade width from Settings), each items. Tick what's already in the rack, then "Add to orders".
- Orders: one open order per supplier that collects materials from every job until it's sent. Change quantities, remove lines, add a note, then email it (when email is set up), open it in your own email app with everything typed out, or call. Mark as emailed/phoned, then "It's arrived". Estimates use saved prices (ex tax); the supplier email has no prices.
- Settings: saw blade width, and waste % for each material type.
- Database: migration `20261210000000_phase4_materials.sql` (material_categories, suppliers, products, material_orders, material_order_lines, job_materials, jobs.is_outdoor/is_curved, shops.kerf_mm).
- Tests: 177 unit, 58 database, 6 full browser tests (including "approving a proof produces a correct order list").

### Extra: Nearby supplier finder. Built on branch `supplier-finder`, not live yet.
- Suppliers > Find suppliers nearby: postcode, distance (5 to 100 km) and type (sign supplies, acrylic/plastics, aluminium/metal, print/display). Lists matching businesses from OpenStreetMap, nearest first, with phone, website and address when the map has them, plus a button that runs the same search in Google Maps.
- "Save" fills in a new supplier from the map; the orders email still has to be typed. Saved ones are starred as favourites. Stars can be turned on or off on the Suppliers list; favourites are listed first everywhere.
- Database: migration `20261211000000_supplier_favourites.sql` (suppliers.favourite, suppliers.osm_id).
- Tests: 183 unit, 58 database, 7 full browser tests (the finder test uses a fake map service).

### Extra: Sign Industry Research (2026-12-10). Built on branch `research/sign-industry-features`.
- A look at sign-industry and proofing/job software (Sign OS, shopVOX, CoreBridge, WorkGuru, Jobman, Printavo) and what sign shops complain about. Findings in `research/`, gaps in `research/FEATURE-GAPS.md`, questions for Eden in `research/NEEDS-EDEN.md`.
- Deposits: Settings "Deposit before work starts (%)"; job page shows the deposit due with "Mark deposit paid" / "Undo"; quote PDF says the deposit; board shows "Waiting for deposit". Needs migration `20261215000000_deposits.sql` (`npm run db:push`).
- "Download approval record" on the job page (owner/office): one PDF with who approved what and when, for disputes.
- "Print job sheet" on the job page (everyone): A4 workshop/installer sheet, no prices.
- Installers: Jobs shows a simple phone list of their jobs with Directions; the job page has big buttons for the approved proof, directions, call the customer and the job sheet.
- "Needs chasing" above the board (owner/office): quotes with no answer after 7 days, proofs not answered after 3 days.
- Tests: 250 unit tests. Nothing was clicked through in a browser yet.

### Extra: Help in the app (2026-12-10). Built on branch `research/ux-hints` (on top of `research/sign-industry-features`).
- Every page has a short intro bar (hide it with ×; Help → "Show page tips again" brings them back), ? buttons that explain words and settings when tapped, * on must-fill fields with a "* must be filled in" note, and empty states that say what to do next.
- Job page "Next step" strip, owners' "Get started" checklist on the jobs board, and a Help page (menu → Help) with how a job flows and a glossary.
- Research behind it: `research/ux/UX-AUDIT.md` and `research/ux/notes-help-patterns.md`. No database changes, no prices or maths changed.
- Round 2 (2026-12-11): the menu marks the page you're on; friendly "Something went wrong" and "We couldn't find that page" pages; "Are you sure?" before removing an order line, turning off a customer link, cancelling an invite, removing a team member or undoing a deposit; each job status has its own colour; red "Overdue" / amber "Due soon" badges on the board and job page; a quote check that warns about a $0 labour rate or 0% markup and shows markup as a % of the price.
- Research extras (2026-12-11): Repeat this job, delivery docket PDF, starter material list, customer/job CSV downloads, materials quoted vs ordered.
- Design round (2026-12-11, from `research/ux/BRAINSTORM.md`, Eden approved icons, install booking and photos):
  - Look: Lucide icons; phone bottom tab bar; job page step bar and summary tiles (Call/Email/Maps); board cards with coloured edges, badges, a "today" line and column totals; sign-shop empty-state drawings; loading skeletons; workshop dark mode (Settings/Help → Appearance); placeholder tick favicon.
  - New pages: owner Dashboard, Installs week/month calendar, Search (Ctrl+K), workshop TV board (/jobs/tv), Measure up survey.
  - Job page: install day booking, install photos from the camera, customer signs off on site (added to the approval record PDF), job timeline, Size from a photo, one-thumb installer bar.
  - Proofs: "Text it" button (opens the phone's own SMS app), cutting-mat grid.
  - Monday 7 am what's-on email to owners (needs RESEND_API_KEY live); offline read-only job pages for installers.
  - Database: two new migrations (20261216000000_install_booking, 20261216000100_job_photos) applied to the live database on 2026-12-11 (Eden approved in chat).
- Tests: 582 unit tests; `npm run build` passes. Not clicked through in a browser yet.

## Fixes
- 2026-12-07: Creating a shop looped back to the set-up page on the live site. Cause: hosted Supabase doesn't let the app reach new tables until they're explicitly granted (local test copies did). Fixed with migration `20261207000000_grant_api_access.sql`, and local Supabase now has `auto_expose_new_tables: false` so tests catch this in future. Each looped attempt created an extra empty shop.
- 2026-12-10: Clicking between pages waited for the sign-in check before anything changed (Next.js warned "uncached data during a navigation"). Every page under `app/(app)` now has a `loading.tsx` that shows "Loading…" straight away; the layout's single page-wide placeholder was removed because it could no longer show.

- 2026-12-13: Pages were slow to open. The sign-in check ran twice per page (menu + page) and the job page made about 9 database trips one after another. Now the sign-in check runs once per page, and the job page loads its data in two rounds at the same time.
## Decisions
- 2026-12-13: Car proofs can be sent without a real size (`send_proof` replaced in migration `20261218000000_send_vehicle_proof.sql`, applied to the live database; sign proofs still need one). The customer page on car jobs shows the vehicle, says "vehicle wrap", and shows "This drawing isn't to scale" instead of "Finished size" when there's no size. Its browser tab still says "Your sign proof" for both.
- 2026-12-13: Car proof PDFs are headed "VEHICLE WRAP PROOF" with make/model/year, colour, rego and coverage, and the mock-up page says "vehicle photo". Without a real size the design fits the A3 sheet marked "NOT TO SCALE": no dimension lines, scale bar or full-size page. Sign proof PDFs are unchanged.
- 2026-12-13: On car jobs the proof builder says "Wrap design", "Panels and materials" and "Mock-up on a photo of the vehicle" (wording in `lib/proofs/wording.ts`). Panels and the mock-up can be done before a real size is set. The overall design size doesn't overwrite the first panel, because each panel has its own size.
- 2026-12-13: New and edited jobs start with a big Sign / Car / vehicle choice. Car jobs show make/model/year, colour, rego and wrap coverage, and always count as curved (cast vinyl warning stays on). Board cards show a car icon with the make and model; the job page has a Vehicle tile.
- 2026-12-13: Jobs are a Sign or a Car / vehicle (`jobs.job_type`, older jobs = sign). Car jobs keep make/model/year, colour, rego and wrap coverage (full / half / decals only); these are cleared if a job is switched to a sign. Real size will be optional on car proofs. Approved by Eden; migration `20261217000000_job_type.sql` applied to the live database.
- 2026-12-13: The live site runs in Vercel's Tokyo region (`hnd1` in `vercel.json`), next to the Supabase database (ap-northeast-1), so each database trip stays short. Approved by Eden.
- 2026-12-10: Owners see a "Get started" checklist above the jobs board (shop details, labour rate and markup, logo, first customer, first supplier or material, first job, first proof sent). Each step ticks itself from real data; × hides it, and Help → "Show page tips again" brings it back.
- 2026-12-10: Customers, login and the customer's approval page explain themselves: intro bars, * on must-fill fields, tips on sites, billing address and the contact who approves. The customer's page opens with "Please check this proof of your sign…" and says approving is final for that version. How the customer approves or asks for changes is unchanged.
- 2026-12-10: New Help page (menu → Help, every role): what SignOff is, how a job flows step by step and who usually does each step, a plain glossary of sign-shop and app words (`lib/help/glossary.ts`), and a "Show page tips again" button for intro bars hidden with ×.
- 2026-12-10: The job page's Quote, Deposit, Materials and Proofs sections have ? tips (at cost, markup, labour, vinyl m², "Use today's rates", "Start from the proof", "Work out materials", "Add to orders", what each proof status means). Material name shows * only when no product is picked, because the app fills the name from a picked product. No prices or maths changed.
- 2026-12-10: Settings and shop set-up explain every setting with ? tips (GST, units, proof link expiry, reminders, labour rate, markup on materials only, deposit %, saw blade width, waste %), mark must-fill fields with *, and describe what each team role can see and do. Invites say plainly that SignOff doesn't email the person.
- 2026-12-10: Materials, suppliers, the supplier finder, spreadsheet import and orders each have an intro bar, * on must-fill fields, ? tips (price units, sizes, order steps, why supplier emails have no prices) and empty states that say what to do next. Choosing "per roll" now shows the roll fields straight away and marks roll length as needed.
- 2026-12-10: The proof builder explains itself: an intro bar with the steps (artwork, real size, signs, Create PDF, send), and ? tips on revisions, statuses, locking, scale, dpi, coverage, mock-up and customer links.
- 2026-12-10: Jobs screens explain themselves: an intro bar on the board, a ? on every column, refused moves say what to do, the new-job form marks must-fill fields with *, and each job page has a "Next step" strip that changes with the job's status (rules in `lib/jobs/next-step.ts`). The old "Coming soon" card was removed.
- 2026-12-10: Help building blocks (UX task U1): a small "?" next to a field label opens a one-line explanation, page intro bars say what a page is for and the next step (hide with ×, remembered per page in this browser, "Show page tips again" brings them back), and a "* must be filled in" note explains the star on required fields. Tips open on tap or click, not on hover, because hover doesn't exist on phones and tablets and is hard for keyboard and screen-reader users. Code in `components/help.tsx` and `lib/hint-storage.ts`; no database change.
- 2026-12-10: Needs chasing (research gap G8): owner/office see a "Needs chasing" panel above the jobs board (hidden when empty, up to 10 rows then "and N more"), each row linking to the job, oldest wait first, one reason per job: "Quoted 9 days ago, no answer yet" when a job has sat in Quoted for 7 days or more, or "Proof Rev B sent 4 days ago, not opened" / "Proof Rev B opened 3 days ago, no answer" when a working proof link has gone 3 days or more without an answer. There is no status history yet, so "time in Quoted" is counted from the job's last change (any edit restarts the count, so a job can show up late but never too early). Rules in `lib/jobs/chasing.ts`; no database change.
- 2026-12-10: Installer view (research gap G10): installers now see "My jobs", a phone list of their own open jobs (not Cancelled, Installed or Invoiced), soonest due date first and no-date jobs last, each with customer, site address, a "Directions" link to Google Maps and a big "Open job" button; other roles still get the board. On the job page installers get big buttons at the top: "Open approved proof" (the approved revision's PDF, or "No approved proof yet"), "Directions", "Call customer" when there's a phone number, and "Print job sheet". They don't see approval history, quotes, materials or any prices. Rules in `lib/jobs/installer-list.ts` and `lib/jobs/maps.ts`; no database change.
- 2026-12-10: Job sheet (research gap G9): every role, installers included, gets "Print job sheet" on the job page. It makes a plain A4 PDF in the browser for the workshop and installers: job number, title, status, customer and phone, site, due date, indoor/outdoor and curved, the signs (size, quantity, fixing) and materials with colour codes from the approved proof (or the latest one, marked "NOT approved yet"), job notes, and the proof picture when there is a PNG/JPG preview. It never shows prices or quote data. Maker in `lib/jobs/job-sheet-pdf.ts`; no database change.
- 2026-12-10: Approval record (research gap G7): owner/office get "Download approval record" in the job page's approval history once the customer has answered. It makes a plain A4 PDF in the browser: job, customer, and for each revision when it was sent (first approval link), how often it was opened, who approved or asked for changes, when (Brisbane time), IP address, browser and comments, plus the shop's proof disclaimer. Long histories run onto more pages. Maker in `lib/approval/record-pdf.ts`; no database change.
- 2026-12-10: Deposits on jobs: owner/office see "Deposit due" on the job page and "Mark deposit paid" records today's date and the deposit worked out on the server from the quote total (Undo clears it). The quote PDF says "Deposit of $X (N%) due before work starts". Approved and In production jobs with a quote but no deposit get an amber "Waiting for deposit" badge on the board (rule in `lib/jobs/deposit-status.ts`). Once paid, the recorded amount stays as it was even if the quote changes.
- 2026-12-10: Deposits (research gap G6, approved by Claude while Eden was away): Settings has "Deposit before work starts (%)" (0 = no deposit). Jobs record when a deposit was paid and how much; only owner/office can change that (database rule). The deposit is worked out from the quote total incl. tax, rounded to the cent; quotes themselves are unchanged. Migration `20261215000000_deposits.sql` needs `npm run db:push`.
- 2026-12-10: Quote totals (incl. tax, at today's buy prices) show on the job page header and on jobs board cards, for owner/office only. "(not all priced)" means something on the quote isn't from the product list. If prices can't be loaded the total is left off rather than shown wrong.
- 2026-12-10: "Download quote PDF" on the job page makes an A4 quote for the customer in the browser: shop logo, customer, job, each sign (size, qty, material), subtotal, tax and total. It doesn't show cost, markup or a price per sign (materials are counted across all signs together, so there isn't a fair per-sign price yet).
- 2026-12-10: "Start from the proof" fills an empty quote with one line per sign from the approved proof (or the latest). Face/backing material becomes the line's material, lettering becomes vinyl m² (face area × qty × coverage %), labour starts at 0. Frames and extra materials are listed so staff can add them as lines.
- 2026-12-10: Quote prices: materials are counted like "Work out materials" (whole sheets, roll metres or whole rolls, lengths, waste % per type) across all lines together, at today's saved buy prices. Vinyl m² on a line is priced from a vinyl roll picked on that line and counted like cut lettering. Lines with no product from the list aren't priced and the quote says so. "Use today's rates" copies the current Settings rates onto a quote. Migration `20261214000000_quote_vinyl_product.sql` needs `npm run db:push`.
- 2026-12-10: Quote lines are added, edited and removed in a new Quote section on the job page (owner/office only). The first line makes the job's quote and copies in the shop's labour rate, markup and tax rate. Prices and totals come next (task 5b).
- 2026-12-09: One quote per job (`quotes` + `quote_lines`, migration `20261213000000_quotes.sql`, needs `npm run db:push`). The quote keeps its own copy of the labour rate, markup and tax rate, so changing Settings later doesn't change old quotes. Only owner/office can see quotes (prices); designers and installers can't. Deleting a job deletes its quote.
- 2026-12-09: Shops have a labour rate per hour (ex tax, cents) and a markup % on materials, set in Settings. Both start at 0 until the owner fills them in. Migration `20261212000000_quote_pricing.sql` needs `npm run db:push`.
- 2026-12-09: Quotes: every step rounds to the nearest cent and the total is the exact sum. Markup % goes on materials only (the labour rate already includes margin). Tax is added once on the subtotal. Maths in `lib/calc/quote.ts`.
- 2026-12-09: Supplier finder uses free OpenStreetMap (Nominatim for the postcode, Overpass for businesses) instead of Google Places: Google needed a billing account with a prepayment, which Eden didn't want. Google Maps is offered as a link only.
- 2026-12-09: Material waste is a % per material type (shop owner sets it in Settings), not per product. Rolled products priced per roll need a roll length.
- 2026-12-09: Working materials out again only replaces lines not yet on an order; ordered lines stay as they were.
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
