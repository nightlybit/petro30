# Petro30 field scenario spec

Interactive, branching "you make the call" scenarios based on real events and real industry practice.
5-8 minutes each. The learner plays a role, sees data, picks choices, gets instant feedback and a debrief.

## Files
`content/scenarios/<id>.json` (id: lowercase-with-dashes). `content/scenarios/index.json` is a JSON array of ids.

```json
{
  "id": "kick-at-3am",
  "title": "Kick at 3am",
  "area": "Drilling",
  "after": 12,                         // the Petro30 day it builds on
  "days": [11, 12],                    // days to review afterwards
  "minutes": 7,
  "role": "You are the night-shift driller on a deepwater rig.",
  "setting": "60-120 words setting the scene (place, time, stakes).",
  "start": "n1",
  "nodes": {
    "n1": {
      "title": "optional short heading",
      "text": "40-120 words: what's happening now",
      "data": "optional instrument readings / table / email as plain text lines",
      "choices": [
        { "label": "What you do", "next": "n2", "points": 10, "feedback": "Why this was good/bad, like a mentor would say it (20-60 words)" },
        { "label": "...", "next": "n3", "points": 2, "feedback": "..." }
      ]
    },
    "end-best": { "end": "best", "title": "Outcome title", "text": "60-120 words: consequences" },
    "end-bad":  { "end": "bad",  "title": "...", "text": "..." }
  },
  "debrief": "80-150 words: what a senior professional wants you to learn; the principle behind the best path",
  "real": "40-100 words: the real event(s) or industry practice this is based on (well-documented only)"
}
```

Rules: 3-5 decision points on the best path; 2-4 choices each; points 0-10 (10 = what a top pro does, 0 =
dangerous/costly). At least one "best", one "ok" and one "bad" ending ("end" values: best | ok | bad).
Every `next` must point to an existing node; no loops. Choices must be genuinely tempting (no obviously silly
options). Safety-critical choices reward stopping the job / escalating. Facts must be accurate.
