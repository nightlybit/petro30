# Petro30 practice bank spec

Purpose: a large, graded practice pool so the learner can pass **any employer's aptitude tests** (SHL, Kenexa,
Cubiks, Talent Q, Saville, Watson-Glaser, Mechanical Reasoning, graduate-trainee tests used by oil companies,
banks, consultancies and engineering firms) and **win interviews** for oil & gas roles.
Most of the bank is **general aptitude, not oil & gas**. Industry questions are a smaller extra.

## Files
One file per category: `content/bank/<category>.json`. `content/bank/index.json` lists the file names (without
`.json`) in display order. Valid JSON. Run `python3 scripts/check_content.py` after every change.

```json
{
  "category": "numerical",
  "title": "Numerical reasoning",
  "group": "Aptitude",          // "Aptitude" | "Industry" | "Interview"
  "about": "1-2 sentences: what this test measures and where employers use it",
  "tips": ["Short exam technique tip", "..."],
  "seconds": 75,                 // default time allowed per question in timed mocks
  "questions": [
    {
      "id": "num-001",           // unique across the whole bank: <prefix>-<3 digits>
      "type": "mcq",
      "level": 1,                // 1 easy, 2 medium, 3 hard (aim ~30% / 45% / 25%)
      "passage": "optional shared text/table for this question (use \n for lines; tables as aligned text)",
      "q": "The question",
      "options": ["A", "B", "C", "D"],   // 3-5 options; True/False/Cannot say questions use exactly those 3
      "answer": 2,               // index of the correct option; vary it evenly
      "why": "Worked solution / explanation (show the working for numbers)",
      "day": 4                   // optional: Petro30 day that teaches the background
    },
    {
      "id": "beh-001",
      "type": "open",            // interview questions (self-graded against a rubric)
      "level": 2,
      "q": "Tell me about a time you had to work with a difficult team member.",
      "asks": "What the interviewer is really testing (1 sentence)",
      "points": ["Rubric point 1 a strong answer includes", "point 2", "point 3", "point 4"],   // 3-6 points
      "model": "A model answer (80-180 words, first person, STAR structure for behavioural)",
      "avoid": "Common mistake that loses marks"
    }
  ]
}
```

## Quality rules
- Every MCQ must have exactly one defensibly correct answer. Double-check every calculation (use python3 to verify).
  Wrong options should be the answers people get from common mistakes.
- Realistic difficulty: match real graduate/experienced-hire tests. Explanations teach the method/shortcut.
- Text only (no images). For abstract/spatial reasoning, represent patterns with letters, numbers, symbols
  (e.g. ▲ ● ■), grids written as text, or clear verbal descriptions of cubes/nets/rotations.
- Mix contexts: business, science, everyday life, engineering, energy. Don't make general aptitude about oil.
- Never copy questions from real published tests. Write original items in the same style.
- Verbal True/False/Cannot Say: answer only from the passage; explain why "Cannot say" when used.
- IDs never change once written (progress is stored by id). Add new questions with new ids.

## Categories, id prefixes and target counts (total >= 1,000)
Aptitude (general)
- numerical (num) 130 · data-interpretation (dat) 80 · verbal (ver) 110 · logical (log) 110 ·
  abstract (abs) 70 · mechanical (mec) 70 · spatial (spa) 40 · situational-judgement (sjt) 60 ·
  critical-thinking (crt) 40 · attention-to-detail (atd) 40
Industry
- tech-upstream (up) 90 · tech-midstream-downstream (dn) 60 · hse-commercial (hsc) 60
Interview (type "open")
- interview-behavioural (beh) 60 · interview-technical (itq) 50 · interview-motivation-commercial (imc) 50
