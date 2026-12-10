# Competitor research

This folder is where agents study other apps (sign-industry and proofing software) and work out what SignOff should add.

## How a run works
1. **Research (about 2 hours).** Up to 5 research agents at a time read the competitor's website, help pages, Xero listing, reviews and demo videos. Each writes notes with a link for every fact.
2. **Gap check.** Another agent compares those notes with what SignOff already does and scores each missing feature: how much it helps a sign shop, how big the job is, and whether it needs your OK.
3. **Build.** Small, safe features become tasks in TASKS.md and get built one at a time, each one tested, reviewed and committed, on its own branch (`research/...`). Nothing goes live on its own.
4. **Your turn.** Anything bigger (new database tables, Xero connection, pricing changes) waits in `NEEDS-EDEN.md` for you to tick yes or no.

## Start a run
Paste the prompt in `RUN-PROMPT.md` into a new Claude Code session in this project.

Or run the steps yourself in a session:
- `/research-competitor "Sign OS" 120`: research only (120 = minutes).
- `/build-from-research 8`: build up to 8 of the safe tasks.

## What to look at afterwards
- `competitors/<app>/profile.md`: what each app does, area by area (e.g. `competitors/sign-os/profile.md`).
- `FEATURE-GAPS.md`: everything SignOff is missing, best ideas first.
- `NEEDS-EDEN.md`: tick yes/no, then run `/build-from-research` again.
- `runs/`: a log of each run (what was searched, built, skipped).

## Try the built features
```powershell
cd $HOME\Documents\signoff
```
```powershell
git checkout research/sign-industry-features
```
```powershell
npm run dev
```
Then open http://localhost:3000. To go back: `git checkout agent-workflow-setup`.
