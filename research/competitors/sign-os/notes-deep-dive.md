# Sign OS deep dive, click by click (2026-12-10)

Source: public help centre at signos.com.au/help (262-URL sitemap, no login needed) plus /features. Vendor docs, so they describe intended behaviour; not tested. Labels in "quotes" are the button/field names on their pages. Doesn't repeat notes-au-nz-sign-software.md or profile.md.

## 1. Quote acceptance (customer side)
- Customer opens a no-login link: sees quote number, project, shop name, the quote PDF, a name field and an "I approve this quote" tick. "Approve quote" stays greyed until both are done. Opening the link alone accepts nothing. [help](https://www.signos.com.au/help/quoting/customer-quote-approval)
- Asks pickup or delivery (+ address) only if the quote doesn't already say; approval waits for the answer. [help](https://www.signos.com.au/help/quoting/customer-quote-approval)
- Optional field "Your order number (if you have one)" fills the job's Customer PO, so the deposit invoice shows it. Staff can also edit Customer PO under Job details > Edit. [help](https://www.signos.com.au/help/quoting/customer-quote-approval), [job-commercial](https://www.signos.com.au/help/jobs/job-commercial)
- Decline: "Not going ahead" / "Decline quote" (only if the shop enables it), optional reason, note, name. Quote becomes declined. [help](https://www.signos.com.au/help/quoting/customer-quote-approval)
- Link lasts 30 days from sending; a newer revision closes the old link. Customer sees "Link expired", "There's a newer version" or "Quote closed". No separate quote-expiry setting documented. [help](https://www.signos.com.au/help/quoting/customer-quote-approval)
- Complete quote becomes a job straight away; if details are missing it goes back to staff to finish (still shows SENT). Approval itself takes no payment. [help](https://www.signos.com.au/help/quoting/customer-quote-approval)

## 2. Deposit invoice gate
- Settings > Quotes & invoices: "Default deposit" (blank = 50%) and a switch for automatic deposit invoices on acceptance, off by default, applied only to customers whose credit term requires a deposit. [help](https://www.signos.com.au/help/invoicing/deposit-part-payment)
- "Cash sale" tick on acceptance skips the deposit invoice. [help](https://www.signos.com.au/help/production/release-wait-for-deposit)
- Manual: Invoicing > job > "Deposit / part payment" > "Amount to bill" (dollars, not %) > "Create invoice". "This invoice" shows each line's share (e.g. "50% of this item"). Multiple part payments allowed; "Left to bill" shows balance; final invoice is "Everything remaining". Deposit does not close the job. [help](https://www.signos.com.au/help/invoicing/deposit-part-payment)
- The hold: Settings > Job sheets > Deposits > switch "Wait for the deposit before release" (owner/admin; needs admin login). Production > To release shows "Ready to release" with "Waiting for deposit" folded below. Paid (in Xero/accounting or by card through Sign OS) auto-moves it up. [help](https://www.signos.com.au/help/production/release-wait-for-deposit)
- Switch off: jobs still release, with a "Waiting for deposit" tag. [help](https://www.signos.com.au/help/production/release-wait-for-deposit)
- Admin override on the held job's release page: "Move up without the deposit" (to Ready, design can start; still needs proof) and "Release without the deposit" (straight to floor). Non-admins see why it's held, told to ask an admin. [help](https://www.signos.com.au/help/production/release-wait-for-deposit)
- Not documented: whether part payment counts as paid; what happens if the deposit invoice is voided. [help](https://www.signos.com.au/help/production/release-wait-for-deposit)
- Credit control per customer can warn about or stop new quotes/releases for accounts on hold. [Xero page](https://www.signos.com.au/features/sign-shop-invoicing-xero-quickbooks)

## 3. Release to production (all gates in one place)
- Production > To release. Per job: "Release" > Step 1 dates ("Due date" = workshop finish, plan works back from it; "Customer's date") > "Review production steps" (every step with department and duration) > "Continue to confirm" > "Release to production". Job becomes "In progress" and lands on Schedule and department floor boards. Alternates: drag from the "Waiting for release" tray onto a day, or button on the job. [help](https://www.signos.com.au/help/production/release-to-production)
- Statuses: Queued, In progress, Late, Waiting for deposit, Waiting for release, On hold. Gates: proof pending, on hold, deposit (setting). The list says which gate applies. [help](https://www.signos.com.au/help/production/release-to-production)
- On release, stock on hand is reserved; shortfalls show on the job's Purchasing tab. [help](https://www.signos.com.au/help/production/release-to-production)
- Permit gate: per-permit tick "Hold production until this permit is approved". [permits](https://www.signos.com.au/help/jobs/permits)

## 4. Proof gate
- Job > Files: upload file, tag "Proof", optional tick "Require approval before production uses this file". Job > Approvals: pick file, name the approval, choose staff to notify ("Notify on activity": opens, comments, decisions), "Send for customer approval" + customer email. [help](https://www.signos.com.au/help/jobs/artwork-approvals)
- Customer page (no login): per-page tick box and comment box; choose Approve, Approve with changes, or Reject; sign with finger/mouse; "Download your proof". [help](https://www.signos.com.au/help/jobs/artwork-approvals)
- Versions v1, v2... approval applies only to that version; new upload replaces the old link. Shows open count and signature with date/time. Internal note visible to shop only. [help](https://www.signos.com.au/help/jobs/artwork-approvals)
- "Approve with changes" does NOT release; staff read notes, do them, log what was done, press "Changes actioned" to release. [fix page](https://www.signos.com.au/help/exceptions/proof-gone-wrong)
- Undo: "Withdraw approval" (reason required; back to pending, production blocked, signature stays on record); "Revoke" a sent unanswered link; "Archive" removes a replaced approval so it stops blocking; "Customer approved by email" records an email approval manually. [fix page](https://www.signos.com.au/help/exceptions/proof-gone-wrong), [help](https://www.signos.com.au/help/jobs/artwork-approvals)
- Settings: "Start production when the customer approves the proof" auto-releases a queued job once all proofs approved (unless another gate holds it). "Proof alerts" recipients under Quotes & invoices. Jobs list has a "Proof" column. [help](https://www.signos.com.au/help/jobs/artwork-approvals)

## 5. Installs and installer phone view
- Office side: Production > Installs. Counts (to book, booked this week, bookings where production won't be ready); "To book" list shows "Ready in time" and "Production expected finished" forecast. "Book..." form: date, start time, hours, who (own person, contractor, or "Not decided"), status Tentative/Confirmed, reason box required if after customer's date. "Book it", "Save booking", "Take the booking off". Booking doesn't notify the customer. [help](https://www.signos.com.au/help/production/book-installs)
- Install card on floor boards waits for ALL the job's workshop work. [floor-boards](https://www.signos.com.au/help/production/floor-boards)
- Installer portal ("Your jobs"): only jobs assigned to them; job number, progress, shop name, due date, site address with map link. No staff app, no pricing, no unassigned jobs. [help](https://www.signos.com.au/help/purchasing/installer-portal)
- "Condition log" for existing damage; "Add condition note / photo": choose photo stage (site survey or completion), "Take or choose a photo", write note, "Save evidence". JPEG/PNG/WebP/HEIC under 15 MB. Works offline and syncs later. [help](https://www.signos.com.au/help/purchasing/installer-portal)
- Installer profile: business details, "Rates" (choose whether shown in shared directory), contacts, insurance/licence documents uploaded on renewal, preferred shops. One dashboard across several shops. [help](https://www.signos.com.au/help/purchasing/installer-portal)
- No installer signature or customer sign-off step documented. The signed docket is a driver delivery docket. Contractor's compliance docs are the shop's job to check. [help](https://www.signos.com.au/help/purchasing/installer-portal), [features](https://www.signos.com.au/features)
- Staff "My work": day-by-day steps with "Done" button and a few-second "Undo"; private calendar link (8 weeks, no prices) for phone calendars. No photos or sign-off there. [help](https://www.signos.com.au/help/production/my-work)

## 6. QR floor boards
- Each production step has its own QR printed on the job sheet and shown on the job's Production tab ("Scan to start or finish"). Phone camera works but you must be signed in. Scan: not started starts; paused resumes; running finishes (or asks "Finished, or just pausing?" if pausing is enabled); held job can't start a step but a running one can finish; blocked if waiting on another step, with the reason shown. Lands on the department board. [scan](https://www.signos.com.au/help/production/floor-scan)
- Board: department tiles (ready / in progress / done today), "Everyone"/"Mine" toggle, views Computer/Tablet/Phone/Pictures. Columns "In progress" and "Ready to start" (Schedule order, urgent first). Buttons Start, Finish, Undo, Pause/Resume. Badges Urgent, Late, Assigned, Est., "Waiting on another step", "Still drying until...", On hold with reason. Cards can't be dragged; re-plan on the Schedule. Prices never shown; floor-only logins see just boards and My work. [boards](https://www.signos.com.au/help/production/floor-boards)
- Tracker (staff): counts In production / Late or won't make it / Behind or at risk / On hold or waiting / Outsourced / Installs to book / Finished in last 7 days; job rows show steps, "here now" with time sitting, work left (hours), step due, "Done by" forecast (not a promise). Non-admins see only jobs they own. [tracker](https://www.signos.com.au/help/production/job-tracker)

## 7. Council permits
- Job > Details > Council permits. Fields: Council (only required one), Reference, Status (Preparing, Submitted, Approved, Rejected), Permit owner, Authority contact, Fee, Applied, Decision, Expiry, "Remind me before expiry" (days), Document link (so installer has it on site), "Hold production until this permit is approved", Conditions, Notes. Several permits per job. Reminder lands in the owner's notifications; who else is told isn't stated. Advice: record when you apply, re-check if install runs past expiry. [help](https://www.signos.com.au/help/jobs/permits)

## 8. Quoted vs actual margin
- Job Accounts tab: Quoted (labour with hours, materials, other, GST underneath; reads "Estimated" with no quote), Actual (recorded time at department charge-out rate + items + materials + purchase orders), Difference, amount line, "Bill". Options: "Bill the quoted amount", "Bill the actual", "Bill my own amount". Actual excludes delivery, fees, earlier changes; dept with no rate counts $0 and warns; can't bill below already invoiced (credit instead); default option is a shop setting. [help](https://www.signos.com.au/help/invoicing/bill-actual-work)
- Job-level terms: Quoted margin (sell minus cost incl. approved variations), Net margin (invoiced minus labour/materials/POs, meaningless before invoicing), Quoted baseline, Revised target (baseline + variations), Uninvoiced balance, Variance vs quote. Material actions Reserve / Picked / Used (don't double-count with Additional cost). Needs a login allowed to see job money. [help](https://www.signos.com.au/help/jobs/job-commercial)
- Settings > Pricing & margin: mode "Product margin (easy)" (one markup on cost) or "Separated markups" (materials, outsourced, labour, machine); rush charge %; hidden card-fee %; pricing groups (e.g. Trade -10%). Always markup on cost, with a markup-vs-margin explainer. [help](https://www.signos.com.au/help/your-shop/pricing-margin)

## 9. Recipe quoting
- Custom line: product name, quantity, width/length/height mm; recipe rows via "+ Material", "+ Machine time", "+ Labour", "+ Hardware item", "+ Fixed charge" then "Add to recipe". Each row shows cost, markup (editable per row) and price contribution. Buttons: Duplicate, "Breakdown" (where each dollar comes from), Remove, "Save custom product". Separate descriptions for quote and job bag. Waste/yield maths not on this page (see their blog). [help](https://www.signos.com.au/help/quoting/quote-custom-recipe)

## 10. Supplier RFQs
- Purchasing > Supplier RFQs > New RFQ: Title, Supplier, optional Job, Needed by, Message, "+ Add line" per material in plain words; "Create RFQ" saves, "Send to supplier" notifies the supplier's portal login (no email to suppliers without a login; shop types answers in). Each line returns unit price, lead time, availability; status "Awaiting". "Compare suppliers" lines up open priced requests side by side per line (needs 2+). "Convert to draft PO", "Mark closed", "Cancel RFQ". Accepted prices don't update catalogue cost. [help](https://www.signos.com.au/help/purchasing/supplier-rfqs)

## 11. Follow-ups and automations
- Settings > Follow-up automations. Triggers: quote or job sitting in a status N days; job in a workflow stage; proof sent/approved/changes requested; proof pending reply; invoice unpaid; job will finish after due or customer date. Fields: Name, When, For how many days, Wait (hours), Then, Cooldown (hours), Max sends, "Only act during your shop hours" (default Mon-Fri 8-6). Actions: notify staff (admins/roles/department), draft email for staff review, auto-send email from template (quote follow-up attaches the quote PDF), send proof again. Rules save OFF; Activity tab logs firings; no customer emails while a job is on hold. Watchdog rules (low margin, stalled job) are separate. [help](https://www.signos.com.au/help/your-shop/follow-up-automations)

## 12. Reports
- Starter: Work won by month, Who owes you money, Bad debts written off, Hours by department; ready-made Invoice aging and Profit analytics. Custom builder: data source, list or totals (total/avg/lowest/highest), group by day/week/month/quarter/year, split, top N, filters, display as table/bars/line/donut/big number. Private or shared. Scale plan and up. Export: 500 rows on screen, 100,000 CSV/Excel, 2,000 PDF. Quotes with no answer 30 days after sending count as lost in win rate. Cost/margin fields hidden without permission. [help](https://www.signos.com.au/help/reports/reports)

## Customer complaints
- None found for these workflows; help pages are vendor-only. Gaps in their own docs: no installer sign-off, no quote expiry setting, no clear rule for part-paid deposits.

## Worth copying for a sign shop
- Deposit gate with two admin-only override buttons ("Move up" for design, "Release" to floor) and a "Cash sale" bypass; a held-but-visible "Waiting for deposit" list rather than hiding jobs.
- One release screen showing which gate blocks each job (proof, hold, deposit, permit), then dates > steps > confirm.
- "Approve with changes" as a third customer answer that does NOT release the job until staff tick "Changes actioned" with a note; "Withdraw approval" with reason, keeping the signature.
- Optional "Your order number" box on the customer approval page that flows to the job and deposit invoice.
- Permit record with status, expiry, reminder days, document link for the installer, and a "hold production until approved" tick.
- Installer view limited to assigned jobs, no prices, condition log photos (site survey vs completion), offline save. Add the customer sign-off they lack.
- Per-step QR on the job sheet with scan results explained when blocked ("waiting on", "on hold").
- Bill-this-job screen: quoted vs actual side by side, three bill options, warning when a department has no rate.
- Simple automation form: trigger + days + cooldown + max sends + shop hours, saved OFF; supplier RFQ compare-by-line.

## Not found
- Customer-facing public tracker; exact quote-expiry setting; installer sign-off; part-payment-counts-as-deposit rule; yield/waste formulas on help pages (blog posts /blog/signage-material-yield-and-waste-math not read); pricing/changelog sub-pages not read; YouTube not searched.
