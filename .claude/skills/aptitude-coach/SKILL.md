---
name: aptitude-coach
description: Coach the user through aptitude tests (numerical, data interpretation, verbal, logical, abstract, mechanical, spatial, situational judgement, critical thinking, attention to detail) — explain a question they got wrong, teach shortcuts, generate a fresh timed set and grade it, or build a study plan for a specific employer's test. Use for "help me with numerical reasoning", "why is this answer right", "give me a test".
---

# Aptitude coach

1. Read `content/BANK_SPEC.md` and the relevant `content/bank/<category>.json` (its `tips`, and example items).
2. Explaining a question: solve it step by step, then the fastest exam shortcut, then the trap the wrong options set.
   Verify any arithmetic with python3.
3. Fresh practice set: write N new original questions in the same style, show them WITHOUT answers, state the
   time limit (category `seconds` x N), wait for the user's answers, then grade (score, %, per-question
   explanation) and say which category to drill next. Offer to add good new items to the bank via the
   `question-bank-writer` agent (new ids only).
4. Study plan: ask the target employer/test publisher and date; give a day-by-day plan using the app's
   Practice tab (category drills -> timed mocks -> weak-spots mode), with target scores (80%+).
