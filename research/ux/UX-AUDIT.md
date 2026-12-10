# SignOff UX audit: hints, tips and plain-language labels

Date: 2026-12-10. Read-only audit of the code (no app code changed). Audience: busy sign-shop staff and newcomers who may not know what SignOff is or what sign-trade/app words mean.

Item types used below:
- **`?` tip**: short explanation next to a label (small "?" that opens a one-line explanation).
- **hint bar**: one-line intro at the top of a page or section: what it's for and the next step.
- **`*`**: mark the field as required.
- **empty**: empty-state text.
- **label**: clearer label or button wording.

---

## 1. Current UI patterns

### Forms (`components/form.tsx`)
- `Field`: `<div class="flex flex-col gap-1.5">` → `<label class="font-semibold">` + optional ` *` (`<span class="text-accent"> *</span>`) when `required` → `<input class="field">` (or `children`, e.g. a `<select class="field">`) → hint `<p class="text-sm text-muted">` (shown only when there's no error, linked by `aria-describedby`) → error `<p role="alert" class="text-sm font-semibold text-danger">`.
- When `children` is passed (selects, the proof size inputs), the `Field` **does not** wire `aria-describedby`, `aria-invalid` or `required` onto the child. Hints/errors on selects aren't announced to screen readers.
- `TextArea`: label + `<textarea class="field py-2" rows=3>` + error. **No `hint` and no `required` prop.** No `idPrefix`, so ids can clash if two appear on one page.
- `SubmitButton`: `btn-primary`, shows `pending` text ("Saving…") via `useFormStatus`.
- `FormMessage`: whole-form banner, `rounded-lg border px-3 py-2 font-semibold`, green (`role=status`) or red (`role=alert`).
- `FormState` = `{ ok, message, errors: Record<field,string>, values }`; server actions validate with Zod and return per-field errors. Forms use `noValidate`, so browser validation never shows; errors only appear after submit.
- Many forms are hand-built instead of using `Field`: login (`login-form.tsx`), proof "Send to the customer" email box, approval page (`approval-view.tsx`), board search/filter (`jobs-board.tsx`), materials filter, import form, order notes (`order-controls.tsx`). They copy the same classes (`font-semibold` label, `field` input) but have no hint slot and no `*`.

### Labels and required fields
- Required is shown only by the orange ` *` after the label. There is **no legend** anywhere saying "* = must be filled in".
- Some required fields have no `*` (see section 3). Optional fields are never marked "(optional)", except "Your name (optional)" on the customer approval page.

### Errors
- Field errors: red bold text under the field from the server action. Page/action errors: red bordered `<p role="alert">` boxes (`rounded-lg border border-danger … text-danger`). Wording is generally good and plain ("Enter the price like 12.99.").
- Success: green bordered box, or inline text like "Copied", "Position saved".
- Destructive actions use `window.confirm()` (remove quote line, remove sign, delete draft proof). Others have no confirm (Remove order line, Turn off link, Cancel invite, Undo deposit, Remove team member).

### Buttons (`app/globals.css`)
- `.btn-primary` (orange `bg-accent`, white, min-h-11) and `.btn-secondary` (white, border-line). Every button ≥44 px. Big phone buttons add `min-h-14 w-full text-lg` (installer) or `min-h-12 text-lg` (customer page).
- File pickers are a `<label class="btn-secondary cursor-pointer">` over an `sr-only` file input.

### Headings and page structure
- `.page` (max-w-5xl, gap-6), `.page-title` (font-heading text-3xl bold) for `<h1>`; section `<h2 class="font-heading text-xl font-bold">`; card `<h2 class="font-heading text-lg font-bold">`; small `<h3 class="font-semibold">`.
- Job number shown above titles as `<p class="font-heading font-bold text-accent">`.
- Status pills: `rounded-full bg-stone-200 px-3 py-1 text-sm font-semibold`; amber pill for deposit due/waiting; green pill for deposit paid.
- Back links: `<Link class="text-accent underline">← Materials</Link>`.
- Page intro text exists on only a few pages (`<p class="text-muted">`): Onboarding, Orders, Find suppliers, Import, Settings > Material waste, proof Send section, customer approval page. **Jobs, Job page, Customers, Materials, Proof builder, Settings have no "what is this page / what next" line.**

### Empty states
- Pattern: `<div class="card text-center"><p class="font-semibold">No X yet.</p><p class="text-muted">next step</p></div>` (Customers, Materials, Suppliers, Jobs board) or a single `<p class="card text-muted">` / `<p class="text-muted">` (customer's jobs, job proofs "No proofs yet.", orders sections, installer list).
- Several empty states say what's missing but not what to do (job page "No proofs yet.", "No site set.", customer page "No jobs for this customer yet.", proof "No materials yet.").

### Help / tooltip / hint components
- **No tooltip, popover or `?` help component exists.** No `title=` tooltips (the only `title` props are section headings). No glossary.
- Help mechanisms that exist: `Field`'s `hint` prop (one muted line), muted `<p>` paragraphs, one `<details>` ("See the email the supplier gets" on the order page), and `ROLE_HELP` text inside the role `<option>`s in the invite form.
- Recommendation: add a small `HelpTip` (`?` button with `aria-describedby`/`aria-expanded`, opens a short line; tap-friendly, not hover-only) and a `PageHint` (one-line muted bar under the `<h1>`), plus `hint`/`required` on `TextArea` and `aria-describedby` passing for `Field` children.

---

## 2. Per-screen findings

### /login — `app/login/page.tsx`, `app/login/login-form.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | SignOff is quoting and proofing for sign shops. Enter your work email; we'll email you a sign-in link. |
| Email address | `*` | Mark required (hand-built field, no star). |
| Email address | `?` tip | Use the email your boss invited, so you join the right shop. |
| "Check your email" box | label | Add: Can't see it? Check junk/spam. The link works once, on this device. |

### /auth/error — `app/auth/error/page.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Error page | hint bar | Sign-in links work once and expire. Go back and ask for a fresh link. |

### /onboarding — `app/onboarding/page.tsx`, `create-shop-form.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | Set up your shop once. You can change all of this later in Settings. Next: add a customer. |
| Shop name | `?` tip | Your business name as customers know it. Prints on proofs and quotes. |
| Currency | label | "Currency (3-letter code)" or a select: AUD, NZD, GBP, USD. |
| Currency | `?` tip | Money on quotes shows in this currency. Most Aussie shops use AUD. |
| Units | `?` tip | How you measure signs. Millimetres is standard in Australia. |
| Tax name | `?` tip | What the tax is called on quotes. In Australia it's GST. |
| Tax rate % | `?` tip | Added on top of quote totals. GST is 10%. |
| Units | `*` | Not needed (select always has a value); leave as is. |

### App header — `app/(app)/layout.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Nav "Materials" | `?` tip | Your product list: vinyl, ACM, acrylic, fixings, with suppliers and buy prices. |
| Nav "Orders" | `?` tip | Materials to buy from suppliers, grouped one order per supplier. |
| Shop name "(demo)" | label | "Demo shop: practice data" so staff know it's not real. |
| No help link | label | Add a "Help" / "How SignOff works" link: Job → Quote → Proof → Approval → Materials → Install. |

### /jobs (board) — `app/(app)/jobs/page.tsx`, `jobs-board.tsx`, `needs-chasing.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | Every job by stage. Drag a card to the next column, or use "Move to…". Click a card to open it. |
| Column "Enquiry" | `?` tip | Customer has asked; no quote sent yet. |
| Column "Quoted" | `?` tip | Quote sent, waiting for the customer to say yes. |
| Column "Proofing" | `?` tip | Designing the proof (drawing of the sign) and waiting for sign-off. |
| Column "Approved" | `?` tip | Customer approved the proof online. Only possible once a proof is approved. |
| Column "In production" | `?` tip | Being made in the workshop: printing, cutting, fabricating. |
| Column "Installed" | `?` tip | Sign is up on site. Next: invoice it. |
| Column "Invoiced" | `?` tip | Invoice sent. Job is finished. |
| Column "Cancelled" (via Show cancelled) | `?` tip | Job is off. Move back to Enquiry to reopen it. |
| "Move to…" select | `?` tip | Only the next or previous stage is offered. Approved needs the customer's approval first. |
| "Move to…" select | label | "Move job to…" (card has no visible label). |
| Drag blocked message | label | Add the fix: "…Send the proof from the job page and wait for the customer to approve." |
| "Quote $X (not all priced)" | `?` tip | Some quote lines use materials not in your product list, so the total is too low. |
| "Waiting for deposit" pill | `?` tip | Customer hasn't paid the deposit yet. Mark it paid on the job page. |
| "Needs chasing" heading | `?` tip | Quotes unanswered 7+ days and proofs unanswered 3+ days. Call or email the customer. |
| "Assigned to" filter | label | "Show jobs for" (it filters, it doesn't assign). |
| Search jobs | ok | Already has placeholder; fine. |
| Empty board | empty | No jobs yet. Add a customer, then press "New job". Each job tracks quote, proof and approval. (add buttons) |
| Empty columns | empty | Column shows only "0"; add faint "Nothing here" so it doesn't look broken. |
| Search with no results | empty | Currently columns just empty; add "No jobs match. Clear the search." |

### /jobs (installer view) — `app/(app)/jobs/installer-job-list.tsx`
| Element | Type | Suggested text |
|---|---|---|
| "My jobs" intro | hint bar | Jobs assigned to you, soonest first. Tap "Open job" for the proof, directions and job sheet. |
| Empty list | empty | No jobs assigned to you yet. Ask the office to assign you on the job page. |
| Status pill e.g. "Approved" | `?` tip | Approved = customer signed off, ready to make. In production = being made now. |

### /jobs/new — `app/(app)/jobs/new/page.tsx`, `app/(app)/jobs/job-form.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | A job is one piece of work for a customer. Next you'll add the quote and proof on the job page. |
| Job title | ok | Already has hint "e.g. Shopfront fascia and window graphics". |
| Customer | `?` tip | Who's paying. Not listed? Add them under Customers first. |
| Site | label | "Site (where the signs go)". |
| Site | `?` tip | Install address. Add sites on the customer's page. Leave "No site yet" if unknown. |
| Site (disabled until customer chosen) | label | First option "Choose a customer first" while disabled. |
| Due date | `?` tip | When the customer needs it installed. Jobs are sorted by this for installers. |
| Assigned to | label | "Installer / person responsible". |
| Assigned to | `?` tip | Installers only see jobs assigned to them. |
| Where will the signs go? | `?` tip | Outdoor jobs warn you if a material is indoor-only or needs a laminate. |
| Curved surface or vehicle? | `?` tip | Curves and vehicles need cast vinyl; you'll be warned if calendered is picked. |
| Notes | `?` tip | Anything the team needs: access, colours to match, council approval. Customer doesn't see this. |
| Notes | label | "Notes for the team". |
| No customers yet card | ok | Already good ("Add a customer first…"). |

### /jobs/[id] (job page) — `app/(app)/jobs/[id]/page.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro / next step | hint bar | Status-aware: e.g. Proofing → "Next: finish the proof and send it to the customer to approve." |
| Job number "J-2026-0001" | `?` tip | Your job number, made automatically. Quote it to customers and suppliers. |
| Status pill | `?` tip | Where the job is up to. Change it on the Jobs board. |
| Status pill | label | Add "Change status" link back to the board, or a Move-to select here. |
| "Print job sheet" | `?` tip | A4 sheet for the workshop and installers: sizes, materials, site. No prices. |
| Site "No site set." | empty | No site yet. Add one on the customer's page, then pick it under Job details. |
| Proofs heading | `?` tip | A proof is the drawing the customer checks and approves before you make the sign. |
| Proofs heading | hint bar | Make a proof, send it to the customer, and they approve it on their phone. |
| "Start a proof" | `?` tip | Creates Rev A. Each round of changes gets the next letter: Rev B, C… |
| "New revision" | label | "New revision (Rev X)" naming the next letter; tip: copies the last one so you only change what's needed. |
| "Rev A" | `?` tip | Revision A: the first version. Each change round gets a new letter. |
| Proof status "Draft" | `?` tip | Not sent yet. You can still edit it. |
| Proof status "Sent to customer" | `?` tip | Customer has the link. Can't be edited now; make a new revision for changes. |
| Proof status "Changes asked for" | `?` tip | Customer wants changes. Start the next revision. |
| Proof status "Replaced" | `?` tip | A newer revision took over; this one's link no longer works. |
| "(locked)" | `?` tip | Approved proofs can never be edited, so there's a fixed record of what was signed off. |
| Proof row "No size yet" | label | "Size not set yet: open to finish". |
| No proofs | empty | No proofs yet. Press "Start a proof" to upload the artwork and set its size. |
| Approval history heading | `?` tip | Every time the customer opened, approved or asked for changes. Can't be edited. |
| "Download approval record" | `?` tip | PDF proof of who approved what and when. Keep it for disputes. |
| Job details heading | label | "Edit job details". |
| "Install and photos will appear here in later phases." | label | Remove from production UI or reword: "Coming soon: install photos." |

#### Deposit — `deposit-controls.tsx`
| Element | Type | Suggested text |
|---|---|---|
| "Deposit due: $X (N%)" | `?` tip | Worked out from the quote total incl. GST and your Settings deposit %. |
| "Mark deposit paid" | `?` tip | Records today's date and amount. Use once the money is in the bank. |
| "Undo" | label | "Undo deposit paid" + confirm (no confirm today). |

#### Installer panel — `installer-panel.tsx`
| Element | Type | Suggested text |
|---|---|---|
| "No approved proof yet" | empty | No approved proof yet. Check with the office before installing. |
| "No site address for directions." | empty | No site address. Call the office or the customer for the address. |

#### Quote — `quote-section.tsx`, `quote-lines.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Quote heading | hint bar | Add a line per sign. Prices come from your product list and Settings rates. Then download the quote PDF. |
| Empty quote | empty | Already good; add: "Start from the proof needs a proof with signs first." |
| "Start from the proof" | `?` tip | Adds one line per sign from the approved (or latest) proof. Check labour hours after. |
| "Add a line" | label | "Add a quote line". |
| Sign type | ok | Has hint "e.g. Shopfront fascia, A-frame". |
| Width / Height | `?` tip | Finished size of one sign, in your shop's units. |
| Qty | label | "How many". |
| Material from your list | `?` tip | Pick from your Materials list so it's priced. Not listed? Add it under Materials. |
| Material name | `*` | Required by schema always; star shows only when product list is empty. Always show `*` (auto-fills from pick). |
| Material name | ok | Hint "What the customer sees…" is good. |
| Vinyl for this line (m²) | `?` tip | Square metres of vinyl lettering/graphics for all signs on this line. 0 if none. |
| Which vinyl | `?` tip | The roll it's cut from, so it's priced per metre off the roll. |
| Which vinyl | label | "Vinyl roll used". |
| Labour for this line (hours) | ok | Hint good. Tip: Hours × your labour rate. Include design, production and install. |
| "Materials (at cost)" | `?` tip | What you pay suppliers, ex GST, with waste added. Whole sheets/rolls counted. |
| "Markup on materials (N%)" | `?` tip | Your profit on materials, set in Settings. 40% on $100 cost = $140. |
| "Labour (N h at $X/h)" | `?` tip | Total hours on all lines × the labour rate saved on this quote. |
| "Some materials aren't in the total yet" | label | Add the fix: "Pick a product from your list on these lines to price them." |
| "Download quote PDF" | `?` tip | Customer copy: signs, sizes, total and deposit. No cost or markup shown. |
| Rates note | label | Shorten: "Buy prices are today's. Labour, markup and GST are locked from when the quote started." |
| "Use today's rates" | `?` tip | Copies the current labour rate, markup and tax from Settings onto this quote. |
| Remove line | ok | Has confirm. |

#### Materials — `materials-section.tsx`, `materials-controls.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Materials heading | hint bar | Work out what to buy from the proof, tick what's in the rack, then add the rest to supplier orders. |
| "Outdoor job… Change this under Job details." | label | Make "Job details" a link (#edit-h). |
| "Check these materials:" warnings | `?` tip | Based on indoor/outdoor and curved settings. Fix by picking another material on the proof. |
| "Work out materials" | `?` tip | Counts vinyl metres, sheets and lengths from the proof's signs, with waste % added. |
| "Work out again" | `?` tip | Redoes the list. Lines already on an order stay as they are. |
| Column "Need" | label | "Need to buy". |
| Column "Estimate" | label | "Estimate (ex GST)". |
| Column "In the rack?" | label | "Already in stock?" |
| In the rack checkbox | `?` tip | Tick if you already have it in the workshop. It won't be ordered. |
| Column "Order" | label | "Order status". |
| "To order" | `?` tip | Not on a supplier order yet. Press "Add to orders". |
| "On an order, not sent yet" | ok | Clear. |
| "Add N to orders" | `?` tip | Adds them to each supplier's open order. Send orders from the Orders page. |
| No proof yet | empty | Good; add "Make a proof and pick materials from your product list." |
| "Materials haven't been worked out yet." | empty | Add: "Press Work out materials below." |
| Note under unit like "1.4 lm" | `?` tip | lm = linear metres: metres off the roll. |

### /jobs/[id]/proofs/[proofId] (proof builder) — `proof-builder.tsx`, `drawing-view.tsx`, `mockup-editor.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | Build the proof in 5 steps: artwork, real size, signs, mock-up, then send it to the customer. |
| "Proof Rev A" title | `?` tip | Revision A: the first version. Changes from the customer become Rev B, C… |
| "🔒 Locked" | `?` tip | Approved and frozen forever. Start the next revision to change anything. |
| "Create PDF" | label | "Preview proof PDF". |
| "Create PDF" | `?` tip | Makes the A3 proof sheet to check or print. Sending to the customer makes it too. |
| "Create PDF" disabled | label | Explain why: "Add artwork and size first" next to disabled button. |
| "Last PDF" | label | "Open last PDF". |
| "Start next revision" | `?` tip | Copies this revision into a new editable one with the next letter. |
| "Delete draft" | ok | Has confirm. |
| 1. Artwork | `?` tip | The design file. PDF or AI (saved PDF-compatible) keeps it sharp; CorelDRAW: export as PDF. |
| "Choose artwork file" | ok | Clear. |
| 2. Real size | label | "2. Finished size of the sign". |
| 2. Real size | `?` tip | Actual size on the wall, not the file's size. Drives the scale drawing and materials. |
| Width / Height | `?` tip | Overall width and height of the finished sign in mm. |
| "Keep the artwork's shape" | ok | Clear. |
| Low dpi warning | `?` tip | dpi = dots per inch. Under 72 at full size will print blurry; ask for better artwork. |
| "Artwork resolution at full size: N dpi" | `?` tip | Higher is sharper. 100+ is fine for big signs viewed from a distance. |
| Drawing scale bar (1:20 etc.) | `?` tip | Scale 1:20 means 1 mm on the drawing is 20 mm in real life. |
| 3. Signs and materials | hint bar | Existing line is good; add: "List each sign and what it's made of. These print on the proof." |
| Sign name | `?` tip | What to call this sign, e.g. Fascia, Window decal, A-frame. |
| Qty | label | "How many". |
| Fixing | ok | Hint good. Tip: How it attaches on site. Prints on the proof and job sheet. |
| Sign notes (schema has `notes`) | label | Schema accepts `notes` but form has no field; add or drop. |
| "Add sign" | ok | Clear. |
| No materials yet | empty | No materials yet. Add what the face, lettering and backing are made of. |
| From your product list | `?` tip | Linked materials get counted for ordering. Typed ones only print on the proof. |
| Material | `*` | Required by schema always; star only shows when product list is empty. |
| Colour code | `?` tip | Maker's colour number so the right film gets used, e.g. Oracal 951-031. |
| Covers | label | "What it's used for". |
| Covers | `?` tip | Full face = whole sign. Lettering = cut vinyl. Backing = substrate like ACM. Frame = edge/frame. |
| Coverage % (cut lettering) | `?` tip | Roughly how much of the sign face the letters cover, e.g. 30. Used to work out vinyl. |
| Coverage % | label | "Lettering covers about (%)". |
| "Not from your product list…" note | ok | Clear. |
| 4. Mock-up on a site photo | `?` tip | A picture of the sign on the building so the customer can picture it. Not to scale. |
| "Choose site photo" | `?` tip | A JPG or PNG photo of the wall or shopfront, taken straight on. |
| "Save position" | ok | Clear; consider auto-save. |
| 5. Send to the customer | ok | Intro text good. |
| Customer email | `?` tip | Prefilled from the customer. Change it if someone else signs off. |
| "Email the link to them" | ok | Fine. |
| "Make the customer link" | `?` tip | Makes a private link to text or email yourself. Revision can't be edited after. |
| "Only shown once" | label | Add: "Lost it? Make a new link below." |
| Links "Working until…" | `?` tip | Links expire after the days set in Settings > Approval links last. |
| "Turn off" | label | "Turn off link" + confirm: the customer can't open it any more. |
| "Expired" | `?` tip | Too old to use. Make a new link if the customer still needs it. |

### /a/[token] (customer approval, no login) — `app/a/[token]/page.tsx`, `approval-view.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Top of page | hint bar | Your sign proof from {shop}. Check it carefully, then approve it or ask for changes below. |
| "J-2026-0001 · Rev A" | `?` tip | Rev A is version A of your proof. If you ask for changes you'll get Rev B. |
| "Finished size" | ok | Clear. |
| "Download the full proof (PDF)" | ok | Clear. |
| "How it could look on site" | ok | "For illustration only" already present. |
| "What we'll make" material "(lettering)" | `?` tip | Lettering = cut vinyl letters. Backing = the panel the sign is made from. |
| "Fixing:" | `?` tip | How the sign is attached on site. |
| Your full name | `*` | Required by schema; no star. |
| Agree checkbox | `*` | Required by schema; mark required. |
| "Approve Rev A" | `?` tip | Approving means we start making it exactly as shown. It can't be undone. |
| "Something's not right: ask for changes" | ok | Clear. |
| Tap the proof | ok | Instruction present. |
| "What would you like changed?" | `*` | At least one comment required; mark required. |
| "Pin 1" | `?` tip | Each tap drops a numbered pin. Write what to change at that spot. |
| "Your name (optional)" | ok | Good. |
| "This private link works until…" | ok | Clear. |
| Problem "Link expired" | ok | Good; add shop phone if available. |

### /customers — `app/(app)/customers/page.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | People and businesses you make signs for. Click one to see their sites and jobs. |
| Empty | empty | Good. Add "New customer" button inside the empty card. |
| No search match | empty | Add "Clear search" link. |

### /customers/new — `customers/new/page.tsx`, `customer-form.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | Add the customer, then add their site address on the next page. Only the name is required. |
| Customer or business name | ok | `*` shown. |
| Contact person | `?` tip | Who you deal with. Their name goes on quotes and proofs. |
| Email | `?` tip | Proof links and quotes are emailed here. |
| Phone | `?` tip | Installers can tap to call from the job. |
| Billing address | `?` tip | Where invoices go. Install addresses are added as Sites. |
| Notes | label | "Notes (only your team sees these)". |
| After save | label | Say "Saved. Now add a site where the signs will go." |

### /customers/[id] — `customers/[id]/page.tsx`, `site-form.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Sites heading | `?` tip | A site is an address where signs get installed. One customer can have many. |
| No sites | empty | Good already. |
| Site address | `?` tip | Full street address so installers get directions. |
| Site notes | ok | Hint good ("Access, parking, height, power…"). |
| "Add site" | ok | Clear. |
| No jobs | empty | No jobs for this customer yet. Press "New job for this customer". |
| Jobs table Status | `?` tip | Same stage tips as the Jobs board. |
| Details heading | label | "Customer details". |

### /materials — `app/(app)/materials/page.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | Products you buy, with prices. Quotes and orders use these. Start by adding suppliers. |
| Category pills | `?` tip | Material types. Each has its own waste % in Settings. |
| "Show hidden products" + Filter | label | Auto-apply filter; rename "Filter" to "Apply". |
| Column "Code" | label | "Supplier's code". |
| Column "Size" | `?` tip | Roll width × length, sheet size or length, as bought. |
| Column "Price" | label | "Buy price (ex GST)". |
| Column "Price checked" | `?` tip | When the price was last changed. Old dates may mean prices are out. |
| "Hide" | `?` tip | Hides an old product from lists without deleting it. Old quotes still work. |
| Empty (no suppliers) | empty | Good. Add buttons in the card. |
| Designer view | empty | Designers see no actions; add "Ask the office to add products." |

### /materials/products/new and /[id] — `product-form.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | Add a product you buy. Its price is used on quotes; its size is used to work out orders. |
| Type of material | `?` tip | Decides how it's sold (roll, sheet, length or each) and its waste %. |
| Supplier | `?` tip | Who you buy it from. Orders for it go to this supplier. |
| Product name | ok | Hint good. |
| Supplier's code | `?` tip | Their part number; goes on the order so they pick the right thing. |
| Colour | `?` tip | Colour name, e.g. Gloss white. |
| Colour code | `?` tip | Maker's colour number, e.g. 651-010. |
| Roll width (mm) | `?` tip | Full width of the roll, e.g. 1220 or 1370. Used to work out metres needed. |
| Roll length (m) | `*` | Required when Priced = per roll (schema refine); show `*` then. |
| Roll length (m) | `?` tip | Metres on a full roll, e.g. 50. Needed when priced per roll. |
| Sheet width/height (mm) | `?` tip | Full sheet size, e.g. 2440 × 1220. Used for the cut layout. |
| Length (mm) | `?` tip | Length of one bar or extrusion, e.g. 6500. |
| Price (before tax) | label | "Buy price (ex GST)". |
| Priced | label | "Price is per". |
| Priced | `?` tip | What the price buys: one linear metre, a roll, a sheet, a length or one item. |
| Use | label | "Indoor or outdoor?" |
| Use | `?` tip | Used to warn you if an indoor-only material is put on an outdoor job. |
| Film | label | "Vinyl type". |
| Film | `?` tip | Cast = conforms to curves/vehicles, lasts longer. Calendered = flat surfaces, cheaper. |
| Outdoor life (years) | `?` tip | Maker's rated outdoor life, from the datasheet. |
| Needs a laminate outdoors | `?` tip | Printed media needs a clear laminate to stop fading and scratching outside. |
| Install notes | label | "Install notes (for the team)". |
| Datasheet link | `?` tip | Web link to the maker's spec sheet. |
| No suppliers card | ok | Good. |

### /materials/suppliers — `suppliers/page.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | Places you buy from. Each needs a phone and an orders email so orders can be sent. |
| Star | `?` tip | Favourites show first in every list. |
| Products count | `?` tip | Click to see this supplier's products. |
| Empty | ok | Good; add buttons inside. |

### /materials/suppliers/new and /[id] — `supplier-form.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Supplier name | ok | `*` shown. |
| Branch | `?` tip | Which store you deal with if they have several, e.g. Brisbane. |
| Phone | ok | `*` shown; tip: For phoning orders through. |
| Orders email | ok | `*` and hint shown. Add: usually on their invoice or website. |
| Website / Address | ok | Optional, clear. |
| Notes | label | "Notes (account number, rep, delivery days)". |

### /materials/suppliers/find — `suppliers/find/page.tsx`, `finder-form.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Intro | ok | Present and clear. |
| Postcode | ok | `*` shown. Tip: Your shop's postcode, e.g. 4000. |
| How far | label | "Distance from postcode". |
| Looking for | ok | Clear. |
| "OpenStreetMap" | `?` tip | A free public map. Not every business is on it; try Google Maps too. |
| "Save" on result | label | "Save as supplier". |

### /materials/import — `import/page.tsx`, `import-form.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Intro | ok | Good; add step numbers: 1 Download template, 2 Fill in Excel, 3 Save as CSV, 4 Upload. |
| "What's in the file?" | ok | Clear. |
| CSV file | `?` tip | CSV is a plain spreadsheet file. In Excel: File > Save As > CSV (Comma delimited). |
| "Check before importing" | ok | Clear. |
| Row numbers | `?` tip | Row number in your spreadsheet (row 1 is the headings). |
| Import button | label | "Import N rows" (state number). |

### /orders — `app/(app)/orders/page.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Intro | ok | Present; add next step: "Open an order to check it and send it." |
| "To order" | `?` tip | Collecting materials from jobs. Not sent to the supplier yet. |
| "Ordered, waiting to arrive" | `?` tip | Sent to the supplier. Mark "It's arrived" when it's delivered. |
| Column "Order" (ref) | `?` tip | Your order number. Quote it to the supplier. |
| Column "Estimate (ex tax)" | ok | Clear. |
| Empty "To order" | ok | Good. |

### /orders/[id] — `orders/[id]/page.tsx`, `order-controls.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | Check quantities, add a note, send it, then mark it sent. Mark it arrived when delivered. |
| Quantity input | `?` tip | Change if you want more or less, e.g. round up to a full roll. |
| "lm" unit | `?` tip | lm = linear metres off the roll. |
| Remove line | label | Add confirm; the line goes back to "To order" on the job? (say what happens). |
| "Estimate (ex tax, your saved prices)" | ok | Clear. |
| Note for the supplier | ok | Placeholder good. |
| "Open in my email app" | ok | Clear. |
| "I emailed it" / "I phoned it through" | `?` tip | Moves the order to "waiting to arrive". New materials start a fresh order. |
| "It's arrived" | `?` tip | Marks it delivered. Jobs show the materials as arrived. |
| "See the email the supplier gets" | ok | Good use of `<details>`. |

### /settings — `settings/page.tsx`, `settings-forms.tsx`, `logo-form.tsx`
| Element | Type | Suggested text |
|---|---|---|
| Page intro | hint bar | Shop details, prices and team. Fill in labour rate and markup before quoting. |
| Address | `?` tip | Prints on proofs and quotes. |
| Currency | ok | `*` and hint shown. |
| Tax name / Tax rate % | `?` tip | As on onboarding: GST, 10%. |
| Units | `?` tip | Changes all sizes shown. Saved sizes stay correct. |
| Approval links last (days) | `*` | Required by schema (1–365); no star. |
| Approval links last (days) | label | "Customer proof links expire after (days)". |
| Approval links last (days) | `?` tip | After this, the customer's proof link stops working and you make a new one. 14 is typical. |
| Remind the customer after (days) | `?` tip | One reminder email if they haven't answered a proof. 0 = no reminder. |
| Saw blade width (mm) | `?` tip | Kerf: metal the blade removes per cut. Used to fit cuts into aluminium lengths. Usually 3. |
| Labour rate per hour (ex tax) | `?` tip | What you charge per hour, ex GST. Quotes multiply this by labour hours. |
| Markup on materials % | `?` tip | Added on top of material cost. 40% turns a $100 cost into $140. |
| Deposit before work starts (%) | `?` tip | Asked for on the quote PDF and tracked on the job. 0 = no deposit. |
| Proof disclaimer | `?` tip | Small print on every proof, e.g. "Colours may vary on screen. Check spelling." |
| Logo | ok | "Logo (shows on proofs)" good; add "PNG or JPG, ideally on white." |
| Material waste heading | ok | Intro present. |
| "{Type} waste %" | `?` tip | Extra added for offcuts and weeding. 10–15% for vinyl is common. |
| Weeding (in intro) | `?` tip | Weeding = peeling away the unwanted vinyl around cut letters. |
| Team heading | hint bar | Invite staff by email. Roles decide what they see. |
| Role select (team table) | `?` tip | Owner: everything. Office: jobs, quotes, orders. Designer: proofs. Installer: own jobs. |
| Invite text "Invite emails come in Phase 3" | label | Outdated ("Phase 3" is dev jargon): "Tell them to sign in at {app address} with this email." |
| "Waiting to sign in" | ok | Clear. |
| "Cancel invite" / remove member | label | Add confirm before removing. |

---

## 3. Required fields: schema vs UI

| Form (component) | Field | Required by Zod? | Shown `*` today? | Fix |
|---|---|---|---|---|
| Login (`login-form.tsx`) | email | Yes (`loginSchema`) | No | Add `*` |
| Onboarding (`create-shop-form.tsx`) | name, currency, tax_name, tax_rate | Yes | Yes | OK |
| Onboarding | units | Yes (enum, select always set) | No | OK (select) |
| Customer (`customer-form.tsx`) | name | Yes | Yes | OK |
| Customer | contact_name, email, phone, billing_address, notes | No | No | OK; consider "(optional)" |
| Site (`site-form.tsx`) | address | Yes | Yes | OK |
| Job (`job-form.tsx`) | title, customer_id | Yes | Yes | OK |
| Job | site, due date, assigned, notes, is_outdoor, is_curved | No (defaults) | No | OK |
| Proof size (`proof-builder.tsx` SizeForm) | width, height | Yes | Yes | OK |
| Sign item (ItemForm) | name, width, height, qty | Yes | Yes | OK |
| Sign item | fixing | No | No | OK |
| Sign item | notes | In schema, optional | Not in form | Add field or drop from schema |
| Proof material (NewMaterialForm) | material_name | Yes, always | Only when product list is empty | Always show `*` (auto-fills when a product is picked) |
| Proof material | coverage | Yes (enum) | No | OK (select default) |
| Proof material | product_id, colour_code, coverage_pct | No | No | OK |
| Quote line (`quote-lines.tsx`) | sign_type, width, height, qty | Yes | Yes | OK |
| Quote line | material_name | Yes, always | Only when product list is empty | Always show `*` |
| Quote line | vinyl_m2, labour_hours (blank = 0), product ids | No | No | OK |
| Product (`product-form.tsx`) | category_id, supplier_id, name, price, price_unit | Yes | Yes | OK |
| Product | roll_length_m | Yes when price_unit = per roll | No | Show `*` when "per roll" picked |
| Product | all other fields | No | No | OK |
| Supplier (`supplier-form.tsx`) | name, phone, email | Yes | Yes | OK |
| Supplier | branch, website, address, notes | No | No | OK |
| Shop settings (`settings-forms.tsx`) | name, currency, tax_name, tax_rate | Yes | Yes | OK |
| Shop settings | approval_expiry_days | Yes (1–365; blank → 0 fails) | No | Add `*` |
| Shop settings | approval_reminder_days | Effectively no (blank → 0 = off) | No | OK |
| Shop settings | units | Yes (select) | No | OK |
| Shop settings | kerf_mm, labour_rate, markup_pct, deposit_percent (blank → default) | No | No | OK |
| Material waste (CategoryWasteForm) | per-type waste % | Validated in action | No | Check; likely fine |
| Invite (`InviteForm`) | email | Yes | Yes | OK |
| Invite | role | Yes (select) | No | OK |
| Supplier finder (`finder-form.tsx`) | postcode | Yes | Yes | OK |
| Approve (`approval-view.tsx`) | name (min 2 letters) | Yes | No | Add `*` / "required" |
| Approve | agree tick | Yes | No | Add `*` |
| Ask for changes | at least one comment | Yes | No | Mark "What would you like changed?" required |
| Ask for changes | name | No | "(optional)" | OK |

No page explains what `*` means: add "* must be filled in" once per form (e.g. above the first field or by the submit button).

---

## 4. Top 10 improvements (highest value first)

1. **Add a `HelpTip` (`?`) component and a `PageHint` bar** to `components/form.tsx`; no help component exists today, and every item below depends on it.
2. **Job page "next step" hint bar** (status-aware: Enquiry → quote; Proofing → send proof; Approved → work out materials), because the job page is the app's hub and has no guidance.
3. **Explain proof words**: `?` tips on "Rev A", proof statuses (Draft, Sent, Changes asked for, Replaced, Locked), and "Start a proof" / "New revision".
4. **Jobs board column tips + intro**: what each stage means and why a job can't move to Approved (with the fix in the error message).
5. **Quote section tips**: Materials at cost, Markup, Labour, Vinyl m², "(not all priced)", "Use today's rates"; and always show `*` on Material name.
6. **Settings tips for pricing/approval fields**: labour rate, markup % (with a worked example), deposit %, approval link expiry (`*` + clearer label), reminder days, saw blade width (kerf), waste % (plus "weeding").
7. **Proof builder materials tips**: Covers (full face/lettering/backing/frame), Coverage %, Colour code, From your product list; plus a 5-step hint bar and a reason next to the disabled "Create PDF".
8. **Product form tips**: Film cast vs calendered, Priced per (lm/roll/sheet/length/each), roll width/length (`*` when per roll), Use, Needs laminate.
9. **Customer approval page required marks and approve warning**: `*` on name and tick, "approving can't be undone" tip, one-line intro for customers who've never seen a proof.
10. **Job materials and orders wording**: rename "In the rack?" → "Already in stock?", "Need" → "Need to buy", explain "lm", "Work out materials" and the order flow (To order → Ordered → Arrived), and add confirms on Remove line / Turn off link / Undo deposit.

Also quick fixes: remove the outdated "Invite emails come in Phase 3" text and "Install and photos will appear here in later phases" card; give `TextArea` `hint`/`required` support; pass `aria-describedby` to `Field` children (selects).

---

## 5. Round 2: ergonomics (2026-12-11)

After the help layer (U1–U9), a second pass for "does it feel easy to use", checked against Nielsen's usability heuristics (visibility of system status, error prevention, recognise rather than recall, help users recover from errors):

- **Where am I?** The top menu doesn't mark the current page (no `aria-current`, no highlight). Users on a phone lose their place.
- **Errors and wrong links** fall through to Next.js's default pages (there is no `error.tsx` or `not-found.tsx`), which are blank, technical and in English-only developer wording, with no way back.
- **Error prevention:** five actions that lose something have no "are you sure?": Remove order line (`orders/[id]/page.tsx`), Turn off customer link (`proof-builder.tsx`), Cancel invite and Remove team member (`settings/page.tsx`), Undo deposit paid (`deposit-controls.tsx`). Removing a quote line, a sign and a draft proof already ask.
- **Scanning the board:** every status pill is the same grey, so a full board is hard to scan. Each status should have its own colour, always with the word too (never colour alone).
- **Dates:** nothing flags an overdue or nearly due job (already planned as R11, G1).
- **Quote sanity:** a new shop with a $0 labour rate or 0% markup quotes at cost without noticing (already planned as R12, G2).
