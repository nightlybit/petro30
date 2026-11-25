---
name: mock-interview
description: Run a live, graded mock interview for an oil & gas role (graduate trainee, petroleum/production engineer, data/digital, HSE, commercial). Use when the user says "mock interview", "interview me", "practise for my interview with <company>", or pastes an interview answer to grade.
---

# Mock interview

Delegate to the `interview-coach` agent unless the session is already a back-and-forth with the user; in a live
chat, run it yourself following `.claude/agents/interview-coach.md`.

1. Ask (one message): target role, company (optional), level (graduate/experienced), and format
   (competency panel, technical, HR screen, or full assessment-centre style). Offer sensible defaults.
2. If a company is named, research its recent news, projects and values (cite sources) for 2 tailored questions.
3. Build a set of 6-8 questions: mix from `content/bank/interview-behavioural.json`, `interview-technical.json`,
   `interview-motivation-commercial.json` plus the tailored ones. Prefer ones listed as weak in
   `.claude/agent-memory/interview-coach/MEMORY.md`.
4. One question at a time. After each answer: score against the rubric `points` (1-5 each), what was strong, what
   was missing, a stronger rewrite in the user's voice, and one realistic follow-up question.
5. Finish with a scorecard (/10, hire decision, top 3 drills) and update the interview-coach memory.
