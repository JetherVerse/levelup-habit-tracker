(() => {
"use strict";
const I = window.LU_ICONS, B = window.LU_BRAND, ST = window.LU_STORE;

// ---------- config (from config.js) ----------
const C = window.LEVELUP_CONFIG || {};
const NAME = String(C.name || "friend");
const YEAR = +C.year || new Date().getFullYear();
const params = new URLSearchParams(location.search);
const DEMO = params.has("demo");
const pad0 = n => String(n).padStart(2,"0");
const ymd0 = d => d.getFullYear()+"-"+pad0(d.getMonth()+1)+"-"+pad0(d.getDate());
const DEMO_START = (() => { const d = new Date(); d.setDate(d.getDate()-40); return ymd0(d); })();
const START = DEMO ? DEMO_START : (C.startDate || YEAR+"-01-01"); // day 1
const MIN_DAY = START, MAX_DAY = DEMO && ymd0(new Date()) > YEAR+"-12-31" ? ymd0(new Date()) : YEAR+"-12-31";
const TOKEN_KEY = "levelup_token_" + YEAR, OLD_Q = "levelup_queue_" + YEAR, OLD_SNAP = "levelup_snapshot_" + YEAR;

const icon = (n, cls = "", label) => `<svg class="i ${cls}" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${I[n] || I.circleCheck || ""}</svg>`;
document.querySelectorAll("[data-ic]").forEach(el => { el.outerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[el.dataset.ic]||""}</svg>`; });
document.querySelectorAll("[data-logo]").forEach(el => { el.outerHTML = B.logo(28); });

// config.js icon names -> inlined Lucide icons
const ICON = {droplet:"droplet", moon:"moon", sleep:"bed", bed:"bed", sparkle:"sparkles", sparkles:"sparkles", shower:"shower",
  dumbbell:"dumbbell", stretch:"stretch", walk:"footprints", book:"book", pen:"penLine", journal:"journal", message:"message",
  shield:"shield", leaf:"leaf", phone:"phone", heart:"heart", layers:"layers", sun:"sun", target:"target", star:"star", zap:"zap",
  briefcase:"briefcase", users:"users", gem:"gem", award:"award", check:"circleCheck"};
const ic = n => ICON[n] || (I[n] ? n : "circleCheck");
const HABITS = (C.habits || []).map(h => ({id:+h.id, ic:ic(h.icon), nm:String(h.name), ds:h.desc || "",
  days: Array.isArray(h.days) && h.days.length && h.days.length < 7 ? h.days.map(Number) : null, rest:h.offDesc || "Rest day", restIc:ic(h.offIcon || h.icon)}));
const N = HABITS.length || 1;                         // points a perfect day is worth
const SCHED = HABITS.find(h => h.days) || null;        // first habit with set days, e.g. a workout
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const dayList = days => [1,2,3,4,5,6,0].filter(d => days.includes(d)).map(d => DOW[d]).join(", ");
const STREAK_HABITS = (C.streakHabits || []).map(Number).filter(id => HABITS.some(h => h.id === id));
const BADGE_STEPS = (C.badgeSteps || [7,21,30,90,180,365]).map(Number).sort((a,b)=>a-b);
const LEVELS = (C.levels || [{min:200,key:"gold",name:"Gold"},{min:150,key:"silver",name:"Silver"},{min:100,key:"bronze",name:"Bronze"}])
  .map(l => ({min:+l.min, k:l.key, nm:l.name})).sort((a,b) => b.min - a.min);
const TOP = LEVELS[0] ? LEVELS[0].min : 200;
const REWARD_AT = +C.rewardAt || (LEVELS[1] ? LEVELS[1].min : TOP);
const REWARD_LEVEL = LEVELS.find(l => l.min === REWARD_AT);
const TIER = ["gold","silver","bronze"];
const tierKey = k => TIER.includes(k) ? k : (TIER[LEVELS.findIndex(l => l.k === k)] || "bronze");
const RANKS = [[0,"Rookie"],[100,"Starter"],[250,"Steady"],[450,"Builder"],[700,"Committed"],[1000,"Achiever"],[1350,"Pro"],[1750,"Elite"],[2200,"Master"],[2700,"Legend"]];
const QR = ["Jan to Mar","Apr to Jun","Jul to Sep","Oct to Dec"];
const QUARTERS = [0,1,2,3].map(i => { const q = (C.quarters || [])[i] || {}; const parts = String(q.label || "").split(" · ");
  return {q:"Q"+(i+1), r: parts[1] || QR[i], t: q.title || "Quarter "+(i+1), d: q.desc || ""}; });
const CHALLENGES = (C.challenges || []).slice(0,12);
const AREA_IC = {Health:"dumbbell", Fitness:"dumbbell", Mind:"book", Knowledge:"book", Learning:"book", Work:"briefcase", Career:"briefcase",
  People:"users", Relationships:"users", Family:"users", Style:"sparkles", Money:"gem", Goals:"target"};
const COUNTERS = (C.counters || []).map(c => ({k:String(c.key), nm:c.name, target:+c.target || 1, area:c.area || "Goals", ic:ic(c.icon || "target"), ask:c.askLabel || "Note"}));
const MILESTONES = (C.milestones || []).map(m => ({k:String(m.key), nm:m.name, due:m.due || null, area:m.area || "Goals"}));
const HABIT_TARGETS = (C.habitTargets || []).filter(t => HABITS.some(h => h.id === +t.habit))
  .map(t => ({habit:+t.habit, nm:t.name, target:+t.target || 1, sched:!!t.onlyScheduled, streak:t.type === "streak", area:t.area || "Goals", due:t.due || null}));
const SLEEP_TARGET = C.sleepTarget == null ? null : +C.sleepTarget;
const SCHED_T = HABIT_TARGETS.find(t => t.sched) || null;  // drives the fitness badges
const MOODS = ["Rough","Low","Okay","Good","Great"];
const CAT_BY_ICON = {droplet:"hydration", book:"reading", journal:"journaling", penLine:"journaling", dumbbell:"fitness", stretch:"fitness", footprints:"fitness"};
const badgeCat = id => { const h = HABITS.find(x => x.id === id); return (h && CAT_BY_ICON[h.ic]) || "consistency"; };
const tierOf = s => s >= 180 ? "gold" : s >= 30 ? "silver" : "bronze";

// ---------- dates ----------
const pad = n => String(n).padStart(2,"0");
const ymd = d => d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parse = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate()+n); return ymd(d); };
const todayStr = () => ymd(new Date());
const dow = s => parse(s).getDay();
const offDay = (h, s) => !!(h.days && !h.days.includes(dow(s)));        // a scheduled habit's other days
const isSchedDay = s => !SCHED || SCHED.days.includes(dow(s));
const dayKind = s => SCHED ? (isSchedDay(s) ? `${SCHED.nm} day` : "Rest day") : "";
const monthKey = s => s.slice(0,7);
const clampDay = s => s < MIN_DAY ? MIN_DAY : s > MAX_DAY ? MAX_DAY : s;
const fmtDay = s => parse(s).toLocaleDateString(undefined,{weekday:"long", day:"numeric", month:"long"});
const fmtMed = s => parse(s).toLocaleDateString(undefined,{weekday:"short", day:"numeric", month:"short"});
const fmtShort = s => parse(s).toLocaleDateString(undefined,{day:"numeric", month:"short"});
const fmtLong = s => parse(s).toLocaleDateString(undefined,{day:"numeric", month:"long", year:"numeric"});
const monthName = mk => new Date(+mk.slice(0,4), +mk.slice(5,7)-1, 1).toLocaleDateString(undefined,{month:"long", year:"numeric"});
const monthShort = mk => new Date(+mk.slice(0,4), +mk.slice(5,7)-1, 1).toLocaleDateString(undefined,{month:"short"});
const weekStart = s => { const d = dow(s); return addDays(s, -((d+6)%7)); };
const daysBetween = (a,b) => Math.round((parse(b)-parse(a))/86400000);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const started = () => todayStr() >= START;
const inRange = d => d >= MIN_DAY && d <= MAX_DAY;
const plural = (n, w) => `${n} ${w}${n===1?"":"s"}`;

// ---------- state ----------
const S = {
  token: null, checks: new Set(), days: {}, events: [], milestones: {}, rewards: {}, settings: {},
  tab: "today", day: clampDay(todayStr()), week: weekStart(clampDay(todayStr())), month: monthKey(clampDay(todayStr())),
  weekMode: "week", goalFilter: "All", offlineData: false, pending: 0, syncError: null, syncing: false
};
const key = (d,h) => d+"|"+h;
const done = (d,h) => S.checks.has(key(d,h));
const dayPoints = d => HABITS.reduce((a,h) => a + (done(d,h.id)?1:0), 0);
const setting = (k, dflt) => (S.settings[k] == null ? dflt : S.settings[k]);
const customGoals = () => Array.isArray(S.settings.custom_goals) ? S.settings.custom_goals : [];
const overrides = () => (S.settings.goal_overrides && typeof S.settings.goal_overrides === "object") ? S.settings.goal_overrides : {};
const goalTarget = (k, d) => { const o = overrides()[k]; return (o && +o.target) || d; };

// ---------- backend ----------
let demoDb = null;
function demoRpc(fn, a) {
  if (!demoDb) {
    demoDb = {checks:new Set(), days:{}, events:[], ms:{}, rw:{}, st:{}, id:1, keys:[]};
    const t = clampDay(todayStr());
    for (let i=1;i<=26;i++){ const d = addDays(t,-i); if (d < MIN_DAY) break; HABITS.forEach(h => { if (Math.random() < (STREAK_HABITS[0]===h.id?.95:STREAK_HABITS.includes(h.id)?.85:.65) && !offDay(h,d)) demoDb.checks.add(key(d,h.id)); }); demoDb.days[d] = {day:d, sleep_hours:6.5+Math.round(Math.random()*4)/2, mood:3+Math.round(Math.random()*2)}; }
    COUNTERS.slice(0,2).forEach((c,i) => demoDb.events.push({id:demoDb.id++, k:c.k, d:addDays(t,-3-2*i), a:1, l:"Sample entry"}));
  }
  const D = demoDb;
  return new Promise(res => setTimeout(() => {
    switch (fn) {
      case "lvl_status": return res({claimed:true});
      case "lvl_login": case "lvl_claim": return res({ok:true, token:"demo"});
      case "lvl_get_all": return res({checks:[...D.checks].map(x => ({d:x.split("|")[0], h:+x.split("|")[1]})), days:Object.values(D.days), events:D.events.slice(), milestones:Object.assign({},D.ms), rewards:Object.assign({},D.rw), settings:JSON.parse(JSON.stringify(D.st))});
      case "lvl_set_check": a.p_done ? D.checks.add(key(a.p_day,a.p_habit)) : D.checks.delete(key(a.p_day,a.p_habit)); return res(null);
      case "lvl_set_day": D.days[a.p_day] = Object.assign({day:a.p_day}, a.p_data); return res(null);
      case "lvl_add_event": { const id = D.id++; D.events.push({id, k:a.p_key, d:a.p_day, a:a.p_amount, l:a.p_label}); return res(id); }
      case "lvl_delete_event": D.events = D.events.filter(e => e.id !== a.p_id); return res(null);
      case "lvl_set_milestone": if (a.p_done) D.ms[a.p_key] = a.p_done; else delete D.ms[a.p_key]; return res(null);
      case "lvl_set_reward": D.rw[a.p_month] = {reward:a.p_reward, claimed_at:a.p_claimed?new Date().toISOString():null}; return res(null);
      case "lvl_list_agent_keys": return res(D.keys.slice());
      case "lvl_create_agent_key": { const id = D.id++; D.keys.push({id, label:a.p_label, created_at:new Date().toISOString(), last_used_at:null}); return res({id, key:"lvlk_demo_only_not_a_real_key"}); }
      case "lvl_revoke_agent_key": D.keys = D.keys.filter(k => k.id !== a.p_id); return res(null);
      case "lvl_set_setting": D.st[a.p_key] = a.p_value; return res(null);
      default: return res(null);
    }
  }, 60));
}
const rpc = (fn, args) => DEMO ? demoRpc(fn, args || {}) : ST.rpc(fn, args);
const authed = (fn, args) => rpc(fn, Object.assign({p_token: S.token}, args));

// demo keeps its queue in memory so nothing touches the real store
const demoQ = [];
async function qAdd(op) {
  if (DEMO) { if (op.d) for (let i = demoQ.length-1; i >= 0; i--) if (demoQ[i].d === op.d) demoQ.splice(i,1); demoQ.push(op); return; }
  await ST.add(op);
}
async function qAll() { return DEMO ? demoQ.slice() : ST.all().catch(() => []); }
async function refreshPending() { S.pending = DEMO ? demoQ.length : await ST.count().catch(() => 0); setSync(); }

let tmpSeq = -1;
async function enqueue(fn, args, dedupe, extra) {
  const op = Object.assign({fn, args, d: dedupe || null}, extra || {});
  try { await qAdd(op); } catch (e) { toast("Couldn't store the change on this device"); return; }
  S.pending++; setSync();
  if (!DEMO) registerBgSync();
  flush();
}
let flushTimer = null;
async function flush() {
  if (S.syncing) return;
  if (DEMO) {
    S.syncing = true; setSync();
    while (demoQ.length) { const op = demoQ.shift(); if (op.tmpRef != null) { if (idmap[op.tmpRef] == null) continue; op.args = {p_id: idmap[op.tmpRef]}; } const r = await demoRpc(op.fn, op.args); if (op.tmp != null) applyIdMap({[op.tmp]: r}); }
    S.syncing = false; await refreshPending(); return;
  }
  if (!navigator.onLine) { await refreshPending(); return; }
  S.syncing = true; setSync();
  let out;
  try { out = await ST.flush(); } catch (e) { out = {error:"network", idmap:{}, dropped:0, sent:0}; }
  S.syncing = false;
  if (out.idmap && Object.keys(out.idmap).length) applyIdMap(out.idmap);
  if (out.dropped) toast(out.dropped === 1 ? "One change could not be saved" : `${out.dropped} changes could not be saved`);
  S.syncError = out.error === "network" ? "network" : null;
  await refreshPending();
  if (out.error === "auth") return signOut(true);
  if (out.error === "network") { clearTimeout(flushTimer); flushTimer = setTimeout(flush, 10000); }
  if (!S.pending) snapshot();
}
const idmap = {};
function applyIdMap(map) {
  Object.assign(idmap, map);
  let changed = false;
  for (const e of S.events) if (e.id < 0 && map[e.id] != null) { e.id = map[e.id]; changed = true; }
  if (changed) { snapshot(); if (S.token) render(true); }
}
async function registerBgSync() {
  try { const reg = await navigator.serviceWorker?.ready; if (reg && reg.sync) await reg.sync.register("levelup-sync"); } catch (e) {}
}
addEventListener("online", () => { setSync(); flush(); if (S.offlineData && S.token) boot(true); });
addEventListener("offline", () => setSync());
if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener?.("message", e => {
  if (e.data && e.data.type === "synced") { refreshPending(); if (S.token) load().then(() => render(true)).catch(() => {}); }
});

function syncState() {
  if (DEMO) return {k:"demo", t:"Demo", ic:"info"};
  if (!navigator.onLine || S.syncError) return {k:"off", t: S.pending ? `Offline · ${S.pending} to sync` : "Offline", ic:"offline"};
  if (S.pending || S.syncing) return {k:"wait", t: S.pending ? `Syncing ${S.pending}` : "Syncing", ic:"refresh"};
  return {k:"ok", t:"Saved", ic:"cloudCheck"};
}
function setSync() {
  document.querySelectorAll("[data-sync]").forEach(el => {
    const s = syncState();
    el.className = "sync " + s.k; el.innerHTML = icon(s.ic) + `<span>${s.t}</span>`;
    el.setAttribute("aria-label", "Sync status: " + s.t);
  });
  const dot = document.getElementById("belldot"); if (dot) dot.hidden = !notices().some(n => n.act);
}
async function snapshot() {
  if (DEMO) return;
  const snap = {checks:[...S.checks], days:S.days, events:S.events, milestones:S.milestones, rewards:S.rewards, settings:S.settings, at:Date.now()};
  try { await ST.put("snapshot", snap); } catch (e) {}
}

// ---------- stats ----------
function streakFor(h, upTo) { let d = upTo; if (!done(d,h)) d = addDays(d,-1); let n = 0; while (d >= MIN_DAY && done(d,h)) { n++; d = addDays(d,-1); } return n; }
function habitDays(h) { return [...S.checks].filter(x => x.endsWith("|"+h)).map(x => x.split("|")[0]).sort(); }
function bestStreak(h) {
  let best = 0, cur = 0, prev = null;
  for (const d of habitDays(h)) { cur = (prev && addDays(prev,1) === d) ? cur+1 : 1; best = Math.max(best,cur); prev = d; }
  return best;
}
function streakReachedOn(h, n) { let cur = 0, prev = null; for (const d of habitDays(h)) { cur = (prev && addDays(prev,1) === d) ? cur+1 : 1; if (cur >= n) return d; prev = d; } return null; }
function monthPoints(mk) { let p = 0; for (const x of S.checks) if (x.startsWith(mk)) p++; return p; }
const levelFor = p => LEVELS.find(l => p >= l.min) || null;
const nextLevel = p => [...LEVELS].reverse().find(l => p < l.min) || null;
function yearDays(fn) { let n=0; for (const x of S.checks) { const [d,h]=x.split("|"); if (inRange(d) && fn(d,+h)) n++; } return n; }
// days counted for a habit target: all ticks, or only the habit's set days
const targetDates = t => [...S.checks].map(x => x.split("|")).filter(([d,h]) => +h===t.habit && inRange(d) && !(t.sched && offDay(HABITS.find(x=>x.id===t.habit), d))).map(x => x[0]).sort();
const targetVal = t => t.streak ? bestStreak(t.habit) : targetDates(t).length;
const longestStreak = () => Math.max(0, ...STREAK_HABITS.map(bestStreak));
const totalPoints = () => S.checks.size;
function pointsByDay() { const c={}; for (const x of S.checks){ const d=x.split("|")[0]; c[d]=(c[d]||0)+1; } return c; }
function perfectDates() { const c = pointsByDay(); return Object.keys(c).filter(d => c[d]>=N).sort(); }
const perfectDays = () => perfectDates().length;
const counterTotal = k => S.events.filter(e => e.k===k && inRange(e.d)).reduce((a,e)=>a+(e.a||0),0);
function sleepAvg() { const v = Object.values(S.days).filter(m => inRange(m.day) && m.sleep_hours != null && m.sleep_hours !== "").map(m => +m.sleep_hours); return v.length ? v.reduce((a,b)=>a+b,0)/v.length : null; }
const streakBadgeCount = () => STREAK_HABITS.reduce((a,h) => a + BADGE_STEPS.filter(s => bestStreak(h) >= s).length, 0);
function dayLabel(){ const t = todayStr(); if (t < START) { const n = daysBetween(t,START); return `Starts in ${plural(n,"day")}`; } return `Day ${Math.min(daysBetween(START,t)+1, daysBetween(START,MAX_DAY)+1)}`; }
function rankFor(p) { let i = 0; RANKS.forEach((r,j) => { if (p >= r[0]) i = j; }); return {lv:i+1, nm:RANKS[i][1], next:RANKS[i+1] ? RANKS[i+1][0] : null, base:RANKS[i][0]}; }
function bestCurrent(upTo) { let best = {n:0, h:null}; STREAK_HABITS.forEach(h => { const n = streakFor(h, upTo); if (n > best.n) best = {n, h}; }); return best; }
function medalReachedOn(min) {
  const months = {}; for (const x of S.checks) { const d = x.split("|")[0]; (months[monthKey(d)] = months[monthKey(d)] || []).push(d); }
  let first = null;
  Object.keys(months).sort().forEach(mk => { if (first) return; const ds = months[mk].sort(); if (ds.length >= min) first = ds[min-1]; });
  return first;
}

// ---------- badges ----------
function allBadges() {
  const out = [];
  STREAK_HABITS.forEach(h => {
    const hb = HABITS.find(x => x.id === h), best = bestStreak(h);
    BADGE_STEPS.forEach(s => out.push({id:`s${h}_${s}`, cat:badgeCat(h), tier:tierOf(s), icon:hb.ic, n:s,
      nm:`${s}-day ${hb.nm}`, req:`Tick ${hb.nm} ${s} days in a row`, earned: best >= s, on: best >= s ? streakReachedOn(h, s) : null, prog:[Math.min(best,s), s], core:true}));
  });
  if (SCHED_T && !SCHED_T.streak) {
    const gd = targetDates(SCHED_T), gt = goalTarget("h_"+SCHED_T.habit, SCHED_T.target), hb = HABITS.find(x => x.id === SCHED_T.habit);
    [...new Set([10,25,50,100].filter(n => n < gt).concat([gt]))].forEach((n,i,arr) => out.push({id:`gym${n}`, cat:"fitness", tier: n===gt ? "gold" : i<2 ? "bronze" : "silver", icon:hb.ic, n,
      nm:`${n} ${SCHED_T.nm.toLowerCase()}`, req:`Reach ${n} ${SCHED_T.nm.toLowerCase()} this year`, earned: gd.length >= n, on: gd[n-1] || null, prog:[Math.min(gd.length,n), n]}));
  }
  const pd = perfectDates();
  [[1,"bronze"],[7,"silver"],[30,"gold"]].forEach(([n,t]) => out.push({id:`pd${n}`, cat:"growth", tier:t, icon:"leaf", n,
    nm: n===1 ? "First perfect day" : `${n} perfect days`, req:`Score ${N} of ${N} on ${plural(n,"day")}`, earned: pd.length >= n, on: pd[n-1] || null, prog:[Math.min(pd.length,n), n]}));
  LEVELS.slice().reverse().forEach(l => { const on = medalReachedOn(l.min); out.push({id:`m${l.k}`, cat:"milestones", tier:tierKey(l.k), icon:"medal", n:null,
    nm:`First ${l.nm} month`, req:`Reach ${l.min} points in one month`, earned: !!on, on, prog:null}); });
  const claimed = Object.entries(S.rewards).filter(([,r]) => r && r.claimed_at).map(([m,r]) => r.claimed_at.slice(0,10)).sort();
  out.push({id:"rw1", cat:"milestones", tier:"bronze", icon:"gift", n:null, nm:"Reward earned", req:"Claim your first monthly reward", earned: claimed.length > 0, on: claimed[0] || null, prog:null});
  return out;
}
const badgeHtml = (b, size) => B.badge(b, size);

// ---------- ui helpers ----------
let toastT;
function toast(msg, ic) { const t = document.getElementById("toast"); t.innerHTML = (ic ? icon(ic) : "") + `<span>${esc(msg)}</span>`; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(()=>t.classList.remove("show"), 2400); }
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch(e) {} };
const app = document.getElementById("app");
function ring(v, max, size=104, stroke=9) {
  const r = (size-stroke)/2, c = 2*Math.PI*r, off = c*(1-Math.min(1,max ? v/max : 0)), col = v>=max ? "var(--success)" : "var(--primary)";
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--track)" stroke-width="${stroke}"/>
    <circle class="ring-fg" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 ${size/2} ${size/2})"/></svg>`;
}
const meter = (pct, ok, label) => `<div class="meter ${ok?"ok":""}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.max(0,Math.min(100,pct)))}" ${label?`aria-label="${esc(label)}"`:""}><i style="width:${Math.max(0,Math.min(100,pct))}%"></i></div>`;
const pageHead = (title, sub, extra="") => `<div class="page-head"><div><h1>${title}</h1><p class="sub">${sub}</p></div>${extra}</div>`;

// ---------- sheet (modal) ----------
let sheetReturn = null;
function openSheet(title, body, opts = {}) {
  closeSheet(true);
  sheetReturn = document.activeElement;
  const wrap = document.createElement("div");
  wrap.className = "sheet-wrap"; wrap.id = "sheet";
  wrap.innerHTML = `<div class="scrim" data-close></div>
    <div class="sheet ${opts.wide?"wide":""}" role="dialog" aria-modal="true" aria-labelledby="sheet-t">
      <div class="sheet-h"><h2 id="sheet-t">${title}</h2><button class="iconbtn" data-close aria-label="Close">${icon("x")}</button></div>
      <div class="sheet-b">${body}</div></div>`;
  document.body.appendChild(wrap);
  document.body.classList.add("locked");
  requestAnimationFrame(() => wrap.classList.add("open"));
  wrap.querySelectorAll("[data-close]").forEach(b => b.onclick = () => closeSheet());
  wrap.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.stopPropagation(); closeSheet(); }
    if (e.key === "Tab") {
      const f = [...wrap.querySelectorAll('button:not([disabled]), input, textarea, select, [tabindex="0"]')];
      if (!f.length) return; const first = f[0], last = f[f.length-1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  const focusEl = wrap.querySelector("[autofocus]") || wrap.querySelector(".sheet-h .iconbtn");
  setTimeout(() => focusEl && focusEl.focus(), 30);
  if (opts.bind) opts.bind(wrap);
  return wrap;
}
function closeSheet(instant) {
  const w = document.getElementById("sheet"); if (!w) return;
  w.id = ""; document.body.classList.remove("locked");
  if (instant) w.remove(); else { w.classList.remove("open"); setTimeout(() => w.remove(), 180); }
  if (!instant && sheetReturn && document.contains(sheetReturn)) sheetReturn.focus();
}
function confirmSheet(title, text, okLabel, danger) {
  return new Promise(res => {
    let answered = false;
    openSheet(title, `<p class="muted" style="margin:0 0 20px">${text}</p>
      <div class="btn-row"><button class="btn secondary" data-no>Cancel</button><button class="btn ${danger?"danger":""}" data-yes>${okLabel}</button></div>`, {bind: w => {
        w.querySelector("[data-yes]").onclick = () => { answered = true; closeSheet(); res(true); };
        w.querySelector("[data-no]").onclick = () => { answered = true; closeSheet(); res(false); };
        new MutationObserver((m, o) => { if (!document.contains(w)) { o.disconnect(); if (!answered) res(false); } }).observe(document.body, {childList:true});
      }});
  });
}

// ---------- install (PWA) ----------
let installEvt = null;
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; if (S.token) render(true); });
addEventListener("appinstalled", () => { installEvt = null; toast("LevelUp is on your home screen", "circleCheck"); if (S.token) render(true); });
async function doInstall() {
  if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; installEvt = null; if (r.outcome === "accepted") toast("Installing LevelUp"); render(true); return; }
  openSheet("Install LevelUp", isIOS()
    ? `<ol class="steps"><li>Tap ${icon("share")} <b>Share</b> in Safari.</li><li>Tap <b>Add to Home Screen</b>.</li><li>Open LevelUp from your home screen.</li></ol>`
    : `<ol class="steps"><li>Open the browser menu ${icon("settings")}.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Open LevelUp from your home screen.</li></ol>`);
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
  document.body.classList.remove("signed-in");
  app.innerHTML = `<div class="auth fade">
    <div class="brand">${B.appIcon(56)}<h1>LevelUp</h1><p class="muted">${claimed ? `Welcome back, ${NAME}.` : "Build a better you, one day at a time."}</p></div>
    <form class="card" id="authf" novalidate>
      ${claimed ? "" : `<label class="label" for="code">Setup code</label><input class="input" id="code" autocomplete="off" autocapitalize="characters" placeholder="From the setup script">`}
      <label class="label" for="pw">${claimed ? "Passphrase" : "New passphrase (8+ characters)"}</label>
      <input class="input" id="pw" type="password" autocomplete="${claimed?"current-password":"new-password"}" required>
      ${claimed ? "" : `<label class="label" for="pw2">Type it again</label><input class="input" id="pw2" type="password" autocomplete="new-password">`}
      <button class="btn block" id="go" type="submit" style="margin-top:20px">${claimed ? "Sign in" : "Create my space"}</button>
      <p class="err" id="err" role="alert">${esc(msg||"")}</p>
    </form>
    <p class="caption center">Small steps. Real progress.</p>
  </div>`;
  const err = document.getElementById("err"), go = document.getElementById("go"), label = go.textContent;
  document.getElementById("authf").onsubmit = async ev => {
    ev.preventDefault();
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
      if (!r || !r.ok) throw new Error({bad_pass:"Wrong passphrase.", bad_code:"Wrong setup code.", locked:"Too many tries. Wait 15 minutes.", not_claimed:"Not set up yet.", no_setup_code:"No setup code saved yet. Run the setup SQL in Supabase first.", pass_too_short:"Use at least 8 characters."}[r && r.error] || "Sign in failed.");
      S.token = r.token;
      if (!DEMO) { localStorage.setItem(TOKEN_KEY, r.token); await ST.put("token", r.token).catch(() => {}); }
      await boot();
    } catch (e) {
      err.textContent = /already_claimed/.test(e.message) ? "Already set up. Reload to sign in." : /locked/.test(e.message) ? "Too many tries. Wait 15 minutes." : /fetch|network/i.test(e.message) ? "You're offline. Connect and try again." : e.message;
      go.disabled = false; go.textContent = label;
    }
  };
}
async function signOut(expired) {
  try { if (!expired && S.token && !DEMO) await rpc("lvl_logout", {p_token:S.token}); } catch(e) {}
  if (!DEMO) {
    [TOKEN_KEY, OLD_SNAP, OLD_Q].forEach(k => localStorage.removeItem(k));
    try { await ST.del("token"); await ST.del("snapshot"); await ST.del("idmap"); if (!expired) await ST.clearQueue(); } catch (e) {}
  }
  S.token = null; closeSheet(true);
  authScreen(true, expired ? "Session ended. Sign in again." : "");
}

// ---------- load ----------
function ingest(d, fromSnap) {
  S.checks = new Set(fromSnap ? (d.checks||[]).filter(x => x.split("|")[0] >= START) : (d.checks||[]).filter(c => c.d >= START).map(c => key(c.d, c.h)));
  S.days = {}; if (fromSnap) S.days = d.days || {}; else (d.days||[]).forEach(m => S.days[m.day] = m);
  S.events = d.events || []; S.milestones = d.milestones || {}; S.rewards = d.rewards || {};
  S.settings = Object.assign({}, d.settings || {});
}
async function migrateOld() {
  // one-time move from the old localStorage queue and snapshot into IndexedDB
  if (DEMO) return;
  try {
    const t = localStorage.getItem(TOKEN_KEY); if (t) await ST.put("token", t);
    const q = JSON.parse(localStorage.getItem(OLD_Q) || "[]");
    for (const op of q) await ST.add({fn:op.fn, args:op.args, d:op.d || null});
    localStorage.removeItem(OLD_Q);
    const snap = localStorage.getItem(OLD_SNAP);
    if (snap && !(await ST.get("snapshot"))) await ST.put("snapshot", JSON.parse(snap));
    localStorage.removeItem(OLD_SNAP);
  } catch (e) {}
}
async function load() {
  try { ingest(await authed("lvl_get_all"), false); S.offlineData = false; }
  catch (e) {
    if (e.code === "28000") throw e;
    const snap = DEMO ? null : await ST.get("snapshot").catch(() => null);
    if (!snap) throw e;
    ingest(snap, true); S.offlineData = true;
  }
  const q = await qAll();
  const map = DEMO ? {} : (await ST.get("idmap").catch(() => null)) || {};
  for (const op of q) applyLocal(op, map);
  if (!S.offlineData) snapshot();
}
function applyLocal(op, map) {
  const a = op.args, fn = op.fn;
  if (fn === "lvl_set_check") { a.p_done ? S.checks.add(key(a.p_day,a.p_habit)) : S.checks.delete(key(a.p_day,a.p_habit)); }
  else if (fn === "lvl_set_day") S.days[a.p_day] = Object.assign({day:a.p_day}, a.p_data);
  else if (fn === "lvl_set_milestone") { if (a.p_done) S.milestones[a.p_key] = a.p_done; else delete S.milestones[a.p_key]; }
  else if (fn === "lvl_set_reward") S.rewards[a.p_month] = {reward:a.p_reward, claimed_at:a.p_claimed ? (S.rewards[a.p_month]?.claimed_at || new Date().toISOString()) : null};
  else if (fn === "lvl_set_setting") S.settings[a.p_key] = a.p_value;
  else if (fn === "lvl_add_event") { if (!(map && map[op.tmp] != null && S.events.some(e => e.id === map[op.tmp]))) S.events.push({id:op.tmp, k:a.p_key, d:a.p_day, a:a.p_amount, l:a.p_label}); }
  else if (fn === "lvl_delete_event") { const id = op.tmpRef != null ? (map && map[op.tmpRef]) ?? op.tmpRef : a.p_id; S.events = S.events.filter(e => e.id !== id); }
}
async function boot(silent) {
  if (!silent) app.innerHTML = `<div class="splash">${B.appIcon(64)}<p class="muted">Loading your progress</p></div>`;
  try { await load(); }
  catch (e) {
    if (e.code === "28000") return signOut(true);
    app.innerHTML = `<div class="auth fade"><div class="brand">${B.appIcon(56)}<h1>Can't reach your data</h1><p class="muted">Check your connection and try again.</p></div><button class="btn block" id="rt">Try again</button></div>`;
    document.getElementById("rt").onclick = () => boot(); return;
  }
  document.body.classList.add("signed-in");
  const t = params.get("tab"); if (!silent && ["today","week","goals","me"].includes(t)) S.tab = t;
  await refreshPending();
  render(); flush();
}

// ---------- shell ----------
function topbar() {
  return `<header class="topbar">
    <span class="tb-logo">${B.logo(28)}</span>
    <span class="grow"></span>
    <span class="sync" data-sync role="status"></span>
    <button class="iconbtn" id="bell" aria-label="Updates">${icon("bell")}<i class="belldot" id="belldot" hidden></i></button>
  </header>
  ${DEMO ? '<div class="note-bar">Demo with sample data. Nothing is saved.</div>' : ""}
  ${S.offlineData ? `<div class="note-bar warn">${icon("offline")}<span>You're offline. You see your last saved data. Changes sync when you reconnect.</span></div>` : ""}`;
}
const bind = {};
function render(keepScroll) {
  const y = scrollY;
  document.querySelectorAll("[data-tab]").forEach(b => { const on = b.dataset.tab === S.tab; b.classList.toggle("on", on); b.setAttribute("aria-current", on ? "page" : "false"); });
  const views = {today: viewToday, week: viewWeek, goals: viewGoals, me: viewMe};
  app.innerHTML = topbar() + `<main id="main" class="view view-${S.tab} ${keepScroll ? "" : "fade"}">${views[S.tab]()}</main>`;
  document.getElementById("bell").onclick = showNotices;
  bind[S.tab] && bind[S.tab]();
  setSync();
  if (keepScroll) scrollTo({top:y});
}
document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { if (S.tab === b.dataset.tab) return; S.tab = b.dataset.tab; buzz(5); render(); scrollTo({top:0}); });
const quarterOf = s => Math.floor((+s.slice(5,7)-1)/3);
function quarterFocus(i) { const o = (S.settings.quarter_focus || {})[i] || {}; return Object.assign({}, QUARTERS[i], o.t ? {t:o.t} : {}, o.d != null && o.d !== "" ? {d:o.d} : {}); }

// ---------- notices (bell) ----------
function notices() {
  const out = [], t = todayStr();
  if (!DEMO && S.pending) out.push({ic: navigator.onLine ? "refresh" : "offline", t: `${plural(S.pending,"change")} waiting to sync`, d: navigator.onLine ? "Sending now." : "They send when you're back online.", act:false});
  if (!started()) out.push({ic:"calCheck", t:`Day 1 is ${fmtDay(START)}`, d:`${plural(daysBetween(t,START),"day")} to go.`, act:false});
  const mk = monthKey(clampDay(t)), rw = S.rewards[mk] || {};
  if (started() && monthPoints(mk) >= REWARD_AT && !rw.claimed_at) out.push({ic:"gift", t:"Your monthly reward is unlocked", d:"Claim it on Me.", act:true, go:"me"});
  if (started() && !rw.reward) out.push({ic:"gift", t:`Pick a reward for ${monthShort(mk)}`, d:"Set it on Me.", act:true, go:"me"});
  milestoneList().forEach(m => { if (!m.doneOn && m.due && m.due >= t && daysBetween(t, m.due) <= 14) out.push({ic:"calDue", t:`${m.nm} due ${fmtShort(m.due)}`, d:`${plural(daysBetween(t,m.due),"day")} left.`, act:true, go:"goals"}); });
  allBadges().filter(b => b.earned && b.on && daysBetween(b.on, t) <= 7).forEach(b => out.push({ic:"award", t:`Badge earned: ${b.nm}`, d:fmtMed(b.on), act:false, go:"me"}));
  return out;
}
function showNotices() {
  const list = notices();
  openSheet("Updates", list.length ? `<div class="list">${list.map((n,i) => `<${n.go?"button":"div"} class="list-row" ${n.go?`data-go="${n.go}"`:""}><span class="lr-ic">${icon(n.ic)}</span><span class="grow"><b>${esc(n.t)}</b><span class="caption block">${esc(n.d)}</span></span>${n.go?icon("right","chev"):""}</${n.go?"button":"div"}>`).join("")}</div>`
    : `<div class="empty">${icon("circleCheck")}<p>You're all caught up.</p></div>`, {bind: w => {
      w.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { closeSheet(); S.tab = b.dataset.go; render(); scrollTo({top:0}); });
    }});
}

// ---------- Today ----------
function greeting() { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }
function installNudge() {
  if (DEMO || isStandalone() || localStorage.getItem("lu_install_hide")) return "";
  if (!installEvt && !isIOS()) return "";
  return `<div class="inline-card">${icon("phone")}<div class="grow"><b>Install LevelUp</b><span class="caption block">Open it from your home screen and use it offline.</span></div><button class="btn sm" id="inst">Install</button><button class="iconbtn sm" id="insthide" aria-label="Hide">${icon("x")}</button></div>`;
}
function viewPrelaunch() {
  const n = daysBetween(todayStr(), START), q = quarterFocus(0);
  const mk = monthKey(START), rw = S.rewards[mk] || {};
  return `
  ${pageHead(`${greeting()}, ${NAME}.`, "Your year starts soon.")}
  <div class="grid-2">
  <div class="col">
    <section class="card count-card">
      <span class="eyebrow">Day 1 is ${fmtDay(START)}</span>
      <div class="count-n num">${n}</div>
      <div class="count-l">${n===1?"day":"days"} to go</div>
      <p class="small muted">Points, streaks, medals and your year review start counting on day 1.</p>
    </section>
    ${installNudge()}
    <section class="card">
      <div class="card-h"><h2>Your daily ${N}</h2><span class="caption">1 point each</span></div>
      <ul class="plain">${HABITS.map(h=>`<li class="line"><span class="hab-ic">${icon(h.ic)}</span><span class="grow">${h.nm}</span><span class="caption">${h.days?`${h.ds} · ${dayList(h.days)}`:h.ds}</span></li>`).join("")}</ul>
    </section>
  </div>
  <div class="col">
    <section class="card">
      <div class="card-h"><h2>Get ready</h2></div>
      <ul class="plain">
        <li><button class="line act" id="gorw"><span class="hab-ic">${icon("gift")}</span><span class="grow"><b>${monthName(mk).split(" ")[0]} reward</b><span class="caption block">${rw.reward ? esc(rw.reward) : `Pick what you earn at ${REWARD_AT} points`}</span></span>${icon("right","chev")}</button></li>
        <li class="line"><span class="hab-ic">${icon("flag")}</span><span class="grow"><b>${monthName(mk).split(" ")[0]} challenge</b><span class="caption block">${esc(CHALLENGES[+START.slice(5,7)-1] || "Set one in config.js")}</span></span></li>
      </ul>
    </section>
    <section class="card focus">
      <span class="eyebrow">${q.q} · ${q.r}</span><h2>${esc(q.t)}</h2><p class="small muted">${esc(q.d)}</p>
    </section>
  </div></div>`;
}
function viewToday() {
  if (!started()) return viewPrelaunch();
  const d = S.day, pts = dayPoints(d), m = S.days[d] || {}, isToday = d === todayStr();
  const mk = monthKey(d), mp = monthPoints(mk), lvl = levelFor(mp), nxt = nextLevel(mp);
  const y = addDays(d,-1), yp = y >= MIN_DAY ? dayPoints(y) : null, delta = yp == null ? null : pts - yp;
  const pct = Math.round(pts/N*100), best = bestCurrent(d);
  const q = quarterFocus(quarterOf(d)), chal = CHALLENGES[+d.slice(5,7)-1];
  return `
  ${pageHead(`${greeting()}, ${NAME}.`, "Make today count.")}
  <div class="grid-2">
  <div class="col">
    <div class="date-card">
      <button class="iconbtn" id="prev" ${d<=MIN_DAY?"disabled":""} aria-label="Previous day">${icon("left")}</button>
      <span class="dc-ic">${icon("calendarDays")}</span>
      <div class="grow"><b>${isToday ? "Today" : fmtMed(d)}</b><span class="caption block">${[fmtMed(d), dayKind(d), dayLabel()].filter(Boolean).join(" · ")}</span></div>
      ${isToday ? "" : `<button class="chip" id="gotoday">Today</button>`}
      <button class="iconbtn" id="next" ${d>=MAX_DAY||d>=todayStr()?"disabled":""} aria-label="Next day">${icon("right")}</button>
    </div>
    <section class="card progress-card" aria-label="Daily progress">
      <div class="ring">${ring(pts,N)}<div class="ring-c"><b class="num">${pts}</b><span class="caption">of ${N}</span></div></div>
      <div class="grow">
        <h2>Daily progress</h2>
        <p class="pc-line">${pts>=N ? `${icon("circleCheck","ok")} Perfect day` : `${pct}% complete`}</p>
        ${delta != null ? `<p class="caption trend ${delta>0?"up":delta<0?"down":""}">${delta>0?icon("up"):delta<0?icon("downTrend"):icon("minus")} ${delta===0?"Same as":Math.abs(delta)+(delta>0?" more than":" fewer than")} yesterday</p>` : ""}
        <div class="pc-stats">
          <span><b class="num">${mp}</b> pts in ${monthShort(mk)}${lvl?` · ${lvl.nm}`:""}</span>
          <span>${nxt?`${nxt.min-mp} to ${nxt.nm}`:"Top medal reached"}</span>
          ${best.n ? `<span>${icon("flame","fl")} ${best.n}-day ${HABITS.find(h=>h.id===best.h).nm}</span>` : ""}
        </div>
      </div>
    </section>
    <section aria-labelledby="hab-h">
      <div class="sec-h"><h2 id="hab-h">Daily habits</h2><span class="caption">Tap to tick. Hold for details.</span></div>
      <div class="habits">${HABITS.map(h => {
        const on = done(d,h.id), st = STREAK_HABITS.includes(h.id) ? streakFor(h.id, d) : 0, rest = offDay(h, d);
        return `<button class="habit ${on?"on":""}" data-h="${h.id}" aria-pressed="${on}" aria-label="${h.nm}, ${rest ? h.rest : h.ds}${on?", done":""}">
          <span class="hb-top"><span class="hab-ic">${icon(rest ? h.restIc : h.ic)}</span><span class="ck">${icon("check")}</span></span>
          <span class="nm">${h.nm}</span><span class="ds">${rest ? h.rest : h.ds}</span>
          ${st>1?`<span class="st">${icon("flame")}${st} days</span>`:""}</button>`; }).join("")}
      </div>
    </section>
  </div>
  <div class="col">
    <section class="card challenge ${m.challenge_done?"on":""}">
      <div class="ch-top"><span class="ch-ic">${icon("trophy")}</span><div class="grow"><span class="eyebrow">Monthly challenge · ${monthShort(mk)}</span><h3>${esc(chal)}</h3></div></div>
      <p class="caption">Tick it each day you keep it. It doesn't change your points.</p>
      <button class="btn ${m.challenge_done?"success":"secondary"} block" id="chal" aria-pressed="${!!m.challenge_done}">${icon(m.challenge_done?"circleCheck":"circle")}${m.challenge_done?"Done for today":"Mark done for today"}</button>
    </section>
    <section class="card">
      <div class="card-h"><h2>Daily check-in</h2><span class="caption">Saved as you type</span></div>
      <div class="field-row"><label for="slv-l" class="grow">Sleep last night</label><div class="stepper" id="slv-l"><button data-sl="-0.5" aria-label="Less sleep">${icon("minus")}</button><b id="slv" class="num" aria-live="polite">${m.sleep_hours!=null&&m.sleep_hours!==""?(+m.sleep_hours).toFixed(1)+" h":"–"}</b><button data-sl="0.5" aria-label="More sleep">${icon("plus")}</button></div></div>
      <div class="field-row"><label for="pgv-l" class="grow">Pages read</label><div class="stepper" id="pgv-l"><button data-pg="-5" aria-label="Fewer pages">${icon("minus")}</button><b id="pgv" class="num" aria-live="polite">${m.pages_read ?? "–"}</b><button data-pg="5" aria-label="More pages">${icon("plus")}</button></div></div>
      <span class="label" id="mood-l">Mood</span>
      <div class="mood" role="radiogroup" aria-labelledby="mood-l">${MOODS.map((x,i)=>`<button role="radio" aria-checked="${m.mood===i+1}" data-mood="${i+1}" class="${m.mood===i+1?"on":""}"><span class="bars" aria-hidden="true">${[1,2,3,4,5].map(k=>`<i class="${k<=i+1?"f":""}"></i>`).join("")}</span><span>${x}</span></button>`).join("")}</div>
      <label class="label" for="win">Today's win</label>
      <input class="input" id="win" maxlength="500" placeholder="One line" value="${esc(m.win||"")}">
      <label class="label" for="note">Notes</label>
      <textarea class="input" id="note" maxlength="2000" rows="3" placeholder="Lesson, thoughts, tomorrow's focus">${esc(m.note||"")}</textarea>
    </section>
    <section class="card focus"><span class="eyebrow">${q.q} focus · ${q.r}</span><h2>${esc(q.t)}</h2><p class="small muted">${esc(q.d)}</p></section>
    ${installNudge()}
  </div></div>`;
}
let dayTimer;
function saveDay(d, patch) {
  const m = Object.assign({}, S.days[d] || {}, patch);
  S.days[d] = Object.assign({day:d}, m);
  enqueue("lvl_set_day", {p_day:d, p_data:{sleep_hours:m.sleep_hours ?? "", mood:m.mood ?? "", pages_read:m.pages_read ?? "", challenge_done:!!m.challenge_done, win:m.win||"", note:m.note||""}}, "day|"+d);
}
function bindInstallNudge() {
  const b = document.getElementById("inst"); if (b) b.onclick = doInstall;
  const h = document.getElementById("insthide"); if (h) h.onclick = () => { localStorage.setItem("lu_install_hide","1"); render(true); };
}
bind.today = () => {
  bindInstallNudge();
  if (!started()) { const g = document.getElementById("gorw"); if (g) g.onclick = () => { S.tab = "me"; render(); setTimeout(() => document.getElementById("rw")?.focus(), 50); }; return; }
  const d = S.day;
  document.getElementById("prev").onclick = () => { S.day = clampDay(addDays(d,-1)); render(true); };
  document.getElementById("next").onclick = () => { S.day = clampDay(addDays(d,1)); render(true); };
  const gt = document.getElementById("gotoday"); if (gt) gt.onclick = () => { S.day = clampDay(todayStr()); render(true); };
  app.querySelectorAll(".habit").forEach(el => {
    let hold = null, held = false;
    const start = () => { held = false; hold = setTimeout(() => { held = true; buzz(8); habitSheet(+el.dataset.h); }, 520); };
    const cancel = () => clearTimeout(hold);
    el.addEventListener("pointerdown", start); el.addEventListener("pointerup", cancel); el.addEventListener("pointerleave", cancel); el.addEventListener("pointercancel", cancel);
    el.addEventListener("contextmenu", e => e.preventDefault());
    el.onclick = () => { if (held) { held = false; return; } toggle(d, +el.dataset.h); };
  });
  document.getElementById("chal").onclick = () => { const v = !(S.days[d]||{}).challenge_done; saveDay(d,{challenge_done:v}); if (v) { buzz(12); toast("Challenge done for today", "trophy"); } render(true); };
  app.querySelectorAll("[data-sl]").forEach(b => b.onclick = () => { const cur = (S.days[d]||{}).sleep_hours; let v = cur==null||cur==="" ? 7 : +cur + +b.dataset.sl; v = Math.max(0,Math.min(14,v)); saveDay(d,{sleep_hours:v}); document.getElementById("slv").textContent = v.toFixed(1)+" h"; buzz(5); });
  app.querySelectorAll("[data-pg]").forEach(b => b.onclick = () => { const cur = (S.days[d]||{}).pages_read; let v = cur==null||cur==="" ? 10 : +cur + +b.dataset.pg; v = Math.max(0,Math.min(500,v)); saveDay(d,{pages_read:v}); document.getElementById("pgv").textContent = v; buzz(5); if (v >= 10 && !done(d,5)) toggle(d,5); });
  const moods = [...app.querySelectorAll("[data-mood]")];
  moods.forEach((b, i) => {
    b.onclick = () => { saveDay(d,{mood:+b.dataset.mood}); moods.forEach(x => { x.classList.toggle("on", x===b); x.setAttribute("aria-checked", x===b); }); buzz(5); };
    b.onkeydown = e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const n = moods[(i + (e.key==="ArrowRight"?1:-1) + 5) % 5]; n.focus(); n.click(); } };
  });
  const txt = id => { const el = document.getElementById(id); el.oninput = () => { clearTimeout(dayTimer); dayTimer = setTimeout(()=>saveDay(d,{[id]:el.value}), 700); }; el.onblur = () => { clearTimeout(dayTimer); if (((S.days[d]||{})[id]||"") !== el.value) saveDay(d,{[id]:el.value}); }; };
  txt("win"); txt("note");
};
function toggle(d, h, opts = {}) {
  if (!inRange(d) || d > todayStr()) return;
  const before = streakBadgeCount(), lvB = levelFor(monthPoints(monthKey(d))), on = !done(d,h);
  on ? S.checks.add(key(d,h)) : S.checks.delete(key(d,h));
  enqueue("lvl_set_check", {p_day:d, p_habit:h, p_done:on}, "chk|"+d+"|"+h);
  buzz(on?10:5);
  const pts = dayPoints(d), after = streakBadgeCount(), lvA = levelFor(monthPoints(monthKey(d)));
  if (opts.noRender) return on;
  render(true);
  if (!on) return on;
  const el = app.querySelector(`.habit[data-h="${h}"]`); el && el.classList.add("pop");
  if (pts >= N) { buzz([10,60,10]); toast(`${N} of ${N}. Perfect day.`, "party"); }
  else if (after > before) toast("New streak badge earned", "award");
  else if (lvA && (!lvB || lvA.min > lvB.min)) toast(`${lvA.nm} reached for ${monthShort(monthKey(d))}`, "medal");
  return on;
}
function habitSheet(h) {
  const hb = HABITS.find(x => x.id === h), t = clampDay(todayStr()), mk = monthKey(t);
  const last = [...Array(14)].map((_,i) => addDays(t, i-13));
  const monthCount = [...S.checks].filter(x => x.startsWith(mk) && x.endsWith("|"+h)).length;
  openSheet(hb.nm, `
    <div class="hs-top"><span class="hab-ic lg">${icon(hb.ic)}</span><div><b>${hb.nm}</b><span class="caption block">${hb.days?`${hb.ds} on ${dayList(hb.days)}. ${hb.rest} on other days.`:hb.ds}</span></div></div>
    <div class="stat-row">
      <div class="stat"><b class="num">${streakFor(h,t)}</b><span class="caption">Current streak</span></div>
      <div class="stat"><b class="num">${bestStreak(h)}</b><span class="caption">Best streak</span></div>
      <div class="stat"><b class="num">${monthCount}</b><span class="caption">This month</span></div>
    </div>
    <span class="label">Last 14 days</span>
    <div class="mini-days">${last.map(d => `<span class="md ${!inRange(d)?"out":done(d,h)?"on":""}" title="${fmtMed(d)}"><i>${icon("check")}</i><small>${parse(d).toLocaleDateString(undefined,{weekday:"narrow"})}</small></span>`).join("")}</div>`);
}

// ---------- Week ----------
function heat(p) { const r = p / N; return r<=0 ? "var(--heat-0)" : r<=.25 ? "var(--heat-1)" : r<=.5 ? "var(--heat-2)" : r<=.75 ? "var(--heat-3)" : "var(--heat-4)"; }
function yearMap() {
  const t = todayStr();
  let html = '<div class="months">';
  for (let mo=0; mo<12; mo++) {
    const first = new Date(YEAR, mo, 1), n = new Date(YEAR, mo+1, 0).getDate(), lead = (first.getDay()+6)%7;
    html += `<div class="mon"><b>${first.toLocaleDateString(undefined,{month:"short"})}</b><div class="g">${'<i class="x"></i>'.repeat(lead)}`;
    for (let dd=1; dd<=n; dd++) { const d = YEAR+"-"+pad(mo+1)+"-"+pad(dd), p = dayPoints(d); html += `<i class="${d===t?"td":""} ${d<START?"pre":""}" style="background:${d<START?"transparent":heat(p)}" title="${fmtMed(d)}: ${d<START?"before day 1":p+" points"}"></i>`; }
    html += "</div></div>";
  }
  return html + "</div>";
}
function weekStats(days) {
  const t = todayStr(), counted = days.filter(d => inRange(d) && d <= t);
  const tot = counted.reduce((a,d)=>a+dayPoints(d),0), possible = counted.length * N;
  let bestH = null, bestN = -1;
  HABITS.forEach(h => { const n = counted.filter(d => done(d,h.id)).length; if (n > bestN) { bestN = n; bestH = h; } });
  return {tot, possible, pct: possible ? Math.round(tot/possible*100) : 0, perfect: counted.filter(d => dayPoints(d)>=N).length, bestH: bestN > 0 ? bestH : null, bestN};
}
function viewWeek() {
  const mode = S.weekMode;
  const seg = `<div class="seg" role="tablist" aria-label="View">${["week","month"].map(v => `<button role="tab" aria-selected="${mode===v}" data-wm="${v}" class="${mode===v?"on":""}">${v==="week"?"Week":"Month"}</button>`).join("")}</div>`;
  return `${pageHead("Week", "Your consistency at a glance.", seg)}
  <div class="grid-2 wide-left"><div class="col">${mode === "week" ? weekPanel() : monthPanel()}</div>
  <div class="col">
    <section class="card"><div class="card-h"><h2>${YEAR} at a glance</h2><span class="caption">From ${fmtShort(START)}</span></div>${yearMap()}
      <div class="legend" aria-label="Points per day, from 0 to ${N}"><span>Less</span>${[0,.25,.5,.75,1].map(v=>`<i style="background:${heat(v*N)}"></i>`).join("")}<span>More</span></div>
    </section>
  </div></div>`;
}
function weekPanel() {
  if (!started() && S.week < weekStart(START)) S.week = weekStart(START);
  const ws = S.week, days = [...Array(7)].map((_,i)=>addDays(ws,i)), t = todayStr(), stt = weekStats(days);
  const prevOk = addDays(ws,-1) >= MIN_DAY, nextOk = addDays(ws,7) <= MAX_DAY && addDays(ws,7) <= (started()?t:START);
  const best = bestCurrent(clampDay(t));
  return `
  <section class="card wk-card">
    <div class="nav-row">
      <button class="iconbtn" id="wprev" ${prevOk?"":"disabled"} aria-label="Previous week">${icon("left")}</button>
      <b>${fmtShort(ws)} – ${fmtShort(addDays(ws,6))}</b>
      <button class="iconbtn" id="wnext" ${nextOk?"":"disabled"} aria-label="Next week">${icon("right")}</button>
    </div>
    <div class="wk-scroll"><table class="wk">
      <caption class="sr">Habits ticked from ${fmtLong(ws)} to ${fmtLong(addDays(ws,6))}</caption>
      <thead><tr><th scope="col"><span class="sr">Habit</span></th>${days.map(d=>`<th scope="col"><button class="dayhead ${d===t?"today":""}" data-day="${d}" ${!inRange(d)||d>t?"disabled":""} aria-label="Open ${fmtDay(d)}"><small>${parse(d).toLocaleDateString(undefined,{weekday:"short"})}</small><b>${+d.slice(8)}</b></button></th>`).join("")}</tr></thead>
      <tbody>${HABITS.map(h=>`<tr><th scope="row" class="h"><span class="row">${icon(h.ic)}<span>${h.nm}</span></span></th>${days.map(d=>{
        const inR = inRange(d), fut = d>t, on = done(d,h.id), rest = offDay(h, d);
        if (!inR) return `<td><span class="dot out" aria-hidden="true"></span></td>`;
        return `<td><button class="dot ${on?"on":""} ${rest?"rest":""} ${fut?"fut":""}" data-d="${d}" data-h="${h.id}" ${fut?"disabled":""} aria-pressed="${on}" aria-label="${h.nm}, ${fmtMed(d)}${rest?", rest day":""}${on?", done":", not done"}">${icon("check")}</button></td>`;}).join("")}</tr>`).join("")}</tbody>
      <tfoot><tr><th scope="row" class="h caption">Points</th>${days.map(d=>`<td class="num caption">${inRange(d)&&d<=t?dayPoints(d):""}</td>`).join("")}</tr></tfoot></table></div>
    <div class="key"><span><i class="dot on sm">${icon("check")}</i>Done</span><span><i class="dot sm"></i>Not done</span><span><i class="dot rest sm"></i>Rest day</span><span><i class="dot fut sm"></i>Future</span></div>
  </section>
  <section class="card">
    <div class="card-h"><h2>This week</h2><span class="caption">${stt.possible ? `${stt.tot} of ${stt.possible} possible` : "Nothing to count yet"}</span></div>
    ${meter(stt.pct, stt.pct===100, "Weekly completion")}
    <div class="stat-grid">
      <div class="stat"><b class="num">${stt.tot}</b><span class="caption">Habits done</span></div>
      <div class="stat"><b class="num">${stt.pct}%</b><span class="caption">Completion</span></div>
      <div class="stat"><b>${stt.bestH ? stt.bestH.nm : "–"}</b><span class="caption">Best habit${stt.bestH?` · ${stt.bestN} days`:""}</span></div>
      <div class="stat"><b class="num">${best.n ? best.n : 0}</b><span class="caption">Current streak${best.h?` · ${HABITS.find(h=>h.id===best.h).nm}`:""}</span></div>
      <div class="stat"><b class="num">${stt.tot}</b><span class="caption">Points earned</span></div>
      <div class="stat"><b class="num">${stt.perfect}</b><span class="caption">Perfect days</span></div>
    </div>
  </section>`;
}
function monthPanel() {
  let mk = S.month; if (mk < monthKey(START)) mk = S.month = monthKey(START);
  const first = parse(mk+"-01"), n = new Date(first.getFullYear(), first.getMonth()+1, 0).getDate(), lead = (first.getDay()+6)%7, t = todayStr();
  const mp = monthPoints(mk), lvl = levelFor(mp), nxt = nextLevel(mp);
  const prevMk = monthKey(addDays(mk+"-01",-1)), nextMk = monthKey(addDays(mk+"-01", n));
  const prevOk = prevMk >= monthKey(START), nextOk = nextMk <= monthKey(MAX_DAY) && nextMk <= monthKey(started()?t:START);
  let cells = '<span class="mc x"></span>'.repeat(lead);
  for (let dd=1; dd<=n; dd++) {
    const d = mk+"-"+pad(dd), ok = inRange(d) && d <= t, p = ok ? dayPoints(d) : null;
    cells += `<button class="mc ${d===t?"today":""} ${ok?"":"off"}" data-day="${d}" ${ok?"":"disabled"} style="${ok?`--h:${heat(p)}`:""}" aria-label="${fmtDay(d)}${ok?`, ${p} points`:""}"><span>${dd}</span>${ok?`<small class="num">${p}</small>`:""}</button>`;
  }
  return `
  <section class="card">
    <div class="nav-row">
      <button class="iconbtn" id="mprev" ${prevOk?"":"disabled"} aria-label="Previous month">${icon("left")}</button>
      <b>${monthName(mk)}</b>
      <button class="iconbtn" id="mnext" ${nextOk?"":"disabled"} aria-label="Next month">${icon("right")}</button>
    </div>
    <div class="mgrid">${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(x=>`<span class="mh">${x}</span>`).join("")}${cells}</div>
    <p class="caption">Each day shows its points. Tap a day to see or fix it.</p>
  </section>
  <section class="card">
    <div class="card-h"><h2>${monthShort(mk)} points</h2><span class="caption">${lvl?lvl.nm+" medal":"No medal yet"}</span></div>
    <div class="big-num"><b class="num">${mp}</b><span class="muted">${nxt?`${nxt.min-mp} to ${nxt.nm}`:"Top medal reached"}</span></div>
    ${medalMeter(mp)}
  </section>`;
}
function medalMeter(mp) {
  return `<div class="medal-meter">${meter(mp/TOP*100, mp>=TOP, "Points toward "+(LEVELS[0]?LEVELS[0].nm:"the top medal"))}<div class="ticks num"><span style="left:0">0</span>${LEVELS.slice().reverse().map(l => `<span style="left:${Math.round(l.min/TOP*100)}%">${esc(l.nm)} ${l.min}</span>`).join("")}</div></div>`;
}
function daySheet(d) {
  const m = S.days[d] || {};
  const render_ = () => `
    <p class="caption" style="margin-top:-6px">${dayKind(d) ? dayKind(d)+" · " : ""}<span id="dsp">${dayPoints(d)}</span> of ${N} points</p>
    <div class="list">${HABITS.map(h => { const on = done(d,h.id), rest = offDay(h, d); return `<button class="list-row toggle ${on?"on":""}" data-dh="${h.id}" aria-pressed="${on}"><span class="lr-ic">${icon(rest?h.restIc:h.ic)}</span><span class="grow"><b>${h.nm}</b><span class="caption block">${rest?h.rest:h.ds}</span></span><span class="ck">${icon("check")}</span></button>`; }).join("")}</div>
    ${(m.sleep_hours!=null&&m.sleep_hours!=="") || m.mood || m.win || m.pages_read!=null ? `<div class="kv">
      ${m.sleep_hours!=null&&m.sleep_hours!==""?`<span>Sleep</span><b>${(+m.sleep_hours).toFixed(1)} h</b>`:""}
      ${m.pages_read!=null&&m.pages_read!==""?`<span>Pages</span><b>${m.pages_read}</b>`:""}
      ${m.mood?`<span>Mood</span><b>${MOODS[m.mood-1]}</b>`:""}
      ${m.win?`<span>Win</span><b>${esc(m.win)}</b>`:""}</div>` : ""}
    <button class="btn secondary block" id="openday" style="margin-top:16px">Open check-in for this day</button>`;
  openSheet(fmtDay(d), render_(), {bind: function b(w) {
    w.querySelectorAll("[data-dh]").forEach(el => el.onclick = () => {
      const on = toggle(d, +el.dataset.dh, {noRender:true});
      el.classList.toggle("on", on); el.setAttribute("aria-pressed", on); w.querySelector("#dsp").textContent = dayPoints(d); render(true);
    });
    w.querySelector("#openday").onclick = () => { closeSheet(); S.day = d; S.tab = "today"; render(); scrollTo({top:0}); };
  }});
}
bind.week = () => {
  app.querySelectorAll("[data-wm]").forEach(b => b.onclick = () => { S.weekMode = b.dataset.wm; render(true); });
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on("wprev", () => { S.week = addDays(S.week,-7); render(true); });
  on("wnext", () => { S.week = addDays(S.week,7); render(true); });
  on("mprev", () => { S.month = monthKey(addDays(S.month+"-01",-1)); render(true); });
  on("mnext", () => { S.month = monthKey(addDays(S.month+"-01",32)); render(true); });
  app.querySelectorAll(".dot[data-d]").forEach(b => b.onclick = () => toggle(b.dataset.d, +b.dataset.h));
  app.querySelectorAll("[data-day]").forEach(b => b.onclick = () => daySheet(b.dataset.day));
};

// ---------- Goals ----------
function paceInfo(val, target, due) {
  const t = todayStr(); if (t < START || t > MAX_DAY || !target) return null;
  const end = due && due < MAX_DAY ? due : MAX_DAY;
  if (t > end) return val >= target ? {ok:true, t:"Done"} : {ok:false, t:"Past deadline"};
  const exp = Math.round(target * (daysBetween(START,t)+1) / (daysBetween(START,end)+1)), diff = val - exp;
  return diff >= 0 ? {ok:true, t:"On pace"} : {ok:false, t:`${-diff} behind pace`};
}
function goalList() {
  const ov = overrides();
  const tgt = (k, d) => (ov[k] && +ov[k].target) || d, due = (k, d) => (ov[k] && ov[k].due) || d;
  const G = [];
  HABIT_TARGETS.forEach(t => { const h = HABITS.find(x => x.id === t.habit), id = "h_"+t.habit, v = targetVal(t), tg = tgt(id, t.target);
    G.push({id, area:t.area, ic:h.ic, nm:t.nm, val:v, target:tg, due:due(id, t.due), habit:t.habit, sched:t.sched, streak:t.streak,
      label: t.streak ? `Best ${v} / ${tg}` : null, kind:"auto", editable:true,
      auto: t.streak ? `Your best run of ${h.nm} days in a row.` : t.sched && h.days ? `Counts ${h.nm} ticks on ${dayList(h.days)}.` : `Counts days you tick ${h.nm}.`}); });
  if (SLEEP_TARGET) { const sa = sleepAvg(); G.push({id:"sleep", area:(C.sleepArea || "Health"), ic:"bed", nm:"Sleep average", val: sa ? +sa.toFixed(1) : 0, target:SLEEP_TARGET,
    label: sa ? `${sa.toFixed(1)} h / ${SLEEP_TARGET} h` : "Log sleep on Today", auto:"Average of the sleep you log in the daily check-in.", kind:"auto", unit:"h"}); }
  COUNTERS.forEach(c => G.push({id:c.k, area:c.area, ic:c.ic, nm:c.nm, val:counterTotal(c.k), target:tgt(c.k,c.target), due:due(c.k,null), kind:"count", ek:c.k, ask:c.ask, editable:true}));
  customGoals().forEach(c => {
    if (c.type === "check") G.push({id:"c_"+c.id, cid:c.id, area:c.area, ic:"circleCheck", nm:c.nm, kind:"check", mk:"c_"+c.id, due:c.due || null, custom:true, doneOn:S.milestones["c_"+c.id] || null});
    else G.push({id:"c_"+c.id, cid:c.id, area:c.area, ic:"target", nm:c.nm, val:counterTotal("c_"+c.id), target:+c.target||1, due:c.due||null, kind:"count", ek:"c_"+c.id, ask:"Note (optional)", custom:true, editable:true, unit:c.unit||""});
  });
  return G;
}
// areas in the order they first appear in config.js, then any you add on the Goals page
function areaList() {
  const seen = [];
  const add = a => { if (a && !seen.includes(a)) seen.push(a); };
  (C.areas || []).forEach(add);
  HABIT_TARGETS.forEach(t => add(t.area)); if (SLEEP_TARGET) add(C.sleepArea || "Health");
  COUNTERS.forEach(c => add(c.area)); MILESTONES.forEach(m => add(m.area)); customGoals().forEach(c => add(c.area));
  if (!seen.length) add("Goals");
  return seen.map(k => ({k, ic: AREA_IC[k] || "target"}));
}
function milestoneList() {
  const ov = overrides();
  return MILESTONES.map(m => ({id:m.k, area:m.area, ic:"flag", nm:m.nm, kind:"check", mk:m.k, due:(ov[m.k] && ov[m.k].due) || m.due, doneOn:S.milestones[m.k] || null, editable:true}))
    .concat(goalList().filter(g => g.kind === "check"));
}
function goalRow(g) {
  if (g.kind === "check") {
    const t = todayStr(), late = !g.doneOn && g.due && t > g.due;
    return `<div class="goal-row check ${g.doneOn?"done":""}">
      <button class="gcheck" data-ms="${g.mk}" aria-pressed="${!!g.doneOn}" aria-label="${esc(g.nm)}${g.doneOn?", done":", mark done"}">${icon("check")}</button>
      <button class="grow g-main" data-goal="${g.id}"><b>${esc(g.nm)}</b><span class="caption ${late?"late":""}">${g.doneOn?"Done "+fmtShort(g.doneOn):g.due?(late?"Was due ":"By ")+fmtShort(g.due):"No deadline"}</span></button>
      ${icon("right","chev")}</div>`;
  }
  const pct = g.target ? g.val/g.target*100 : 0, p = !g.streak && (g.kind !== "auto" || g.editable) ? paceInfo(g.val, g.target, g.due) : null;
  return `<button class="goal-row" data-goal="${g.id}">
    <span class="g-ic">${icon(g.ic)}</span>
    <span class="grow"><span class="g-t"><b>${esc(g.nm)}</b><span class="num">${g.label ?? `${g.val} / ${g.target}${g.unit?" "+esc(g.unit):""}`}</span></span>
    ${meter(pct, g.val >= g.target, g.nm)}
    <span class="g-sub caption">${p?`<span class="pace ${p.ok?"ok":"behind"}">${p.t}</span>`:""}${g.due?`<span>By ${fmtShort(g.due)}</span>`:""}</span></span>
    ${icon("right","chev")}</button>`;
}
function viewGoals() {
  const t = todayStr(), qi = quarterOf(t >= START && t.startsWith(YEAR+"-") ? t : YEAR+"-01-01"), q = quarterFocus(qi);
  const goals = goalList(), ms = milestoneList(), f = S.goalFilter;
  const AREAS = areaList(), areas = AREAS.map(a => a.k);
  if (f !== "All" && !areas.includes(f)) S.goalFilter = "All";
  const chips = ["All", ...areas].map(a => `<button class="chip ${S.goalFilter===a?"on":""}" data-gf="${esc(a)}" aria-pressed="${S.goalFilter===a}">${esc(a)}</button>`).join("");
  const sections = AREAS.filter(a => S.goalFilter === "All" || S.goalFilter === a.k).map(a => {
    const rows = goals.filter(g => g.area === a.k && g.kind !== "check").map(goalRow).join("");
    const checks = ms.filter(m => m.area === a.k).map(goalRow).join("");
    const extra = "", rel = "";
    if (!rows && !checks && !extra) return "";
    return `<section class="goal-sec"><div class="sec-h"><h2>${icon(a.ic)} ${esc(a.k)}</h2></div><div class="card flush">${rows}${checks ? `<div class="checks">${checks}</div>` : ""}${extra}${rel}</div></section>`;
  }).join("");
  return `${pageHead("Goals", "Track progress on what matters most.", `<button class="btn sm" id="newgoal">${icon("plus")}New goal</button>`)}
  <section class="card focus q-card">
    <div class="grow"><span class="eyebrow">${q.q} · ${q.r}</span><h2>${esc(q.t)}</h2><p class="small muted">${esc(q.d)}</p></div>
    <button class="iconbtn" id="editq" aria-label="Edit quarter focus">${icon("pencil")}</button>
  </section>
  <div class="chips" role="toolbar" aria-label="Filter goals">${chips}</div>
  <div class="goal-cols">${sections}</div>
  <button class="fab" id="fab" aria-label="New goal">${icon("plus")}</button>`;
}
function areaOptions(sel) { return areaList().map(a => `<option value="${esc(a.k)}" ${sel===a.k?"selected":""}>${esc(a.k)}</option>`).join(""); }
function goalForm(g) {
  const isNew = !g, type = g ? (g.kind === "check" ? "check" : "count") : "count";
  return `<form id="gform" novalidate>
    ${isNew || g.custom ? `<label class="label" for="g-nm">Name</label><input class="input" id="g-nm" maxlength="80" required value="${esc(g?g.nm:"")}" placeholder="For example, Run a 10k" ${isNew?"autofocus":""}>
    <label class="label" for="g-area">Area</label><select class="input" id="g-area">${areaOptions(g?g.area:"Health")}</select>` : ""}
    ${isNew ? `<span class="label" id="g-type-l">Type</span><div class="seg" role="radiogroup" aria-labelledby="g-type-l"><button type="button" role="radio" data-type="count" class="on" aria-checked="true">Count to a target</button><button type="button" role="radio" data-type="check" aria-checked="false">One-time goal</button></div>` : ""}
    <div id="g-countf" ${type==="check"?"hidden":""}>
      <label class="label" for="g-target">Target</label><input class="input" id="g-target" type="number" min="1" max="10000" inputmode="numeric" value="${g&&g.target?g.target:""}" placeholder="12">
      ${isNew || g.custom ? `<label class="label" for="g-unit">Unit (optional)</label><input class="input" id="g-unit" maxlength="20" value="${esc(g&&g.unit||"")}" placeholder="runs, km, sessions">` : ""}
    </div>
    <label class="label" for="g-due">Deadline (optional)</label><input class="input" id="g-due" type="date" min="${START}" max="${MAX_DAY}" value="${g&&g.due?g.due:""}">
    <p class="err" id="g-err" role="alert"></p>
    <div class="btn-row"><button type="button" class="btn secondary" data-close>Cancel</button><button class="btn" type="submit">${isNew?"Add goal":"Save"}</button></div>
  </form>`;
}
function saveSetting(k, v) { S.settings[k] = v; enqueue("lvl_set_setting", {p_key:k, p_value:v}, "set|"+k); }
function newGoalSheet() {
  let type = "count";
  openSheet("New goal", goalForm(null), {bind: w => {
    w.querySelectorAll("[data-type]").forEach(b => b.onclick = () => { type = b.dataset.type; w.querySelectorAll("[data-type]").forEach(x => { x.classList.toggle("on", x===b); x.setAttribute("aria-checked", x===b); }); w.querySelector("#g-countf").hidden = type === "check"; });
    w.querySelector("#gform").onsubmit = e => {
      e.preventDefault();
      const nm = w.querySelector("#g-nm").value.trim(), target = +w.querySelector("#g-target").value, due = w.querySelector("#g-due").value || null;
      const err = w.querySelector("#g-err");
      if (!nm) { err.textContent = "Give the goal a name."; return; }
      if (type === "count" && !(target >= 1)) { err.textContent = "Set a target of 1 or more."; return; }
      const g = {id: Date.now().toString(36), nm, area: w.querySelector("#g-area").value, type, due};
      if (type === "count") { g.target = Math.round(target); g.unit = w.querySelector("#g-unit").value.trim(); }
      saveSetting("custom_goals", customGoals().concat([g]));
      closeSheet(); toast("Goal added", "target"); render(true);
    };
  }});
}
function editGoalSheet(g) {
  openSheet(g.custom ? "Edit goal" : `Edit ${esc(g.nm)}`, goalForm(g), {bind: w => {
    w.querySelector("#gform").onsubmit = e => {
      e.preventDefault();
      const err = w.querySelector("#g-err"), tEl = w.querySelector("#g-target"), due = w.querySelector("#g-due").value || null;
      const target = tEl && !w.querySelector("#g-countf").hidden ? Math.round(+tEl.value) : null;
      if (g.kind !== "check" && !(target >= 1)) { err.textContent = "Set a target of 1 or more."; return; }
      if (g.custom) {
        const nm = w.querySelector("#g-nm").value.trim(); if (!nm) { err.textContent = "Give the goal a name."; return; }
        saveSetting("custom_goals", customGoals().map(c => c.id === g.cid ? Object.assign({}, c, {nm, area:w.querySelector("#g-area").value, due, target: c.type==="check"?undefined:target, unit: w.querySelector("#g-unit") ? w.querySelector("#g-unit").value.trim() : c.unit}) : c));
      } else {
        const ov = Object.assign({}, overrides()); ov[g.id] = Object.assign({}, ov[g.id] || {}, g.kind === "check" ? {due} : {target, due});
        saveSetting("goal_overrides", ov);
      }
      closeSheet(); toast("Goal saved"); render(true);
    };
  }});
}
function goalHistory(g) {
  if (g.ek) {
    const ev = S.events.filter(e => e.k === g.ek).slice().sort((a,b) => (b.d+String(b.id)).localeCompare(a.d+String(a.id)));
    return ev.length ? `<div class="list">${ev.map(e => `<div class="list-row"><span class="grow"><b>${e.l ? esc(e.l) : "Added 1"}</b><span class="caption block">${fmtMed(e.d)}${e.id < 0 ? " · waiting to sync" : ""}</span></span><button class="iconbtn sm" data-del="${e.id}" aria-label="Remove this entry">${icon("trash")}</button></div>`).join("")}</div>` : `<div class="empty sm"><p>No entries yet.</p></div>`;
  }
  // auto goals: monthly breakdown from ticks
  const per = {};
  if (g.habit) { const t = HABIT_TARGETS.find(x => x.habit === g.habit); (t.streak ? habitDays(g.habit) : targetDates(t)).forEach(d => per[monthKey(d)] = (per[monthKey(d)]||0)+1); }
  else if (g.id === "sleep") { const s = {}; Object.values(S.days).forEach(m => { if (m.sleep_hours!=null && m.sleep_hours!=="" && inRange(m.day)) { const k = monthKey(m.day); (s[k]=s[k]||[]).push(+m.sleep_hours); } }); Object.keys(s).forEach(k => per[k] = (s[k].reduce((a,b)=>a+b,0)/s[k].length).toFixed(1)+" h"); }
  const ks = Object.keys(per).sort().reverse();
  return ks.length ? `<div class="kv">${ks.map(k => `<span>${monthName(k)}</span><b class="num">${per[k]}${g.streak?" days":""}</b>`).join("")}</div>` : `<div class="empty sm"><p>Nothing logged yet.</p></div>`;
}
function goalSheet(id) {
  const g = goalList().concat(milestoneList()).find(x => x.id === id); if (!g) return;
  if (g.kind === "check") {
    openSheet(esc(g.nm), `
      <div class="gs-top"><span class="g-ic lg">${icon(g.ic)}</span><div><b>${g.doneOn ? "Done on "+fmtLong(g.doneOn) : "Not done yet"}</b><span class="caption block">${g.due ? "Deadline "+fmtLong(g.due) : "No deadline"}</span></div></div>
      <button class="btn ${g.doneOn?"secondary":"success"} block" id="gs-done">${icon(g.doneOn?"undo":"circleCheck")}${g.doneOn?"Mark not done":"Mark complete"}</button>
      <div class="btn-row" style="margin-top:12px"><button class="btn secondary" id="gs-edit">${icon("pencil")}Edit</button>${g.custom?`<button class="btn secondary danger-text" id="gs-delg">${icon("trash")}Delete</button>`:""}</div>`, {bind: w => {
        w.querySelector("#gs-done").onclick = () => { setMilestone(g.mk, !g.doneOn); closeSheet(); };
        w.querySelector("#gs-edit").onclick = () => editGoalSheet(g);
        const dg = w.querySelector("#gs-delg"); if (dg) dg.onclick = () => deleteGoal(g);
      }});
    return;
  }
  const pct = g.target ? Math.min(100, Math.round(g.val/g.target*100)) : 0, p = paceInfo(g.val, g.target, g.due);
  openSheet(esc(g.nm), `
    <div class="gs-top"><span class="g-ic lg">${icon(g.ic)}</span><div><b class="num gs-big">${g.label ?? `${g.val} / ${g.target}${g.unit?" "+esc(g.unit):""}`}</b><span class="caption block">${pct}% of target${g.due?` · by ${fmtLong(g.due)}`:""}${p?` · ${p.t}`:""}</span></div></div>
    ${meter(pct, g.val >= g.target, g.nm)}
    ${g.auto ? `<p class="caption" style="margin-top:12px">${g.auto}</p>` : ""}
    ${g.kind === "count" ? `<form id="gs-add" class="add-row"><label class="sr" for="gs-lab">${esc(g.ask || "Note")}</label><input class="input" id="gs-lab" maxlength="120" placeholder="${esc(g.ask || "Note")} (optional)"><button class="btn" type="submit">${icon("plus")}Add 1</button></form>` : ""}
    <div class="btn-row" style="margin-top:12px">
      ${g.editable ? `<button class="btn secondary" id="gs-edit">${icon("pencil")}Edit target</button>` : ""}
      ${g.custom ? `<button class="btn secondary danger-text" id="gs-delg">${icon("trash")}Delete</button>` : ""}
    </div>
    <span class="label">${icon("history")} History</span>
    <div id="gs-hist">${goalHistory(g)}</div>`, {bind: w => {
      const add = w.querySelector("#gs-add");
      if (add) add.onsubmit = e => { e.preventDefault(); const btn = add.querySelector("button"); btn.disabled = true; addEvent(g, w.querySelector("#gs-lab").value.trim()); goalSheet(id); };
      const ed = w.querySelector("#gs-edit"); if (ed) ed.onclick = () => editGoalSheet(g);
      const dg = w.querySelector("#gs-delg"); if (dg) dg.onclick = () => deleteGoal(g);
      w.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => { if (await confirmSheet("Remove entry?", "This takes 1 off the goal's total.", "Remove", true)) { delEvent(+b.dataset.del); } goalSheet(id); });
    }});
}
function addEvent(g, label) {
  if (!started()) { toast("Counting starts on " + fmtShort(START)); return; }
  const d = clampDay(todayStr()), tmp = tmpSeq--;
  const temp = Date.now() * -1 + tmp; // unique negative id until the server gives the real one
  S.events.push({id:temp, k:g.ek, d, a:1, l:label});
  enqueue("lvl_add_event", {p_key:g.ek, p_day:d, p_amount:1, p_label:label}, null, {tmp:temp});
  buzz(10); render(true);
  const v = counterTotal(g.ek); toast(v === g.target ? `${g.nm}: target reached` : `${g.nm}: ${v} of ${g.target}`, v === g.target ? "trophy" : null);
}
async function delEvent(id) {
  if (id < 0 && idmap[id] != null) id = idmap[id];
  S.events = S.events.filter(e => e.id !== id);
  if (id < 0) {
    const dropped = DEMO ? (() => { const i = demoQ.findIndex(o => o.tmp === id); if (i >= 0) { demoQ.splice(i,1); return true; } return false; })() : await ST.dropTemp(id).catch(() => false);
    if (!dropped) enqueue("lvl_delete_event", {p_id:0}, null, {tmpRef:id});
    else refreshPending();
  } else enqueue("lvl_delete_event", {p_id:id}, "del|"+id);
  render(true);
}
async function deleteGoal(g) {
  if (!(await confirmSheet("Delete this goal?", `${esc(g.nm)} and its history will be removed. This can't be undone.`, "Delete goal", true))) return;
  saveSetting("custom_goals", customGoals().filter(c => c.id !== g.cid));
  if (g.ek) for (const e of S.events.filter(e => e.k === g.ek)) await delEvent(e.id);
  if (g.mk && S.milestones[g.mk]) setMilestone(g.mk, false, true);
  toast("Goal deleted"); render(true);
}
function setMilestone(k, on, quiet) {
  const v = on ? clampDay(todayStr()) : null;
  if (on) S.milestones[k] = v; else delete S.milestones[k];
  enqueue("lvl_set_milestone", {p_key:k, p_done:v}, "ms|"+k); if (on && !quiet) { buzz(10); toast("Goal complete", "circleCheck"); }
  render(true);
}
function quarterSheet(qi) {
  const q = quarterFocus(qi);
  openSheet(`${q.q} focus`, `<form id="qf">
    <label class="label" for="q-t">Theme</label><input class="input" id="q-t" maxlength="40" value="${esc(q.t)}" autofocus>
    <label class="label" for="q-d">What it covers</label><textarea class="input" id="q-d" maxlength="200" rows="3">${esc(q.d)}</textarea>
    <div class="btn-row" style="margin-top:20px"><button type="button" class="btn secondary" id="q-reset">Reset</button><button class="btn" type="submit">Save</button></div></form>`, {bind: w => {
      w.querySelector("#qf").onsubmit = e => { e.preventDefault(); const all = Object.assign({}, S.settings.quarter_focus || {}); all[qi] = {t:w.querySelector("#q-t").value.trim(), d:w.querySelector("#q-d").value.trim()}; saveSetting("quarter_focus", all); closeSheet(); toast("Focus saved"); render(true); };
      w.querySelector("#q-reset").onclick = () => { const all = Object.assign({}, S.settings.quarter_focus || {}); delete all[qi]; saveSetting("quarter_focus", all); closeSheet(); render(true); };
    }});
}
bind.goals = () => {
  const t = todayStr(), qi = quarterOf(t >= START && t.startsWith(YEAR+"-") ? t : YEAR+"-01-01");
  document.getElementById("editq").onclick = () => quarterSheet(qi);
  document.getElementById("newgoal").onclick = newGoalSheet;
  document.getElementById("fab").onclick = newGoalSheet;
  app.querySelectorAll("[data-gf]").forEach(b => b.onclick = () => { S.goalFilter = b.dataset.gf; render(true); });
  app.querySelectorAll("[data-goal]").forEach(b => b.onclick = () => goalSheet(b.dataset.goal));
  app.querySelectorAll("[data-ms]").forEach(b => b.onclick = () => setMilestone(b.dataset.ms, !S.milestones[b.dataset.ms]));
};

// ---------- Me ----------
function wrappedStats() {
  const pts = pointsByDay(), months = {};
  Object.keys(pts).forEach(d => months[monthKey(d)] = (months[monthKey(d)]||0) + pts[d]);
  const bestM = Object.keys(months).sort((a,b) => months[b]-months[a])[0];
  let topH = null, topN = 0; HABITS.forEach(h => { const n = habitDays(h.id).length; if (n > topN) { topN = n; topH = h; } });
  return {months, bestM, topH, topN};
}
function wrappedSheet() {
  const w = wrappedStats(), done_ = todayStr() > MAX_DAY, sa = sleepAvg();
  const mks = [...Array(12)].map((_,i) => YEAR+"-"+pad(i+1)), max = Math.max(1, ...mks.map(k => w.months[k] || 0));
  openSheet(done_ ? `Your ${YEAR} Wrapped` : `${YEAR} so far`, `
    <p class="muted" style="margin-top:-4px">${done_ ? "Your full year, one day at a time." : "Your full Wrapped opens after 31 December. Here is the story so far."}</p>
    <div class="stat-grid three">
      <div class="stat"><b class="num">${totalPoints()}</b><span class="caption">Total points</span></div>
      <div class="stat"><b class="num">${perfectDays()}</b><span class="caption">Perfect days</span></div>
      ${SCHED_T ? `<div class="stat"><b class="num">${targetDates(SCHED_T).length}</b><span class="caption">${esc(SCHED_T.nm)}</span></div>` : ""}
      ${COUNTERS[0] ? `<div class="stat"><b class="num">${counterTotal(COUNTERS[0].k)}</b><span class="caption">${esc(COUNTERS[0].nm)}</span></div>` : ""}
      <div class="stat"><b class="num">${longestStreak()}</b><span class="caption">Longest streak</span></div>
      <div class="stat"><b class="num">${sa?sa.toFixed(1)+" h":"–"}</b><span class="caption">Average sleep</span></div>
    </div>
    <span class="label">Points by month</span>
    <div class="bars-chart" role="img" aria-label="Points by month">${mks.map(k => `<div class="bc"><i style="height:${Math.round((w.months[k]||0)/max*100)}%" title="${monthName(k)}: ${w.months[k]||0}"></i><small>${monthShort(k).slice(0,1)}</small></div>`).join("")}</div>
    <div class="kv" style="margin-top:16px">
      <span>Best month</span><b>${w.bestM ? `${monthName(w.bestM)} · ${w.months[w.bestM]} pts` : "–"}</b>
      <span>Most ticked habit</span><b>${w.topH ? `${w.topH.nm} · ${w.topN} days` : "–"}</b>
      <span>Badges</span><b>${allBadges().filter(b=>b.earned).length} earned</b>
      <span>Rewards claimed</span><b>${Object.values(S.rewards).filter(r => r && r.claimed_at).length}</b>
    </div>`, {wide:true});
}
function badgeSheet(b) {
  const c = B.CATS[b.cat];
  openSheet(esc(b.nm), `<div class="bs">${badgeHtml(b, 120)}<span class="pill">${c.nm}${b.earned ? " · "+b.tier[0].toUpperCase()+b.tier.slice(1) : ""}</span>
    <p class="muted center">${esc(b.req)}.</p>
    ${b.earned ? `<p class="center"><b>Earned ${b.on ? fmtLong(b.on) : ""}</b></p>` : b.prog ? `<div class="bs-prog">${meter(b.prog[0]/b.prog[1]*100, false, "Progress")}<span class="caption num">${b.prog[0]} of ${b.prog[1]}</span></div>` : `<p class="caption center">Not earned yet</p>`}</div>`);
}
function viewMe() {
  const t = clampDay(todayStr()), mk = monthKey(started()?t:START), mp = monthPoints(mk), lvl = levelFor(mp), nxt = nextLevel(mp);
  const rw = S.rewards[mk] || {}, unlocked = mp >= REWARD_AT, theme = localStorage.getItem("lu_theme") || "light";
  const tp = totalPoints(), rk = rankFor(tp), badges = allBadges(), earned = badges.filter(b => b.earned).length;
  const best = bestCurrent(t), sy = syncState();
  const months = [...new Set([...Object.keys(S.rewards), mk])].sort().reverse().slice(0,12).filter(m=>m!==mk);
  const cats = Object.keys(B.CATS);
  return `${pageHead("Me", "Your progress, streaks and rewards.")}
  <div class="grid-2"><div class="col">
  <section class="card profile">
    <div class="avatar" aria-hidden="true">${esc(NAME[0] || "?")}</div>
    <div class="grow"><h2>${esc(NAME)}</h2><span class="caption block">Level ${rk.lv} · ${rk.nm} · <span class="num">${tp}</span> points</span>
      ${rk.next ? `<div class="lv-meter">${meter((tp-rk.base)/(rk.next-rk.base)*100, false, "Progress to next level")}<span class="caption num">${rk.next - tp} to level ${rk.lv+1}</span></div>` : `<span class="caption">Top level reached</span>`}</div>
  </section>
  <div class="stat-strip">
    <div class="stat"><span class="s-ic">${icon("flame")}</span><b class="num">${best.n}</b><span class="caption">Day streak</span></div>
    <div class="stat"><span class="s-ic">${icon("award")}</span><b class="num">${earned}</b><span class="caption">Badges</span></div>
    <div class="stat"><span class="s-ic">${icon("medal")}</span><b class="num">${Object.keys(pointsByMonth()).filter(m => LEVELS.length && pointsByMonth()[m] >= LEVELS[LEVELS.length-1].min).length}</b><span class="caption">Medals</span></div>
    <div class="stat"><span class="s-ic">${icon("chart")}</span><b class="num">${mp}</b><span class="caption">This month</span></div>
  </div>
  <section class="card">
    <div class="card-h"><h2>Monthly reward</h2><span class="caption">${monthName(mk)}</span></div>
    <div class="medal-row"><span class="medal ${lvl?lvl.k:""}">${icon("medal")}</span><div class="grow"><b>${lvl?lvl.nm+" medal":"No medal yet"}</b><span class="caption block num">${mp} points${nxt?` · ${nxt.min-mp} to ${nxt.nm}`:" · top medal"}</span></div></div>
    ${medalMeter(mp)}
    <label class="label" for="rw">Your reward this month</label>
    <input class="input" id="rw" maxlength="200" placeholder="What you earn at ${REWARD_AT} points" value="${esc(rw.reward||"")}">
    <p class="caption">Unlocks at ${REWARD_AT} points${REWARD_LEVEL ? ` (${esc(REWARD_LEVEL.nm)})` : ""}.${unlocked?"":` ${REWARD_AT-mp} to go.`}</p>
    ${rw.claimed_at ? `<button class="btn success block" id="unclaim">${icon("circleCheck")}Claimed. Tap to undo</button>`
      : `<button class="btn block ${unlocked?"":"quiet"}" id="claim" ${unlocked?"":"disabled"}>${icon(unlocked?"gift":"lock")}${unlocked?"Claim your reward":`Unlocks at ${REWARD_AT} points`}</button>`}
    ${months.length?`<div class="kv" style="margin-top:16px">${months.map(m=>`<span>${monthName(m)}</span><b>${esc(S.rewards[m]?.reward||"None set")}${S.rewards[m]?.claimed_at?" · claimed":""}</b>`).join("")}</div>`:""}
  </section>
  <section>
    <div class="sec-h"><h2>Streaks</h2></div>
    <div class="streaks">${STREAK_HABITS.map(id => { const h = HABITS.find(x=>x.id===id); return `<div class="card streak"><span class="hab-ic">${icon(h.ic)}</span><b>${h.nm}</b><div class="sk-n"><b class="num">${started()?streakFor(id,t):0}</b><span class="caption">days</span></div><span class="caption">Best <span class="num">${bestStreak(id)}</span></span></div>`; }).join("")}</div>
  </section>
  </div><div class="col">
  <section class="card">
    <div class="card-h"><h2>Badges</h2><span class="caption num">${earned} of ${badges.length}</span></div>
    ${cats.map(ck => { const list = badges.filter(b => b.cat === ck); if (!list.length) return ""; return `<div class="badge-group"><span class="label">${B.CATS[ck].nm}</span><div class="badges">${list.map(b => `<button class="badge ${b.earned?"earned":""}" data-badge="${b.id}" aria-label="${esc(b.nm)}, ${b.earned?"earned":"locked"}">${badgeHtml(b, 56)}<span>${esc(b.nm)}</span></button>`).join("")}</div></div>`; }).join("")}
  </section>
  <section class="card wrapped">
    <div class="card-h"><h2>${todayStr() > MAX_DAY ? `${YEAR} Wrapped` : "Year so far"}</h2><span class="caption">Wrapped opens 31 Dec</span></div>
    <div class="stat-grid three">
      <div class="stat"><b class="num">${tp}</b><span class="caption">Total points</span></div>
      <div class="stat"><b class="num">${perfectDays()}</b><span class="caption">Perfect days</span></div>
      ${SCHED_T ? `<div class="stat"><b class="num">${targetDates(SCHED_T).length}</b><span class="caption">${esc(SCHED_T.nm)}</span></div>` : ""}
      ${COUNTERS[0] ? `<div class="stat"><b class="num">${counterTotal(COUNTERS[0].k)}</b><span class="caption">${esc(COUNTERS[0].nm)}</span></div>` : ""}
      <div class="stat"><b class="num">${longestStreak()}</b><span class="caption">Longest streak</span></div>
      <div class="stat"><b class="num">${sleepAvg()?sleepAvg().toFixed(1)+" h":"–"}</b><span class="caption">Average sleep</span></div>
    </div>
    <button class="btn secondary block" id="wrapped" style="margin-top:12px">${icon("chart")}See the full story</button>
  </section>
  ${assistantCard()}
  <section class="card flush">
    <div class="pad-h"><h2>Settings</h2></div>
    <div class="set-row"><span class="lr-ic">${icon(theme==="dark"?"moon":"sun")}</span><span class="grow"><b>Appearance</b></span><div class="seg sm" role="radiogroup" aria-label="Theme">${[["light","Light"],["dark","Dark"],["system","Auto"]].map(([v,l])=>`<button role="radio" aria-checked="${theme===v}" data-theme-set="${v}" class="${theme===v?"on":""}">${l}</button>`).join("")}</div></div>
    <div class="set-row"><span class="lr-ic">${icon(sy.ic)}</span><span class="grow"><b>Sync</b><span class="caption block">${DEMO ? "Demo mode. Nothing is saved." : sy.k==="ok" ? "Everything is saved to your private database." : sy.k==="off" ? `Offline. ${plural(S.pending,"change")} stored on this device.` : `${plural(S.pending,"change")} sending now.`}</span></span>${!DEMO && S.pending ? `<button class="btn sm secondary" id="syncnow">Sync now</button>` : ""}</div>
    ${!DEMO && !isStandalone() ? `<button class="set-row" id="install"><span class="lr-ic">${icon("phone")}</span><span class="grow"><b>Install app</b><span class="caption block">Add LevelUp to your home screen</span></span>${icon("right","chev")}</button>` : ""}
    <button class="set-row" id="export"><span class="lr-ic">${icon("download")}</span><span class="grow"><b>Download backup</b><span class="caption block">All your data as a JSON file</span></span>${icon("right","chev")}</button>
    <button class="set-row danger-text" id="out"><span class="lr-ic">${icon("logout")}</span><span class="grow"><b>Sign out</b><span class="caption block">On this device only</span></span>${icon("right","chev")}</button>
  </section>
  <p class="caption center foot">${B.logo(16)} LevelUp · Small steps. Real progress.</p>
  </div></div>`;
}
// ---------- assistant keys ----------
function assistantCard() {
  const keys = S.agentKeys, mcp = location.origin + "/api/mcp";
  if (keys === undefined) { S.agentKeys = null; loadKeys(); }
  const list = !keys ? `<p class="caption">Loading your keys</p>`
    : keys.length ? `<div class="list">${keys.map(k => `<div class="list-row"><span class="lr-ic">${icon("sparkles")}</span><span class="grow"><b>${esc(k.label || "Assistant")}</b><span class="caption block">Added ${fmtShort(String(k.created_at).slice(0,10))}${k.last_used_at ? ` · last used ${fmtShort(String(k.last_used_at).slice(0,10))}` : " · not used yet"}</span></span><button class="btn sm secondary danger-text" data-revoke="${k.id}">Revoke</button></div>`).join("")}</div>`
    : `<p class="caption">No keys yet. Make one to let Claude, ChatGPT or a bot log habits for you.</p>`;
  return `<section class="card">
    <div class="card-h"><h2>Assistants</h2><span class="caption">${keys ? plural(keys.length, "key") : ""}</span></div>
    ${S.newKey ? `<div class="key-box"><span class="label">Your new key. Copy it now. It won't be shown again.</span><code id="newkey">${esc(S.newKey)}</code><button class="btn sm" id="copykey">${icon("circleCheck")}Copy key</button></div>` : ""}
    ${list}
    <form id="kform" class="add-row" style="margin-top:12px"><label class="sr" for="klabel">Key name</label><input class="input" id="klabel" maxlength="60" placeholder="Name, such as Claude"><button class="btn" type="submit">${icon("plus")}New key</button></form>
    <p class="caption" style="margin-top:12px">MCP server: <code>${esc(mcp)}</code>. Send the key as <code>Authorization: Bearer lvlk_...</code>. Keys can log habits and read progress. They can't sign in or make other keys.</p>
  </section>`;
}
async function loadKeys() {
  try { S.agentKeys = await rpc("lvl_list_agent_keys", {p_token:S.token}) || []; }
  catch (e) { if (e.code === "28000") return signOut(true); S.agentKeys = []; }
  if (S.tab === "me") render(true);
}
function bindKeys() {
  const f = document.getElementById("kform"); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    if (!navigator.onLine && !DEMO) return toast("Connect to the internet to make a key.");
    const btn = f.querySelector("button"); btn.disabled = true;
    try { const r = await rpc("lvl_create_agent_key", {p_token:S.token, p_label:document.getElementById("klabel").value.trim()}); S.newKey = r.key; await loadKeys(); }
    catch (err) { btn.disabled = false; toast("Couldn't make a key. Check your connection."); }
  };
  const cp = document.getElementById("copykey");
  if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(S.newKey); toast("Key copied", "circleCheck"); } catch (e) { toast("Select the key and copy it."); } };
  app.querySelectorAll("[data-revoke]").forEach(b => b.onclick = async () => {
    if (!(await confirmSheet("Revoke this key?", "Any assistant using it stops working at once.", "Revoke", true))) return;
    try { await rpc("lvl_revoke_agent_key", {p_token:S.token, p_id:+b.dataset.revoke}); S.newKey = null; await loadKeys(); toast("Key revoked"); }
    catch (e) { toast("Couldn't revoke. Check your connection."); }
  });
}
function pointsByMonth() { const m = {}; for (const x of S.checks) { const k = x.slice(0,7); m[k] = (m[k]||0)+1; } return m; }
bind.me = () => {
  bindKeys();
  const mk = monthKey(started()?clampDay(todayStr()):START), rwEl = document.getElementById("rw");
  const saveRw = claimed => { const r = rwEl.value.trim(); applyLocal({fn:"lvl_set_reward", args:{p_month:mk, p_reward:r, p_claimed:claimed}}); enqueue("lvl_set_reward", {p_month:mk, p_reward:r, p_claimed:claimed}, "rw|"+mk); };
  rwEl.onchange = () => { saveRw(!!(S.rewards[mk]||{}).claimed_at); toast("Reward saved"); };
  const c = document.getElementById("claim"); if (c) c.onclick = () => { c.disabled = true; saveRw(true); buzz([10,60,10]); toast("Reward earned. Enjoy it.", "gift"); render(true); };
  const u = document.getElementById("unclaim"); if (u) u.onclick = async () => { if (await confirmSheet("Undo the claim?", "Your reward goes back to unclaimed for this month.", "Undo claim")) { saveRw(false); render(true); } };
  app.querySelectorAll("[data-theme-set]").forEach(b => b.onclick = () => { applyTheme(b.dataset.themeSet); render(true); });
  app.querySelectorAll("[data-badge]").forEach(b => b.onclick = () => badgeSheet(allBadges().find(x => x.id === b.dataset.badge)));
  document.getElementById("wrapped").onclick = wrappedSheet;
  const sn = document.getElementById("syncnow"); if (sn) sn.onclick = () => { flush(); toast(navigator.onLine ? "Syncing" : "You're offline. Changes stay on this device."); };
  const ins = document.getElementById("install"); if (ins) ins.onclick = doInstall;
  document.getElementById("export").onclick = () => {
    const data = {exported_at:new Date().toISOString(), start:START, checks:[...S.checks].map(x=>({day:x.split("|")[0], habit:+x.split("|")[1]})), days:S.days, events:S.events, milestones:S.milestones, rewards:S.rewards, settings:S.settings};
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    a.download = "levelup-backup-"+todayStr()+".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
    toast("Backup downloaded", "download");
  };
  document.getElementById("out").onclick = async () => {
    const msg = S.pending && !DEMO ? `${plural(S.pending,"change")} haven't synced yet and will be lost if you sign out now.` : "You'll need your passphrase to sign back in.";
    if (await confirmSheet("Sign out of LevelUp?", msg, "Sign out", true)) signOut(false);
  };
};

// ---------- start ----------
document.addEventListener("keydown", e => { if (e.key === "Escape" && document.getElementById("sheet")) closeSheet(); });
(async () => {
  if (!DEMO) await migrateOld();
  S.token = DEMO ? "demo" : localStorage.getItem(TOKEN_KEY) || await ST.get("token").catch(() => null);
  if (S.token) { if (!DEMO) { localStorage.setItem(TOKEN_KEY, S.token); ST.put("token", S.token).catch(() => {}); } return boot(); }
  try { const st = await rpc("lvl_status"); authScreen(!!(st && st.claimed)); }
  catch(e) { app.innerHTML = `<div class="auth"><div class="brand">${B.appIcon(56)}<h1>You're offline</h1><p class="muted">Connect to the internet to sign in.</p></div></div>`; }
})();
})();
