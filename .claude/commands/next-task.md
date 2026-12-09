---
description: Build the next unchecked task from TASKS.md, test, review, commit, stop.
argument-hint: [task name, optional]
---

Do exactly one task, then stop.

1. Read TASKS.md. Pick the task named here: "$ARGUMENTS". If that's empty, pick the first unchecked task.
2. If the task hits an "Always stop and ask first" rule in CLAUDE.md, stop and ask me before writing any code.
3. Build it. Touch only the files it needs.
4. Use the tester subagent. If it says FAIL, fix and retest: max 2 rounds. Still failing → stop and tell me what's stuck.
5. Use the reviewer subagent. Fix any FAIL items: max 1 round.
6. Commit with a short clear message. Tick the task off in TASKS.md (in the same commit). Give me a 3-line summary:
   - What changed
   - Test result
   - Anything I should check
7. Stop. Don't start the next task.
