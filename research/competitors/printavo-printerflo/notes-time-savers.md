# Printavo / PrinterFlo / Cyrious Control: small daily time-savers

Public pages only. Capterra, G2 and Printavo's help centre returned 403 to the fetcher, so some detail comes via search summaries. Many items below are NOT confirmed (marked). Cyrious has almost no public documentation (on-premise or remote-desktop style; deployment details conflict across sources).

## Quote follow-up, expiry, status, win-rate
- Printavo sends a customer an approval link for a quote or proof, then nudges the approver automatically if nothing comes back after a set time. Lives in Automations (native). Delay options unconfirmed. [source](https://www.printavo.com/blog/feature-time-based-automations)
- Printavo also has payment-request reminders that repeat until paid, and status-change emails/texts to the customer. [source](https://www.printavo.com/blog/print-order-automation-software/)
- Automation count is plan-limited: 5 Lite, 15 Standard, 30 Premium. [source](https://www.printavo.com/blog/print-order-automation-software/)
- Printavo per-customer reminders are a Premium-only feature (unconfirmed detail). [source](https://printavo.com/blog/more-features-customer-reminders-accounts-receivable)
- Quote expiry: no public mention found for any of the three. (unconfirmed absent)
- Printavo notifies the shop when a customer declines a quote or art approval. [source](https://www.printavo.com/blog/messages-and-approvals-improvements/)
- Win-rate / sent-viewed-won-lost tracking: nothing public found. Printavo reporting is invoice-focused. [source](https://www.printavo.com/features)
- Printavo quote is the same record as the order: quote, approved, then it becomes the invoice (no separate work-order step). [source](https://www.printavo.com/features)

## Margin per quote line, low-margin warning
- PrinterFlo shows cost, profit and margin % on each quote line as you build it; materials and logged labour are deducted. [source](https://printerflo.com)
- No low-margin warning mentioned by anyone. (unconfirmed)
- Cyrious shows estimated profit before the proposal goes out, with scrap/extra costs included in the estimate. [source](https://slashdot.org/software/p/Cyrious/)
- Printavo: per-job margin not described on public pages. [source](https://printavo.com/features)

## Duplicate, templates, PO numbers
- Printavo: More Actions > Duplicate Invoice copies a quote or invoice; marketed as one-click reorder. Whether PO number carries over is not stated. [source](https://printavo.com/?p=1961)
- Quote templates/presets: Printavo has templated customer messages per status (shortcodes); no quote template page found. [source](https://printavo.com/?p=1538)
- PrinterFlo: options-based pricing (size, options, quantity breaks) acts as the preset. [source](https://printerflo.com)
- Cyrious: consistent quotes whoever writes them, via pricing models (reviewer says some need coding to customise). [source](https://slashdot.org/software/p/Cyrious/)
- PO numbers: Printavo has a PO # field on invoices, usable in message shortcodes and order exports, exposed in its API. Print placement unconfirmed. [source](https://www.printavo.com/blog/order-export-fields/)

## Due dates, overdue, tags, calendar
- Printavo: a shared schedule shows due dates and shop capacity. A Calendar help article exists; in it orders can be dragged to a new due date and filtered by tag (via search summary; page was 403). [source](https://support.printavo.com/hc/en-us/articles/46723933241755-Calendar)
- Printavo tags: open an invoice, "+ Tags", type with a leading #; filter the calendar by tag. [source](https://www.printavo.com/blog/status-guide/) (tag detail via search summary, unconfirmed)
- Printavo statuses can have colour and group; staff filter by status for working lists. [source](https://www.printavo.com/blog/status-guide/)
- PrinterFlo: drag-and-drop board by custom stage, with artwork thumbnails and due-date flags. [source](https://printerflo.com)
- Cyrious: dashboards of job status and deadlines; says it helps set realistic due dates from the parts list and inventory. [source](https://slashdot.org/software/p/Cyrious/)

## Notes, photos, work orders, packing slips
- PrinterFlo: installers add on-site notes and photos from their phones; notes included in data export. [source](https://printerflo.com)
- Printavo: tasks assigned per order, with preset tasks via workflow automation. @mentions: not found. [source](https://printavo.com/features)
- Printavo gives each invoice a separate work-order view and packing-slip view (API returns both URLs). Old blog says a packing slip is a work order minus production notes, attachments and terms. [source](https://www.printavo.com/docs/api/v2/mutation/quotecreate/) (unconfirmed current)
- Cyrious: estimate converts to work order then invoice without retyping. [source](https://slashdot.org/software/p/Cyrious/)
- Installer job sheets, install scheduling: none of the three describe anything sign-specific publicly. Printavo is garment/screen-print oriented.

## Customer complaints
- Printavo, quote path too short: "goes from quote > invoice" (no work order step). [source](https://www.g2.com/products/printavo/reviews)
- Printavo: wants order "bookings" over a time frame; reporting is invoices only. [source](https://www.g2.com/products/printavo/reviews)
- Printavo: can't override approval button text for bilingual use. [source](https://www.capterra.com/p/154421/Printavo/reviews/)
- Printavo Lite: 2 users max, limited permissions. [source](https://softwareconnect.com/reviews/printavo/)
- Cyrious: data entry "too time consuming". [source](https://slashdot.org/software/p/Cyrious/)
- PrinterFlo: no reviews on Capterra/GetApp at all; Capterra lists CA$179 per user per month. [source](https://www.capterra.com/p/10050448/PrinterFlo/)

## Worth copying for a sign shop
- Auto-nudge on unanswered quotes (SignOff already reminds on proofs; extend the same idea to quotes after N days).
- Margin % and profit per quote line, with an amber flag under a shop-set minimum (nobody advertises the flag, so it's an opening).
- "Duplicate job" that copies customer, site, signs and materials but clears PO number and dates.
- Due-date flags (overdue = red) on board cards and a drag-to-reschedule calendar.
- Free-form tags on jobs, filterable on the board and calendar.
- Installer phone notes with photos on the job.
- Packing slip / delivery docket as a trimmed work order (no prices, no internal notes).
- Quote sent/viewed/won/lost tallies for a simple win rate (a gap in all three, per public pages).
