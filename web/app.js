"use strict";
/* Petro30 — 30 days from zero to oil & gas pro. One app for Linux and Android. Progress lives on
   the device and is synced (last-write-wins) to your computer's SQLite database and, optionally, the cloud. */

// ------------------------------------------------------------ helpers
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const md = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
const pad = (n) => String(n).padStart(2, "0");
const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return today(d); };
const nowS = () => Date.now() / 1000;
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const lsDel = (k) => { try { localStorage.removeItem(k); } catch {} };
const lsJSON = (k) => { try { return JSON.parse(lsGet(k)); } catch { return null; } };
const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const X_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`;

function toast(msg, ms = 2600) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), ms);
}
function confetti() {
  const colors = ["#f4a261", "#e9c46a", "#2a9d8f", "#4cc9f0", "#e76f51"];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement("i"); c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw"; c.style.background = colors[i % colors.length];
    c.style.animationDuration = 1.8 + Math.random() * 1.8 + "s"; c.style.animationDelay = Math.random() * 0.4 + "s";
    document.body.appendChild(c); setTimeout(() => c.remove(), 4200);
  }
}

// ------------------------------------------------------------ curriculum map
const TOTAL = 33; // 30 days + 3 bonus lessons
const WEEKS = [
  [1, 6, "Week 1 · The big picture"], [7, 12, "Week 2 · Finding it: exploration & subsurface"],
  [13, 18, "Week 3 · Getting it out: production & operations"], [19, 24, "Week 4 · Moving, transforming & selling"],
  [25, 30, "Final stretch · The professional's view"],
  [31, 33, "Bonus · Tech edge & interview mastery (open anytime)"],
];
const PLANNED = {
  1: "Why oil & gas runs the world", 2: "Where oil comes from", 3: "Rocks & fluids", 4: "Speaking in numbers",
  5: "Who's who in the industry", 6: "The life of a field", 7: "Exploration & seismic", 8: "Well logs & formation evaluation",
  9: "How much is there? Reserves", 10: "Reservoir engineering", 11: "Drilling 101", 12: "Well control & blowouts",
  13: "Completions & well integrity", 14: "Shale & fracking", 15: "Production engineering", 16: "Improved & enhanced recovery",
  17: "Offshore & deepwater", 18: "Surface facilities", 19: "Pipelines & midstream", 20: "Natural gas & LNG",
  21: "Refining", 22: "Products, petrochemicals & retail", 23: "Oil markets & trading", 24: "Project economics & contracts",
  25: "HSE & process safety", 26: "Environment & communities", 27: "The energy transition", 28: "The digital oilfield",
  29: "Getting in: careers & aptitude tests", 30: "Capstone: evaluate a field + mock interview", 31: "Python for petroleum data", 32: "Securing the oilfield (OT cyber)", 33: "Interview mastery",
};
const LEVELS = [[0, "Curious Outsider"], [400, "Roughneck"], [1200, "Field Trainee"], [2500, "Junior Engineer"], [4200, "Asset Analyst"], [6500, "Industry Expert"]];

// ------------------------------------------------------------ local state + sync
const PK = { kv: "key", progress: "id", quiz: "day", journal: "day", flash: "term", activity: "date", scen: "id", qa: "id", tests: "id" };
const S = lsJSON("p30state") || {};
for (const t in PK) S[t] = S[t] || {};
const save = () => lsSet("p30state", JSON.stringify(S));
const kv = (k, d = "") => (S.kv[k] && S.kv[k].value != null && S.kv[k].value !== "" ? S.kv[k].value : d);
function put(table, rec) {
  rec.updated = nowS(); S[table][rec[PK[table]]] = rec;
  if (table !== "kv" && table !== "activity") { const d = today(); if (!S.activity[d]) S.activity[d] = { date: d, updated: nowS() }; NATIVE && NATIVE.markActive(d); }
  save(); queueSync(); renderStats();
}
const setKV = (key, value) => put("kv", { key, value });

let needKey = false, syncT, lastErr = "";
const queueSync = () => { clearTimeout(syncT); syncT = setTimeout(sync, 700); };

// Android app: lessons are bundled in the APK; outside requests go through the native bridge.
const NATIVE = window.Petro30Native || null;

// The computer's own server: desktop app, desktop reminders (not used by the APK).
async function api(path, opts = {}) {
  if (NATIVE) throw new Error("Not available in the Android app");
  const key = lsGet("p30key");
  const r = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", ...(key ? { "X-Key": key } : {}) } });
  if (r.status === 401) { needKey = true; throw new Error("Access key needed"); }
  if (!r.ok) throw new Error("HTTP " + r.status);
  needKey = false; return r.json();
}

// ---- cloud sync (Supabase). URL + publishable key come from web/config.js; your data is protected by sign-in + row-level security.
const CFG = window.PETRO30_CLOUD;
const CLOUD = CFG && CFG.url && CFG.key ? CFG : null;
let auth = lsJSON("p30auth");
async function authCall(path, body) {
  const r = await fetch(`${CLOUD.url}/auth/v1/${path}`, { method: "POST", headers: { apikey: CLOUD.key, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.msg || j.error_description || j.message || `Sign-in failed (${r.status})`);
  return j;
}
function saveAuth(j) {
  auth = { access: j.access_token, refresh: j.refresh_token, exp: j.expires_at || nowS() + (j.expires_in || 3600), email: (j.user && j.user.email) || (auth && auth.email) };
  lsSet("p30auth", JSON.stringify(auth));
}
function signOut() { auth = null; lsDel("p30auth"); }
const REDIRECT = NATIVE ? "app.petro30://auth" : location.origin + "/";
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function googleSignIn() {
  if (!window.crypto || !crypto.subtle) return toast("Open the app on your computer (localhost) or the Android app to sign in", 5000);
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  lsSet("p30pkce", verifier);
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const url = `${CLOUD.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(REDIRECT)}&code_challenge=${challenge}&code_challenge_method=s256`;
  if (NATIVE) NATIVE.openExternal(url); // Google blocks sign-in inside app WebViews, so use the real browser
  else location.href = url;
}
async function finishSignIn(code, err) {
  if (err) throw new Error(err);
  const verifier = lsGet("p30pkce"); lsDel("p30pkce");
  if (!code || !verifier) throw new Error("Sign-in expired — tap Continue with Google again");
  saveAuth(await authCall("token?grant_type=pkce", { auth_code: code, code_verifier: verifier }));
}
window.__c30auth = async (code, err) => { // called by the Android app after Google sign-in
  try { await finishSignIn(code, err); await sync(); toast("Signed in with Google ✓"); }
  catch (e) { toast(e.message, 6000); }
  location.hash = "#/me"; route();
};
const nativeCalls = {};
window.__c30cb = (id, status, text) => { const f = nativeCalls[id]; delete nativeCalls[id]; if (f) f(status, text); };
async function token() {
  if (!auth) return null;
  if (auth.exp - nowS() < 90) {
    try { saveAuth(await authCall("token?grant_type=refresh_token", { refresh_token: auth.refresh })); }
    catch (e) { if (navigator.onLine !== false && /invalid|not found|revoked|expired/i.test(e.message)) signOut(); return null; }
  }
  return auth.access;
}
async function cloudSync() {
  if (!CLOUD) return null;
  const t = await token(); if (!t) return null;
  const items = [];
  for (const tb in PK) for (const rec of Object.values(S[tb])) items.push({ tbl: tb, pk: String(rec[PK[tb]]), data: rec, updated: rec.updated || 0 });
  const r = await fetch(`${CLOUD.url}/rest/v1/rpc/petro_sync`, { method: "POST", headers: { apikey: CLOUD.key, Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify({ items }) });
  if (r.status === 404) throw new Error("Cloud not set up yet: run supabase/schema.sql in your Supabase SQL editor");
  if (!r.ok) throw new Error(`Cloud sync failed (${r.status})`);
  const out = {}; for (const tb in PK) out[tb] = [];
  for (const row of await r.json()) if (out[row.tbl]) out[row.tbl].push({ ...row.data, updated: row.updated });
  return out;
}
function mergeIn(srv) {
  let changed = false;
  for (const t in PK) for (const rec of (srv && srv[t]) || []) {
    const k = rec[PK[t]], cur = S[t][k];
    if (k != null && (!cur || rec.updated > (cur.updated || 0))) { S[t][k] = rec; changed = true; }
  }
  return changed;
}
const stateBody = () => { const b = {}; for (const t in PK) b[t] = Object.values(S[t]); return JSON.stringify(b); };
async function sync() {
  const dot = $("#syncDot");
  let changed = false, localOk = false, cloudOk = false;
  lastErr = "";
  if (!NATIVE) { try { changed = mergeIn(await api("/api/sync", { method: "POST", body: stateBody() })) || changed; localOk = true; } catch {} }
  try {
    const c = await cloudSync();
    if (c) { changed = mergeIn(c) || changed; cloudOk = true; if (localOk) api("/api/sync", { method: "POST", body: stateBody() }).catch(() => {}); }
  } catch (e) { lastErr = e.message; }
  save();
  const ok = cloudOk || (localOk && !(CLOUD && auth));
  dot.className = "sync-dot " + (ok ? "ok" : "off");
  dot.title = cloudOk ? `Synced to the cloud as ${auth.email}` : localOk ? (CLOUD ? "Saved on your computer — sign in with Google (Me tab) to sync everywhere" : "Synced with your computer")
    : CLOUD && !auth ? "Sign in on the Me tab to sync" : "Offline — progress saved on this device";
  return changed;
}

// ------------------------------------------------------------ content
const DAYS = {}, SCENS = {};
let SCEN_LIST = [], PULSE = null, BANK_LIST = [];
const BANK = {}, QIDX = {};
const getJSON = async (u) => { try { const r = await fetch(u); return r.ok ? await r.json() : null; } catch { return null; } };
async function loadContent() {
  await Promise.all([
    ...Array.from({ length: TOTAL }, (_, i) => i + 1).map(async (n) => { const d = await getJSON(`/content/days/day${pad(n)}.json`); if (d) DAYS[n] = d; }),
    (async () => {
      const idx = (await getJSON("/content/scenarios/index.json")) || [];
      await Promise.all(idx.map(async (id) => { const s = await getJSON(`/content/scenarios/${encodeURIComponent(id)}.json`); if (s) SCENS[id] = s; }));
      SCEN_LIST = idx.filter((id) => SCENS[id]).sort((a, b) => (SCENS[a].after || 0) - (SCENS[b].after || 0));
    })(),
    (async () => { PULSE = await getJSON("/content/pulse.json"); })(),
    (async () => {
      const idx = (await getJSON("/content/bank/index.json")) || [];
      await Promise.all(idx.map(async (c) => { const b = await getJSON(`/content/bank/${encodeURIComponent(c)}.json`); if (b && Array.isArray(b.questions)) BANK[c] = b; }));
      BANK_LIST = idx.filter((c) => BANK[c]);
      for (const c of BANK_LIST) for (const q of BANK[c].questions) QIDX[q.id] = { q, cat: c };
    })(),
  ]);
}
function segments(d) {
  const s = ["mindset"];
  (d.cards || []).forEach((_, i) => s.push("card" + i));
  (d.dives || []).forEach((_, i) => s.push("dive" + i));
  if (d.story) s.push("story");
  if (d.hunt) s.push("hunt");
  if (d.lab) s.push("lab");
  if (d.tech) s.push("tech");
  if ((d.quiz || []).length) s.push("quiz");
  if ((d.terms || []).length) s.push("terms");
  if (d.talk) s.push("talk");
  if (d.reflect) s.push("reflect");
  return s;
}
const done = (day, seg) => !!(S.progress[`${day}:${seg}`] || {}).done;
const dayComplete = (n) => done(n, "complete");
const dayPct = (n) => { const d = DAYS[n]; if (!d) return 0; const s = segments(d); return Math.round((100 * s.filter((x) => done(n, x)).length) / s.length); };
function calendarDay() {
  const st = kv("start_date"); if (!st) return 0;
  const diff = Math.round((new Date(today() + "T12:00:00") - new Date(st + "T12:00:00")) / 86400000);
  return Math.max(1, Math.min(30, diff + 1));
}
const unlocked = (n) => n === 1 || n > 30 || dayComplete(n - 1) || n <= calendarDay();
const focusDay = () => { for (let n = 1; n <= 30; n++) if (!dayComplete(n)) return n; return 30; };
function xp() {
  let x = 0;
  for (const p of Object.values(S.progress)) if (p.done) x += p.id.endsWith(":complete") ? 50 : 10;
  for (const q of Object.values(S.quiz)) x += (q.score || 0) * 20;
  for (const f of Object.values(S.flash)) x += ((f.box || 1) - 1) * 5;
  for (const s of Object.values(S.scen)) x += (s.best || 0) * 2;
  for (const r of Object.values(S.qa)) x += (r.ok || 0) * 3;
  return x;
}
function level(x = xp()) {
  let i = 0; while (i + 1 < LEVELS.length && x >= LEVELS[i + 1][0]) i++;
  const next = LEVELS[i + 1];
  return { name: LEVELS[i][1], pct: next ? Math.round((100 * (x - LEVELS[i][0])) / (next[0] - LEVELS[i][0])) : 100, next: next && next[1], toNext: next ? next[0] - x : 0 };
}
function streak() {
  let d = today(), n = 0;
  if (!S.activity[d]) d = addDays(d, -1);
  while (S.activity[d]) { n++; d = addDays(d, -1); }
  return n;
}
function renderStats() { $("#streakChip").textContent = "🔥 " + streak(); $("#xpChip").textContent = "⚡ " + xp(); }

// ------------------------------------------------------------ views
const view = () => $("#view");
const routes = { today: vToday, path: vPath, day: vDay, done: vDone, cards: vCards, glossary: vGlossary, field: vField, scen: vScen, practice: vPractice, test: vTest, me: vMe, journal: vJournal, feedback: vFeedback };
const TAB_OF = { day: "path", done: "path", glossary: "cards", scen: "field", test: "practice", journal: "me", feedback: "me" };
function route() {
  const [name, ...args] = (location.hash.replace(/^#\/?/, "") || "today").split("/");
  document.querySelectorAll(".tabs a").forEach((a) => a.classList.toggle("active", a.dataset.tab === (TAB_OF[name] || name)));
  (routes[name] || vToday)(...args.map(decodeURIComponent));
  renderStats();
  window.scrollTo(0, 0);
}

function pulseItem(p, compact) {
  return `<div class="row" style="gap:6px">${p.date ? `<span class="badge">${esc(p.date)}</span>` : ""}${p.area ? `<span class="badge blue">${esc(p.area)}</span>` : ""}</div>
    <h3 style="margin-top:8px">${esc(p.title)}</h3><p class="small">${md(p.summary)}</p>
    ${compact ? "" : `${p.why ? `<div class="box think"><h4>Why a pro cares</h4>${md(p.why)}</div>` : ""}<p class="small muted">${p.source ? "Source: " + esc(p.source) : ""}</p>`}
    ${p.day && DAYS[p.day] ? `<a class="small" href="#/day/${p.day}/0">Learn the background: Day ${p.day} →</a>` : ""}`;
}

function vToday() {
  if (!kv("start_date")) {
    view().innerHTML = `
      <div class="card hero">
        <div class="eyebrow">Welcome</div>
        <h1>From zero to oil & gas pro in 30 days.</h1>
        <p>Every day you get <b>bite-sized steps</b> (about 2–4 minutes each) that take you from rocks deep underground to the fuel in a tank and the money in between. Stop whenever you like. Your progress is saved.</p>
      </div>
      <div class="card">
        <h3>How each day works</h3>
        <ol class="steps">
          <li><b>Mindset</b> — one idea that changes how you see the industry.</li>
          <li><b>Micro-lessons</b> — short cards with everyday analogies.</li>
          <li><b>Deep dives</b> — how it really works, how pros think, what goes wrong.</li>
          <li><b>Real-world story & spot the problem</b> — real incidents and real-life judgement calls.</li>
          <li><b>Desk exercise</b> with real industry numbers, plus an optional <b>Tech edge</b> for coders.</li>
          <li><b>Quiz, vocabulary and a "talk like a pro" drill</b> so you can hold your own in any meeting.</li>
        </ol>
        <p class="small muted">Plus the <b>Field</b> tab: interactive scenarios where you make the calls — a kick on the rig at 3am, an oil price crash, a community protest.</p>
      </div>
      <div class="card">
        <label for="ntime">Daily reminder time</label>
        <input type="time" id="ntime" value="${esc(kv("notify_time", "08:00"))}">
        <p class="small muted">Tip: same time, same place every day builds the habit faster.</p>
        <button class="btn block" data-act="start">Start Day 1 →</button>
      </div>`;
    return;
  }
  const n = focusDay(), d = DAYS[n], cal = calendarDay(), pct = dayPct(n);
  const due = Object.values(S.flash).filter((f) => f.due <= today()).length;
  const allDone = dayComplete(30);
  const pace = n > cal ? `You're ahead of schedule (calendar day ${cal}). Nice.` : n < cal ? `Calendar says day ${cal} — no stress, consistency beats speed.` : "Right on schedule.";
  const nextScen = SCEN_LIST.find((id) => !S.scen[id] && (SCENS[id].after || 0) <= Math.max(n - 1, 0)) || SCEN_LIST.find((id) => !S.scen[id]);
  const pulse = PULSE && (PULSE.items || [])[0];
  view().innerHTML = `
    ${CLOUD && !auth ? `<div class="card"><b>Sync your PC and phone</b><p class="small muted">Sign in on the Me tab to keep progress in sync anywhere.</p><a class="btn ghost" href="#/me">Sign in</a></div>` : ""}
    ${needKey && !CLOUD ? `<div class="card"><b>Connect to your computer</b><p class="small muted">Sync is paused. Add your access key on the Me tab.</p><a class="btn ghost" href="#/me">Open Me tab</a></div>` : ""}
    <div class="card hero">
      <div class="eyebrow">${allDone ? "Course complete" : `Day ${n} of 30 · ${esc(d ? d.theme : "")}`}</div>
      <h1>${allDone ? "You did all 30 days. 🛢️" : esc(d ? d.title : PLANNED[n])}</h1>
      ${d ? `<p class="mindset">${md(d.mindset)}</p>` : `<p>This lesson isn't available yet.</p>`}
      <div class="bar"><i style="width:${pct}%"></i></div>
      <p class="small muted">${pct}% done · about ${d ? d.minutes || 40 : "?"} min total · ${pace}</p>
      ${d && !allDone ? `<a class="btn block" href="#/day/${n}/${firstUndone(n)}">${pct ? "Continue" : "Start today's lesson"} →</a>` : ""}
    </div>
    <div class="grid2">
      <a class="card" href="#/cards" style="text-decoration:none;color:inherit"><div class="eyebrow">Recall</div><b style="font-size:1.6rem">${due}</b><div class="small muted">flashcards due</div></a>
      <a class="card" href="#/field" style="text-decoration:none;color:inherit"><div class="eyebrow">Field</div><b style="font-size:1.6rem">${Object.keys(S.scen).length}/${SCEN_LIST.length}</b><div class="small muted">scenarios handled</div></a>
    </div>
    ${nextScen ? `<div class="card"><div class="eyebrow">Your next field call</div><h3>${esc(SCENS[nextScen].title)}</h3><p class="small muted">${md(SCENS[nextScen].role)}</p><a class="btn ghost" href="#/scen/${esc(nextScen)}">Take the call →</a></div>` : ""}
    ${pulse ? `<div class="card"><div class="eyebrow">Industry pulse</div>${pulseItem(pulse, true)}<p><a href="#/field">See the full briefing →</a></p></div>` : ""}`;
}
const firstUndone = (n) => { const s = segments(DAYS[n]); const i = s.findIndex((x) => !done(n, x)); return i < 0 ? 0 : i; };

function vPath() {
  let h = `<h1>Your 30-day path</h1><p class="muted">Each day unlocks on schedule, or as soon as you finish the one before it.</p>`;
  const cur = focusDay();
  for (const [a, b, label] of WEEKS) {
    h += `<div class="week">${label}</div>`;
    for (let n = a; n <= b; n++) {
      const d = DAYS[n], open = unlocked(n), comp = dayComplete(n), pct = dayPct(n);
      const cls = comp ? "done" : n === cur ? "current" : open ? "" : "locked";
      const href = open && d ? `#/day/${n}/${comp ? 0 : firstUndone(n)}` : "";
      h += `<a class="day-row ${cls}" ${href ? `href="${href}"` : `aria-disabled="true"`} data-act="${href ? "" : open ? "" : "locked"}">
        <div class="day-num">${comp ? "✓" : n}</div>
        <div class="t"><b>${esc(d ? d.title : PLANNED[n])}</b><span class="small muted">${d ? esc(d.theme) + " · " + (d.minutes || 40) + " min" : "Lesson not available yet"}${pct && !comp ? ` · ${pct}%` : ""}</span></div>
        <span>${open ? (comp ? "" : "›") : "🔒"}</span></a>`;
    }
  }
  view().innerHTML = h;
}

// ---- lesson player
let quizState = null;
function vDay(nStr, iStr) {
  const n = +nStr, d = DAYS[n];
  if (!d) { view().innerHTML = `<div class="empty"><h2>Lesson not available yet</h2><p>Day ${n} (${esc(PLANNED[n] || "")}) hasn't been added.</p><a class="btn ghost" href="#/path">Back to path</a></div>`; return; }
  if (!unlocked(n)) { view().innerHTML = `<div class="empty"><h2>🔒 Day ${n} is locked</h2><p>Finish Day ${n - 1} first — or come back on schedule.</p><a class="btn ghost" href="#/path">Back to path</a></div>`; return; }
  const segs = segments(d), i = Math.max(0, Math.min(segs.length - 1, +iStr || 0)), seg = segs[i];
  const pct = Math.round((100 * i) / segs.length);
  if (seg !== "quiz") quizState = null;
  view().innerHTML = `
    <div class="player-top">
      <a class="x" href="#/path" aria-label="Close lesson">${X_ICON}</a>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <span class="small muted">${i + 1}/${segs.length}</span>
    </div>
    <div class="seg">${renderSeg(d, seg)}</div>
    <div class="player-nav">
      ${i > 0 ? `<a class="btn ghost" href="#/day/${n}/${i - 1}">← Back</a>` : ""}
      <button class="btn" data-act="next" data-day="${n}" data-i="${i}">${i === segs.length - 1 ? "Finish day ✓" : "Got it →"}</button>
    </div>`;
  if (seg === "quiz") renderQuiz(d);
  if (seg === "reflect") {
    const ta = $("#reflectBox"); let t;
    ta.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => put("journal", { day: n, text: ta.value }), 600); });
  }
}
function renderSeg(d, seg) {
  if (seg === "mindset") return `
    <div class="eyebrow">Day ${d.day} · ${esc(d.theme)}</div><h1>${esc(d.title)}</h1>
    <p class="mindset">${md(d.mindset)}</p>
    <p class="muted">${segments(d).length} bite-sized steps · ~${d.minutes || 40} min. Stop anytime — progress is saved after every step.</p>`;
  if (seg.startsWith("card")) {
    const k = +seg.slice(4), c = d.cards[k];
    return `<div class="eyebrow">Lesson ${k + 1} of ${d.cards.length}</div><h2>${esc(c.title)}</h2><div class="body">${md(c.body)}</div>`;
  }
  if (seg.startsWith("dive")) {
    const k = +seg.slice(4), a = d.dives[k];
    return `<div class="eyebrow">Deep dive ${k + 1} of ${d.dives.length}</div><h2>${esc(a.name)}</h2>
      <div class="box analogy"><h4>In everyday terms</h4>${md(a.analogy)}</div>
      <h3>How it really works</h3><ol class="steps">${(a.how || []).map((s) => `<li>${md(s)}</li>`).join("")}</ol>
      <div class="box think"><h4>🧠 How a pro thinks</h4>${md(a.thinking)}</div>
      <div class="box detect"><h4>⚠ What goes wrong</h4>${md(a.risks)}</div>
      <div class="box defend"><h4>✅ Best practice</h4>${md(a.best)}</div>`;
  }
  if (seg === "story") return `<div class="eyebrow">Real-world story</div><h2>${esc(d.story.title)}</h2><div class="body">${md(d.story.body)}</div>`;
  if (seg === "hunt") {
    const [q, ...ans] = String(d.hunt).split(/Answer:/i);
    return `<div class="eyebrow">Spot the problem</div><h2>Think like a pro</h2><div class="body">${md(q.trim())}</div>
      <p class="muted small">Pause. Say or write what's wrong before revealing.</p>
      <button class="btn ghost" data-act="reveal">Reveal answer</button>
      <div class="reveal box defend" hidden><h4>Answer</h4>${md(ans.join("Answer:").trim())}</div>`;
  }
  if (seg === "lab") {
    const L = d.lab;
    return `<div class="eyebrow">Desk exercise</div><h2>${esc(L.title)}</h2><p><b>Goal:</b> ${md(L.goal)}</p>
      <ol class="steps">${(L.steps || []).map((s) => `<li>${md(s)}</li>`).join("")}</ol>
      ${(L.numbers || []).map((c) => `<div class="calc"><div class="lbl">${md(c.label)}</div><pre>${esc(c.calc)}</pre><div class="ex">${md(c.explain)}</div></div>`).join("")}
      ${L.answer ? `<button class="btn ghost" data-act="reveal">Check your answer</button><div class="reveal box defend" hidden><h4>Worked answer</h4>${md(L.answer)}</div>` : ""}`;
  }
  if (seg === "tech") {
    const T = d.tech;
    return `<div class="eyebrow">Tech edge · optional extra</div><h2>${esc(T.title)}</h2><div class="body">${md(T.why)}</div>
      ${T.code ? `<div class="cmd code"><button class="copy" data-act="copy" data-cmd="${esc(T.code)}">Copy</button><span class="lang">${esc(T.lang || "python")}</span><pre>${esc(T.code)}</pre><div class="ex">${md(T.explain)}</div></div>` : ""}
      <p class="small muted">Not a coder today? Skip it — the industry lessons stand on their own.</p>`;
  }
  if (seg === "quiz") return `<div class="eyebrow">Quick check</div><div id="quiz"></div>`;
  if (seg === "terms") return `<div class="eyebrow">Speak the language</div><h2>Today's vocabulary</h2>
      <p class="muted small">These go straight into your Recall flashcards when you tap next.</p>
      ${d.terms.map((t) => `<div class="term"><b>${esc(t.term)}</b> — ${md(t.def)}<i>💬 “${md(t.use)}”</i></div>`).join("")}`;
  if (seg === "talk") return `<div class="eyebrow">Talk like a pro</div><h2>Your turn</h2><div class="box analogy"><h4>Scenario</h4>${md(d.talk.scenario)}</div>
      <p class="muted small">Answer out loud (or type) first. Use today's vocabulary. Then compare.</p>
      <textarea placeholder="Your answer…" aria-label="Your answer"></textarea>
      <p><button class="btn ghost" data-act="reveal">Show a model answer</button></p>
      <div class="reveal box defend" hidden><h4>Model answer</h4>${md(d.talk.model)}</div>`;
  if (seg === "reflect") return `<div class="eyebrow">Reflect</div><h2>Lock it in</h2><p class="body">${md(d.reflect)}</p>
      <textarea id="reflectBox" placeholder="Write in your own words. Explaining it simply is how you know you understand it.">${esc((S.journal[d.day] || {}).text || "")}</textarea>
      <p class="small muted">Saved automatically to your journal.</p>`;
  return "";
}
function renderQuiz(d) {
  const qs = d.quiz;
  if (!quizState || quizState.day !== d.day) quizState = { day: d.day, i: 0, score: 0, picked: null };
  const st = quizState, box = $("#quiz"), nav = $(".player-nav");
  if (nav) nav.hidden = st.i < qs.length; // the quiz has its own buttons until it's finished
  if (st.i >= qs.length) {
    const prev = S.quiz[d.day];
    if (!st.saved) { st.saved = true; if (!prev || st.score >= (prev.score || 0)) put("quiz", { day: d.day, score: st.score, total: qs.length }); }
    box.innerHTML = `<h2>${st.score}/${qs.length} correct ${st.score === qs.length ? "🎯" : ""}</h2>
      <p class="muted">${st.score === qs.length ? "Perfect. You really get this." : "Mistakes are how you learn. Re-read the cards you missed later."}</p>
      <button class="btn ghost" data-act="quizRetry">Try again</button>`;
    return;
  }
  const q = qs[st.i];
  box.innerHTML = `<p class="small muted">Question ${st.i + 1} of ${qs.length}</p><h2>${md(q.q)}</h2>
    ${q.options.map((o, k) => `<button class="opt ${st.picked == null ? "" : k === q.answer ? "right" : k === st.picked ? "wrong" : ""}" data-act="answer" data-k="${k}" ${st.picked != null ? "disabled" : ""}>${md(o)}</button>`).join("")}
    ${st.picked != null ? `<div class="box ${st.picked === q.answer ? "defend" : "detect"}"><h4>${st.picked === q.answer ? "Correct" : "Not quite"}</h4>${md(q.why)}</div><button class="btn" data-act="quizNext">Next question →</button>` : ""}`;
}

function vDone(nStr) {
  const n = +nStr, d = DAYS[n], q = S.quiz[n], next = DAYS[n + 1];
  const sc = SCEN_LIST.find((id) => SCENS[id].after === n);
  view().innerHTML = `<div class="card hero" style="text-align:center">
      <div style="font-size:3rem">🛢️</div><h1>Day ${n} complete!</h1>
      <p>${esc(d ? d.title : "")}</p>
      <div class="grid2"><div class="stat"><b>${q ? `${q.score}/${q.total}` : "–"}</b>quiz</div><div class="stat"><b>${(d && d.terms || []).length}</b>new terms</div><div class="stat"><b>🔥 ${streak()}</b>day streak</div></div>
    </div>
    ${sc ? `<div class="card"><div class="eyebrow">New field scenario unlocked</div><h3>${esc(SCENS[sc].title)}</h3><p class="small muted">Put today's lesson to work: you make the calls.</p><a class="btn ghost" href="#/scen/${esc(sc)}">Take the call →</a></div>` : ""}
    <div class="card"><div class="eyebrow">Coming up</div><h3>Day ${n + 1}: ${esc(next ? next.title : PLANNED[n + 1] || "You finished!")}</h3>
      <p class="muted small">Best practice: stop here and let it sink in. Sleep helps your brain store what you learned. Review your flashcards tomorrow.</p>
      <div class="row"><a class="btn" href="#/cards">Review flashcards</a><a class="btn ghost" href="#/path">Back to path</a></div></div>
    ${CLOUD ? `<div class="card"><div class="row spread"><span><b>How was Day ${n}?</b><br><span class="small muted">Your feedback shapes the next version.</span></span><a class="btn ghost" href="#/feedback/${n}">Rate it</a></div></div>` : ""}`;
  confetti();
}

// ---- flashcards (Leitner spaced repetition)
const INTERVAL = [0, 1, 2, 4, 7, 15]; // days until next review, by box
const allTerms = () => { const m = {}; for (const n in DAYS) for (const t of DAYS[n].terms || []) m[t.term] = { ...t, day: +n }; return m; };
let flipped = false;
function vCards() {
  const terms = allTerms();
  const due = Object.values(S.flash).filter((f) => f.due <= today() && terms[f.term]).sort((a, b) => a.box - b.box);
  const total = Object.keys(S.flash).length, mastered = Object.values(S.flash).filter((f) => f.box >= 5).length;
  let h = `<div class="row spread"><h1>Recall</h1><a class="btn ghost" href="#/glossary">Glossary</a></div>
    <p class="muted small">Spaced repetition: cards you know come back less often; tricky ones come back sooner. ${total} learned · ${mastered} mastered.</p>`;
  if (!due.length) { view().innerHTML = h + `<div class="empty"><div style="font-size:2.5rem">✅</div><h2>All caught up</h2><p>${total ? "Come back tomorrow for more reviews." : "Finish your first lesson to unlock flashcards."}</p></div>`; return; }
  const f = due[0], t = terms[f.term];
  flipped = false;
  view().innerHTML = h + `<p class="small muted">${due.length} due today · box ${f.box}/5</p>
    <div class="flash" data-act="flip" role="button" aria-label="Flip card"><div class="in">
      <div class="face front">${esc(t.term)}<span class="small muted" style="font-weight:400;font-size:.85rem;margin-top:12px">Tap to flip — explain it to yourself first</span></div>
      <div class="face back"><p>${md(t.def)}</p><p class="muted small">💬 “${md(t.use)}”</p><p class="small"><a href="#/day/${t.day}/0">From Day ${t.day}</a></p></div>
    </div></div>
    <div class="row"><button class="btn ghost" style="flex:1" data-act="grade" data-ok="0" data-term="${esc(f.term)}">↺ Again</button>
    <button class="btn" style="flex:1" data-act="grade" data-ok="1" data-term="${esc(f.term)}">✓ Got it</button></div>`;
}
function vGlossary() {
  const terms = Object.values(allTerms()).sort((a, b) => a.term.localeCompare(b.term));
  view().innerHTML = `<div class="row spread"><h1>Glossary</h1><a class="btn ghost" href="#/cards">Recall</a></div>
    <input type="search" id="gq" placeholder="Search ${terms.length} terms…" aria-label="Search terms">
    <div class="card" style="margin-top:12px" id="glist"></div>`;
  const draw = (q = "") => {
    const ql = q.toLowerCase(), list = terms.filter((t) => !ql || (t.term + " " + t.def).toLowerCase().includes(ql));
    $("#glist").innerHTML = list.map((t) => `<div class="term"><b>${esc(t.term)}</b> <span class="badge">Day ${t.day}</span><br>${md(t.def)}<i>💬 “${md(t.use)}”</i></div>`).join("") || `<p class="muted">No match.</p>`;
  };
  draw(); $("#gq").addEventListener("input", (e) => draw(e.target.value));
}

// ---- field: branching real-life scenarios + industry pulse
function maxScore(s, id = s.start, seen = new Set()) { // best possible score from this node
  const node = s.nodes[id]; if (!node || node.end || seen.has(id)) return 0;
  seen.add(id);
  const best = Math.max(0, ...(node.choices || []).map((c) => (c.points || 0) + maxScore(s, c.next, new Set(seen))));
  return best;
}
function vField() {
  const items = (PULSE && PULSE.items) || [];
  view().innerHTML = `<h1>Field</h1>
    <p class="muted">Real-life situations, compressed into a few minutes. You make the calls; a senior pro debriefs you. Scenarios are based on real events and real industry practice.</p>
    ${SCEN_LIST.map((id) => {
      const s = SCENS[id], r = S.scen[id], mx = maxScore(s);
      return `<a class="day-row ${r ? "done" : ""}" href="#/scen/${esc(id)}">
        <div class="day-num">${r ? "✓" : "▶"}</div>
        <div class="t"><b>${esc(s.title)}</b><span class="small muted">${esc(s.area || "")} · ~${s.minutes || 6} min${s.after ? ` · best after Day ${s.after}` : ""}${r ? ` · best score ${r.best}/${mx}` : ""}</span></div><span>›</span></a>`;
    }).join("") || `<div class="empty">No scenarios yet.</div>`}
    <h2 style="margin-top:28px">Industry pulse</h2>
    <p class="small muted">${PULSE ? `A briefing on what's moving in oil & gas, written for learners${PULSE.updated ? ` · updated ${esc(PULSE.updated)}` : ""}. Figures change fast — always check the source for the latest.` : "No briefing yet."}</p>
    ${items.map((p) => `<div class="card">${pulseItem(p)}</div>`).join("")}`;
}
let scenRun = null;
function vScen(id, nodeId) {
  const s = SCENS[id];
  if (!s) { view().innerHTML = `<div class="empty"><h2>Scenario not found</h2><a class="btn ghost" href="#/field">Back to Field</a></div>`; return; }
  if (!nodeId || !scenRun || scenRun.id !== id) { scenRun = { id, score: 0, path: [], fb: null }; nodeId = nodeId || "intro"; }
  if (nodeId === "intro") {
    view().innerHTML = `<div class="player-top"><a class="x" href="#/field" aria-label="Close">${X_ICON}</a><span class="small muted">${esc(s.area || "Field scenario")}</span></div>
      <div class="seg"><div class="eyebrow">Field scenario · ~${s.minutes || 6} min</div><h1>${esc(s.title)}</h1>
      <div class="box analogy"><h4>Your role</h4>${md(s.role)}</div>
      <div class="body">${md(s.setting)}</div>
      ${s.after && !dayComplete(s.after) ? `<p class="small muted">Tip: this one makes the most sense after Day ${s.after} (${esc(PLANNED[s.after] || "")}). You can still try it now.</p>` : ""}</div>
      <div class="player-nav"><a class="btn" href="#/scen/${esc(id)}/${esc(s.start)}">Begin →</a></div>`;
    return;
  }
  const node = s.nodes[nodeId];
  if (!node) { location.hash = `#/scen/${id}`; return; }
  const fb = scenRun.fb; scenRun.fb = null;
  const top = `<div class="player-top"><a class="x" href="#/field" aria-label="Close">${X_ICON}</a><div class="bar"><i style="width:${node.end ? 100 : Math.min(90, scenRun.path.length * 22)}%"></i></div><span class="small muted">⚡ ${scenRun.score}</span></div>`;
  const fbBox = fb ? `<div class="box ${fb.points >= 7 ? "defend" : fb.points >= 3 ? "think" : "detect"}"><h4>${fb.points >= 7 ? "Good call" : fb.points >= 3 ? "Partly right" : "Risky call"} · +${fb.points}</h4>${md(fb.feedback)}</div>` : "";
  if (node.end) {
    const mx = maxScore(s), prev = S.scen[id];
    if (!scenRun.saved) { scenRun.saved = true; put("scen", { id, score: scenRun.score, best: Math.max(scenRun.score, (prev && prev.best) || 0), ending: node.end }); }
    const label = { best: "Outstanding outcome", ok: "Acceptable outcome", bad: "Bad outcome" }[node.end] || "Outcome";
    view().innerHTML = `${top}<div class="seg">${fbBox}
      <div class="eyebrow">${label}</div><h1>${node.end === "best" ? "🏆 " : node.end === "bad" ? "🔥 " : ""}${esc(node.title || label)}</h1>
      <div class="body">${md(node.text)}</div>
      <div class="grid2" style="margin:14px 0"><div class="stat"><b>${scenRun.score}/${mx}</b>your score</div><div class="stat"><b>${Math.max(scenRun.score, (prev && prev.best) || 0)}</b>best ever</div></div>
      <div class="box think"><h4>Senior pro's debrief</h4>${md(s.debrief)}</div>
      ${s.real ? `<div class="box analogy"><h4>The real world</h4>${md(s.real)}</div>` : ""}
      ${(s.days || []).length ? `<p class="small">Review: ${s.days.map((n) => `<a href="#/day/${n}/0">Day ${n}</a>`).join(" · ")}</p>` : ""}</div>
      <div class="player-nav"><a class="btn ghost" href="#/scen/${esc(id)}" data-act="scenRestart">Play again</a><a class="btn" href="#/field">Back to Field</a></div>`;
    return;
  }
  view().innerHTML = `${top}<div class="seg">${fbBox}
    ${node.title ? `<h2>${esc(node.title)}</h2>` : ""}<div class="body">${md(node.text)}</div>
    ${node.data ? `<div class="calc"><div class="lbl">On your screen</div><pre>${esc(node.data)}</pre></div>` : ""}
    <h3 style="margin-top:18px">What do you do?</h3>
    ${(node.choices || []).map((c, k) => `<button class="opt" data-act="choose" data-id="${esc(id)}" data-node="${esc(nodeId)}" data-k="${k}">${md(c.label)}</button>`).join("")}</div>`;
}

// ---- practice: 1,000+ graded aptitude, industry and interview questions
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const catQs = (c) => (BANK[c] ? BANK[c].questions : []);
const allQ = () => BANK_LIST.flatMap(catQs);
function catStats(cats) {
  let seen = 0, ok = 0, tot = 0;
  for (const c of cats) for (const q of catQs(c)) { tot++; const r = S.qa[q.id]; if (r) { seen++; if (r.last) ok++; } }
  return { seen, ok, tot, acc: seen ? Math.round((100 * ok) / seen) : 0, cover: tot ? Math.round((100 * seen) / tot) : 0 };
}
// Wrong answers come back first, then questions you haven't seen, then the ones you got right longest ago.
function pickQs(cats, n, filter = () => true) {
  const pool = cats.flatMap(catQs).filter(filter).map((q) => {
    const r = S.qa[q.id];
    return { q, k: (r ? (r.last ? 2 + Math.min(0.9, (r.updated || 0) / 1e11) : 0) : 1) + Math.random() * 0.9 };
  });
  return pool.sort((a, b) => a.k - b.k).slice(0, n).map((x) => x.q.id);
}
const groups = () => { const g = {}; for (const c of BANK_LIST) (g[BANK[c].group] = g[BANK[c].group] || []).push(c); return g; };
const fmtT = (s) => `${Math.floor(s / 60)}:${pad(Math.max(0, Math.floor(s % 60)))}`;
const MOCKS = {
  graduate: { title: "Graduate aptitude mock", about: "The classic graduate screen: numerical, verbal and logical, timed like the real thing.", mix: { numerical: 6, "data-interpretation": 6, verbal: 8, logical: 6, abstract: 4 } },
  engineering: { title: "Engineering trainee mock", about: "What engineering programmes add: mechanical, spatial and numerical reasoning.", mix: { numerical: 8, mechanical: 10, spatial: 6, abstract: 6 } },
  judgement: { title: "Judgement & thinking mock", about: "Situational judgement, critical thinking and attention to detail.", mix: { "situational-judgement": 10, "critical-thinking": 10, "attention-to-detail": 10 } },
  industry: { title: "Oil & gas technical screen", about: "Technical, HSE and commercial questions an industry panel expects you to know.", mix: { "tech-upstream": 12, "tech-midstream-downstream": 8, "hse-commercial": 10 } },
};
function vPractice() {
  const g = groups(), total = allQ().length, all = catStats(BANK_LIST);
  const weak = allQ().filter((q) => S.qa[q.id] && !S.qa[q.id].last).length;
  const hist = Object.values(S.tests).sort((a, b) => b.updated - a.updated);
  const row = (c) => { const b = BANK[c], st = catStats([c]);
    return `<div class="day-row" style="flex-wrap:wrap"><div class="day-num" style="font-size:.8rem">${st.seen ? st.acc + "%" : "–"}</div>
      <div class="t"><b>${esc(b.title)}</b><span class="small muted">${st.seen}/${st.tot} done${st.seen ? ` · ${st.acc}% right` : ""}</span><div class="bar" style="margin-top:6px"><i style="width:${st.cover}%"></i></div></div>
      <div class="row" style="gap:6px"><button class="btn ghost" data-act="pstart" data-mode="cat" data-cat="${esc(c)}">Practise</button>${b.group === "Interview" ? "" : `<button class="btn ghost" data-act="pstart" data-mode="timed" data-cat="${esc(c)}">⏱ Timed</button>`}</div></div>`; };
  view().innerHTML = `<h1>Practice</h1>
    <p class="muted">${total.toLocaleString()} questions to pass any aptitude test and win your interviews. Every answer is graded; wrong ones come back until you master them.</p>
    <div class="grid2" style="margin-bottom:14px">
      <div class="stat"><b>${all.seen}</b>answered of ${total}</div><div class="stat"><b>${all.acc}%</b>accuracy</div>
      ${Object.entries(g).map(([name, cats]) => { const s = catStats(cats); return `<div class="stat"><b>${s.seen ? s.acc + "%" : "–"}</b>${esc(name)} (${s.cover}% covered)</div>`; }).join("")}</div>
    <div class="card hero"><div class="eyebrow">Quick start</div>
      <div class="row"><button class="btn" data-act="pstart" data-mode="quick">Quick 10 →</button>
      <button class="btn ghost" data-act="pstart" data-mode="weak" ${weak ? "" : "disabled"}>Fix my weak spots (${weak})</button>
      <button class="btn ghost" data-act="pstart" data-mode="interview">Interview drill</button></div>
      <p class="small muted" style="margin-top:8px">Untimed practice shows the worked answer after each question. Timed mocks behave like the real test: no feedback until the end.</p></div>
    <h2>Timed mock tests</h2>
    ${Object.entries(MOCKS).map(([k, m]) => { const n = Object.values(m.mix).reduce((a, b) => a + b, 0); const best = hist.filter((h) => h.mode === "mock:" + k).reduce((a, h) => Math.max(a, Math.round(100 * h.score / h.total)), -1);
      return `<div class="card"><div class="row spread"><span><b>${esc(m.title)}</b><br><span class="small muted">${esc(m.about)} ${n} questions${best >= 0 ? ` · best ${best}%` : ""}</span></span><button class="btn" data-act="pstart" data-mode="mock" data-cat="${k}">Start</button></div></div>`; }).join("")}
    ${Object.entries(g).map(([name, cats]) => `<div class="week">${esc(name)}</div>${cats.map(row).join("")}`).join("")}
    <h2 style="margin-top:24px">History</h2>
    ${hist.slice(0, 15).map((h) => `<div class="row spread term"><span><b>${esc(h.title || h.mode)}</b><br><span class="small muted">${esc(h.date)}${h.secs ? " · " + fmtT(h.secs) : ""}</span></span><span class="badge ${h.score / h.total >= 0.7 ? "green" : h.score / h.total >= 0.5 ? "blue" : "red"}">${h.score}/${h.total} · ${Math.round((100 * h.score) / h.total)}%</span></div>`).join("") || `<p class="muted small">No tests yet. Start with a Quick 10.</p>`}`;
}
let T = null, tTimer = null;
function startTest(mode, cat) {
  let ids = [], timed = false, title = "";
  const apt = BANK_LIST.filter((c) => BANK[c].group === "Aptitude");
  if (mode === "quick") { ids = shuffle(apt.flatMap((c) => pickQs([c], 2))).slice(0, 10); title = "Quick 10"; }
  else if (mode === "weak") { ids = pickQs(BANK_LIST, 15, (q) => S.qa[q.id] && !S.qa[q.id].last); title = "Weak spots"; }
  else if (mode === "interview") { ids = shuffle(BANK_LIST.filter((c) => BANK[c].group === "Interview").flatMap((c) => pickQs([c], 2))).slice(0, 5); title = "Interview drill"; }
  else if (mode === "cat") { ids = pickQs([cat], 10); title = BANK[cat].title; }
  else if (mode === "timed") { ids = pickQs([cat], 15); timed = true; title = BANK[cat].title + " (timed)"; }
  else if (mode === "mock") { const m = MOCKS[cat]; for (const [c, n] of Object.entries(m.mix)) if (BANK[c]) ids.push(...pickQs([c], n)); timed = true; title = m.title; }
  if (!ids.length) return toast("No questions available here yet");
  const limit = timed ? ids.reduce((a, id) => a + ((BANK[QIDX[id].cat].seconds) || 60), 0) : 0;
  T = { mode: mode === "mock" ? "mock:" + cat : mode === "timed" || mode === "cat" ? mode + ":" + cat : mode, title, ids, i: 0, ans: {}, timed, limit, start: Date.now(), shown: false, open: {} };
  location.hash = "#/test";
}
function vTest() {
  clearInterval(tTimer);
  if (!T) { location.hash = "#/practice"; return; }
  if (T.i >= T.ids.length) return vResult();
  const id = T.ids[T.i], { q, cat } = QIDX[id], b = BANK[cat], a = T.ans[id];
  const left = T.timed ? T.limit - (Date.now() - T.start) / 1000 : 0;
  const head = `<div class="player-top"><a class="x" href="#/practice" data-act="pquit" aria-label="Quit test">${X_ICON}</a><div class="bar"><i style="width:${Math.round((100 * T.i) / T.ids.length)}%"></i></div>
    <span class="small muted">${T.i + 1}/${T.ids.length}</span>${T.timed ? `<span class="badge ${left < 60 ? "red" : "blue"}" id="tclock">⏱ ${fmtT(left)}</span>` : ""}</div>
    <div class="eyebrow">${esc(b.title)} · ${"●".repeat(q.level || 1)}${"○".repeat(3 - (q.level || 1))}</div>`;
  let body;
  if (q.type === "open") {
    const o = T.open[id] || { text: "", shown: false, ticks: [] };
    body = `<h2>${md(q.q)}</h2>${q.asks ? `<p class="small muted">What they're really testing: ${md(q.asks)}</p>` : ""}
      <textarea id="oans" placeholder="Answer as if you're in the room. For behavioural questions use STAR: Situation, Task, Action, Result.">${esc(o.text)}</textarea>
      ${o.shown ? `<div class="box think"><h4>Grade yourself: tick what your answer covered</h4>${q.points.map((p, k) => `<label class="row" style="font-weight:500;align-items:flex-start;flex-wrap:nowrap"><input type="checkbox" data-tick="${k}" style="width:auto;margin-top:5px" ${o.ticks.includes(k) ? "checked" : ""}> <span>${md(p)}</span></label>`).join("")}</div>
      <div class="box defend"><h4>Model answer</h4>${md(q.model)}</div>${q.avoid ? `<div class="box detect"><h4>Avoid</h4>${md(q.avoid)}</div>` : ""}
      <div class="player-nav"><button class="btn" data-act="pgradeOpen">Save grade & continue →</button></div>`
      : `<div class="player-nav"><button class="btn" data-act="pshowOpen">Compare with the model answer →</button></div>`}`;
  } else {
    const show = a != null && !T.timed;
    body = `${q.passage ? `<div class="calc"><pre>${esc(q.passage)}</pre></div>` : ""}<h2>${md(q.q)}</h2>
      ${q.options.map((o, k) => `<button class="opt ${show ? (k === q.answer ? "right" : k === a ? "wrong" : "") : a === k ? "picked" : ""}" data-act="pans" data-k="${k}" ${show ? "disabled" : ""}>${md(o)}</button>`).join("")}
      ${show ? `<div class="box ${a === q.answer ? "defend" : "detect"}"><h4>${a === q.answer ? "Correct" : "Not quite"}</h4>${md(q.why)}</div>` : ""}
      <div class="player-nav">${T.timed && T.i > 0 ? `<button class="btn ghost" data-act="pprev">← Back</button>` : ""}
      ${show || (T.timed && a != null) ? `<button class="btn" data-act="pnext">${T.i + 1 < T.ids.length ? "Next →" : "Finish & grade ✓"}</button>` : T.timed ? `<button class="btn ghost" data-act="pnext">Skip →</button>` : ""}</div>`;
  }
  view().innerHTML = head + `<div class="seg">${body}</div>`;
  const ta = $("#oans"); if (ta) ta.addEventListener("input", () => { T.open[id] = { ...(T.open[id] || { shown: false, ticks: [] }), text: ta.value }; });
  if (T.timed) tTimer = setInterval(() => {
    const l = T.limit - (Date.now() - T.start) / 1000, el = $("#tclock");
    if (!el || !location.hash.startsWith("#/test")) return clearInterval(tTimer);
    el.textContent = "⏱ " + fmtT(l); if (l < 60) el.className = "badge red";
    if (l <= 0) { clearInterval(tTimer); toast("Time's up — grading your test"); T.i = T.ids.length; vTest(); }
  }, 1000);
}
function recordAnswer(id, right) {
  const r = S.qa[id] || { id, n: 0, ok: 0 };
  put("qa", { id, n: (r.n || 0) + 1, ok: (r.ok || 0) + (right ? 1 : 0), last: right ? 1 : 0 });
}
function vResult() {
  clearInterval(tTimer);
  if (!T.graded) {
    T.graded = true; T.secs = Math.round((Date.now() - T.start) / 1000); T.score = 0;
    for (const id of T.ids) {
      const { q } = QIDX[id];
      const right = q.type === "open" ? (T.open[id] && T.open[id].ticks.length / q.points.length >= 0.6) : T.ans[id] === q.answer;
      if (right) T.score++;
      if (q.type === "open" ? T.open[id] && T.open[id].shown : T.ans[id] != null) recordAnswer(id, right); // unanswered ones stay "unseen"
    }
    put("tests", { id: String(Date.now()), mode: T.mode, title: T.title, score: T.score, total: T.ids.length, secs: T.secs, date: today() });
  }
  const pct = Math.round((100 * T.score) / T.ids.length), by = {};
  for (const id of T.ids) { const { q, cat } = QIDX[id]; by[cat] = by[cat] || [0, 0]; by[cat][1]++; if (q.type === "open" ? T.open[id] && T.open[id].ticks.length / q.points.length >= 0.6 : T.ans[id] === q.answer) by[cat][0]++; }
  const wrong = T.ids.filter((id) => QIDX[id].q.type === "mcq" && T.ans[id] !== QIDX[id].q.answer);
  const verdict = pct >= 80 ? "Excellent — that clears most employers' cut-offs." : pct >= 65 ? "A pass at many employers. Push for 80% to be safe." : "Below typical cut-offs (often around 60-70%). Review the answers below and retry.";
  view().innerHTML = `<div class="card hero" style="text-align:center"><div class="eyebrow">${esc(T.title)}</div><h1 style="font-size:2.4rem">${pct}%</h1>
    <p>${T.score}/${T.ids.length} correct${T.timed ? ` · ${fmtT(T.secs)} used of ${fmtT(T.limit)}` : ""}</p><p class="small">${verdict}</p></div>
    <div class="card"><h3>By section</h3>${Object.entries(by).map(([c, [o, n]]) => `<div class="row spread term"><span>${esc(BANK[c].title)}</span><span class="badge ${o / n >= 0.7 ? "green" : "red"}">${o}/${n}</span></div>`).join("")}</div>
    ${wrong.length ? `<h2>Review your mistakes</h2>${wrong.map((id) => { const q = QIDX[id].q; return `<div class="card">${q.passage ? `<details><summary class="small muted">Show passage</summary><div class="calc"><pre>${esc(q.passage)}</pre></div></details>` : ""}<b>${md(q.q)}</b>
      <p class="small">${T.ans[id] != null ? `Your answer: <span style="color:var(--danger)">${md(q.options[T.ans[id]])}</span><br>` : "Not answered<br>"}Correct: <span style="color:var(--accent)">${md(q.options[q.answer])}</span></p><div class="box defend">${md(q.why)}</div></div>`; }).join("")}` : ""}
    <div class="player-nav"><button class="btn ghost" data-act="pretry">Same test again</button><a class="btn" href="#/practice">Back to Practice</a></div>`;
  if (pct >= 80) confetti();
}

// ---- me / settings
async function vMe() {
  const L = level(), x = xp(), completed = Array.from({ length: 30 }, (_, i) => i + 1).filter(dayComplete).length;
  const qs = Object.values(S.quiz), qavg = qs.length ? Math.round((100 * qs.reduce((a, q) => a + q.score, 0)) / qs.reduce((a, q) => a + q.total, 0)) : 0;
  view().innerHTML = `
    <div class="card hero"><div class="eyebrow">Level</div><h1>${esc(L.name)}</h1>
      <div class="bar"><i style="width:${L.pct}%"></i></div>
      <p class="small muted">${x} XP${L.next ? ` · ${L.toNext} XP to ${esc(L.next)}` : " · max level"}</p></div>
    <div class="grid2" style="margin-bottom:14px">
      <div class="stat"><b>${completed}/30</b>days done</div><div class="stat"><b>🔥 ${streak()}</b>day streak</div>
      <div class="stat"><b>${qavg}%</b>quiz average</div><div class="stat"><b>${Object.keys(S.flash).length}</b>terms learned</div></div>
    ${CLOUD ? `<div class="card"><div class="row spread"><span><h3 style="margin:0">Send feedback</h3><span class="small muted">Bugs, ideas, confusing lessons — tell us.</span></span><a class="btn" href="#/feedback">Write</a></div></div>` : ""}
    <div class="card"><div class="row spread"><h3>Journal</h3><a href="#/journal">Open →</a></div><p class="small muted">${Object.keys(S.journal).length} reflections written.</p></div>
    <div class="card"><h3>Reminders</h3>
      <label class="row" style="font-weight:500"><input type="checkbox" id="nen" style="width:auto" ${kv("notify_enabled", "1") === "1" ? "checked" : ""}> Daily reminders on</label>
      <div class="grid2"><div><label for="nt">Morning lesson</label><input type="time" id="nt" value="${esc(kv("notify_time", "08:00"))}"></div>
      <div><label for="nn">Evening streak nudge</label><input type="time" id="nn" value="${esc(kv("nudge_time", "20:00"))}"></div></div>
      <p class="small muted">${NATIVE ? "Your phone sends these reminders itself." : "Your computer sends these: a desktop pop-up on Linux, and a push to your phone through the free <b>ntfy</b> app (Play Store / F-Droid)."}</p>
      ${NATIVE ? "" : `<label for="ntfy">ntfy topic for your phone (optional)</label>
      <div class="row" style="flex-wrap:nowrap"><input id="ntfy" value="${esc(kv("ntfy_topic"))}" placeholder="e.g. petro30-x7k2m9q4" autocomplete="off"><button class="btn ghost" data-act="genTopic">New</button></div>
      <p class="small muted">In the ntfy app tap + and subscribe to the same topic. Use a long random name — anyone who knows it can read the reminders.</p>`}
      <div class="row"><button class="btn" data-act="saveNotify">Save</button><button class="btn ghost" data-act="testNotify">Send test</button></div></div>
    ${CLOUD ? `<div class="card" id="cloudCard"><h3>Cloud sync</h3>${auth ? `
      <p class="small">Signed in as <b>${esc(auth.email)}</b>. Your progress syncs across your PC and phone wherever you are.</p>
      <p class="small muted">${esc(lastErr || $("#syncDot").title)}</p>
      <div class="row"><button class="btn ghost" data-act="syncNow">Sync now</button><button class="btn ghost" data-act="signOut">Sign out</button></div>` : `
      <p class="small muted">Sign in with the same Google account on your PC and phone to keep them in sync from anywhere.</p>
      <button class="btn block" data-act="google"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg> Continue with Google</button>
      <p class="small muted">Signing in for the first time creates your account. Your progress so far uploads automatically.</p>`}</div>` : ""}
    ${NATIVE ? "" : `<div class="card" id="connectCard"><h3>Your devices</h3>${isLocal ? `<p class="small muted">Loading phone link…</p>` : `
      <p class="small muted">This browser syncs with your computer using an access key.</p>
      <label for="akey">Access key</label><div class="row" style="flex-wrap:nowrap"><input id="akey" value="${esc(lsGet("p30key") || "")}" autocomplete="off"><button class="btn ghost" data-act="saveKey">Save</button></div>`}</div>`}
    <div class="card"><h3>Appearance & data</h3>
      <label for="theme">Theme</label><select id="theme"><option value="">Match system</option><option value="dark">Dark</option><option value="light">Light</option></select>
      <div class="row" style="margin-top:12px"><button class="btn ghost" data-act="export">Export backup</button><label class="btn ghost" style="margin:0">Import<input type="file" id="imp" accept="application/json" hidden></label></div>
      <p class="small muted" style="margin-top:10px">Started: ${esc(kv("start_date", "not yet"))}</p></div>`;
  $("#theme").value = lsGet("p30theme") || "";
  $("#theme").addEventListener("change", (e) => { lsSet("p30theme", e.target.value); applyTheme(); });
  $("#imp").addEventListener("change", importBackup);
  if (isLocal && !NATIVE) {
    try {
      const c = await api("/api/connect");
      $("#connectCard").innerHTML = `<h3>Add your Android phone</h3>
        <ol class="steps small"><li>Connect the phone to the <b>same Wi-Fi</b> as this computer.</li>
        <li>Scan this code with the phone camera (or type the link) to open it in <b>Chrome</b>.</li>
        <li>Chrome menu ⋮ → <b>Add to Home screen / Install app</b>.</li></ol>
        <div id="qr" class="qr"></div><p class="small" style="word-break:break-all"><code>${esc(c.url)}</code></p>
        <p class="small muted">The link contains your private access key. Don't share it — it lets someone change your progress.</p>`;
      drawQR($("#qr"), c.url);
    } catch { $("#connectCard").innerHTML = `<h3>Your devices</h3><p class="small muted">Start the server to connect your phone.</p>`; }
  }
}
function drawQR(el, text) {
  const go = () => { try { new window.QRCode(el, { text, width: 200, height: 200, correctLevel: window.QRCode.CorrectLevel.M }); } catch { el.remove(); } };
  if (window.QRCode) return go();
  const s = document.createElement("script");
  s.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
  s.onload = go; s.onerror = () => el.remove(); document.head.appendChild(s);
}
function vJournal() {
  const entries = Object.values(S.journal).filter((j) => j.text).sort((a, b) => a.day - b.day);
  view().innerHTML = `<div class="row spread"><h1>Journal</h1><a class="btn ghost" href="#/me">Back</a></div>
    <p class="muted small">Re-reading your own words is one of the best ways to see how your thinking has changed.</p>` +
    (entries.map((j) => `<div class="card"><div class="eyebrow">Day ${j.day} · ${esc(DAYS[j.day] ? DAYS[j.day].title : "")}</div><p class="small muted">${md(DAYS[j.day] ? DAYS[j.day].reflect : "")}</p><p>${md(j.text)}</p></div>`).join("") || `<div class="empty">No reflections yet. They appear at the end of each day.</div>`);
}
const APP_VERSION = "petro30-1.0";
let fbRating = 0;
function vFeedback(dayStr) {
  const day = +dayStr || 0, draft = lsJSON("p30fbdraft") || {};
  fbRating = draft.rating || 0;
  const opts = [`<option value="">Not about a specific day</option>`].concat(Array.from({ length: TOTAL }, (_, i) => i + 1)
    .map((n) => `<option value="${n}" ${n === (day || draft.day) ? "selected" : ""}>Day ${n}: ${esc(DAYS[n] ? DAYS[n].title : PLANNED[n] || "")}</option>`));
  view().innerHTML = `<div class="row spread"><h1>Send feedback</h1><a class="btn ghost" href="#/me">Back</a></div>
    <p class="muted small">Goes straight to the Petro30 team. Only the team can read it.</p>
    ${!auth ? `<div class="card"><b>Sign in first</b><p class="small muted">Feedback is linked to your account so we can follow up and keep out spam.</p><a class="btn" href="#/me">Sign in with Google</a></div>` : `
    <div class="card">
      <label for="fbk">What kind?</label>
      <select id="fbk">${[["general", "General"], ["bug", "Something's broken"], ["idea", "Idea / feature request"], ["content", "A lesson was confusing or wrong"]]
        .map(([v, t]) => `<option value="${v}" ${draft.kind === v ? "selected" : ""}>${t}</option>`).join("")}</select>
      <label for="fbd">Which lesson?</label><select id="fbd">${opts.join("")}</select>
      <label>Rating</label><div class="row" id="stars" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map((r) => `<button class="btn ghost" data-act="rate" data-r="${r}" role="radio" aria-checked="${r === fbRating}" aria-label="${r} star${r > 1 ? "s" : ""}" style="font-size:1.2rem;padding:6px 12px;color:${r <= fbRating ? "var(--warn)" : "var(--line)"}">★</button>`).join("")}</div>
      <label for="fbm">Your message</label>
      <textarea id="fbm" maxlength="2000" placeholder="What worked? What didn't? What should we add?">${esc(draft.message || "")}</textarea>
      <p class="small muted"><span id="fbc">0</span>/2000 · Please don't include passwords or private info.</p>
      <button class="btn block" data-act="sendFeedback">Send feedback</button>
    </div>`}`;
  const m = $("#fbm");
  if (m) {
    const upd = () => { $("#fbc").textContent = m.value.length; lsSet("p30fbdraft", JSON.stringify({ kind: $("#fbk").value, day: +$("#fbd").value || 0, rating: fbRating, message: m.value })); };
    m.addEventListener("input", upd); $("#fbk").addEventListener("change", upd); $("#fbd").addEventListener("change", upd); upd();
  }
}
async function sendFeedback() {
  const message = $("#fbm").value.trim();
  if (message.length < 3) return toast("Write a few words first");
  const t = await token();
  if (!t) return toast("Please sign in again on the Me tab");
  const body = { kind: $("#fbk").value, day: +$("#fbd").value || null, rating: fbRating || null, message, platform: NATIVE ? "android" : "web", app_version: APP_VERSION };
  try {
    const r = await fetch(`${CLOUD.url}/rest/v1/feedback`, { method: "POST", headers: { apikey: CLOUD.key, Authorization: "Bearer " + t, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(body) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || `Couldn't send (${r.status})`); }
    lsDel("p30fbdraft"); toast("Thank you! Feedback sent 🙏", 3500); location.hash = "#/me";
  } catch (e) { toast((navigator.onLine === false ? "You're offline — your draft is saved. " : "") + e.message, 5000); }
}
function exportBackup() {
  const blob = new Blob([JSON.stringify(S, null, 1)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `petro30-backup-${today()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function importBackup(e) {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    for (const t in PK) for (const rec of Object.values(data[t] || {})) { const k = rec[PK[t]]; if (k != null && (!S[t][k] || rec.updated > S[t][k].updated)) S[t][k] = rec; }
    save(); await sync(); toast("Backup imported"); route();
  } catch { toast("That file isn't a Petro30 backup"); }
}
function applyTheme() { const t = lsGet("p30theme"); if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; }

// ------------------------------------------------------------ actions
const ACT = {
  start() { const t = $("#ntime").value || "08:00"; setKV("notify_time", t); setKV("start_date", today()); location.hash = "#/day/1/0"; },
  locked() { toast("Finish the previous day to unlock this one"); },
  next(el) {
    const n = +el.dataset.day, i = +el.dataset.i, d = DAYS[n], segs = segments(d), seg = segs[i];
    put("progress", { id: `${n}:${seg}`, day: n, done: 1 });
    if (seg === "terms") for (const t of d.terms) if (!S.flash[t.term]) put("flash", { term: t.term, box: 1, due: addDays(today(), 1) });
    if (i + 1 < segs.length) { location.hash = `#/day/${n}/${i + 1}`; return; }
    put("progress", { id: `${n}:complete`, day: n, done: 1 });
    location.hash = `#/done/${n}`;
  },
  reveal(el) { const r = el.parentElement.querySelector(".reveal") || el.parentElement.parentElement.querySelector(".reveal") || el.nextElementSibling; if (r) r.hidden = false; el.remove(); },
  copy(el) { navigator.clipboard?.writeText(el.dataset.cmd).then(() => toast("Copied — paste it into a .py file and run it"), () => toast("Select the text to copy")); },
  answer(el) {
    const d = DAYS[quizState.day], k = +el.dataset.k; quizState.picked = k; if (k === d.quiz[quizState.i].answer) quizState.score++;
    renderQuiz(d); $("#quiz [data-act=quizNext]")?.scrollIntoView({ behavior: "smooth", block: "center" });
  },
  quizNext() { quizState.i++; quizState.picked = null; renderQuiz(DAYS[quizState.day]); },
  quizRetry() { const day = quizState.day; quizState = null; renderQuiz(DAYS[day]); },
  choose(el) {
    const id = el.dataset.id, s = SCENS[id], c = s.nodes[el.dataset.node].choices[+el.dataset.k];
    if (!scenRun || scenRun.id !== id) scenRun = { id, score: 0, path: [] };
    scenRun.score += c.points || 0; scenRun.path.push(el.dataset.node); scenRun.fb = { points: c.points || 0, feedback: c.feedback };
    location.hash = `#/scen/${encodeURIComponent(id)}/${encodeURIComponent(c.next)}`;
  },
  scenRestart(el) { scenRun = null; location.hash = el.getAttribute("href"); },
  flip(el) { flipped = !flipped; el.classList.toggle("flipped", flipped); },
  grade(el) {
    const f = S.flash[el.dataset.term], ok = el.dataset.ok === "1";
    const box = ok ? Math.min(5, (f.box || 1) + 1) : 1;
    put("flash", { term: f.term, box, due: ok ? addDays(today(), INTERVAL[box]) : today() });
    toast(ok ? (box >= 5 ? "Mastered! 🏆" : "Nice — see you in " + INTERVAL[box] + " day(s)") : "No problem — it'll come back soon");
    vCards();
  },
  genTopic() { const a = new Uint8Array(9); crypto.getRandomValues(a); $("#ntfy").value = "petro30-" + Array.from(a, (b) => (b % 36).toString(36)).join(""); },
  saveNotify() {
    const topic = NATIVE ? kv("ntfy_topic") : $("#ntfy").value.trim();
    if (topic && !/^[A-Za-z0-9_-]{6,64}$/.test(topic)) return toast("Topic: 6–64 letters, numbers, - or _");
    setKV("notify_enabled", $("#nen").checked ? "1" : "0"); setKV("notify_time", $("#nt").value || "08:00");
    setKV("nudge_time", $("#nn").value || "20:00"); if (!NATIVE) setKV("ntfy_topic", topic); toast("Reminder settings saved");
    if (NATIVE) { NATIVE.requestNotifications(); NATIVE.setReminders(kv("notify_time", "08:00"), kv("nudge_time", "20:00"), kv("notify_enabled", "1") === "1"); }
  },
  async testNotify() { if (NATIVE) { NATIVE.requestNotifications(); NATIVE.testNotification(); return toast("Test notification sent"); } await sync(); try { await api("/api/test-notify", { method: "POST", body: "{}" }); toast("Test sent — check your desktop and phone"); } catch (e) { toast("Couldn't reach the server: " + e.message); } },
  async saveKey() { lsSet("p30key", $("#akey").value.trim()); const ok = await sync(); toast(needKey ? "That key didn't work" : "Connected ✓"); if (ok) route(); },
  google() { googleSignIn(); },
  rate(el) {
    fbRating = +el.dataset.r;
    document.querySelectorAll("#stars [data-r]").forEach((b) => { const r = +b.dataset.r; b.style.color = r <= fbRating ? "var(--warn)" : "var(--line)"; b.setAttribute("aria-checked", r === fbRating); });
    $("#fbm").dispatchEvent(new Event("input"));
  },
  sendFeedback() { sendFeedback(); },
  signOut() { signOut(); toast("Signed out. Progress stays on this device."); route(); },
  async syncNow() { await sync(); toast(lastErr || $("#syncDot").title); route(); },
  pstart(el) { startTest(el.dataset.mode, el.dataset.cat); },
  pans(el) { const id = T.ids[T.i]; if (T.ans[id] != null && !T.timed) return; T.ans[id] = +el.dataset.k; vTest(); if (!T.timed) $(".box")?.scrollIntoView({ behavior: "smooth", block: "center" }); },
  pnext() { T.i++; vTest(); window.scrollTo(0, 0); },
  pprev() { T.i = Math.max(0, T.i - 1); vTest(); },
  pshowOpen() { const id = T.ids[T.i], txt = ($("#oans") || {}).value || ""; if (txt.trim().length < 20) return toast("Write (or say) your answer first — at least a couple of sentences"); T.open[id] = { text: txt, shown: true, ticks: [] }; vTest(); },
  pgradeOpen() { const id = T.ids[T.i]; T.open[id].ticks = [...document.querySelectorAll("[data-tick]:checked")].map((x) => +x.dataset.tick); T.i++; vTest(); window.scrollTo(0, 0); },
  pquit() { if (!T || T.graded || confirm("Quit this test? Your answers so far won't be graded.")) { clearInterval(tTimer); T = null; location.hash = "#/practice"; } },
  pretry() { const ids = T.ids; T = { ...T, ids: shuffle([...ids]), i: 0, ans: {}, open: {}, start: Date.now(), graded: false }; vTest(); window.scrollTo(0, 0); },
  export: exportBackup,
};
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act || !ACT[el.dataset.act]) return;
  e.preventDefault(); ACT[el.dataset.act](el, e);
});

// ------------------------------------------------------------ focus timer (break every 25 min)
let focusStart = Date.now();
setInterval(() => {
  if (!/^#\/(day|scen|test)/.test(location.hash)) { focusStart = Date.now(); return; }
  if (Date.now() - focusStart > 25 * 60 * 1000) { toast("25 minutes of focus 🧠 Take a 5-minute break — it helps memory.", 7000); focusStart = Date.now(); }
}, 60 * 1000);

// ------------------------------------------------------------ boot
(async function boot() {
  applyTheme();
  const k = new URLSearchParams(location.search).get("k");
  if (k) { lsSet("p30key", k); history.replaceState(null, "", location.pathname + (location.hash || "#/today")); }
  const qs = new URLSearchParams(location.search), hs = new URLSearchParams(location.hash.replace(/^#/, ""));
  const oauthCode = qs.get("code"), oauthErr = qs.get("error_description") || hs.get("error_description");
  if (oauthCode || oauthErr) {
    history.replaceState(null, "", location.pathname + "#/me");
    try { await finishSignIn(oauthCode, oauthErr); toast("Signed in with Google ✓"); } catch (e) { toast(e.message, 6000); }
  }
  if (!NATIVE && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  window.addEventListener("hashchange", route);
  view().innerHTML = `<div class="empty">Loading your lessons…</div>`;
  await Promise.all([loadContent(), sync()]);
  route();
  if (NATIVE) { NATIVE.requestNotifications(); NATIVE.setReminders(kv("notify_time", "08:00"), kv("nudge_time", "20:00"), kv("notify_enabled", "1") === "1"); }
  const busy = () => /^#\/(day|scen|test)/.test(location.hash);
  setInterval(async () => { if (await sync() && !busy()) route(); }, 60 * 1000);
  document.addEventListener("visibilitychange", async () => { if (!document.hidden && await sync() && !busy()) route(); });
})();
