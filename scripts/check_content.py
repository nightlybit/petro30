"""Validate Petro30 content: lessons, field scenarios, practice bank, pulse.
Usage: python3 scripts/check_content.py"""
import json, os, sys, collections
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "content")
TOTAL = 33
problems = []
def load(p):
    try:
        return json.load(open(p, encoding="utf-8"))
    except (OSError, ValueError) as e:
        problems.append(f"{os.path.relpath(p, ROOT)}: invalid JSON {e}"); return None

# ---- lessons
present, terms = [], collections.defaultdict(list)
for n in range(1, TOTAL + 1):
    p = os.path.join(ROOT, "days", f"day{n:02d}.json")
    if not os.path.exists(p): continue
    present.append(n); d = load(p)
    if d is None: continue
    t = f"day{n:02d}"
    need = ["day", "title", "theme", "mindset", "cards", "dives", "story", "hunt", "lab", "tech", "terms", "quiz", "talk", "reflect"]
    problems += [f"{t}: missing {k}" for k in need if not d.get(k)]
    if d.get("day") != n: problems.append(f"{t}: 'day' field is {d.get('day')}")
    if not 5 <= len(d.get("cards", [])) <= 7: problems.append(f"{t}: {len(d.get('cards', []))} cards (want 5-7)")
    for i, c in enumerate(d.get("cards", [])):
        w = len(str(c.get("body", "")).split())
        if w > 130: problems.append(f"{t}: card {i+1} is {w} words (keep it bite-sized)")
    for a in d.get("dives", []) or []:
        problems += [f"{t}: dive '{a.get('name')}' missing {k}" for k in ("analogy", "how", "thinking", "risks", "best") if not a.get(k)]
    if "Answer:" not in str(d.get("hunt", "")): problems.append(f"{t}: hunt has no 'Answer:'")
    for i, q in enumerate(d.get("quiz", [])):
        if not isinstance(q.get("answer"), int) or not 0 <= q["answer"] < len(q.get("options", [])):
            problems.append(f"{t}: quiz {i+1} answer index out of range")
    for x in d.get("terms", []): terms[x.get("term", "").strip().lower()].append(n)
dups = {k: v for k, v in terms.items() if len(v) > 1}
problems += [f"term '{k}' appears on days {v} (Recall needs unique terms)" for k, v in dups.items()]
missing = [n for n in range(1, TOTAL + 1) if n not in present]
print(f"Lessons: {len(present)}/{TOTAL} days present" + (f"; missing: {missing}" if missing else ""))

# ---- scenarios
sdir = os.path.join(ROOT, "scenarios"); idx = load(os.path.join(sdir, "index.json")) if os.path.exists(os.path.join(sdir, "index.json")) else []
for sid in idx or []:
    s = load(os.path.join(sdir, f"{sid}.json")) if os.path.exists(os.path.join(sdir, f"{sid}.json")) else None
    if s is None: problems.append(f"scenario {sid}: file missing or invalid"); continue
    nodes = s.get("nodes", {})
    problems += [f"scenario {sid}: missing {k}" for k in ("title", "role", "setting", "start", "nodes", "debrief") if not s.get(k)]
    if s.get("start") not in nodes: problems.append(f"scenario {sid}: start node missing")
    ends = {v.get("end") for v in nodes.values() if v.get("end")}
    if not {"best", "bad"} <= ends: problems.append(f"scenario {sid}: needs at least a 'best' and a 'bad' ending")
    for nid, v in nodes.items():
        for c in v.get("choices", []):
            if c.get("next") not in nodes: problems.append(f"scenario {sid}: {nid} -> '{c.get('next')}' does not exist")
            if not isinstance(c.get("points"), int) or not 0 <= c["points"] <= 10: problems.append(f"scenario {sid}: {nid} points must be 0-10")
        if not v.get("end") and not v.get("choices"): problems.append(f"scenario {sid}: {nid} has no choices and no end")
    def cyc(n, stack):
        if n in stack: return True
        return any(cyc(c.get("next"), stack | {n}) for c in nodes.get(n, {}).get("choices", []) if c.get("next") in nodes)
    if s.get("start") in nodes and cyc(s["start"], frozenset()): problems.append(f"scenario {sid}: has a loop")
print(f"Scenarios: {len(idx or [])}")

# ---- practice bank
bdir = os.path.join(ROOT, "bank"); bidx = load(os.path.join(bdir, "index.json")) if os.path.exists(os.path.join(bdir, "index.json")) else []
ids, counts, total, answers = set(), {}, 0, collections.Counter()
for cat in bidx or []:
    b = load(os.path.join(bdir, f"{cat}.json")) if os.path.exists(os.path.join(bdir, f"{cat}.json")) else None
    if b is None: problems.append(f"bank {cat}: file missing or invalid"); continue
    if b.get("group") not in ("Aptitude", "Industry", "Interview"): problems.append(f"bank {cat}: bad group")
    qs = b.get("questions", []); counts[cat] = len(qs); total += len(qs)
    for q in qs:
        qid = q.get("id"); tag = f"bank {cat} {qid}"
        if not qid or qid in ids: problems.append(f"{tag}: missing or duplicate id")
        ids.add(qid)
        if not q.get("q"): problems.append(f"{tag}: no question text")
        if q.get("type") == "mcq":
            o = q.get("options", [])
            if not 2 <= len(o) <= 5 or len(set(map(str, o))) != len(o): problems.append(f"{tag}: needs 2-5 distinct options")
            if not isinstance(q.get("answer"), int) or not 0 <= q["answer"] < len(o): problems.append(f"{tag}: answer index out of range")
            else: answers[q["answer"]] += 1
            if not q.get("why"): problems.append(f"{tag}: no explanation")
        elif q.get("type") == "open":
            if not q.get("model") or not 3 <= len(q.get("points", [])) <= 6: problems.append(f"{tag}: open question needs model + 3-6 points")
        else: problems.append(f"{tag}: type must be mcq or open")
print(f"Practice bank: {total} questions in {len(counts)} categories " + ", ".join(f"{k}={v}" for k, v in counts.items()))
if answers: print("  correct-answer positions: " + ", ".join(f"{'ABCDE'[k]}={v}" for k, v in sorted(answers.items())))

# ---- pulse
pp = os.path.join(ROOT, "pulse.json")
if os.path.exists(pp):
    pu = load(pp)
    if pu is not None: print(f"Pulse: {len(pu.get('items', []))} items, updated {pu.get('updated')}")

print("\n".join(problems) or "No problems found.")
sys.exit(1 if problems else 0)
