---
name: check-content
description: Validate all Petro30 content (lessons, scenarios, question bank, pulse) and report counts and problems. Use after any content change or before building a release.
---

# Check content

Run `python3 scripts/check_content.py` from the project root. Summarise: days present, scenarios, bank total per
category (target >= 1,000), answer-position balance, and every problem. Fix simple JSON/format problems directly;
send factual or answer-key problems to the right agent (curriculum-writer, scenario-designer, question-bank-writer).
