---
name: refresh-pulse
description: Refresh the Industry pulse briefing (content/pulse.json) with current oil & gas news — prices, OPEC+, Nigeria/West Africa, LNG, projects, M&A, transition. Use weekly, before an interview (commercial awareness), or when the user asks "what's happening in oil and gas".
---

# Refresh industry pulse

1. Delegate to the `industry-analyst` agent (it uses web sources and its memory to add only what's new).
2. Run `python3 scripts/check_content.py`.
3. Give the user a 5-bullet spoken-style summary they could use in an interview ("Recently I've been following...").
