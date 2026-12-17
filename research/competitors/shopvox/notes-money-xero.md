# shopVOX: money angle (Xero/QuickBooks, invoicing, payments, plans). Checked 2026-12-17

Public pages only. Several help articles are old (Xero ones dated 2020), so treat detail as possibly stale.

## Xero sync: what and how
- Xero App Store (AU) listing: shopVOX "exports invoices into Xero"; accounting integration is in both plans; listed since Aug 2020; 14-day trial. [Xero AU](https://apps.xero.com/!0R2kB/au/app/shopvox)
- Connect from Settings > Accounting via Xero login. Then "Copy from Xero" buttons pull in customers/contacts, sales tax rates and chart of accounts. [help](https://help.shopvox.com/article/tskrt3pzjb-connecting-your-xero-account-to-shop-vox)
- Accounts to mirror: Accounts Receivable, Undeposited Funds, Sales Tax Payable, Income, Cost of Goods Sold. If no Undeposited Funds exists, the guide says to create a bank account for it. [help](https://help.shopvox.com/article/tskrt3pzjb-connecting-your-xero-account-to-shop-vox)
- Each shopVOX product carries an Income account and a COGS account, mapped to Xero accounts (COA mapping screen). [help](https://help.shopvox.com/article/tskrt3pzjb-connecting-your-xero-account-to-shop-vox)
- What gets pushed: new customers, invoices, deposits and payments, sales tax revenue, accounts receivable. [FAQ](https://help.shopvox.com/article/ahy5g1c4zp-xero-accounting-faqs)
- Direction reads as one-way, shopVOX to Xero. Nothing says payments made in Xero flow back (unconfirmed). [FAQ](https://help.shopvox.com/article/ahy5g1c4zp-xero-accounting-faqs)
- Timing is manual: click "Post to Accounting", pick Income or Payments tab, post selected or all. They advise at least weekly. [FAQ](https://help.shopvox.com/article/ahy5g1c4zp-xero-accounting-faqs)
- Only completed and invoiced jobs sync; a sales order with a deposit is not an invoice until the job is done. [help](https://help.shopvox.com/article/tskrt3pzjb-connecting-your-xero-account-to-shop-vox), [cheat sheet](https://shopvox-pro.helpdocs.io/article/x92fvfaaaa-shop-vox-pro-order-to-production-cheat-sheet)
- Not synced: vendor details and vendor expenses/bills (not entered in shopVOX). [FAQ](https://help.shopvox.com/article/ahy5g1c4zp-xero-accounting-faqs)
- Not mentioned anywhere I found: tracking categories, credit notes, purchase orders, items/inventory sync, two-way updates. Treat as not supported (unconfirmed).
- Pricing page says sync can run whenever you like, "most customers do it daily"; still manual. [pricing](https://shopvox.com/pricing)
- Zapier has a Xero + shopVOX connector, but a reviewer says Zapier is not on all plans. [Zapier](https://zapier.com/apps/xero/integrations/shopvox), [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=3)

## QuickBooks sync (the more developed side)
- Invoices go from shopVOX to QuickBooks via a sync queue; synced ones are marked "posted" and listed separately. [help](https://shopvox-pro.helpdocs.io/article/2h9n95bj8p-common-qb-questions)
- Common failure: invoice stuck in queue with the QuickBooks error showing, usually because the customer or tax jurisdiction exists in shopVOX but not QuickBooks. [help](https://shopvox-pro.helpdocs.io/article/2h9n95bj8p-common-qb-questions)
- "Mark as Posted" hides an invoice already entered by hand in QuickBooks, to avoid duplicates. [help](https://shopvox-pro.helpdocs.io/article/2h9n95bj8p-common-qb-questions)
- A separate article exists for QuickBooks Desktop sync errors. [help](https://shopvox-pro.helpdocs.io/article/yfugpu4xat-troubleshooting-common-quick-books-desktop-sync-errors-shop-vox-pro)

## GST / tax and currency
- Non-US accounts need a special flag turned on by shopVOX admin and "Use Tax Codes" ticked. Tax name must match the accounting tax code (VAT, GST, HST). In UK/AU books, receivables are called "Debtors". [help](https://shopvox-pro.helpdocs.io/article/naosp1qu6e-differences-between-usa-quick-books-online-and-non-usa-quick-books-online)
- Tax is stored per line item; older invoices need each line's tax re-saved before they sync with a tax code. That is fiddly. [help](https://shopvox-pro.helpdocs.io/article/naosp1qu6e-differences-between-usa-quick-books-online-and-non-usa-quick-books-online)
- Written for QuickBooks; I found no Xero-specific GST article (unconfirmed how GST maps in Xero). Avalara AvaTax is for US sales tax. [Avalara](https://www.avalara.com/us/en/products/integrations/shopvox.html)
- Multi-currency is a $100/mo PRO add-on, switched on via support. Rates entered by hand, set per customer. The article doesn't say how it syncs to accounting. [help](https://shopvox-pro.helpdocs.io/article/xqxmeoafkw-multiple-currency-how-it-works-and-setting-up), [pricing](https://shopvox.com/pricing)

## Invoicing
- Deposits and payments can be taken on a sales order; you can email an invoice PDF while it stays a sales order. Convert to invoice only when job is 100% complete. [cheat sheet](https://shopvox-pro.helpdocs.io/article/x92fvfaaaa-shop-vox-pro-order-to-production-cheat-sheet)
- Progress (partial) invoices: must be switched on by shopVOX staff. Invoice by selecting finished lines/quantities, or by a percentage. Sales order shows % invoiced and flips to 100% when done. Invoice numbers then stop matching order numbers. [help](https://docs.shopvox.com/article/vboo8zoqez-how-to-create-progress-invoices)
- Statements: not found.
- Refunds and credit memos have a separate article (non-shopVOX Pay route). Credit-note sync to accounting not confirmed. [cheat sheet](https://shopvox-pro.helpdocs.io/article/x92fvfaaaa-shop-vox-pro-order-to-production-cheat-sheet)

## Payments
- shopVOX Pay: card, ACH (US only), terminals (US/Canada only). Image text says "powered by Fullsteam" (processor, from alt text only). Free to use, you pay standard processing fees (interchange-plus or flat). Surcharging, payment links, payouts not stated. [page](https://shopvox.com/shopvox-pay/)
- No sign it is available in Australia: pricing page's shopVOX Pay toggle applies to North American accounts only (unconfirmed for AU). [pricing](https://shopvox.com/pricing)

## Reports
- Dashboards on both plans; a Sales Goals/BI dashboard is mentioned in a testimonial. AR aging, profit by job and commission reports not found in public pages. [pricing](https://shopvox.com/pricing)

## Plans and prices (USD)
- Express $109/mo incl. 1 user, +$29/user; PRO $249/mo incl. 1 user, +$49/user; mobile users $19; PRO onboarding from $499. Express includes quoting, proofing, job management and Xero/QuickBooks. PRO adds CRM, advanced integrations, premium support. [pricing](https://shopvox.com/pricing)
- Add-ons (PRO): API+MCP $99, E-Commerce $199 (+$299 setup), smartWrap $99, Service Jobs $49, Inventory $299 (+$999 setup), Webhooks $250, S3 $50, Multi Currency $100. [pricing](https://shopvox.com/pricing)
- The Xero AU listing shows older prices ($99+$19, $199+$39), so prices rose and the listing is stale. [Xero AU](https://apps.xero.com/!0R2kB/au/app/shopvox)
- No AUD price found. AU/NZ customers pay USD (unconfirmed). Support hours for AU not found; support is by email/chat. [Xero AU](https://apps.xero.com/!0R2kB/au/app/shopvox)
- Xero AU has just one review (5/5, about pricing/quoting, nothing on sync). Weak local presence. [Xero AU](https://apps.xero.com/!0R2kB/au/app/shopvox)

## Customer complaints
- "Integration with Xero is ok but not perfect." (2019) [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=3)
- "Limited reporting and visualization feature as compared to other Software" (2023) [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=3)
- Reporting "could be more flexible" to pull what you need (2019). [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=3)
- "Express is very limited." (2023) [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=3)
- "Cost is a bit high for the additional features needed" (2019) [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=3)
- Zapier not on all tiers (2024). [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=3)
- "Their customer support is horrid." (2024) [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=3)
- Emailed PDF not shown as sent; PDF layout not editable (2019). [Capterra](https://www.capterra.com/p/155218/shopVOX/reviews/?page=3)

## Ideas for SignOff
- Automatic Xero push when a job is invoiced or paid (not a weekly manual "post"). Why: shopVOX makes staff remember; bookkeepers hate stale ledgers. Needs Eden's approval (new API).
- Show sync status on each invoice (posted, failed with plain-English reason, retry). Why: their QuickBooks failures show raw API errors; a busy shop needs "customer missing in Xero, click to create".
- Auto-create the customer and map GST code on first push. Why: the top shopVOX error is a customer or tax code missing on the other side.
- AU-first GST: 10% default, tax per invoice not per line, GST-inclusive/exclusive display. Why: shopVOX needs admin flags and per-line re-saves for non-US tax.
- Deposit-then-balance flow built in: 50% deposit request on proof approval, balance invoice at completion, no support ticket to enable. Why: shopVOX hides progress invoicing behind staff activation.
- Pull payment status back from Xero (two-way) so SignOff shows "paid" on the job. Why: shopVOX appears one-way.
- Quoted-vs-actual profit per job plus simple AR aging on the dashboard. Why: reviewers say reporting is thin.
- AUD pricing, flat fee with all money features included, no paid add-ons for multi-currency or API. Why: shopVOX is USD with a stack of add-ons; weak AU presence (one Xero review).
- Online card payment link on the invoice using an AU processor (Stripe or similar). Why: shopVOX Pay appears US/Canada only. Needs Eden's approval (payments).
