# Petro30 content spec

Learner: a programmer/tech person who knows **nothing** about oil and gas. Goal after 30 days: get hired into the industry (pass aptitude tests and interviews) and understand the
whole industry end to end (from rocks to refined products to markets), think like an industry professional,
speak the vocabulary confidently with engineers, geoscientists, traders and managers, make sound judgement
calls in real-life situations, and know how to use tech skills to stand out in the field.

The course is about **the industry itself**, not about tech. Tech appears only as an optional "Tech edge"
extra at the end of each day (and on Days 28 and 31-32).

## Style rules (very important)
- Write for a smart layman. Every industry word is explained the first time, with an everyday analogy
  (kitchens, sponges, straws, plumbing, bank accounts, traffic, cooking, savings...).
- Bite-sized: each card body is 40-110 words. Short sentences. No walls of text.
- Always teach the *why* and *how professionals think*, not only the *what*. Numbers matter in this industry:
  give realistic orders of magnitude (e.g. "a big deepwater well can cost US$100-200 million").
- Real life first: every day is anchored in real situations, real companies, real places and real incidents.
- Global view with strong examples from major producing regions: USA (Permian, Gulf of Mexico), Middle East
  (Saudi Aramco, Ghawar, Qatar LNG), North Sea (Norway, UK), Brazil (pre-salt), West Africa (Nigeria: NNPC,
  Bonga, Niger Delta, NLNG, Dangote refinery, PIA 2021; Angola), Russia, Guyana, etc.
- Accurate. Do not invent companies, incidents, numbers, regulations or quotes. Real-world stories must be
  well-documented public events, e.g. Deepwater Horizon/Macondo 2010, Piper Alpha 1988, Texas City refinery 2005,
  Exxon Valdez 1989, Shell reserves restatement 2004, Colonial Pipeline 2021, negative WTI April 2020,
  Ghawar discovery 1948, Spindletop 1901, Drake well 1859, Bonga FPSO 2005 / Bonga oil spill 2011,
  UNEP Ogoniland report 2011, Guyana Liza discovery 2015, Groningen earthquakes, 1973 oil embargo, Brent/WTI
  history. When a number varies by source or year, say "about" and give the year.
- Prices, production figures and company facts date quickly: give a year ("in 2024, about ...") and prefer
  stable facts. Never present a figure as "today's".
- Safety: describe hazards to teach prevention. Labs are desk exercises (calculations, reading public data,
  maps, documents): never ask the learner to handle chemicals, visit sites, or do anything physically risky.
- Light markdown allowed inside strings: **bold**, `code`, and line breaks as \n. No HTML.

## File format
One file per day: `content/days/dayNN.json` (two digits, e.g. day07.json). Must be valid JSON
(`python3 -m json.tool FILE > /dev/null`). Study `content/days/day01.json` as the gold-standard example.

```json
{
  "day": 7,
  "week": 2,
  "title": "Short catchy title",
  "theme": "Skill area (e.g. Geology, Drilling, Markets, Safety)",
  "minutes": 45,
  "mindset": "One sentence: the mental shift for today (e.g. 'A reservoir is not an underground lake - it is a sponge of rock')",
  "cards": [
    { "title": "Card title", "body": "40-110 words, layman, with an analogy." }
  ],
  "dives": [
    {
      "name": "Process / technology / concept name",
      "analogy": "Everyday analogy in 1-2 sentences",
      "how": ["Step 1 of how it really works", "Step 2", "Step 3"],
      "thinking": "How a seasoned pro thinks about it: what they look at first, what question they ask, the rule of thumb they use",
      "risks": "What goes wrong in real life: failure modes, warning signs, costly mistakes",
      "best": "Best practice: how good operators manage it"
    }
  ],
  "story": { "title": "Real event name + year", "body": "60-120 words: what happened, why, and the lesson the industry took from it." },
  "hunt": "A 'spot the problem' real-life scenario (60-120 words): a field report, a deal, a meeting, a data sheet with something wrong. Ask 'What is the problem?' Then 'Answer:' with the explanation.",
  "lab": {
    "title": "Desk exercise title",
    "goal": "What you will be able to do",
    "steps": ["Plain step", "Plain step"],
    "numbers": [ { "label": "What we are calculating", "calc": "200 m x 1,000 m x 30 m x 0.2 x 0.75 ...", "explain": "What each part means, and the result in plain words" } ],
    "answer": "The worked answer / what you should have found"
  },
  "tech": {
    "title": "Tech edge: short title",
    "why": "40-90 words: how a programmer can use this day's topic to stand out (real tools, real jobs, real data sources)",
    "lang": "python",
    "code": "short runnable snippet (<= 25 lines, standard library or numpy/pandas/matplotlib only)",
    "explain": "What the code does and how to extend it"
  },
  "terms": [ { "term": "API gravity", "def": "Layman definition (1-2 sentences)", "use": "Example sentence a pro would say in a meeting" } ],
  "quiz": [ { "q": "Question", "options": ["A", "B", "C", "D"], "answer": 0, "why": "Why that is correct" } ],
  "talk": { "scenario": "A manager / engineer / investor / interviewer asks you X", "model": "A model professional answer (3-5 sentences) using today's terms" },
  "reflect": "Journal question to answer in your own words"
}
```

Counts per day: 5-7 cards, 1-3 dives, 1 story, 1 hunt, 1 lab (2-6 steps, 1-4 numbers; numbers may be [] on
purely conceptual days), 1 tech, 5-7 terms, 4-5 quiz questions (vary the correct answer index; make wrong
options plausible), 1 talk, 1 reflect. Quiz questions test understanding and judgement, not trivia.
Terms must be unique across the course (check other days before adding a term; Recall uses term as its key).

## Tech edge rules
- Code must actually run with Python 3 and only the standard library or numpy/pandas/matplotlib.
  Test it: save to a temp file and run it before writing it into the lesson.
- Use real formulas (volumetrics, Arps decline, NPV, unit conversion, nodal-style curves...) and real public
  data sources by name where useful (EIA, Norwegian Offshore Directorate (Sodir) FactPages, UK NSTA, Equinor's Volve open dataset,
  Texas RRC, NUPRC/NNPC reports, OPEC MOMR, IEA). Do not invent URLs; name the source instead.
- Mention real jobs/tools where honest: petroleum data analyst, production engineer who codes, Petrel/Eclipse/
  OSDU, SCADA/OT, Spotfire/Power BI, digital twin teams.

## 30-day outline
Week 1 - The big picture
1. Why oil & gas runs the world: what hydrocarbons are, energy mix, upstream/midstream/downstream, who's who of jobs
2. Where oil comes from: petroleum system (source rock, maturation, migration, reservoir, trap, seal), geological time
3. Rocks & fluids: porosity, permeability, saturation, oil/gas/condensate, API gravity, sweet vs sour, GOR, benchmarks' quality
4. Speaking in numbers: barrels, bbl/d, scf, Mcf, MMBtu, boe, tonnes, unit conversions, back-of-the-envelope math
5. Who's who: IOCs, NOCs, independents, service companies, OPEC+, regulators (NUPRC, NMDPRA, BSEE, NSTA...), how money flows
6. The life of a field: licence -> exploration -> appraisal -> FID -> development -> production -> decommissioning; stage gates
Week 2 - Finding it (exploration & subsurface)
7. Exploration & seismic: play/lead/prospect, seismic acquisition and interpretation, chance of success, dry holes
8. Well logs & formation evaluation: mud logging, gamma ray, resistivity, density/neutron, cores, pay zones
9. How much is there? Volumetrics (STOIIP/GIIP), recovery factor, PRMS 1P/2P/3P, reserves vs resources, Shell 2004
10. Reservoir engineering: pressure, drive mechanisms, decline curves, material balance idea, reservoir simulation
11. Drilling 101: rigs (land, jackup, semisub, drillship), drill string, bits, mud, casing & cementing, well design, costs
12. Well control: kicks, blowouts, BOP, barriers, mud weight window; Deepwater Horizon/Macondo
Week 3 - Getting it out (production & operations)
13. Completions & well integrity: perforating, sand control, tubing, packers, smart wells, workovers
14. Unconventionals: shale, horizontal drilling, hydraulic fracturing, the US shale revolution, debates
15. Production engineering: artificial lift (ESP, rod pump, gas lift), well testing, flow assurance (wax, hydrates)
16. Improved & enhanced recovery: waterflood, gas injection, EOR (CO2, thermal, chemical)
17. Offshore & deepwater: platforms, FPSOs, subsea systems, Bonga, Brazil pre-salt, Guyana
18. Surface facilities: separation, oil/gas/water treatment, produced water, gas flaring and venting
Week 4 - Moving, transforming & selling (midstream, downstream, money)
19. Pipelines & midstream: pipelines, pigging, integrity, leak detection, storage, terminals, crude theft & bunkering
20. Natural gas & LNG: gas value chain, processing, liquefaction, shipping, regas; NLNG, Qatar; gas-to-power
21. Refining: distillation, cracking, reforming, complexity, crack spreads; Dangote refinery
22. Products, petrochemicals & retail: fuel specs, plastics value chain, marketing, subsidies
23. Oil markets & trading: physical vs paper, Brent/WTI, futures, contango/backwardation, OPEC+, April 2020 negative WTI
24. Project economics & contracts: capex/opex, NPV, IRR, breakeven, fiscal regimes (concession, PSC), JOAs, PIA 2021
Week 5 - The professional's view
25. HSE & process safety: hazards, barriers, Swiss cheese, bow-tie, permit to work; Piper Alpha, Texas City
26. Environment & communities: spills, Niger Delta & Ogoniland, methane, regulation, ESG, social licence
27. The energy transition: CCS, hydrogen, methane cuts, electrification, how companies are adapting, careers
28. The digital oilfield: sensors, SCADA/OT, digital twins, AI in subsurface and production, OT cyber (Colonial Pipeline)
29. Getting in: roles & career paths, graduate programmes, CVs, aptitude tests (numerical, verbal, logical, mechanical) and how to beat them
30. Capstone: evaluate a field end to end (geology -> volumes -> wells -> facilities -> economics -> risks) + mock interview + your roadmap
Bonus (open anytime)
31. Tech edge toolkit: Python for petroleum data (decline curves, well logs, production dashboards, open datasets)
32. Securing the oilfield: OT/ICS cybersecurity in oil & gas (Triton/Trisis 2017, Colonial Pipeline 2021) - where cyber meets energy
33. Interview mastery: behavioural (STAR), technical, HSE, commercial-awareness and case questions; assessment centres; how to stay calm and win
