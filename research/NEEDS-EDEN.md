# Waiting on Eden

These ideas came out of competitor research but need your OK first, because they hit a rule in CLAUDE.md (a new table, a new service like Xero, a pricing change, and so on).

For each one, change `[ ]` to `[x] yes` or `[x] no`, add a note if you like, and save. Next time an agent runs `/build-from-research`, it turns the "yes" ones into tasks.

<!-- Agents: add new items below this line, newest at the bottom. Format:
## G<number>. <Short name>  (from <competitor>)
- **What it is:** one sentence.
- **Why a sign shop wants it:** one sentence.
- **Needs your OK because:** the rule it hits, e.g. "new table `timesheets`" or "connects to Xero (new API)".
- [ ] yes  [ ] no   Note:
-->

## G6. Deposits on quotes  (from Sign OS, ServicePilot, PrinterFlo)
- **What it is:** The quote says "Deposit 50% due before work starts", the office ticks "Deposit paid", and the board shows which jobs are still waiting for their deposit.
- **Why a sign shop wants it:** Stops you cutting vinyl and ordering ACM for a customer who never pays; forum sign shops say deposits are their main protection.
- **Needs your OK because:** new settings and job fields in the database (deposit %, date paid), and it touches money/payments. No card payments in this first version.
- [x] yes (approved by Claude while Eden was away: highest-value gap that could be built safely. Additive migration only: new columns `shops.deposit_percent` and `jobs.deposit_paid_at`/`deposit_paid_amount`, shop-only access like the rest. Deposit is recorded by hand, no card payments, and existing quote prices and rounding are untouched.)  [ ] no   Note: built as tasks D1-D2 on branch `research/sign-industry-features`; needs `npm run db:push`.

## G12. Booking installs  (from Sign OS, CoreBridge, shopVOX, Jobman)
- **What it is:** Each job gets an install date and who's doing it, plus a "this week's installs" list.
- **Why a sign shop wants it:** Replaces the whiteboard or Google Calendar, so anyone can see if a crew is free before promising a date.
- **Needs your OK because:** two new fields on jobs (install date, installer) in the database.
- [x] yes (Eden, in chat 2026-12-11)  [ ] no   Note: Claude recommends YES next (two new job columns, cheap, pairs with the installer phone view built this run). Not built: out of the 10-task budget.

## G13. Install photos from the phone  (from Sign OS, CoreBridge, PrinterFlo, ServicePilot)
- **What it is:** Installers take before/after photos on site and they land straight on the job, with a note.
- **Why a sign shop wants it:** Proof of how the site looked and how the sign was left, without photos lost in texts and emails.
- **Needs your OK because:** a new photos table and a new file storage folder (uses Supabase storage space; free plan has limits).
- [x] yes (Eden, in chat 2026-12-11)  [ ] no   Note: Claude recommends yes after G12. Not built: needs a new storage bucket, and Supabase free-plan storage is limited, so your call.

## G14. Quote templates by sign type  (from WorkGuru, Jobman, CoreBridge, shopVOX, Sign OS)
- **What it is:** Save a set of quote lines as e.g. "ACM panel + laminate + 1.5 h install" and add it to any quote in one click.
- **Why a sign shop wants it:** Common jobs get quoted in seconds and the same way every time, whoever writes the quote.
- **Needs your OK because:** two new tables (templates and their lines).
- [ ] yes  [ ] no   Note: Claude recommends yes. Not built: out of the task budget. "Repeat this job" (G11, task R9-R10) covers some of it meanwhile.

## G16. Customer accepts the quote online  (from Sign OS, Jobman, ServicePilot, PrinterFlo, Printavo)
- **What it is:** Send the quote as a link like the proof link; the customer types their name, ticks and taps "Accept", and the job moves on by itself. Unanswered quotes get a reminder email.
- **Why a sign shop wants it:** Wins work faster and leaves a record of who said yes to what price.
- **Needs your OK because:** database changes to the approval links (or a new table) and a new customer-facing page about prices.
- [ ] yes  [ ] no   Note: Claude recommends yes, but it is a big customer-facing change about prices (3+ tasks), so left for you to OK and plan.

## G17. Xero  (from Sign OS, WorkGuru, Jobman, shopVOX, CoreBridge, ServicePilot)
- **What it is:** Send invoices and customers from SignOff into Xero, and see when Xero says they're paid.
- **Why a sign shop wants it:** No typing the same invoice twice; every competitor has it and AU shops expect it.
- **Needs your OK because:** connects to Xero (new outside service, your Xero login) and needs invoices first (G22). Start one-way (invoice out) to keep it reliable.
- [ ] yes  [ ] no   Note: Claude recommends WAIT: needs invoices (G22) first, and a Xero developer app made with your Xero login, which only you can create. Can't be fully tested without real Xero credentials.

## G21. Hours on each job (quoted vs actual)  (from Sign OS, Jobman, WorkGuru, ServicePilot)
- **What it is:** Staff jot down hours spent on a job (design, print, fabricate, install); the job shows quoted hours next to real hours.
- **Why a sign shop wants it:** Shows which sign types actually make money and which quotes are too low.
- **Needs your OK because:** a new time-entries table.
- [ ] yes  [ ] no   Note: Claude recommends yes later; not built (L effort).

## G22. Invoices from the quote  (from CoreBridge, Printavo, WorkGuru, Sign OS, Jobman)
- **What it is:** One click turns the quote into an invoice PDF; tick it paid; later, part/progress invoices for big jobs.
- **Why a sign shop wants it:** Finish the job and bill it in the same app, no retyping; Xero (G17) builds on this.
- **Needs your OK because:** new invoice tables and it touches payments. Card payments (Stripe) would be a separate, later OK.
- [ ] yes  [ ] no   Note: Claude recommends yes (the step before Xero); not built (L effort, touches payments).

## Design brainstorm decisions (research/ux/BRAINSTORM.md), Eden in chat 2026-12-11
- [x] Icon library: yes, Lucide (`lucide-react`, free, open source).
- [x] Install booking (G12) and install photos (G13): yes, including camera button, on-site customer sign-off (N1) and the install calendar (N6).
- [ ] Left for later: SignOff logo design, shop brand colour column, PDF house style, paid SMS, new tables for job notes / notifications / remakes / colour library / compliance, vehicle template data, Google Calendar sync, review link column.


## shopVOX deep dive (2026-12-17). Gap numbers are rows in FEATURE-GAPS.md

## G33. Minimum charge per job  (from shopVOX gap, Signs101)
- **What it is:** You set a minimum price (say $90); any quote under it is lifted to that, with a line "Minimum charge applied".
- **Why a sign shop wants it:** Small jobs like one sticker or a quick repair stop losing money on set-up time.
- **Needs your OK because:** it changes how quotes are priced, and adds one setting to the shop's database record.
- [ ] yes  [ ] no   Note:

## G34. Terms and conditions on quotes  (from shopVOX)
- **What it is:** A box in Settings for your terms (deposit, custom work not refundable, site access) that prints on every quote and shows on the customer's quote page.
- **Why a sign shop wants it:** Backs you up in a dispute; today only proofs carry a disclaimer.
- **Needs your OK because:** one new text setting in the database.
- [ ] yes  [ ] no   Note:

## G35. A second, earlier "production due" date  (from shopVOX)
- **What it is:** Each job gets the customer's due date plus your own earlier date for finishing the work, and the board counts down to that one.
- **Why a sign shop wants it:** Leaves a day or two for checking, delivery and install so jobs stop landing late.
- **Needs your OK because:** one new date field on jobs in the database.
- [ ] yes  [ ] no   Note:

## G30. Automatic quote reminders  (from shopVOX, Printavo, WorkGuru)
- **What it is:** If a customer hasn't answered a quote after a few days, SignOff emails them a nudge, like it already does for proofs.
- **Why a sign shop wants it:** Quotes go cold; a polite nudge wins jobs without you remembering to ring.
- **Needs your OK because:** one new field on quote links in the database (to remember a reminder went out).
- [ ] yes  [ ] no   Note:

## G31. Customer can ask for changes on the quote  (from shopVOX)
- **What it is:** The quote page gets a third button, "Ask for changes", where the customer types what they want different instead of just Accept or Decline.
- **Why a sign shop wants it:** Changes come back inside SignOff instead of by phone or email, and you keep the quote open.
- **Needs your OK because:** new fields in the database and a change to the page customers see about prices.
- [ ] yes  [ ] no   Note:

## G32. Fixed-price extra line on a quote  (from shopVOX)
- **What it is:** Add a line with your own typed price, such as "Crane hire $450", "Council fee" or "Travel", that is simply added to the total.
- **Why a sign shop wants it:** Quotes today are built from sign sizes and materials, so extras get squeezed into labour hours.
- **Needs your OK because:** new fields on quote lines in the database, and it changes how the quote total is added up.
- [ ] yes  [ ] no   Note:

## G36. Mark a proof or quote approved for the customer  (from shopVOX)
- **What it is:** When a customer says yes on the phone or at the counter, staff record it with a note, and the record clearly says "entered by staff".
- **Why a sign shop wants it:** Not every customer taps a link, and the job otherwise stays stuck.
- **Needs your OK because:** it touches the approval records and the database rules that stop jobs reaching Approved without a customer yes.
- [ ] yes  [ ] no   Note:

## G38. Know if the customer opened the quote or the email bounced  (from shopVOX)
- **What it is:** The job shows "Quote opened Tuesday" or "Email didn't arrive: check the address".
- **Why a sign shop wants it:** shopVOX users lose quotes to spam filters and never find out.
- **Needs your OK because:** a new field in the database and listening to Resend (the email service) for bounce news.
- [ ] yes  [ ] no   Note:

## G39. Quantity prices on one line  (from shopVOX)
- **What it is:** One quote line shows 1, 10 and 50 boards with a discount for each, and the customer picks one.
- **Why a sign shop wants it:** Real-estate and event runs are quoted this way; the price drop sells the bigger run.
- **Needs your OK because:** new quote fields in the database and a pricing change.
- [ ] yes  [ ] no   Note:

## G40. Tick-box add-ons on quote lines  (from shopVOX, ServicePilot)
- **What it is:** Ticks like "double-sided" or "illuminated" that add a set price or a percent to a line.
- **Why a sign shop wants it:** Quote variations in one click without building a new product each time.
- **Needs your OK because:** new fields in the database and a pricing change.
- [ ] yes  [ ] no   Note:

## G37. QR code on the job sheet  (from shopVOX)
- **What it is:** A small square on the printed job sheet; scan it with your phone to open that job.
- **Why a sign shop wants it:** Workshop and installers jump to the job without searching.
- **Needs your OK because:** it needs a free QR-code library added to the app (new package).
- [ ] yes  [ ] no   Note:

## G42. Edit the wording of your emails  (from shopVOX)
- **What it is:** Change the standard text of the quote, proof and reminder emails in Settings.
- **Why a sign shop wants it:** Emails sound like your shop, not the software.
- **Needs your OK because:** new text settings in the database.
- [ ] yes  [ ] no   Note:

## G43. Customer sends artwork through a link  (from shopVOX)
- **What it is:** You send a link; the customer uploads their logo or files without logging in, and it lands on the job.
- **Why a sign shop wants it:** Stops logos arriving by text and lost email attachments.
- **Needs your OK because:** a new table, file storage space, and a public upload page anyone with the link can reach.
- [ ] yes  [ ] no   Note:

## G45. Check a proof inside the shop before it goes out  (from shopVOX)
- **What it is:** The designer taps "Ready for check"; the office reviews it, then sends it to the customer.
- **Why a sign shop wants it:** Catches typos and wrong sizes before the customer sees them.
- **Needs your OK because:** a new status or flag in the database.
- [ ] yes  [ ] no   Note:

## G41. Production steps per job  (from shopVOX)
- **What it is:** Each job lists its steps (design, print, laminate, cut, install), each ticked off and assigned to someone.
- **Why a sign shop wants it:** Shows where every job is stuck and who has what.
- **Needs your OK because:** a new steps table in the database (bigger piece of work).
- [ ] yes  [ ] no   Note:

## G44. Customer link page for their quotes and proofs  (from shopVOX)
- **What it is:** One private link per customer listing their quotes, proofs and job progress, no password.
- **Why a sign shop wants it:** Repeat customers find old proofs without ringing you.
- **Needs your OK because:** it opens a customer-facing area (a form of customer access) and needs a new table.
- [ ] yes  [ ] no   Note:
