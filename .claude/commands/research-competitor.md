---
description: Deep-research one competitor with parallel agents, then score the gaps against SignOff.
argument-hint: <competitor name> [time budget in minutes, default 120]
---

Research the competitor "$ARGUMENTS" (first word(s) = name; a trailing number = minutes, default 120). Follow `research/CLAUDE.md`.

1. Run `Get-Date` and note the start time. Create `research/runs/<YYYY-MM-DD>-<name-slug>/run-log.md` with the start time and budget. Make `research/competitors/<name-slug>/` with a README brief if it doesn't exist.
2. **Wave 1 (parallel):** start 5 competitor-researcher subagents in ONE message, one angle each:
   1. Product overview, who uses it, pricing and plans, company background.
   2. Quoting, estimating, proofs/drawings and customer approval.
   3. Jobs, scheduling, workshop job cards, installers/site work, mobile app, timesheets.
   4. Materials, stock, purchase orders, invoicing, and the accounting link (Xero/MYOB) in detail.
   5. Customer reviews and complaints (Capterra, G2, GetApp, Product Review, Reddit, app stores) and what people switched from/to.
3. Log each reply's summary in the run log. Read `profile.md`: list rows still "not found" or thin.
4. **Wave 2 (parallel), if time is left:** one researcher per thin area, plus one for "help centre / changelog deep dive" and one for "YouTube demos and webinars: workflow click by click".
5. **Wave 3, if more than 30 minutes is left:** research 2–3 sign-industry tools that do what the competitor doesn't, for comparison (for example shopVOX, Corebridge, Cyrious/ECI, Printavo; pick ones that serve sign shops in Australia/NZ if you can find them). One researcher each, angle "what they do for signage that <competitor> doesn't", notes under `research/competitors/<tool>/`.
6. Before each wave, run `Get-Date`. Don't start a wave you can't finish inside the budget. Stop early if the last wave found nothing new.
7. **Gap analysis:** run the gap-analyst subagent over everything gathered this run.
8. Finish the run log: waves run, files written, top 10 gaps, tasks added to TASKS.md, items added to NEEDS-EDEN.md, what's still unknown.
9. Commit the `research/` folder and TASKS.md: `Research <competitor>: findings and feature gaps`.
10. Give me a plain-language summary (under 15 lines): the 5 biggest things I'm missing, and which ones need my OK.
