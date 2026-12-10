---
description: Build the research tasks in TASKS.md one by one (test, review, commit each), skipping anything that needs Eden's OK.
argument-hint: [max tasks, default 6] [time budget in minutes, optional]
---

Build tasks from the `## From research:` sections of TASKS.md, one at a time. Limits from "$ARGUMENTS": first number = max tasks (default 6), second = minutes (no limit if missing).

1. Run `Get-Date` and note the start time in the latest `research/runs/*/run-log.md` under "## Build".
2. Branch: if you're not already on a branch starting `research/`, create `research/<competitor-slug>-features` from the current branch. Never push, never merge, never run `npm run db:push`.
3. Read `research/NEEDS-EDEN.md`. For items Eden marked `[x] yes`, write their tasks into TASKS.md now (under 1 hour each) and set the gap's status to `task`. They're approved, so build them like any other task (a migration Eden approved is fine; still never run `db:push`).
4. Loop until you hit the task or time limit, or run out of research tasks:
   a. Pick the first unchecked task under a `## From research:` heading.
   b. If it hits an "Always stop and ask first" rule and Eden hasn't approved it: don't build it. Move it to NEEDS-EDEN.md, log "skipped: <rule>", go to the next.
   c. Otherwise follow `/next-task` steps 3–6 exactly (build → tester → reviewer → commit + tick). Add a line to PROGRESS.md "Decisions" for each feature built.
   d. If it's still failing after the fix rounds: `git restore` / `git clean` only the files this task changed, log "stuck: <why>", leave it unchecked, go to the next.
   e. Log the result and run `Get-Date`. Don't start a task you can't finish in the time left.
5. At the end, update the gap statuses in FEATURE-GAPS.md and commit.
6. Summary for Eden (under 15 lines): what's built (with the page to look at), what was skipped and why, what's waiting in NEEDS-EDEN.md, the branch name, and the PowerShell command to try it: `npm run dev`.
