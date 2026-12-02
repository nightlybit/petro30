# Petro30: from zero to oil & gas pro in 30 days

A sister app to Cyber30, built on the same engine. One app for **Linux** and **Android**, sharing one database.
Goal: understand the whole oil & gas industry end to end, talk like a professional, make good real-life calls,
and **get hired**: pass aptitude tests and win interviews. Tech skills appear as an optional "Tech edge" extra.

## Install (Linux)
```bash
./install.sh
```
Starts the server at login and adds **Petro30** to your app menu. To try without installing:
`python3 server.py` then open http://localhost:8740. (Cyber30 keeps port 8730; both can run together.)

## Use it on the web
The same app is hosted as a static site on Vercel (deploys automatically from `main`). Progress is saved in your
browser; cloud sync works when a `web/config.js` is present (see Cloud sync below).

## What's inside
- **Path**: 30 days + 3 bonus lessons, in 2–4-minute steps: mindset → micro-lessons → deep dives (how it works,
  how a pro thinks, what goes wrong, best practice) → real-world story → spot-the-problem → desk exercise with real
  numbers → Tech edge (optional Python) → quiz → vocabulary → "talk like a pro" drill → journal.
  Week 1 big picture · Week 2 exploration & subsurface · Week 3 production & operations · Week 4 midstream,
  downstream, markets & money · Final stretch HSE, environment, transition, digital, getting hired, capstone.
  Bonus: Python for petroleum data, OT cybersecurity in oil & gas, interview mastery.
- **Practice**: 1,000+ graded questions. General aptitude (numerical, data interpretation, verbal, logical,
  abstract, mechanical, spatial, situational judgement, critical thinking, attention to detail), oil & gas
  technical/HSE/commercial, and interview questions with model answers and grading rubrics. Modes: Quick 10,
  per-category practice, timed tests, four timed mock exams, weak-spots (wrong answers come back until mastered),
  interview drill, and a score history.
- **Field**: branching "you make the call" scenarios based on real events (a kick at 3am, a pipeline pressure
  drop, an oil price crash, a PSC negotiation, an assessment centre, the final interview panel) + the
  **Industry pulse** briefing on current developments.
- **Recall**: spaced-repetition flashcards and a searchable glossary for every term.
- Streaks, XP, levels (Curious Outsider → Industry Expert), reminders, dark/light themes, backup export/import.

## Claude Code helpers
Agents in `.claude/agents/` (each keeps memory in `.claude/agent-memory/`):
- **curriculum-writer** writes/refreshes lessons to `content/CONTENT_SPEC.md`.
- **question-bank-writer** grows and audits the practice bank (`content/BANK_SPEC.md`).
- **interview-coach** runs live mock interviews, grades your answers, remembers your weak spots.
- **scenario-designer** builds field scenarios (`content/SCENARIO_SPEC.md`).
- **industry-analyst** refreshes the Industry pulse from current sources.
- **app-qa** tests the app.

Skills (type them in Claude Code inside this folder): `/mock-interview`, `/aptitude-coach`, `/grow-bank`,
`/new-lesson`, `/new-scenario`, `/refresh-pulse`, `/check-content`, `/build-apk`.

## Cloud sync (optional)
Uses the same Supabase project as Cyber30, in its own table:
1. Run `supabase/schema.sql` in the Supabase SQL editor (creates `petro_records` + `petro_sync`).
2. In Authentication → URL Configuration add redirect URLs `http://localhost:8740/**` and `app.petro30://auth`.
3. `web/config.js` holds the project URL and **publishable** key (`window.PETRO30_CLOUD`).

## Android
```bash
./android/build.sh        # creates Petro30.apk with all content bundled (JDK 17+, Android SDK in ~/Android)
```
Or open the app on your computer → Me → scan the QR code → Chrome menu → Add to Home screen.

## Files
`server.py` server and DB · `web/` app · `content/days/` lessons · `content/bank/` question bank ·
`content/scenarios/` field scenarios · `content/pulse.json` briefing · `scripts/check_content.py` validator ·
`data/` your database and access key (private).
