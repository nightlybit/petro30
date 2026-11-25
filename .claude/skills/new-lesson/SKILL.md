---
name: new-lesson
description: Write, rewrite or improve a Petro30 day lesson. Usage - /new-lesson <day number> [what to change]. Use when a day is missing, confusing, outdated, or needs a better real-world example.
---

# New / refreshed lesson

1. Delegate to the `curriculum-writer` agent with the day number and the user's request.
2. Afterwards run `python3 scripts/check_content.py` and report what changed (cards, story, tech edge).
3. If the server is running, the change is live after a reload; for the APK, rebuild with the `build-apk` skill.
