# Research rules

Loaded when working in `research/`. The root CLAUDE.md still applies.

## Purpose
Study competing and similar apps (sign-industry and proofing software), find what SignOff is missing, and turn the best gaps into small TASKS.md tasks.

## Where things go
- `competitors/<name>/profile.md`: one per product, from `_templates/competitor-profile.md`.
- `competitors/<name>/notes-<angle>.md`: raw findings from each researcher, with a source URL on every claim.
- `FEATURE-GAPS.md`: the master gap list (one row per gap, scored). Only the gap-analyst and the orchestrator edit it.
- `NEEDS-EDEN.md`: gaps that hit an "Always stop and ask first" rule. Eden ticks them yes/no.
- `runs/<YYYY-MM-DD>-<name>/run-log.md`: start time, each wave, what was built, what was skipped and why.

## Research rules
- Public pages only: the product's website, help centre, pricing page, Xero App Store listing, review sites (Capterra, G2, GetApp, Product Review), YouTube demos, forums, Reddit, Facebook pages that open without login.
- Never sign up, start a trial, book a demo, fill in a form, log in, or download installers.
- Every claim gets a source URL. Mark anything guessed as `(unconfirmed)`.
- Summarise in your own words. No copying their text, screenshots or help articles. Short quotes (under 15 words) only for customer review complaints, with the source.
- Note what customers *complain about* as carefully as features: complaints are our openings.
- Write findings to files as you go. Reply to the orchestrator with a 10-line summary, not the full notes.

## Gap scoring (FEATURE-GAPS.md)
- **Value to a sign shop** 1–5 (5 = saves time on every job or wins work).
- **Effort** S (under 1 hour) / M (1–3 hours, split into tasks) / L (more, needs a plan).
- **Sign fit**: does it make sense for signage specifically, not just shopfitting?
- **Gate**: `AUTO` if it breaks no "Always stop and ask first" rule; otherwise `EDEN` with the rule it hits (new table/column, new dependency, new API or paid service such as Xero, pricing/rounding change, login/accounts/payments, data change).
- Rank by value ÷ effort. Ignore anything SignOff already does: check PROGRESS.md and the code first.

## Turning gaps into tasks
- Only `AUTO` gaps become TASKS.md tasks automatically, each under about 1 hour, under the heading `## From research: <competitor>`.
- `EDEN` gaps go to NEEDS-EDEN.md with a 3-line plain-language pitch: what it is, why a sign shop wants it, what needs approving.
