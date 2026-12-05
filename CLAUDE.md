@AGENTS.md

# SignOff project rules
- The owner (Eden) is an apprentice signwriter, not a developer: explain in plain language, give exact Windows PowerShell commands.
- One phase at a time; write tests before code; stop at the end of each phase for Eden's OK.
- Ask before hard-to-undo choices (database structure after Phase 1, paid services, deleting data).
- Keep PROGRESS.md up to date.
- Pricing/material maths lives in `lib/calc/` as pure functions. Money is integer minor units, lengths are mm.
- Every business table has `shop_id` and Row Level Security. Validate every input with Zod.
