# shopVOX: quoting and pricing angle (checked 2026-12-17)

Public pages only. Builds on notes-signage.md (pricing types, wastage calculator, golden products already covered there). USD, North America.

## Pricing methods and templates
- A product template has three pricing methods: Standard (price built from materials, labour and machine rates, each with its own markup), Product (you type the final price and everything else is ignored), Cost+ (cost plus a percentage markup, e.g. $100 cost at 50% sells at $150). [help](https://shopvox-pro.helpdocs.io/article/y968jbs2ds-create-functionality-with-product-templates)
- Markup % only applies to Cost+. A separate "margin" setting was not described on the template page. [help](https://shopvox-pro.helpdocs.io/article/y968jbs2ds-create-functionality-with-product-templates)
- Modifiers are the inputs staff fill in on the quote line: Boolean (tick box, e.g. double-sided), Numeric (e.g. number of colours), Range (slider). Any can be marked optional. [help](https://shopvox-pro.helpdocs.io/article/y968jbs2ds-create-functionality-with-product-templates)
- Dropdown menus let staff pick a material, labour rate or machine rate; "default items" are charges added automatically with no choice. [help](https://shopvox-pro.helpdocs.io/article/y968jbs2ds-create-functionality-with-product-templates)
- Formulas: built-in system formulas (area, perimeter, volume) that can't be edited, or user-written ones, e.g. width x height / 144 for sq ft, tied to a roll material. [help](https://shopvox-pro.helpdocs.io/article/jgrlxytpca-product-templates-user-created-formulas)
- Setting up a template is an 8-step job on the product screen (turn on template, choose method, add modifiers, dropdowns, defaults, formula). Heavy for a non-technical user. [help](https://shopvox-pro.helpdocs.io/article/y968jbs2ds-create-functionality-with-product-templates)
- Help centre has 27 pricing articles incl. labour rates, machine rates, materials management, a "round to 2 or 4 decimals" setting, custom/template/code modifiers, and pricing guides for promo products, digitising and DTG. [category](https://shopvox-pro.helpdocs.io/category/rvi1kgda9k-products-pricing)
- Minimum charges, margin targets and rounding rules: not found in public articles (the minimum-charge and margin behaviour is unconfirmed).

## Quote screen flow
- New quote: click the green plus, choose Quote, fill initial details, "Save & Add First Line Item". Then "Add New Line Item", pick product, fill inputs, Save. Roughly 4 screens/dialogs to a first priced line. [help](https://shopvox-pro.helpdocs.io/article/avhotlqqzj-transactions-new-quote)
- Each line has a customer description, a collapsed "Additional Info" area (internal notes, production, design, install, shipping), and per-line or whole-quote file assets. Tax is shown on hover over a "T". [help](https://shopvox-pro.helpdocs.io/article/avhotlqqzj-transactions-new-quote)
- Discounts: only a "Apply Discount Code" menu item is documented; no detail. [help](https://shopvox-pro.helpdocs.io/article/avhotlqqzj-transactions-new-quote)
- Line items can be renamed so the customer PDF and later job titles read clearly. [help](https://shopvox-pro.helpdocs.io/article/x92fvfaaaa-shop-vox-pro-order-to-production-cheat-sheet)

## Quantity breaks and options
- Multiple quantities on one line: enable per product, then add e.g. 1/25/50/75/100, each with its own unit discount % (0/5/10/15/20). Customer sees all on the PDF and picks one; on conversion the shop chooses which quantity becomes the order line. Warned to test with simple products first. [help](https://shopvox-pro.helpdocs.io/article/ypey7v4668-sending-quotes-with-multiple-quanitites-on-a-line-item)
- Good/better/best: no dedicated feature found. The suggested workaround for alternatives (full vs partial wrap) is the "No Total" PDF format so no combined total shows. [help](https://shopvox-pro.helpdocs.io/article/avhotlqqzj-transactions-new-quote)
- Grid pricing covers true quantity-break tables (see notes-signage.md).

## Sending, approval, conversion
- "Send Review Email" gives an online approval page (formats: No Total, Standard, Downpayment Invoice); customer clicks Approve and can pay on the next screen. "Email PDF" is a plain attachment with no online approval. Staff can also approve/reject by hand. [help](https://shopvox-pro.helpdocs.io/article/avhotlqqzj-transactions-new-quote)
- A "Downpayment Invoice" email format suggests deposits are requested at approval (unconfirmed detail on amounts or percentages).
- Online quote review is free on PRO. [blog](https://shopvox.com/online-quote-review-for-your-custom-sign-and-apparel-shop)
- Quote statuses: Draft, Delivered, Pending, Hold (also holds linked jobs), Internally Approved, Expired, Lost, No Charge, Ordered (automatic on conversion). Review statuses: Customer Review, Revise, Approve with Changes, Approved. [help](https://shopvox-pro.helpdocs.io/article/ffdzllzkww-quote-states)
- "Approve with Changes" and "Revise" are customer replies on the online page, so changes come back inside the system rather than by email. [help](https://shopvox-pro.helpdocs.io/article/ffdzllzkww-quote-states)
- Lifecycle: Quote -> Sales Order -> optional Purchasing -> optional Receiving/QC -> Jobs/Production -> Completion -> Invoice. Jobs are created from sales-order lines; deposits/payments taken on the sales order; invoice only after final QC, then posted to accounting. [help](https://shopvox-pro.helpdocs.io/article/x92fvfaaaa-shop-vox-pro-order-to-production-cheat-sheet)
- Terms and Conditions can be attached to quotes (article exists; detail not read). [help](https://shopvox-pro.helpdocs.io/article/jjjq27c5w2-protect-your-bottom-line-with-terms-and-conditions)

## Speed of quoting
- Vendor claims you'll "send more quotes in less time" and can set up in an hour; marketing, not measured. [learn](https://learn.shopvox.com/software-for-sign-shops)
- Real-world: pricing set-up is the slow part. One Signs101 poster says pricing setup takes dedicated time, around 2-4 months; afterwards order entry is fast. [Signs101](https://www.signs101.com/threads/shopvox-vs-corebridge-vs-cyrious.129099)

## Customer complaints
- "extremely difficult to figure out how to price items correctly" (3/5, 2023; still stuck after two years). [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=2)
- "We can't even build pricing, it simply doesn't work." (1/5, 2017). [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=2)
- Quotes not reaching customers: "6 - 7 customers a week not receiving their quotes" (paraphrase of review; email deliverability). [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=2)
- VAT "keeps changing to 0%" on quotes, said to cost money; custom PDFs cost $150 each to change. [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=2)
- "Set up was complex" / initial setup "a lot to get your head wrapped around", mainly materials and products. [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=2)
- Praise: quoting called "extremely efficient" once built, replacing a spreadsheet price book; "quickly and easily" revise quotes and convert to orders. [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=2)
- Most reviews are 2017-2023; none of the quoting complaints are 2025+.

## Shop Builder?
- Searched shopVOX learn pages, Signs101 comparison thread, and general searches for "Shop Builder", "ShopBuilder", "ShopFox". No shopVOX integration, partner or compatibility with anything of that name found. [learn](https://learn.shopvox.com/software-for-sign-shops), [Signs101](https://www.signs101.com/threads/shopvox-vs-corebridge-vs-cyrious.129099)
- shopVOX's documented integrations are accounting (Xero, QuickBooks), Zapier, API/webhooks, Birdeye (reviews), vendor catalogs. [Birdeye](https://birdeye.com/uk/integration/shopvox/), [profile](https://shopvox.com/pricing)
- Guesses (unconfirmed): Eden may mean a different product (Shopify/shop-builder style web store, "Sign Builder"/SignBuilder, or a local AU tool), or "cross-compatible" may refer to import/export of price lists. Ask Eden where he heard it.

## Ideas for SignOff
- Cost+ / Standard / fixed-price choice per sign type: sign shops quote some jobs by cost-plus and others by a known price; keep it as three simple options, not a formula builder.
- Tick-box and slider modifiers on the quote line (double-sided, illuminated, number of colours): fast way to adjust price without new products.
- Multiple quantities on one line with per-quantity discount, customer picks, shop converts the chosen one: suits repeat signage runs (e.g. 1/10/50 real-estate boards).
- "Approve with changes" reply on the online quote/proof page, so edits come back in-app rather than by email.
- Quote status list with Lost/Expired and reasons: lets shops chase and measure win rate.
- Review-before-send "check pricing" preview and rename line titles so the PDF and job title match.
- Warn about email delivery: show "sent / opened / bounced" on quotes, since shopVOX users lose quotes to spam filters.
- Beat their set-up pain: ship pre-priced starter signs and a guided 5-minute first price rather than months of set-up.
- Minimum charge per product and visible margin on the quote (not found at shopVOX): easy win for sign shops that lose money on small jobs. Needs Eden approval if it changes how quotes are priced.
