---
name: grow-bank
description: Add questions to, or audit, the Petro30 practice bank. Usage - /grow-bank <category> <count> or /grow-bank audit <category>. Use when the user wants more practice questions, harder questions, questions for a specific employer's test style, or reports a wrong answer.
---

# Grow / audit the practice bank

1. Run `python3 scripts/check_content.py` to see current counts per category.
2. Delegate to the `question-bank-writer` agent with the category, count, difficulty and style requested.
   Several categories can run as parallel agents (one per file — never two writers on the same file).
3. A reported wrong answer: re-solve it, fix `answer`/`why` in place (keep the id), and log it in the agent memory.
4. Re-run the checker and report new totals.
