(() => {
"use strict";

// ---------- config (edit config.js, not this file) ----------
const C = window.LEVELUP_CONFIG || {};
const SB_URL = (C.supabaseUrl || "").replace(/\/+$/, "");
const SB_KEY = C.supabaseKey || "";
const NAME = C.name || "friend";
const YEAR = C.year || new Date().getFullYear();
const params = new URLSearchParams(location.search);
const DEMO = params.has("demo");
const START = DEMO ? (YEAR - 1) + "-12-01" : (C.startDate || YEAR + "-01-01"); // day 1
const MIN_DAY = START, MAX_DAY = YEAR + "-12-31";
const TOKEN_KEY = "levelup_token_" + YEAR, QKEY = "levelup_queue_" + YEAR, SNAP_KEY = "levelup_snapshot_" + YEAR;
const CONFIGURED = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(SB_URL) && !!SB_KEY && !/YOUR/.test(SB_KEY + SB_URL);

// ---------- icons (line set, 24px grid) ----------
const P = {
  droplet: '<path d="M12 3c-3 3.8-6 7.4-6 11a6 6 0 0 0 12 0c0-3.6-3-7.2-6-11z"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  sparkle: '<path d="M12 4l1.7 4.3L18 10l-4.3 1.7L12 16l-1.7-4.3L6 10l4.3-1.7z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  dumbbell: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  stretch: '<circle cx="12" cy="4.5" r="1.8"/><path d="M5 9.5l7 1.5 7-1.5M12 11v4.5M12 15.5l-3.5 5M12 15.5l3.5 5"/>',
  book: '<path d="M3 5.5h5.5A3.5 3.5 0 0 1 12 9v10.5a2.5 2.5 0 0 0-2.5-2.5H3z"/><path d="M21 5.5h-5.5A3.5 3.5 0 0 0 12 9v10.5a2.5 2.5 0 0 1 2.5-2.5H21z"/>',
  pen: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  message: '<path d="M20.5 12a8.5 8.5 0 0 1-12.4 7.5L3.5 20.5l1.1-4.4A8.5 8.5 0 1 1 20.5 12z"/>',
  shield: '<path d="M12 3l7 3v5.5c0 4.6-3 7.9-7 9.5-4-1.6-7-4.9-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  left: '<path d="M15 18l-6-6 6-6"/>',
  right: '<path d="M9 18l6-6-6-6"/>',
  flame: '<path d="M12 3c.8 3.2 5 5.3 5 10a5 5 0 0 1-10 0c0-2.1 1-3.6 2.2-4.6.1 1.8.9 2.9 2 3.1-.3-3 .2-5.5.8-8.5z"/>',
  medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.6 10.6L6 3h4.2L12 7l1.8-4H18l-2.6 7.6"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4.5" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8v12"/><path d="M12 8C10.5 4.5 6.5 4.5 6.5 6.6 6.5 8 9.5 8 12 8zm0 0c1.5-3.5 5.5-3.5 5.5-1.4C17.5 8 14.5 8 12 8z"/>',
  lock: '<rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  undo: '<path d="M4 7v5h5"/><path d="M4.5 12A8 8 0 1 0 7 6.3L4 9"/>',
  download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4.5 19.5h15"/>',
  install: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M12 7.5v7M9.5 12l2.5 2.5 2.5-2.5"/>',
  logout: '<path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14M10 16l-4-4 4-4M6 12h9"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  offline: '<path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 4.2-2.4M19 13a10 10 0 0 0-2-1.5M2 9.3A15 15 0 0 1 6.3 6.6M12 5a15 15 0 0 1 10 4.3"/><circle cx="12" cy="20" r=".6"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  share: '<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 13v6.5h14V13"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.5 3c0 5.4-7.5 10-7.5 10z"/>',
  walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="M10 21l2-6 3 3v3M9 11l3-3 3 3 3 1M12 8l-1 5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'
};
const icon = (n, cls = "") => `<span class="ico ${cls}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ""}</svg></span>`;
function hydrateIcons(root = document) { root.querySelectorAll(".ico[data-i]").forEach(el => { el.outerHTML = icon(el.dataset.i); }); }
hydrateIcons();

// ---------- plan (from config.js) ----------
const HABITS = (C.habits || []).map(h => ({id:h.id, ic:h.icon || "check", nm:h.name, ds:h.desc || "", days:h.days, rest:h.offDesc, restIc:h.offIcon || h.icon || "check"}));
const MAXP = HABITS.length || 1;
const STREAK_HABITS = (C.streakHabits || []).filter(id => HABITS.some(h => h.id === id));
const BADGE_STEPS = C.badgeSteps || [7,21,30,90,180,365];
const LEVELS = (C.levels || []).map(l => ({min:l.min, k:l.key, nm:l.name})).sort((a,b) => b.min - a.min);
const TOP = LEVELS[0] ? LEVELS[0].min : MAXP * 25;
const REWARD_AT = C.rewardAt || (LEVELS[1] ? LEVELS[1].min : 150);
const QUARTERS = (C.quarters || []).map(q => ({q:q.label, t:q.title, d:q.desc}));
const CHALLENGES = C.challenges || [];
const COUNTERS = (C.counters || []).map(c => ({k:c.key, nm:c.name, target:c.target, area:c.area || "Goals", ask:c.askLabel}));
const MILESTONES = (C.milestones || []).map(m => ({k:m.key, nm:m.name, due:m.due, area:m.area || "Goals"}));
const HABIT_TARGETS = C.habitTargets || [];
const habitById = id => HABITS.find(h => h.id === id);
const MOODS = ["Rough","Low","Okay","Good","Great"];

// ---------- dates ----------
const pad = n => String(n).padStart(2,"0");
const ymd = d => d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parse = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate()+n); return ymd(d); };
const todayStr = () => ymd(new Date());
const dow = s => parse(s).getDay();
const scheduled = (h, s) => !h.days || h.days.includes(dow(s));
const monthKey = s => s.slice(0,7);
const clampDay = s => s < MIN_DAY ? MIN_DAY : s > MAX_DAY ? MAX_DAY : s;
const fmtDay = s => parse(s).toLocaleDateString(undefined,{weekday:"long", day:"numeric", month:"long"});
const fmtMed = s => parse(s).toLocaleDateString(undefined,{weekday:"short", day:"numeric", month:"short"});
const fmtShort = s => parse(s).toLocaleDateString(undefined,{day:"numeric", month:"short"});
const monthName = mk => new Date(+mk.slice(0,4), +mk.slice(5,7)-1, 1).toLocaleDateString(undefined,{month:"long", year:"numeric"});
const weekStart = s => { const d = dow(s); return addDays(s, -((d+6)%7)); };
const daysBetween = (a,b) => Math.round((parse(b)-parse(a))/86400000);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const started = () => todayStr() >= START;

// ---------- state ----------
const S = {
  token: null, checks: new Set(), days: {}, events: [], milestones: {}, rewards: {}, settings: {}, agentKeys: null, newKey: null,
  tab: "today", day: clampDay(todayStr()), week: weekStart(clampDay(todayStr())), offlineData: false
};
const key = (d,h) => d+"|"+h;
const done = (d,h) => S.checks.has(key(d,h));
const dayPoints = d => HABITS.reduce((a,h) => a + (done(d,h.id)?1:0), 0);

// ---------- backend ----------
async function rpc(fn, args) {
  if (DEMO) return demoRpc(fn, args || {});
  const res = await fetch(SB_URL + "/rest/v1/rpc/" + fn, {
    method: "POST", headers: {"apikey": SB_KEY, "Content-Type": "application/json"}, body: JSON.stringify(args || {})
  });
  const txt = await res.text();
  let data = null; try { data = txt ? JSON.parse(txt) : null; } catch(e) { data = txt; }
  if (!res.ok) { const err = new Error((data && data.message) || ("HTTP " + res.status)); err.code = data && data.code; err.status = res.status; throw err; }
  return data;
}
const authed = (fn, args) => rpc(fn, Object.assign({p_token: S.token}, args));

let queue = []; try { queue = JSON.parse(localStorage.getItem(QKEY) || "[]"); } catch(e) {}
let flushing = false;
function enqueue(fn, args, dedupe) {
  if (dedupe) queue = queue.filter(q => q.d !== dedupe);
  queue.push({fn, args, d: dedupe || null}); saveQueue(); flush();
}
function saveQueue(){ if (!DEMO) localStorage.setItem(QKEY, JSON.stringify(queue)); setSync(); }
async function flush() {
  if (flushing || !queue.length) { setSync(); return; }
  flushing = true; setSync();
  while (queue.length) {
    try { await authed(queue[0].fn, queue[0].args); queue.shift(); saveQueue(); }
    catch (e) {
      if (e.code === "28000") { flushing = false; signOut(true); return; }
      if (e.status && e.status < 500) { queue.shift(); saveQueue(); toast("One change could not be saved"); continue; }
      flushing = false; setSync(true); setTimeout(flush, 8000); return;
    }
  }
  flushing = false; setSync(); snapshot();
}
addEventListener("online", () => { flush(); if (S.offlineData) boot(); });
function setSync(off) {
  const el = document.getElementById("sync"); if (!el) return;
  if (DEMO) { el.className = "sync wait"; el.textContent = "Demo"; return; }
  if (off || !navigator.onLine) { el.className = "sync off"; el.textContent = "Offline"; }
  else if (queue.length) { el.className = "sync wait"; el.textContent = "Saving"; }
  else { el.className = "sync"; el.textContent = "Saved"; }
}
function snapshot() {
  if (DEMO) return;
  try { localStorage.setItem(SNAP_KEY, JSON.stringify({checks:[...S.checks], days:S.days, events:S.events, milestones:S.milestones, rewards:S.rewards, settings:S.settings})); } catch(e) {}
}

// ---------- demo ----------
let demoDb = null;
function demoRpc(fn, a) {
  if (!demoDb) {
    demoDb = {checks:new Set(), days:{}, events:[], ms:{}, rw:{}, st:{}, keys:[], id:1};
    const t = clampDay(todayStr());
    for (let i=1;i<=24;i++){ const d = addDays(t,-i); if (d < MIN_DAY) break; HABITS.forEach(h => { if (Math.random() < .72) demoDb.checks.add(key(d,h.id)); }); demoDb.days[d] = {day:d, sleep_hours:6.5+Math.round(Math.random()*4)/2, mood:3+Math.round(Math.random()*2)}; }
  }
  const D = demoDb;
  return new Promise(res => setTimeout(() => {
    switch (fn) {
      case "lvl_status": return res({claimed:true});
      case "lvl_login": case "lvl_claim": return res({ok:true, token:"demo"});
      case "lvl_get_all": return res({checks:[...D.checks].map(x => ({d:x.split("|")[0], h:+x.split("|")[1]})), days:Object.values(D.days), events:D.events, milestones:D.ms, rewards:D.rw, settings:D.st});
      case "lvl_set_check": a.p_done ? D.checks.add(key(a.p_day,a.p_habit)) : D.checks.delete(key(a.p_day,a.p_habit)); return res(null);
      case "lvl_set_day": D.days[a.p_day] = Object.assign({day:a.p_day}, a.p_data); return res(null);
      case "lvl_add_event": { const id = D.id++; D.events.push({id, k:a.p_key, d:a.p_day, a:a.p_amount, l:a.p_label}); return res(id); }
      case "lvl_delete_event": D.events = D.events.filter(e => e.id !== a.p_id); return res(null);
      case "lvl_set_milestone": if (a.p_done) D.ms[a.p_key] = a.p_done; else delete D.ms[a.p_key]; return res(null);
      case "lvl_set_reward": D.rw[a.p_month] = {reward:a.p_reward, claimed_at:a.p_claimed?new Date().toISOString():null}; return res(null);
      case "lvl_set_setting": D.st[a.p_key] = a.p_value; return res(null);
      case "lvl_list_agent_keys": return res(D.keys || []);
      case "lvl_create_agent_key": { D.keys = D.keys || []; const id = D.id++; D.keys.push({id, label:a.p_label, created_at:new Date().toISOString()}); return res({id, key:"lvlk_demo_only_not_a_real_key"}); }
      case "lvl_revoke_agent_key": D.keys = (D.keys || []).filter(k => k.id !== a.p_id); return res(null);
      default: return res(null);
    }
  }, 100));
}

// ---------- stats ----------
function streakFor(h, upTo) { let d = upTo; if (!done(d,h)) d = addDays(d,-1); let n = 0; while (d >= MIN_DAY && done(d,h)) { n++; d = addDays(d,-1); } return n; }
function bestStreak(h) {
  const days = [...S.checks].filter(x => x.endsWith("|"+h)).map(x => x.split("|")[0]).sort();
  let best = 0, cur = 0, prev = null;
  for (const d of days) { cur = (prev && addDays(prev,1) === d) ? cur+1 : 1; best = Math.max(best,cur); prev = d; }
  return best;
}
function monthPoints(mk) { let p = 0; for (const x of S.checks) if (x.startsWith(mk)) p++; return p; }
const levelFor = p => LEVELS.find(l => p >= l.min) || null;
const nextLevel = p => [...LEVELS].reverse().find(l => p < l.min) || null;
function yearDays(fn) { let n=0; for (const x of S.checks) { const [d,h]=x.split("|"); if (d.startsWith(YEAR+"-") && fn(d,+h)) n++; } return n; }
function habitTargetValue(t) { if (t.type === "streak") return bestStreak(t.habit); const h = habitById(t.habit); if (!h) return 0; return yearDays((d,id) => id === t.habit && (!t.onlyScheduled || scheduled(h,d))); }
const totalPoints = () => S.checks.size;
function perfectDays() { const c={}; for (const x of S.checks){ const d=x.split("|")[0]; c[d]=(c[d]||0)+1; } return Object.values(c).filter(v=>v>=MAXP).length; }
const counterTotal = k => S.events.filter(e => e.k===k && e.d.startsWith(YEAR+"-")).reduce((a,e)=>a+(e.a||0),0);
function sleepAvg() { const v = Object.values(S.days).filter(m => m.day >= START && m.day.startsWith(YEAR+"-") && m.sleep_hours != null).map(m => +m.sleep_hours); return v.length ? v.reduce((a,b)=>a+b,0)/v.length : null; }
const badgeCount = () => STREAK_HABITS.reduce((a,h) => a + BADGE_STEPS.filter(s => bestStreak(h) >= s).length, 0);
function dayLabel(){ const t = todayStr(); if (t < START) { const n = daysBetween(t,START); return `Starts in ${n} day${n===1?"":"s"}`; } return `Day ${Math.min(daysBetween(START,t)+1, daysBetween(START,MAX_DAY)+1)}`; }

// ---------- ui helpers ----------
let toastT;
function toast(msg) { const t = document.getElementById("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(()=>t.classList.remove("show"), 2200); }
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch(e) {} };
const app = document.getElementById("app");
function ring(v, max, size=96, stroke=8) {
  const r = (size-stroke)/2, c = 2*Math.PI*r, off = c*(1-Math.min(1,v/max)), col = v>=max ? "var(--success)" : "var(--primary)";
  return `<svg width="${size}" height="${size}" aria-hidden="true"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="${stroke}"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}"/></svg>`;
}
const meter = (pct, ok) => `<div class="meter ${ok?"ok":""}"><i style="width:${Math.max(0,Math.min(100,pct))}%"></i></div>`;

// ---------- install (PWA) ----------
let installEvt = null;
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; if (S.token) render(); });
addEventListener("appinstalled", () => { installEvt = null; toast("LevelUp is on your home screen"); if (S.token) render(); });
async function doInstall() {
  if (!installEvt) return;
  installEvt.prompt(); const r = await installEvt.userChoice; installEvt = null; if (r.outcome === "accepted") toast("Installing LevelUp"); render();
}
if ("serviceWorker" in navigator && !DEMO) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));

// ---------- theme ----------
function applyTheme(t) {
  localStorage.setItem("lu_theme", t);
  const eff = t === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : t;
  document.documentElement.dataset.theme = eff;
  document.querySelector('meta[name="theme-color"]').content = eff === "dark" ? "#0F1117" : "#F7F8FA";
}
applyTheme(localStorage.getItem("lu_theme") || "light");

// ---------- auth ----------
function authScreen(claimed, msg) {
  document.getElementById("tabs").classList.add("hidden");
  app.innerHTML = `<div class="auth fade">
    <div class="brand"><div class="mark"></div><h1>LevelUp</h1><div class="muted">${claimed ? `Welcome back, ${NAME}.` : "Build a better version of yourself, one day at a time."}</div></div>
    <div class="card">
      ${claimed ? "" : `<label class="label" for="code" style="margin-top:0">Setup code</label><input class="input" id="code" autocomplete="off" autocapitalize="characters" placeholder="The code you set in Supabase">`}
      <label class="label" for="pw" ${claimed?'style="margin-top:0"':""}>${claimed ? "Passphrase" : "New passphrase (8+ characters)"}</label>
      <input class="input" id="pw" type="password" autocomplete="${claimed?"current-password":"new-password"}">
      ${claimed ? "" : `<label class="label" for="pw2">Type it again</label><input class="input" id="pw2" type="password" autocomplete="new-password">`}
      <div style="height:16px"></div>
      <button class="btn" id="go">${claimed ? "Sign in" : "Create my space"}</button>
      <div class="err" id="err">${esc(msg||"")}</div>
    </div>
    ${claimed ? "" : '<p class="caption" style="text-align:center">Only you can open your data. Forgot your passphrase later? Run select lvl.reset_passphrase(); in Supabase, then set a new setup code.</p>'}
  </div>`;
  const err = document.getElementById("err"), go = document.getElementById("go"), label = go.textContent;
  const submit = async () => {
    err.textContent = ""; go.disabled = true; go.textContent = "One moment";
    try {
      let r;
      if (claimed) r = await rpc("lvl_login", {p_pass: document.getElementById("pw").value});
      else {
        const p1 = document.getElementById("pw").value, p2 = document.getElementById("pw2").value;
        if (p1.length < 8) throw new Error("Use at least 8 characters.");
        if (p1 !== p2) throw new Error("The two passphrases differ.");
        r = await rpc("lvl_claim", {p_code: document.getElementById("code").value, p_pass: p1});
      }
      if (!r || !r.ok) throw new Error({bad_pass:"Wrong passphrase.", bad_code:"Wrong setup code.", locked:"Too many tries. Wait 15 minutes.", not_claimed:"Not set up yet.", no_setup_code:"Set a setup code in Supabase first.", pass_too_short:"Use at least 8 characters."}[r && r.error] || "Sign in failed.");
      S.token = r.token; if (!DEMO) localStorage.setItem(TOKEN_KEY, r.token);
      await boot();
    } catch (e) {
      err.textContent = /already_claimed/.test(e.message) ? "Already set up. Reload to sign in." : /locked/.test(e.message) ? "Too many tries. Wait 15 minutes." : /fetch|network/i.test(e.message) ? "You're offline. Connect and try again." : e.message;
      go.disabled = false; go.textContent = label;
    }
  };
  go.onclick = submit;
  app.querySelectorAll("input").forEach(i => i.addEventListener("keydown", e => { if (e.key === "Enter") submit(); }));
}
async function signOut(expired) {
  try { if (!expired && S.token && !DEMO) await rpc("lvl_logout", {p_token:S.token}); } catch(e) {}
  [TOKEN_KEY, SNAP_KEY].forEach(k => localStorage.removeItem(k)); S.token = null;
  authScreen(true, expired ? "Session ended. Sign in again." : "");
}

// ---------- load ----------
function ingest(d, fromSnap) {
  S.checks = new Set(fromSnap ? (d.checks||[]).filter(x => x.split("|")[0] >= START) : (d.checks||[]).filter(c => c.d >= START).map(c => key(c.d, c.h)));
  S.days = {}; if (fromSnap) S.days = d.days || {}; else (d.days||[]).forEach(m => S.days[m.day] = m);
  S.events = d.events || []; S.milestones = d.milestones || {}; S.rewards = d.rewards || {};
  S.settings = d.settings || {};
}
async function load() {
  try { ingest(await authed("lvl_get_all"), false); S.offlineData = false; snapshot(); }
  catch (e) {
    if (e.code === "28000") throw e;
    const snap = !DEMO && localStorage.getItem(SNAP_KEY);
    if (!snap) throw e;
    ingest(JSON.parse(snap), true); S.offlineData = true;
  }
  for (const q of queue) applyLocal(q.fn, q.args);
}
function applyLocal(fn, a) {
  if (fn === "lvl_set_check") { a.p_done ? S.checks.add(key(a.p_day,a.p_habit)) : S.checks.delete(key(a.p_day,a.p_habit)); }
  else if (fn === "lvl_set_day") S.days[a.p_day] = Object.assign({day:a.p_day}, a.p_data);
  else if (fn === "lvl_set_milestone") { if (a.p_done) S.milestones[a.p_key] = a.p_done; else delete S.milestones[a.p_key]; }
  else if (fn === "lvl_set_reward") S.rewards[a.p_month] = {reward:a.p_reward, claimed_at:a.p_claimed ? (S.rewards[a.p_month]?.claimed_at || new Date().toISOString()) : null};
  else if (fn === "lvl_set_setting") S.settings[a.p_key] = a.p_value;
}
async function boot() {
  try { await load(); }
  catch (e) {
    if (e.code === "28000") return signOut(true);
    app.innerHTML = `<div class="auth fade"><div class="brand"><div class="mark"></div><h1>Can't reach your data</h1><div class="muted">Check your connection and try again.</div></div><button class="btn" id="rt">Try again</button></div>`;
    document.getElementById("rt").onclick = boot; return;
  }
  document.getElementById("tabs").classList.remove("hidden");
  const t = params.get("tab"); if (["today","week","goals","me"].includes(t)) S.tab = t;
  render(); flush();
}

// ---------- render ----------
function header() {
  const t = todayStr();
  return `<header class="top">
    <div class="mark" aria-hidden="true"></div>
    <div class="grow"><h1>Hey ${NAME}</h1><div class="sub">${dayLabel()} · ${totalPoints()} pts · <span class="sync" id="sync"></span></div></div>
  </header>
  ${DEMO ? '<div class="demo">Demo with sample data. Nothing is saved.</div>' : ""}
  ${S.offlineData ? `<div class="banner">${icon("offline")}<div class="small">You're offline. Showing your last saved data, and new ticks sync when you reconnect.</div></div>` : ""}`;
}
const bind = {};
function render() {
  document.querySelectorAll(".tabbar button").forEach(b => { b.classList.toggle("on", b.dataset.tab === S.tab); b.setAttribute("aria-current", b.dataset.tab === S.tab ? "page" : "false"); });
  const views = {today: viewToday, week: viewWeek, goals: viewGoals, me: viewMe};
  app.innerHTML = header() + `<main class="fade">${views[S.tab]()}</main>`;
  bind[S.tab] && bind[S.tab]();
  setSync();
}
document.querySelectorAll(".tabbar button").forEach(b => b.onclick = () => { S.tab = b.dataset.tab; buzz(5); render(); scrollTo({top:0}); });
const quarterOf = s => Math.floor((+s.slice(5,7)-1)/3);
function focusCard(q) { if (!q) return ""; return `<div class="card"><div class="eyebrow">${q.q} focus</div><div style="font-weight:600;font-size:17px;margin:4px 0 2px">${q.t}</div><div class="small muted">${q.d}</div></div>`; }

// Today
function viewPrelaunch() {
  const n = daysBetween(todayStr(), START);
  return `
  <div class="card count">
    <div class="eyebrow">Day 1 is ${fmtDay(START)}</div>
    <div class="n num">${n}</div>
    <div style="font-weight:600">day${n===1?"":"s"} to go</div>
    <p class="small muted" style="margin:8px 0 0">Points, streaks, medals and your year review all start counting on day 1.</p>
  </div>
  ${installCard()}
  <div class="card"><div class="card-h"><h2>Your Daily 8</h2><span class="caption">1 point each</span></div>
    <div class="divide">${HABITS.map(h=>`<div class="line"><div class="hi-s" style="color:var(--primary)">${icon(h.ic)}</div><div class="grow">${h.nm}</div><div class="small muted">${esc(h.ds)}${h.days?` · ${h.days.map(x=>"Sun Mon Tue Wed Thu Fri Sat".split(" ")[x]).join(", ")}`:""}</div></div>`).join("")}</div>
  </div>
  <div class="card"><div class="card-h"><h2>Get ready</h2></div>
    <div class="divide">
      <div class="line">${icon("gift")}<div class="grow">Pick your first monthly reward</div><button class="chip" id="gorw">Set it</button></div>
      ${CHALLENGES[0] ? `<div class="line">${icon("flag")}<div class="grow">First challenge</div><div class="small muted">${esc(CHALLENGES[+START.slice(5,7)-1] || CHALLENGES[0])}</div></div>` : ""}
    </div>
  </div>
  ${focusCard(QUARTERS[quarterOf(START)])}`;
}
function viewToday() {
  if (!started()) return viewPrelaunch();
  const d = S.day, pts = dayPoints(d), m = S.days[d] || {}, isToday = d === todayStr();
  const mk = monthKey(d), mp = monthPoints(mk), lvl = levelFor(mp), nxt = nextLevel(mp);
  const msg = pts>=MAXP ? "Perfect day" : pts>=MAXP*.75 ? "Strong day, close it out" : pts>=MAXP*.35 ? "Building momentum" : pts>0 ? "Good start" : "Tap a habit to score";
  const bestNow = Math.max(0, ...STREAK_HABITS.map(h => streakFor(h, d)));
  return `
  <div class="daynav">
    <button class="iconbtn" id="prev" ${d<=MIN_DAY?"disabled":""} aria-label="Previous day">${icon("left")}</button>
    <div class="t"><b>${isToday ? "Today" : fmtMed(d)}</b><span class="caption">${isToday ? fmtMed(d) : "Editing a past day"}</span></div>
    <button class="iconbtn" id="next" ${d>=MAX_DAY||d>=todayStr()?"disabled":""} aria-label="Next day">${icon("right")}</button>
  </div>
  <div class="card"><div class="hero">
    <div class="ring">${ring(pts,MAXP)}<div class="c"><div><b class="num">${pts}</b><span class="caption">of ${MAXP}</span></div></div></div>
    <div class="grow"><h2>${msg}</h2>
      <div class="small muted">${monthName(mk)}: <span class="num" style="color:var(--ink);font-weight:600">${mp}</span> pts${lvl?` · ${lvl.nm}`:""}</div>
      <div class="small muted">${nxt?`${nxt.min-mp} to ${nxt.nm}`:"Top medal reached"}${bestNow?` · ${bestNow}-day streak`:""}</div>
    </div></div></div>
  <div class="habits">${HABITS.map(h => {
    const on = done(d,h.id), st = STREAK_HABITS.includes(h.id) ? streakFor(h.id, d) : 0, rest = !!h.rest && !scheduled(h,d);
    return `<button class="habit ${on?"on":""}" data-h="${h.id}" aria-pressed="${on}">
      <span class="hi">${icon(rest ? h.restIc : h.ic)}</span><span class="nm">${esc(h.nm)}</span>
      <span class="ds">${esc(rest ? h.rest : h.ds)}</span>
      <span class="ck">${icon("check")}</span>${st?`<span class="st">${icon("flame")}${st}</span>`:""}</button>`; }).join("")}
  </div>
  ${CHALLENGES.length ? `<div class="card">
    <button class="check-row ${m.challenge_done?"on":""}" id="chal">
      <span class="box">${icon("check")}</span>
      <span class="grow"><span class="eyebrow">Month challenge</span><br><span style="font-weight:500">${esc(CHALLENGES[+d.slice(5,7)-1])}</span></span>
    </button>
  </div>` : ""}
  <div class="card">
    <div class="card-h"><h2>Check in</h2><span class="caption">Not scored</span></div>
    <div class="divide">
      <div class="line"><div class="grow">Sleep last night</div><div class="stepper"><button data-sl="-0.5" aria-label="Less sleep">−</button><b id="slv" class="num">${m.sleep_hours!=null?(+m.sleep_hours).toFixed(1)+" h":"–"}</b><button data-sl="0.5" aria-label="More sleep">+</button></div></div>
      <div class="line"><div class="grow">Pages read</div><div class="stepper"><button data-pg="-5" aria-label="Fewer pages">−</button><b id="pgv" class="num">${m.pages_read ?? "–"}</b><button data-pg="5" aria-label="More pages">+</button></div></div>
    </div>
    <label class="label">Mood</label>
    <div class="seg" id="moods">${MOODS.map((x,i)=>`<button data-mood="${i+1}" class="${m.mood===i+1?"on":""}">${x}</button>`).join("")}</div>
    <label class="label" for="win">Today's win</label>
    <input class="input" id="win" maxlength="500" placeholder="One line" value="${esc(m.win||"")}">
    <label class="label" for="note">Notes</label>
    <textarea class="input" id="note" maxlength="2000" placeholder="Lesson, thoughts, tomorrow's focus">${esc(m.note||"")}</textarea>
  </div>
  ${focusCard(QUARTERS[quarterOf(d)])}`;
}
let dayTimer;
function saveDay(d, patch) {
  const m = Object.assign({}, S.days[d] || {}, patch);
  S.days[d] = Object.assign({day:d}, m);
  enqueue("lvl_set_day", {p_day:d, p_data:{sleep_hours:m.sleep_hours ?? "", mood:m.mood ?? "", pages_read:m.pages_read ?? "", challenge_done:!!m.challenge_done, win:m.win||"", note:m.note||""}}, "day|"+d);
}
bind.today = () => {
  if (!started()) { bindInstall(); const g = document.getElementById("gorw"); if (g) g.onclick = () => { S.tab = "me"; render(); scrollTo({top:0}); }; return; }
  const d = S.day;
  document.getElementById("prev").onclick = () => { S.day = clampDay(addDays(d,-1)); render(); };
  document.getElementById("next").onclick = () => { S.day = clampDay(addDays(d,1)); render(); };
  app.querySelectorAll(".habit").forEach(el => el.onclick = () => toggle(d, +el.dataset.h));
  const chal = document.getElementById("chal"); if (chal) chal.onclick = () => { const v = !(S.days[d]||{}).challenge_done; saveDay(d,{challenge_done:v}); if (v) { buzz(12); toast("Challenge done for today"); } render(); };
  app.querySelectorAll("[data-sl]").forEach(b => b.onclick = () => { const cur = (S.days[d]||{}).sleep_hours; let v = cur==null ? 7 : +cur + +b.dataset.sl; v = Math.max(0,Math.min(14,v)); saveDay(d,{sleep_hours:v}); document.getElementById("slv").textContent = v.toFixed(1)+" h"; buzz(5); });
  app.querySelectorAll("[data-pg]").forEach(b => b.onclick = () => { const cur = (S.days[d]||{}).pages_read; let v = cur==null ? 10 : +cur + +b.dataset.pg; v = Math.max(0,Math.min(500,v)); saveDay(d,{pages_read:v}); document.getElementById("pgv").textContent = v; buzz(5); if (v >= 10 && !done(d,5)) toggle(d,5); });
  app.querySelectorAll("[data-mood]").forEach(b => b.onclick = () => { saveDay(d,{mood:+b.dataset.mood}); app.querySelectorAll("[data-mood]").forEach(x=>x.classList.toggle("on", x===b)); buzz(5); });
  const txt = id => { const el = document.getElementById(id); el.oninput = () => { clearTimeout(dayTimer); dayTimer = setTimeout(()=>saveDay(d,{[id]:el.value}), 700); }; el.onblur = () => { clearTimeout(dayTimer); if (((S.days[d]||{})[id]||"") !== el.value) saveDay(d,{[id]:el.value}); }; };
  txt("win"); txt("note");
};
function toggle(d, h) {
  const before = badgeCount(), lvB = levelFor(monthPoints(monthKey(d))), on = !done(d,h);
  on ? S.checks.add(key(d,h)) : S.checks.delete(key(d,h));
  enqueue("lvl_set_check", {p_day:d, p_habit:h, p_done:on}, "chk|"+d+"|"+h);
  buzz(on?10:5);
  const pts = dayPoints(d), after = badgeCount(), lvA = levelFor(monthPoints(monthKey(d)));
  render();
  if (!on) return;
  const el = app.querySelector(`.habit[data-h="${h}"]`); el && el.classList.add("pop");
  if (pts >= MAXP) { buzz([10,60,10]); toast(`${MAXP} of ${MAXP}. Perfect day.`); }
  else if (after > before) toast("New streak badge earned");
  else if (lvA && (!lvB || lvA.min > lvB.min)) toast(`${lvA.nm} reached for ${monthName(monthKey(d)).split(" ")[0]}`);
}

// Week
function heat(p) { const r = p / MAXP; return p<=0 ? "var(--heat-0)" : r<=.25 ? "var(--heat-1)" : r<=.5 ? "var(--heat-2)" : r<=.75 ? "var(--heat-3)" : "var(--heat-4)"; }
function yearMap() {
  const t = todayStr();
  let html = '<div class="months">';
  for (let mo=0; mo<12; mo++) {
    const first = new Date(YEAR, mo, 1), n = new Date(YEAR, mo+1, 0).getDate(), lead = (first.getDay()+6)%7;
    html += `<div class="mon"><b>${first.toLocaleDateString(undefined,{month:"short"})}</b><div class="g">${'<i class="x"></i>'.repeat(lead)}`;
    for (let dd=1; dd<=n; dd++) { const d = YEAR+"-"+pad(mo+1)+"-"+pad(dd); html += `<i class="${d===t?"td":""}" style="background:${d<START?"transparent":heat(dayPoints(d))}" title="${d}"></i>`; }
    html += "</div></div>";
  }
  return html + "</div>";
}
function viewWeek() {
  if (!started() && S.week < START) S.week = weekStart(START);
  const ws = S.week, days = [...Array(7)].map((_,i)=>addDays(ws,i)), t = todayStr();
  const tot = days.reduce((a,d)=>a+dayPoints(d),0);
  const perfect = days.filter(d => dayPoints(d) >= MAXP).length;
  const prevOk = addDays(ws,-1) >= MIN_DAY, nextOk = addDays(ws,7) <= MAX_DAY && addDays(ws,7) <= (started()?t:START);
  return `
  <div class="daynav">
    <button class="iconbtn" id="wprev" ${prevOk?"":"disabled"} aria-label="Previous week">${icon("left")}</button>
    <div class="t"><b>${fmtShort(ws)} to ${fmtShort(addDays(ws,6))}</b><span class="caption num">${tot} of ${MAXP*7} points${perfect?` · ${perfect} perfect`:""}</span></div>
    <button class="iconbtn" id="wnext" ${nextOk?"":"disabled"} aria-label="Next week">${icon("right")}</button>
  </div>
  <div class="card" style="padding:12px 10px">
    <table class="wk"><thead><tr><th></th>${days.map(d=>`<th class="${d===t?"today":""}">${parse(d).toLocaleDateString(undefined,{weekday:"narrow"})}<b>${+d.slice(8)}</b></th>`).join("")}</tr></thead>
    <tbody>${HABITS.map(h=>`<tr><td class="h"><span class="row">${icon(h.ic)}<span>${esc(h.nm)}</span></span></td>${days.map(d=>{
      const inR = d>=MIN_DAY && d<=MAX_DAY, fut = d>t, on = done(d,h.id);
      return `<td>${inR?`<button class="dot ${on?"on":""} ${scheduled(h,d)?"":"rest"} ${fut?"fut":""}" data-d="${d}" data-h="${h.id}" ${fut?"disabled":""} aria-label="${h.nm} ${d}${on?" done":""}">${icon("check")}</button>`:""}</td>`;}).join("")}</tr>`).join("")}</tbody>
    <tfoot><tr><td class="h caption">Points</td>${days.map(d=>`<td class="num">${d>=MIN_DAY?dayPoints(d):""}</td>`).join("")}</tr></tfoot></table>
    <div class="caption" style="padding:6px 4px 0">Dashed circles are off days for that habit. Tap a past day to fix it.</div>
  </div>
  <div class="card"><div class="card-h"><h2>${YEAR} at a glance</h2><span class="caption">From ${fmtShort(START)}</span></div>${yearMap()}
    <div class="legend">Less ${[0,.25,.5,.75,1].map(v=>`<i style="background:${heat(v*MAXP)}"></i>`).join("")} More</div>
  </div>`;
}
bind.week = () => {
  document.getElementById("wprev").onclick = () => { S.week = addDays(S.week,-7); render(); };
  document.getElementById("wnext").onclick = () => { S.week = addDays(S.week,7); render(); };
  app.querySelectorAll(".dot[data-d]").forEach(b => b.onclick = () => {
    const d = b.dataset.d, h = +b.dataset.h, on = !done(d,h);
    on ? S.checks.add(key(d,h)) : S.checks.delete(key(d,h));
    enqueue("lvl_set_check", {p_day:d, p_habit:h, p_done:on}, "chk|"+d+"|"+h); buzz(6); render();
  });
};

// Goals
function pace(val, target) {
  const t = todayStr(); if (t < START || !t.startsWith(YEAR+"-")) return "";
  const exp = Math.round(target * (daysBetween(START,t)+1) / (daysBetween(START,MAX_DAY)+1)), diff = val - exp;
  return diff >= 0 ? '<span class="pace ok">On pace</span>' : `<span class="pace behind">${-diff} behind pace</span>`;
}
function goal(nm, val, target, label, extra="") {
  return `<div class="goal"><div class="t"><b>${esc(nm)}</b><span class="num">${label ?? `${val} / ${target}`}</span></div>${meter(target?val/target*100:0, val>=target)}${extra}</div>`;
}
function counterGoal(c) {
  const v = counterTotal(c.k), last = S.events.filter(e=>e.k===c.k).slice(-1)[0];
  return goal(c.nm, v, c.target, null, `<div class="act"><button class="chip" data-add="${c.k}">${icon("plus")}Add</button>${last?`<button class="chip" data-undo="${last.id}">${icon("undo")}Undo</button>`:""}<span class="grow"></span>${c.target>=12?pace(v,c.target):""}</div>${last&&last.l?`<div class="caption" style="margin-top:6px">Last: ${esc(last.l)}</div>`:""}`);
}
function viewGoals() {
  const t = todayStr(), qs = t >= START && t.startsWith(YEAR+"-") ? t : YEAR+"-01-01", areas = {}, add = (k, html) => (areas[k] = areas[k] || []).push(html);
  HABIT_TARGETS.forEach(ht => { const h = habitById(ht.habit); if (!h) return; const v = habitTargetValue(ht);
    add(ht.area || "Habits", ht.type === "streak" ? goal(ht.name || h.nm, v, ht.target, `Best ${v} / ${ht.target}`)
      : goal(ht.name || h.nm, v, ht.target, null, `<div class="act">${ht.onlyScheduled&&h.days?`<span class="caption">Scheduled days only</span>`:""}<span class="grow"></span>${pace(v, ht.target)}</div>`)); });
  if (C.sleepTarget) { const sa = sleepAvg(); add("Health", goal("Sleep average", sa||0, C.sleepTarget, sa ? `${sa.toFixed(1)} h / ${C.sleepTarget} h` : "Log sleep on Today")); }
  COUNTERS.forEach(c => add(c.area, counterGoal(c)));
  MILESTONES.forEach(m => { const on = !!S.milestones[m.k], late = !on && t > m.due;
    add(m.area, `<div class="goal"><button class="check-row ${on?"on":""}" data-ms="${esc(m.k)}"><span class="box">${icon("check")}</span><span class="grow"><span style="font-weight:500;${on?"text-decoration:line-through;color:var(--muted)":""}">${esc(m.nm)}</span><br><span class="caption due ${late?"late":""}">${on?"Done "+fmtShort(S.milestones[m.k]):"By "+fmtShort(m.due)}</span></span></button></div>`); });
  const q = QUARTERS[quarterOf(qs)];
  const body = Object.entries(areas).map(([k, rows]) => `<div class="section-title">${esc(k)}</div><div class="card">${rows.join("")}</div>`).join("");
  return (q ? focusCard(q) : "") + (body || `<div class="card muted">Add targets in config.js to see them here.</div>`);
}
bind.goals = () => {
  app.querySelectorAll("[data-add]").forEach(b => b.onclick = async () => {
    if (!started()) { toast("Counting starts on " + fmtShort(START)); return; }
    const c = COUNTERS.find(x=>x.k===b.dataset.add);
    const label = c.ask ? prompt(c.ask) : ""; if (label === null) return;
    b.disabled = true;
    try {
      const d = clampDay(todayStr()), id = await authed("lvl_add_event", {p_key:c.k, p_day:d, p_amount:1, p_label:label});
      S.events.push({id, k:c.k, d, a:1, l:label}); buzz(10); snapshot();
      const v = counterTotal(c.k); toast(v === c.target ? `${c.nm}: target reached` : `${c.nm}: ${v} of ${c.target}`); render();
    } catch(e) { b.disabled = false; toast("Couldn't save. Check your connection."); }
  });
  app.querySelectorAll("[data-undo]").forEach(b => b.onclick = async () => {
    const id = +b.dataset.undo; b.disabled = true;
    try { await authed("lvl_delete_event", {p_id:id}); S.events = S.events.filter(e=>e.id!==id); snapshot(); render(); }
    catch(e) { b.disabled = false; toast("Couldn't undo. Check your connection."); }
  });
  app.querySelectorAll("[data-ms]").forEach(b => b.onclick = () => {
    const k = b.dataset.ms, on = !S.milestones[k], v = on ? clampDay(todayStr()) : null;
    if (on) S.milestones[k] = v; else delete S.milestones[k];
    enqueue("lvl_set_milestone", {p_key:k, p_done:v}, "ms|"+k); if (on) toast("Milestone done"); render();
  });
};

// Me
function installCard() {
  if (DEMO || isStandalone()) return "";
  if (installEvt) return `<div class="banner">${icon("install")}<div class="grow small"><b>Install LevelUp</b><br>Open it from your home screen like an app.</div><button class="chip on" id="install">Install</button></div>`;
  if (/iphone|ipad/i.test(navigator.userAgent)) return `<div class="banner">${icon("share")}<div class="grow small"><b>Add to Home Screen</b><br>Tap Share, then Add to Home Screen.</div></div>`;
  return "";
}
function bindInstall() { const b = document.getElementById("install"); if (b) b.onclick = doInstall; }
function viewMe() {
  const t = clampDay(todayStr()), mk = monthKey(started()?t:START), mp = monthPoints(mk), lvl = levelFor(mp), nxt = nextLevel(mp);
  const rw = S.rewards[mk] || {}, unlocked = mp >= REWARD_AT, theme = localStorage.getItem("lu_theme") || "light";
  const months = [...new Set([...Object.keys(S.rewards), mk])].sort().reverse().slice(0,12).filter(m=>m!==mk);
  return `
  ${installCard()}
  <div class="card">
    <div class="eyebrow">${monthName(mk)}</div>
    <div class="row" style="margin-top:12px">
      <div class="medal ${lvl?lvl.k:""}">${icon("medal")}</div>
      <div class="grow"><div style="font-weight:600;font-size:17px">${lvl?lvl.nm:"No medal yet"}</div><div class="small muted num">${mp} points${nxt?` · ${nxt.min-mp} to ${nxt.nm}`:""}</div></div>
    </div>
    <div style="margin-top:14px">${meter(mp/TOP*100, mp>=TOP)}</div>
    <div class="ticks num"><span>0</span>${[...LEVELS].reverse().map(l=>`<span>${esc(l.nm)} ${l.min}</span>`).join("")}</div>
  </div>
  <div class="card">
    <div class="card-h"><h2>Monthly reward</h2><span class="caption">Earned at ${REWARD_AT}</span></div>
    <input class="input" id="rw" maxlength="200" placeholder="Your reward for ${monthName(mk).split(" ")[0]}" value="${esc(rw.reward||"")}">
    <div style="height:10px"></div>
    ${rw.claimed_at ? `<button class="btn secondary" id="unclaim">${icon("check")}Claimed. Tap to undo</button>`
      : `<button class="btn ${unlocked?"":"quiet"}" id="claim" ${unlocked?"":"disabled"}>${icon(unlocked?"gift":"lock")}${unlocked?"Claim your reward":`Unlocks at ${REWARD_AT} points`}</button>`}
    ${months.length?`<div class="divide" style="margin-top:12px">${months.map(m=>`<div class="line small"><span class="grow">${monthName(m)}</span><span class="muted">${esc(S.rewards[m]?.reward||"None set")}${S.rewards[m]?.claimed_at?" · claimed":""}</span></div>`).join("")}</div>`:""}
  </div>
  <div class="card">
    <div class="card-h"><h2>Streaks and badges</h2><span class="caption num">${badgeCount()} of ${STREAK_HABITS.length*BADGE_STEPS.length}</span></div>
    ${STREAK_HABITS.map(id=>{ const h = habitById(id), best = bestStreak(id);
      return `<div class="badge-row"><span class="hi">${icon(h.ic)}</span><div class="grow"><div class="row"><span class="grow" style="font-weight:500">${esc(h.nm)}</span><span class="streak-big num">${started()?streakFor(id,t):0}</span><span class="caption">days</span></div>
        <div class="pips">${BADGE_STEPS.map(s=>`<span class="pip ${best>=s?"on":""}">${s}</span>`).join("")}<span class="caption" style="margin-left:auto">Best ${best}</span></div></div></div>`; }).join("")}
  </div>
  <div class="card">
    <div class="card-h"><h2>Year so far</h2><span class="caption">Full review on 31 Dec</span></div>
    <div class="stats">
      <div class="stat"><b class="num">${totalPoints()}</b><span class="caption">Total points</span></div>
      <div class="stat"><b class="num">${perfectDays()}</b><span class="caption">Perfect days</span></div>
      ${HABIT_TARGETS.filter(x=>x.type!=="streak" && habitById(x.habit)).slice(0,2).map(ht=>`<div class="stat"><b class="num">${habitTargetValue(ht)}</b><span class="caption">${esc(ht.name)}</span></div>`).join("")}
      ${COUNTERS.slice(0,1).map(c=>`<div class="stat"><b class="num">${counterTotal(c.k)}</b><span class="caption">${esc(c.nm)}</span></div>`).join("")}
      <div class="stat"><b class="num">${sleepAvg()?sleepAvg().toFixed(1)+" h":"–"}</b><span class="caption">Sleep average</span></div>
    </div>
  </div>
  <div class="card">
    <div class="card-h"><h2>Appearance</h2></div>
    <div class="seg" id="theme">${[["light","Light"],["dark","Dark"],["system","System"]].map(([v,l])=>`<button data-theme-set="${v}" class="${theme===v?"on":""}">${l}</button>`).join("")}</div>
  </div>
  <div class="card">
    <div class="card-h"><h2>Connect an assistant</h2>${icon("key")}</div>
    <p class="small muted" style="margin:0 0 12px">Let Claude, ChatGPT, Grok or your own bot log habits and read your stats. Each key works until you revoke it.</p>
    ${S.newKey ? `<div class="small" style="font-weight:600">Copy this key now. It is shown only once.</div>
      <div class="code">${esc(S.newKey)}</div>
      <div class="caption" style="margin-top:10px">MCP server URL for Claude and other MCP clients</div>
      <div class="code">${esc(location.origin)}/api/mcp?key=${esc(S.newKey)}</div>
      <div class="caption" style="margin-top:10px">REST API for bots and custom GPT actions. Send the header Authorization: Bearer YOUR_KEY to</div>
      <div class="code">${esc(location.origin)}/api/v1/today</div>
      <div style="height:12px"></div><button class="btn secondary" id="hidekey">I saved it</button>` : `
      <input class="input" id="klabel" maxlength="60" placeholder="Name it, e.g. Claude or Telegram bot">
      <div style="height:10px"></div><button class="btn" id="mkkey">${icon("key")}Create assistant key</button>`}
    <div class="divide" style="margin-top:12px">${S.agentKeys===null ? '<div class="caption">Loading keys</div>' : S.agentKeys.map(k=>`<div class="line"><div class="grow"><div style="font-weight:500">${esc(k.label||"Unnamed key")}</div><div class="caption">${k.last_used_at?"Used "+new Date(k.last_used_at).toLocaleDateString():"Never used"}</div></div><button class="chip" data-revoke="${k.id}">Revoke</button></div>`).join("")}</div>
  </div>
  <div class="card">
    <div class="card-h"><h2>Your data</h2></div>
    <button class="btn secondary" id="export">${icon("download")}Download a backup</button>
    <div style="height:10px"></div>
    <button class="btn secondary" id="out">${icon("logout")}Sign out on this device</button>
  </div>
  <p class="caption" style="text-align:center">LevelUp · Build a better version of yourself, one day at a time.</p>`;
}
async function loadKeys() { try { S.agentKeys = await authed("lvl_list_agent_keys") || []; } catch(e) { S.agentKeys = []; } if (S.tab === "me") render(); }
bind.me = () => {
  bindInstall();
  if (S.agentKeys === null) loadKeys();
  const mkk = document.getElementById("mkkey");
  if (mkk) mkk.onclick = async () => { mkk.disabled = true;
    try { const r = await authed("lvl_create_agent_key", {p_label: document.getElementById("klabel").value.trim()}); S.newKey = r.key; S.agentKeys = null; render(); }
    catch(e) { mkk.disabled = false; toast("Couldn't create a key. Check your connection."); } };
  const hk = document.getElementById("hidekey"); if (hk) hk.onclick = () => { S.newKey = null; render(); };
  app.querySelectorAll("[data-revoke]").forEach(b => b.onclick = async () => {
    if (!confirm("Revoke this key? Any assistant using it stops working.")) return;
    try { await authed("lvl_revoke_agent_key", {p_id:+b.dataset.revoke}); S.agentKeys = null; render(); toast("Key revoked"); } catch(e) { toast("Couldn't revoke. Check your connection."); }
  });
  const mk = monthKey(started()?clampDay(todayStr()):START), rwEl = document.getElementById("rw");
  const saveRw = claimed => { const r = rwEl.value.trim(); applyLocal("lvl_set_reward", {p_month:mk, p_reward:r, p_claimed:claimed}); enqueue("lvl_set_reward", {p_month:mk, p_reward:r, p_claimed:claimed}, "rw|"+mk); };
  rwEl.onchange = () => { saveRw(!!(S.rewards[mk]||{}).claimed_at); toast("Reward saved"); };
  const c = document.getElementById("claim"); if (c) c.onclick = () => { saveRw(true); buzz([10,60,10]); toast("Reward earned. Enjoy it."); render(); };
  const u = document.getElementById("unclaim"); if (u) u.onclick = () => { saveRw(false); render(); };
  app.querySelectorAll("[data-theme-set]").forEach(b => b.onclick = () => { applyTheme(b.dataset.themeSet); render(); });
  document.getElementById("export").onclick = () => {
    const data = {exported_at:new Date().toISOString(), start:START, checks:[...S.checks].map(x=>({day:x.split("|")[0], habit:+x.split("|")[1]})), days:S.days, events:S.events, milestones:S.milestones, rewards:S.rewards, settings:S.settings};
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    a.download = "levelup-backup-"+todayStr()+".json"; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
  };
  document.getElementById("out").onclick = () => signOut(false);
};

// ---------- start ----------
function infoScreen(title, html) {
  document.getElementById("tabs").classList.add("hidden");
  app.innerHTML = `<div class="auth fade"><div class="brand"><div class="mark"></div><h1>${title}</h1></div><div class="card">${html}</div></div>`;
}
(async () => {
  if (!HABITS.length) return infoScreen("Add your habits", '<p class="muted" style="margin:0">Edit config.js and list at least one habit.</p>');
  if (!DEMO && !CONFIGURED) return infoScreen("Almost there", '<p class="muted" style="margin-top:0">Put your Supabase URL and publishable key in config.js, then deploy again. The README has the steps.</p><a class="btn" style="text-decoration:none" href="?demo=1">Try the demo</a>');
  S.token = DEMO ? "demo" : localStorage.getItem(TOKEN_KEY);
  if (S.token) return boot();
  try {
    const st = await rpc("lvl_status");
    if (st && st.ready === false) return infoScreen("Set your setup code", '<p class="muted" style="margin-top:0">In Supabase, open the SQL editor and run:</p><div class="code">select lvl.set_setup_code(\'PICK-A-CODE\');</div><p class="caption">Then reload this page.</p>');
    authScreen(!!(st && st.claimed));
  }
  catch(e) { app.innerHTML = `<div class="auth"><div class="brand"><div class="mark"></div><h1>You're offline</h1><div class="muted">Connect to the internet to sign in.</div></div></div>`; }
})();
})();
