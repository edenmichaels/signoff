# SignOff design and product brainstorm (2026-12-11)

A 30-minute brainstorm: how SignOff could look and feel better, work better on a phone in the
workshop or on site, and which new features would help a small Australian sign shop most.
Ideas only. Nothing here is built or approved.

**How to read this**
- **Size:** S = under an hour or two, M = half a day to two days, L = several days or more.
- **💲 / 🗝 EDEN** = Eden has to decide something or pay for something (a new service, an account,
  SMS costs, a database change). Everything without that mark can be built with what SignOff already has.
- "Already in G13" etc. means the idea is already listed in `research/FEATURE-GAPS.md`. Those
  are only mentioned here when there is a new angle on them.

**Sources:** the app code (`app/globals.css`, layout, jobs board, job page, customer approval page),
`research/ux/UX-AUDIT.md`, `research/FEATURE-GAPS.md`. Web pages read this session: Tradify's
features page (scheduling with Google Calendar sync, photos and notes on jobs, timesheets, Xero sync,
branded templates, job dashboards). Bottom-navigation guidance (3 to 5 tabs, phones only, top-level
pages only) is from Material Design and Apple's guidelines via a search summary. ServiceM8's features
page did not load, so anything said about ServiceM8, Jobber, Linear or Stripe below is from general
knowledge, not checked this session.

---

## 1. Look and feel

What SignOff has today: an off-white "paper" background, near-black "ink" text, one safety-orange
accent (#c2410c), Space Grotesk headings and Inter body text, white cards with a thin grey border,
44px-tall buttons, colour-coded status pills. That is a good, calm base. There are no icons at all, no
dark mode, and the "SignOff" wordmark is just text. The ideas below build on that base. They don't replace it.

### 1.1 A "job stepper" at the top of every job (M)
- **What:** a row of 7 steps across the top of the job page: Enquiry → Quoted → Proofing →
  Approved → In production → Installed → Invoiced. Done steps are filled in ink with a tick,
  the current step is orange, and later steps are outlined. On a phone it shrinks to "Step 4 of 7: Approved"
  with a thin progress bar.
- **Why:** you can see straight away where the job is up to and what's left. Right now the status is one
  small pill next to the title.
- **Where:** `app/(app)/jobs/[id]/page.tsx` header, using the existing status list and status colours.
  A cut-down version (no labels) could go on the customer approval page as well.

### 1.2 A summary strip on the job page (S–M)
- **What:** under the title, one line of 4 to 5 "fact tiles": Customer · Site · Due · Quote total ·
  Deposit. Each is big and easy to tap (tap the customer to call, tap the site for Maps).
- **Why:** today these facts are spread over the header, two cards and the quote section further down the page.
  Office staff on the phone with a customer need them all at once.
- **Where:** job page header. All the data is already loaded there.

### 1.3 A tidy type scale (S)
- **What:** settle on 5 sizes and use only those. Page title 30px Space Grotesk bold. Section 20px.
  Card title 17px. Body 16px Inter. Small 14px. Put the job number in Space Grotesk with
  `tabular-nums` (all digits the same width) so J-2026-0001 numbers line up in lists.
  Money also in tabular figures, right-aligned in tables.
- **Why:** the app already mixes `text-lg`, `text-xl` and `text-2xl` for the same kind of heading.
  Fewer sizes looks calmer and more professional, and it's what Linear and Stripe do well.
- **Where:** `globals.css` utilities (`.section-title`, `.card-title`, `.num`). Use them as pages are touched.

### 1.4 Use colour on purpose: orange is only for "do this" (S)
- **What:** a simple rule. Orange is only for the main action on the page and the "you are here" marker.
  Job numbers currently use orange text everywhere. Make them ink, so that orange always means "tap me next".
  Status gets its own colours (done, U13). Warnings are amber, errors red, success green.
- **Why:** when everything is orange, nothing stands out. A single strong accent works like a safety sign:
  it only means something if it's rare.
- **Where:** board cards, job header, approval page.

### 1.5 Cards with a coloured status edge (S)
- **What:** each board card gets a 4px left border in its status colour, and the column header
  gets the same colour as a thin top bar. Overdue cards get a red left edge whatever their status.
- **Why:** you can read a board of 40 cards from across the workshop. The colour is a bonus and the word is still there.
- **Where:** `jobs-board.tsx` `JobCard`, using `JOB_STATUS_DOT` from `lib/jobs/status-style.ts`.

### 1.6 A denser, more useful board card (S–M)
- **What:** reorder each card as job number + due badge on the top line, title in bold, then customer.
  Bottom row: small icons for "has approved proof", "deposit paid", "materials ordered",
  plus the assignee's initials in a circle. Put "Move to…" behind a small "⋯" button on desktop
  (drag is the main way there) but keep it as a full-width button on phones.
- **Why:** a full "Move to…" dropdown on every card makes each card about 40% taller, so fewer jobs fit on screen.
- **Where:** `jobs-board.tsx`. The icon data needs a few more fields in the board query, but no database change.

### 1.7 A small icon set (M) 🗝 EDEN (new dependency)
- **What:** add one icon library (Lucide is the usual pick: free and open source, and only the icons used are included).
  About 20 icons: job, customer, site/pin, proof, tick, ruler, roll of vinyl, sheet, truck/install,
  camera, phone, map, PDF, clock, warning. Always shown next to a word, never on their own.
- **Why:** icons make menus, buttons and the stepper easier to scan, especially for people who
  don't read much on the shop floor.
- **Where:** nav, job page buttons, board card badges, installer panel.
- **Eden:** new library, so it needs your OK (CLAUDE.md rule). The alternative is ~20 hand-drawn inline SVGs (no library, more work).

### 1.8 Empty-state drawings in a sign-shop style (M)
- **What:** simple line drawings in ink with one orange detail, e.g. an empty A-frame sign
  (no jobs yet), a blank vinyl roll (no materials), a ladder against a wall (no installs this
  week), a clipboard (no customers). Saved as small SVG files and used with the existing
  "what to do next" text.
- **Why:** makes the app feel like it was made for sign shops, and makes empty screens friendlier for new users.
- **Where:** board empty state, materials, customers, orders, installer list.
- **Eden:** you could draw these yourself as an apprentice signwriter. That would make them truly the shop's own.

### 1.9 A sign-shop personality (S–M, pick and choose)
- Faint **cutting-mat grid** (10mm squares) behind the proof builder and the mock-up area.
- **Measurements look like a drawing**: sizes shown as "1200 × 600 mm" in tabular figures with a thin
  dimension line, the same as the proof PDF.
- A **hazard-stripe** (thin orange/black diagonal band) only on truly dangerous actions such as
  "Turn off customer link" or "Remove team member".
- **Wording from the trade**: "In the rack", "On the wall", "Weeded and taped" as optional production sub-steps.
- **Why:** this is what makes it feel like a sign-shop tool and not generic software. Keep it light.

### 1.10 Workshop dark mode (M)
- **What:** an ink-dark theme (#1c1917 background, paper-coloured text, the same orange). It follows the phone's
  setting by default, with an "Appearance: Light / Dark / Match my device" choice in Settings.
- **Why:** easier on the eyes at night or on early installs, and saves battery on phones.
  A tablet bolted to a dark workshop wall is less glaring.
- **Where:** `globals.css` already uses named colour tokens, which makes this much easier. Many
  components use `bg-white` and `bg-stone-100` directly, and those need switching to tokens first.
  **The customer approval page and all PDFs stay light.** (Proofs must show true colours on white.)

### 1.11 A proper SignOff logo and favicon (S) 🗝 EDEN (design choice)
- **What:** a simple mark, e.g. a tick inside a sign-panel outline, in orange, plus the wordmark.
  Replace the default Next.js favicon (`app/favicon.ico`) and the leftover Next/Vercel SVGs in `public/`.
- **Why:** the browser tab and phone home-screen icon are what staff see most often.
- **Eden:** your call what it looks like. You may want to design it yourself.

### 1.12 The shop's own branding on everything the customer sees (M)
- **What:** in Settings, add "Brand colour" (one colour picker, checked for readable contrast) next to the
  existing logo upload. The customer approval page, emails, quote PDF, proof PDF, job sheet and approval
  record then use the shop's logo and colour instead of SignOff orange. A small "Sent with SignOff"
  line goes in the footer only.
- **Why:** the customer is dealing with *the sign shop*, not with SignOff. Branded proofs look more
  professional and help win work. Tradify lists "branded templates with your colours" as a headline feature.
- **Where:** `app/a/[token]/approval-view.tsx` (it already shows the logo), `lib/*/…-pdf.ts`, email templates.
- **Eden:** 🗝 needs one new column (`shops.brand_color`), so it needs your OK.

### 1.13 A consistent PDF "family" (M)
- **What:** quote, proof, job sheet, delivery docket and approval record share one header (logo top-left,
  doc type + job number top-right in big type), one footer (shop ABN, phone, page x of y) and the
  same fonts.
- **Why:** they currently look like they came from different places. A matching set looks like a bigger, more organised shop.
- **Where:** a shared helper in `lib/` that each PDF maker calls.
- **Eden:** the proof sheet layout is waiting on your shop's own design (PROGRESS.md, Phase 2), so do both together.

### 1.14 Skeleton loading and quieter feedback (S)
- **What:** grey placeholder blocks while pages load (there are `loading.tsx` files already, so make them
  match the real layout), and small "Saved ✓" toasts in the corner instead of text appearing inside the page.
- **Why:** the app feels faster and calmer.

---

## 2. Phone and shop floor

Installers already get a simple job list and big buttons on the job page (R7, R8). These ideas go further.

### 2.1 Bottom navigation bar on phones (M)
- **What:** on screens under 768px wide, a fixed bar at the bottom with 4 tabs plus "More":
  **Jobs · Installs · Customers · Materials · More** (owner/office) or **My jobs · Today · Help**
  (installers). Each tab has an icon and a word. The top bar shrinks to the logo and shop name.
- **Why:** the current top menu wraps onto 2 to 3 lines on a phone and is out of reach of the thumb.
  Material Design and Apple's guidelines both suggest 3 to 5 top-level tabs at the bottom, on phones only.
- **Where:** `app/(app)/layout.tsx` + `main-nav-links.tsx`. Desktop keeps the top bar.

### 2.2 Make it installable on the home screen (S–M)
- **What:** a web app manifest and icons, so "Add to Home Screen" gives a SignOff icon that opens full-screen
  with no browser bar. Next.js supports `app/manifest.ts` with no new library.
- **Why:** it feels like a real app, staff find it in one tap, and it's the first step towards working offline.
- **Needs:** the logo/icon (1.11).

### 2.3 Offline: "read-only when there's no signal" (L)
- **What:** a service worker keeps a copy of the installer's jobs for today: address, job sheet, approved proof PDF
  and customer phone. With no signal they can still open everything. A grey bar says "Offline:
  showing what was saved at 7:42 am".
- **Why:** installs happen in basements, on rural sites and in shopping centre car parks. Not being able to open
  the proof on site is the exact complaint from Signs101 that R7/R8 tried to solve.
- **Risk:** offline *saving* (photos, sign-off) is much harder and should come later.
  Read-only first. No database change.

### 2.4 One-thumb layout for installers (S)
- **What:** on the installer job page, the 3 big buttons (Proof, Directions, Call) sit at the *bottom* of the
  screen in a sticky bar, each at least 56px tall, with the title and address at the top.
  No dropdowns. Everything is a single tap.
- **Why:** installers hold the phone in one hand and a drill or a panel in the other. Gloves need bigger targets than 44px.
- **Where:** `installer-panel.tsx`.

### 2.5 Camera straight from the job (M, needs G13) 🗝 EDEN
- **What:** a big "Take photo" button that opens the phone camera directly (`<input capture>`, no
  library). It shrinks big photos on the phone before upload, adds the date and time automatically, and lets you choose
  "Before / During / After / Problem".
- **Why:** the whole point of G13 (install photos) is that it must take 2 taps or nobody will use it.
- **Eden:** this is G13. It needs the photos table and storage bucket you haven't decided on yet.

### 2.6 "Measure up" mode for site surveys (M)
- **What:** a phone form for a site visit: a list of sign spots, each with width × height (big number pad),
  wall surface (brick, Colorbond, glass, render…), height off ground, access (ladder / scaffold / EWP)
  and a photo. Saved to the job's notes now (no database change), as proper fields later.
- **Why:** surveys are the start of most jobs and are usually written on scrap paper. Fields like "access" and
  "surface" feed straight into the quote (EWP hire, fixings).

### 2.7 Big-screen "workshop board" (S–M)
- **What:** `/jobs?tv=1` opens a view for a TV or a tablet on the wall: In production + due this week,
  big type, no buttons, refreshes every few minutes, dark mode.
- **Why:** replaces the whiteboard. Everyone in the workshop sees what's next without logging in on their own phone.
- **Risk:** needs a logged-in session on the TV. A "read-only display" login would be a later 🗝 EDEN decision.

---

## 3. New features

Only ideas *not* already covered by `FEATURE-GAPS.md` or `TASKS.md`, or a clearly new angle on one.

| # | Idea | Value to a small sign shop | Size | Dependencies / risks |
|---|---|---|---|---|
| N1 | **Customer signs off the install on site** (name + finger signature on the installer's phone, "Installed as per approved proof Rev B"), added to the approval record PDF | Closes the loop: proof approved → install accepted. Stops "that's not what we ordered" weeks later and gives a clean point to invoice. Builds on G13 | M | 🗝 EDEN: new table or columns for the sign-off. Signature drawing can use the existing Konva library |
| N2 | **Job timeline / activity feed** on the job page: one list of everything that happened (created, quoted, proof Rev A sent, viewed, changes asked for, approved, materials ordered, moved to production…) plus typed notes with your name and time | Answers "what's going on with this job?" in one place, and makes shift handovers easy. ServiceM8 and Jobber both have this (from memory) | M (read-only, from existing tables) / L (with notes) | Read-only version needs no DB change: approval_events, proofs, orders and jobs.updated_at already exist. Typed notes with author need a 🗝 new `job_notes` table |
| N3 | **Search everything (Ctrl+K / a search button)**: one box that finds jobs, customers, sites, products, suppliers and proof revisions as you type | Office staff jump straight to "Smith Plumbing ute" without clicking through menus. This is what makes Linear feel fast | M | No DB change for basic search. Large shops may later want a database search index |
| N4 | **Dashboard home page** for owners: work in progress ($ value per column), quotes waiting, proofs waiting, installs this week, overdue jobs, month's approved $ vs last month | The owner sees the business at a glance on Monday morning. Tradify headlines its job dashboards | M | No DB change for most tiles. Win rate is G24. Keep it to 6 tiles, no charts library at first |
| N5 | **SMS the approval link and reminders** | Many tradie customers never open email. A text gets read in minutes and approvals come faster | M | 💲🗝 EDEN: paid SMS service (e.g. Twilio or an AU provider like MessageMedia/ClickSend, roughly 5–10c per text, unverified), account, sender ID rules in Australia, opt-out handling. **Free option now:** a "Text it" button that opens the phone's own SMS app with the link typed in (`sms:` link, no cost), see Quick wins |
| N6 | **Install calendar view** (month/week grid, drag a job onto a day, colour by installer) | Builds on G12. Lets you see if Tuesday is already full before promising a date. Tradify syncs with Google Calendar | M (after G12) | Needs G12 columns first. Google/Outlook sync is a further 💲🗝 EDEN decision (Google API setup) |
| N7 | **Customer portal** ("your jobs with [shop]"): one long-lived link per customer listing all their jobs, proofs, approvals, quotes and invoices | Real estate agents, builders and franchise clients order often. They can find past proofs and approve new ones in one place | L | 🗝 EDEN: new customer-facing link type and security review (one link sees many jobs). Do after G16 (online quote accept) |
| N8 | **Vehicle wrap helper**: pick make/model/year (or enter panel sizes), get panel areas, then vinyl and laminate metres with bleed and waste, plus a printable panel template outline | Wraps are high-value, often-quoted jobs, and measuring them by hand is slow and error-prone | L | Vehicle template data is usually a paid subscription (e.g. Pro Vehicle Outlines), 💲🗝 EDEN. A free first step: "panels" quote lines (L × H per panel) that reuse the existing vinyl maths with no outside data |
| N9 | **Colour library**: the shop's vinyl colours (brand + code, e.g. Oracal 651-031, 3M 7725-..., Avery), with a swatch, linked to products. The proof picks colours from it, and the customer page shows "Oracal 651 Red 031" with a swatch | Fewer wrong-colour remakes, and customers see exactly which colour they're approving. Fits the existing "colour code" on proof materials | M | 🗝 EDEN: new table. Pantone values are licensed: store the *name/code* only, and use the shop's own approximate on-screen swatch with "screen colour is approximate" |
| N10 | **Notifications bell**: in-app list of "Customer viewed proof", "Rev B approved", "Changes asked for", "Order arrived", "Job assigned to you" | Staff hear about customer answers without checking email. Pairs with N2 | M | 🗝 EDEN: a `notifications` table (or build it from existing events, read-only). Phone push notifications need the installable app (2.2) and are a later step |
| N11 | **Remake / reprint log**: "Remake" button on a job records why (misprint, wrong size, damaged on install, customer changed mind), what it cost, and who paid | Shows where money leaks. Small shops rarely track remakes, but they eat margin | M | 🗝 EDEN: new table |
| N12 | **Signage compliance checklist** on a job: council permit (G20), working at height / EWP ticket, lighting on illuminated signs, site induction booked | Protects the shop on bigger commercial jobs, and fits AU rules | M | 🗝 EDEN: new table, or start as a fixed checklist stored in notes |
| N13 | **Quote from a photo**: in the quote, drop a site photo, draw a box, type the real width of one known thing (a door is ~820 mm), and it estimates the sign size | Faster rough quotes over the phone, before a site measure | L | Uses existing Konva + mock-up code. Estimates only, clearly labelled. No DB change if kept in the proof's mock-up |
| N14 | **Weekly "what's on" email** to the owner every Monday 7 am: installs this week, overdue, waiting on customers, deposits unpaid | The owner gets the week's summary without logging in. Uses the existing daily cron and Resend | S–M | Needs RESEND_API_KEY live (already planned) |
| N15 | **Customer reviews nudge**: after "Installed", an optional email with a link to the shop's Google review page | Reviews win local work, and it's a good time to ask | S | 🗝 EDEN: one Settings field (review link) = new column. Make sure customers don't get spammed |

Already listed and only mentioned here: install photos (G13), templates (G14), time tracking (G21),
invoices (G22) and Xero (G17). New angles on those:
- **G14 templates**: also offer ready-made **starter templates** (ACM panel, corflute, window
  vinyl, vehicle door logo, A-frame), shipped with SignOff like the starter material list (R14).
- **G21 time**: a "Start / Stop" timer on the installer and workshop job view is far easier than typing hours afterwards.
- **G22/G17**: build an invoice PDF from the quote in the same PDF family (1.13) before even thinking about Xero.

---

## 4. Top 10 (ranked)

1. **Job stepper + summary strip on the job page (1.1, 1.2)**. *Why first:* the job page is the screen
   used most, and this makes "where is it up to and what's next" obvious with no database change.
2. **Bottom navigation bar on phones (2.1)**. *Why first:* the top menu is clumsy on phones today, and
   installers and owners live on their phones.
3. **Shop branding on customer pages and PDFs (1.12) + one PDF family (1.13)**. *Why first:* everything
   the customer sees sells the shop. Only one small column is needed. 🗝 EDEN
4. **Job timeline, read-only version (N2)**. *Why first:* all the data already exists, and it answers the most common office question.
5. **"Text it" button for approval links now (Quick win), real SMS later (N5)**. *Why first:* faster
   approvals for free today. Paid SMS only if the free version proves texts work. 💲🗝 EDEN for paid
6. **Search everything / Ctrl+K (N3)**. *Why first:* saves clicks on every single call, and needs no DB change.
7. **Installable app + one-thumb installer layout (2.2, 2.4)**. *Why first:* small and cheap, and it makes the
   installer work already done (R7/R8) feel like a real app.
8. **Owner dashboard (N4)**. *Why first:* gives the owner a reason to open SignOff every morning, and needs no DB change.
9. **Install sign-off on site + camera photos (N1 + 2.5, after G12/G13)**. *Why first:* it closes the
   job properly and protects the shop. It just needs your yes on G12/G13 first. 🗝 EDEN
10. **Workshop dark mode + TV board (1.10, 2.7)**. *Why first:* makes it a true shop-floor tool. Do it
    after the colour tokens are tidied (1.4), so it's cheap.

---

## 5. Quick wins (under an hour each, no database change)

1. **"Text it" button** next to "Copy link" when sending a proof: opens the phone's own SMS app with
   "Hi {name}, your proof for {job} is ready to check: {link}" typed in (`sms:` link). Free, no service needed.
2. **"Call" and "Email" buttons** on the customer card on the job page (`tel:` / `mailto:` links), the same as
   installers already get.
3. **Coloured left edge on board cards** by status, and red when overdue (1.5).
4. **Job numbers in ink and tabular figures, orange only for actions** (1.3, 1.4). A few class changes.
5. **Replace the default favicon and delete the leftover Next/Vercel SVGs** in `public/`, using a simple
   placeholder "S✓" mark until Eden picks a logo.
6. **Column totals on the board**: under each column header, show "$12,340" (sum of quote totals,
   owner/office only). The data is already on each card.
7. **"Today" line on the board**: "3 due today · 2 overdue · 4 waiting on customers" above the columns,
   from data already loaded.
8. **Sticky "Next step" bar on phones**: make the existing `NextStepBar` stick to the bottom of the screen on
   small screens, so the next action is always under your thumb.
9. **Bigger installer buttons**: raise the installer panel buttons to 56px and full width (2.4).
10. **Matching `loading.tsx` skeletons** for the board and job page, so pages don't jump around as they load (1.14).

---

## Decisions for Eden (summary)

| Decision | Ideas | Cost / effort |
|---|---|---|
| Add an icon library (Lucide) or hand-draw ~20 icons | 1.7, and better 2.1, 1.6 | Free. New dependency |
| SignOff logo and favicon: what it looks like | 1.11, 2.2 | Your design time |
| Shop brand colour column | 1.12 | Tiny migration |
| Proof sheet / PDF house style (already pending) | 1.13 | Your description of the shop's design |
| Paid SMS (which provider, who pays per text) | N5 | 💲 roughly 5–10c per text (unverified), plus an account |
| Yes/no on G12 install booking + G13 photos (already waiting) | 2.5, N1, N6 | Free plan storage limits for photos 💲 |
| New tables: job notes, notifications, remakes, colour library, sign-off | N2 (notes part), N10, N11, N9, N1 | Migrations |
| Vehicle template data subscription | N8 (full version) | 💲 paid outside data |
| Google Calendar sync | N6 (later) | Google API setup with your account |
| Google review link + "ask for a review" email | N15 | One column. Decide how often to ask |
