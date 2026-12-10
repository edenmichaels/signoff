# Run log: Sign Industry Research, 2026-12-10

(Started as a ShopDog study; ShopDog could not be found publicly, so Eden renamed it Sign Industry Research. ShopDog search notes are in `competitors/_unfound-shopdog/`.)

Unattended run (Eden away). Orchestrator: Claude Code side session. Autonomy rules for this run: see PROGRESS.md Decisions (2026-12-10) and NEEDS-EDEN.md.

- Start: 2026-12-10 12:25 (AEST). Research budget: 120 min (until ~14:25). Then build up to 10 tasks on branch `research/sign-industry-features`.

## Waves
- Wave 1 started 12:26: 5 researchers (overview/pricing, quoting/proofs, jobs/scheduling, materials/accounting/Xero, reviews/complaints). Note: project agents not loaded in this session (started outside the repo), so general-purpose agents on Sonnet were told to follow `.claude/agents/competitor-researcher.md`.
- Baseline on agent-workflow-setup (12:27): npm test, typecheck, lint all pass.
- 12:27 Wave 1 jobs angle: BLOCKED, no public ShopDog source found (shopdog.com.au doesn't resolve; shopdog.com 402; shopdog.app redirects to shopdawg.app; no Xero App Store hit). Similar AU tools noted: Contract Controller, WorkGuru, Zigaflow, JobMan. File: notes-jobs.md.
- 12:27 Wave 1 results (overview, quoting, accounting, jobs): all four found NO public ShopDog product. shopdog.com.au doesn't resolve, shopdog.com 402, shopdog.io TLS error, shopdog.app redirects to shopdawg.app, no Xero App Store / Capterra / GetApp listing. Only "ShopDog" hits: shopdogapp.com (US Modbus controller monitor, wrong product) and shopdog.net.au (a franchise fitout supply business, not software). Orchestrator's own extended search confirmed. Reviews angle still running.
- Decision (Claude, Eden away): ShopDog is either private/new or misnamed. Per the run brief, spend the time on (a) the closest real AU shopfitter/joinery job tools with Xero (WorkGuru, ServicePilot, JobMan) as ShopDog stand-ins, and (b) sign-industry tools (shopVOX, Corebridge, plus AU/NZ sign software). Asked in NEEDS-EDEN.md for the exact ShopDog URL.
- Wave 2 started 12:28: 6 researchers: workguru, servicepilot+jobman, shopvox, corebridge, AU/NZ sign-shop software scan, sign-shop owner complaints.
- 12:28 Wave 1 reviews angle: no ShopDog reviews anywhere. Signs101 threads name SignTracker, shopVOX, PrinterFlo, Cyrious, Sign OS (AU/NZ). Sign-shop complaints: shopVOX tier price jumps, no built-in sign materials, poor export, double entry across Excel/Trello/Xero, no single view of jobs. File: shopdog/notes-reviews.md.
- Wave 1 verdict: nothing found about ShopDog itself. Moving on (no ShopDog-specific wave 2).
- 12:29 Wave 2 Corebridge: estimate-to-invoice in one click, online payments with auto reminders, QBO/Xero sync, estimated-vs-actual + margin dashboards, production board with photo/milestone checks, install calendar synced to Google/Outlook. Proofing designer-side only (SignOff's approval is stronger). Reviews thin (403s). File: corebridge/notes-signage.md.
- 12:29 Wave 2 shopVOX: pricing engine (basic / area formula / price grids with XLS import), material dropdowns + wastage calc on quote lines, starter products; Express US$109/mo, PRO $249/mo; install boards, POs, CRM PRO-only; Xero sync manual/weekly. Complaints: setup curve, weak scheduler, thin mobile app, slow price-list entry, price. File: shopvox/notes-signage.md.
- 12:30 Wave 2 Jobman/ServicePilot: Jobman (shopfitter ERP, $250-1,250/mo) has quote markup/margin summary, templates, POs from approved quotes, per-operation timesheets, quoted vs actual profit %, Xero invoices+contacts two-way. ServicePilot (generic trades, $39/mo): deposit on quote acceptance, customer portal, offline mobile app. Neither has proof/drawing approval. File: jobman-servicepilot/notes-workflow.md.
- 12:30 Wave 2 WorkGuru: quote templates (phases, products, labour), margin per phase, "accept and create project" in one click, Xero: contacts/invoices/credit notes/timesheets/POs/journals out, payments both ways, tax rates + tracking categories in. $350 AUD/mo flat + add-ons. Complaints: cost, add-on modules, laggy iOS app. File: workguru/notes-workflow.md.
- 12:30 Wave 2 pain points: installers can't easily see the proof on site from a phone; install photos arrive by email with messy naming; installs scheduled in Google/Outlook/whiteboard with no link to the job; post-approval colour disputes (SignOff's permanent approval record is a selling point); accounting sync/export lock-in; AU shop wants faster delivery dockets and customer PO numbers. File: signs101-complaints/notes-pain-points.md.
- 12:30 Wave 2 AU/NZ sign software: Sign OS (signos.com.au, AUD $89-349/mo) is the closest real competitor: two-way Xero/QBO sync, recipe quoting, deposit invoice that holds the job until paid, proofs block job release until approved, QR floor boards, installs on installer's phone, council permit tracking, quoted vs actual margin, supplier RFQs. Thin traction (7 paying shops). PrinterFlo: margin on every quote line, channel letter estimator. Fergus: real-time Xero. File: sign-os/notes-au-nz-sign-software.md.
- Wave 2 verdict: lots new. Wave 3 started 12:30: 3 researchers: Sign OS deep dive (help/docs), quote follow-up + margin + installer features in Printavo/PrinterFlo/Cyrious, last ShopDog retry with other spellings/app stores/ABN/LinkedIn.
- 12:31 Wave 3 ShopDog retry: still not identified. Only lead: SHOPDOG PTY LTD (ABN 30 159 853 433, active since 2012, QLD 4127, no trading names; unconfirmed it's the app). shopdawg.app = e-bike parts catalogue; no Xero App Store/App Store/Play hits. Appended to shopdog/notes-overview.md.
- 12:32 Wave 3 time-savers: PrinterFlo cost/profit/margin % per quote line, due-date flags, installer notes+photos from phone; Printavo approval + payment reminders, one-click duplicate/reorder, #tags, drag calendar, packing slip = work order minus internal notes; Cyrious estimated profit before sending, estimate->work order->invoice. No low-margin warning seen anywhere. File: printavo-printerflo/notes-time-savers.md.
- 12:33 Wave 3 Sign OS deep dive (public help centre ~260 pages): deposit hold setting + 'waiting for deposit' list with admin overrides + cash-sale skip; one 'To release' screen for proof/deposit/permit gates; approval answers Approve / Approve with changes / Reject; withdraw approval with reason; council permit record (14 fields, expiry reminder, hold production); installer portal shows assigned jobs, no prices, condition log with site-survey/completion photos offline; no installer/customer completion sign-off. File: sign-os/notes-deep-dive.md.
- Research stopped early at 12:33 (budget to 14:25): three waves done, ShopDog itself unfindable, enough detail on stand-ins to rank gaps. Remaining time better spent building.
- Gap analysis started 12:33.
- 12:37 Gap analysis done: 25 gaps (G1-G25) in FEATURE-GAPS.md, tasks R1-R17 in TASKS.md, NEEDS-EDEN items G0, G6, G12, G13, G14, G16, G17, G21, G22.

## Research summary
- Waves run: 3 (5 + 6 + 3 researchers), plus gap analysis. Research ended early (~12:40 of a 14:25 budget).
- ShopDog: not found publicly. Only lead SHOPDOG PTY LTD (ABN 30 159 853 433). Stand-ins used: Sign OS (closest AU sign competitor), shopVOX, CoreBridge, WorkGuru, Jobman, ServicePilot, Printavo, PrinterFlo, Signs101 complaints.
- Top 10 gaps by value: G6 deposits (5), G16 online quote acceptance (5), G17 Xero (5), G7 approval record PDF (4), G8 needs-chasing list (4), G9 job sheet PDF (4), G10 installer phone view (4), G11 repeat a job (4), G12 install booking (4), G13 install photos (4).
- Still unknown: anything about ShopDog itself; real review text on Capterra/G2 (403 to robots).

## Build
- Decisions (Claude, Eden away): self-approved G6 deposits (additive migration). Build list, 10 tasks: D1-D2 (G6), R1-R2 (G7), R5-R6 (G9), R7-R8 (G10), R3-R4 (G8). Not self-approved: G12/G13/G14/G16/G21/G22 (budget or size), G17 Xero (needs Eden's Xero account + invoices first).
- Branch research/sign-industry-features cut from agent-workflow-setup at 454f176.
- 12:40 D1 built and committed (593a1a4): Add deposit % setting and deposit fields on jobs
- 12:43 D2 built, tested, reviewed: Show deposit due on jobs, mark it paid, and flag jobs waiting for a deposit
- 12:47 R1 built, tested, reviewed (1 fix round: long words overflowed the page): approval record PDF maker
- 12:47 R2 built, tested, reviewed: Add Download approval record button to the job page
- 12:51 R5 built, tested, reviewed: job sheet PDF maker (no prices)
- 12:51 R6 built, tested, reviewed: Add Print job sheet button to the job page for every role
- 12:53 R7 built, tested, reviewed: installer phone list on /jobs
- 12:53 R8 built, tested, reviewed: Add an installer panel to the job page: approved proof, directions, call, job sheet
- 12:56 R3 built, tested, reviewed: needs-chasing helper
- 12:56 R4 built, tested, reviewed: Show a Needs chasing panel above the jobs board for owner and office
- 12:56 Build finished: 10 of 10 tasks (D1, D2, R1-R8). One reviewer fix round (R1: long words overflowed the page). Nothing stuck. Gap statuses updated (G6-G10 built).
- Final checks: see commit "Finish ShopDog research run".
- Not built, still open as tasks: R9-R17 (repeat job, due flags, quote margin check, delivery docket, starter material list, CSV exports, materials quoted vs ordered). Waiting on Eden: G0 (which app is ShopDog), G12, G13, G14, G16, G17, G21, G22.
  npm test: 44 files, 250 tests passed; npm run typecheck: clean; npm run lint: clean. Not tested in a browser; database tests (tests/db) not run locally.
