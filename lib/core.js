// Shared logic for the assistant endpoints (/api/mcp and /api/v1).
// Reads your settings from config.js and talks to Supabase with your assistant key.
const config = require("../config.js");

const SB_URL = (process.env.SUPABASE_URL || config.supabaseUrl || "").replace(/\/+$/, "");
const SB_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || config.supabaseKey || "";
const YEAR = config.year;
const START = config.startDate || `${YEAR}-01-01`;
const HABITS = config.habits || [];
const MAXP = HABITS.length || 1;
const LEVELS = [...(config.levels || [])].sort((a, b) => b.min - a.min);

class ApiError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

async function rpc(fn, args) {
  const res = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SB_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args || {})
  });
  const txt = await res.text();
  let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
  if (!res.ok) {
    if (data && data.code === "28000") throw new ApiError(401, "Invalid or revoked assistant key");
    throw new ApiError(res.status >= 500 ? 502 : 400, (data && data.message) || `Supabase error ${res.status}`);
  }
  return data;
}

// ---------- dates ----------
const pad = n => String(n).padStart(2, "0");
function todayIn(tz) {
  try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz || "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
  catch (e) { return new Date().toISOString().slice(0, 10); }
}
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const addDays = (s, n) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dow = s => parse(s).getUTCDay();
const scheduled = (h, s) => !h.days || h.days.includes(dow(s));
function normDay(day, readOnly) {
  let d;
  if (!day || day === "today") d = todayIn(config.timeZone);
  else if (day === "yesterday") d = addDays(todayIn(config.timeZone), -1);
  else if (/^\d{4}-\d{2}-\d{2}$/.test(day)) d = day;
  else throw new ApiError(400, "day must be YYYY-MM-DD, 'today' or 'yesterday'");
  if (d > todayIn(config.timeZone)) throw new ApiError(400, "Can't log a future day");
  if (!readOnly && d < START) throw new ApiError(400, `Tracking starts on ${START}`);
  return d;
}

function resolveHabit(x) {
  if (x === undefined || x === null || x === "") throw new ApiError(400, "habit is required");
  const n = Number(x);
  let h = Number.isInteger(n) ? HABITS.find(h => h.id === n) : null;
  if (!h) {
    const q = String(x).trim().toLowerCase();
    h = HABITS.find(h => h.name.toLowerCase() === q) || HABITS.find(h => h.name.toLowerCase().includes(q));
  }
  if (!h) throw new ApiError(400, `Unknown habit "${x}". Habits: ${HABITS.map(h => `${h.id} ${h.name}`).join(", ")}`);
  return h;
}
function resolveCounter(x) {
  const q = String(x || "").trim().toLowerCase();
  const c = (config.counters || []).find(c => c.key === q || c.name.toLowerCase() === q) ||
            (config.counters || []).find(c => c.name.toLowerCase().includes(q));
  if (!c) throw new ApiError(400, `Unknown counter "${x}". Counters: ${(config.counters || []).map(c => c.key).join(", ")}`);
  return c;
}

// ---------- stats ----------
function index(data) {
  const checks = new Set((data.checks || []).filter(c => c.d >= START).map(c => `${c.d}|${c.h}`));
  const done = (d, h) => checks.has(`${d}|${h}`);
  const streak = (h, upTo) => { let d = upTo; if (!done(d, h)) d = addDays(d, -1); let n = 0; while (done(d, h)) { n++; d = addDays(d, -1); } return n; };
  const best = h => {
    const ds = [...checks].filter(x => x.endsWith(`|${h}`)).map(x => x.split("|")[0]).sort();
    let b = 0, cur = 0, prev = null;
    for (const d of ds) { cur = (prev && addDays(prev, 1) === d) ? cur + 1 : 1; b = Math.max(b, cur); prev = d; }
    return b;
  };
  const yearDays = fn => { let n = 0; for (const x of checks) { const [d, h] = x.split("|"); if (d.startsWith(`${YEAR}-`) && fn(d, +h)) n++; } return n; };
  const monthPoints = mk => { let p = 0; for (const x of checks) if (x.startsWith(mk)) p++; return p; };
  const counter = k => (data.events || []).filter(e => e.k === k && e.d.startsWith(`${YEAR}-`)).reduce((a, e) => a + (e.a || 0), 0);
  return { checks, done, streak, best, yearDays, monthPoints, counter };
}

function todaySummary(data, day) {
  const ix = index(data);
  const meta = (data.days || []).find(m => m.day === day) || {};
  const habits = HABITS.map(h => ({
    id: h.id, name: h.name, goal: scheduled(h, day) ? h.desc : (h.offDesc || h.desc),
    done: ix.done(day, h.id),
    streak: (config.streakHabits || []).includes(h.id) ? ix.streak(h.id, day) : undefined
  }));
  const points = habits.filter(h => h.done).length;
  return {
    day, points, max: MAXP,
    habits,
    left: habits.filter(h => !h.done).map(h => h.name),
    check_in: { sleep_hours: meta.sleep_hours ?? null, mood: meta.mood ?? null, pages_read: meta.pages_read ?? null, win: meta.win ?? null, challenge_done: !!meta.challenge_done }
  };
}

function stats(data, day) {
  const ix = index(data);
  const mk = day.slice(0, 7), mp = ix.monthPoints(mk);
  const level = LEVELS.find(l => mp >= l.min) || null;
  const next = [...LEVELS].reverse().find(l => mp < l.min) || null;
  const habitById = id => HABITS.find(h => h.id === id);
  const sleeps = (data.days || []).filter(m => m.day.startsWith(`${YEAR}-`) && m.sleep_hours != null).map(m => +m.sleep_hours);
  const perDay = {}; for (const x of ix.checks) { const d = x.split("|")[0]; perDay[d] = (perDay[d] || 0) + 1; }
  return {
    year: YEAR,
    month: { month: mk, points: mp, level: level ? level.name : null, next_level: next ? { name: next.name, points_needed: next.min - mp } : null, reward_unlocks_at: config.rewardAt || null },
    streaks: (config.streakHabits || []).filter(habitById).map(h => ({ habit: habitById(h).name, current: ix.streak(h, day), best: ix.best(h) })),
    targets: [
      ...(config.habitTargets || []).filter(t => habitById(t.habit)).map(t => {
        const h = habitById(t.habit);
        const value = t.type === "streak" ? ix.best(t.habit) : ix.yearDays((d, id) => id === t.habit && (!t.onlyScheduled || scheduled(h, d)));
        return { name: t.name || h.name, value, target: t.target, kind: t.type === "streak" ? "best_streak" : "days" };
      }),
      ...(config.counters || []).map(c => ({ name: c.name, key: c.key, value: ix.counter(c.key), target: c.target, kind: "count" })),
      ...(config.milestones || []).map(m => ({ name: m.name, key: m.key, done_on: (data.milestones || {})[m.key] || null, due: m.due, kind: "milestone" }))
    ],
    sleep_average: sleeps.length ? Math.round(sleeps.reduce((a, b) => a + b, 0) / sleeps.length * 10) / 10 : null,
    totals: { points: ix.checks.size, perfect_days: Object.values(perDay).filter(v => v >= MAXP).length }
  };
}

// ---------- actions shared by MCP tools and REST ----------
const actions = {
  async list_habits() {
    return { habits: HABITS.map(h => ({ id: h.id, name: h.name, goal: h.desc, days: h.days || "every day", off_day_goal: h.offDesc || null })),
             counters: (config.counters || []).map(c => ({ key: c.key, name: c.name, target: c.target })),
             milestones: (config.milestones || []).map(m => ({ key: m.key, name: m.name, due: m.due })) };
  },
  async get_today(key, a) {
    const day = normDay(a.day, true);
    return todaySummary(await rpc("lvl_get_all", { p_token: key }), day);
  },
  async get_stats(key, a) {
    const day = normDay(a.day, true);
    return stats(await rpc("lvl_get_all", { p_token: key }), day);
  },
  async check_habit(key, a) {
    const h = resolveHabit(a.habit), day = normDay(a.day), isDone = a.done === undefined ? true : !!a.done;
    await rpc("lvl_set_check", { p_token: key, p_day: day, p_habit: h.id, p_done: isDone });
    const t = todaySummary(await rpc("lvl_get_all", { p_token: key }), day);
    return { ok: true, habit: h.name, done: isDone, day, points: t.points, max: t.max, left: t.left };
  },
  async log_day(key, a) {
    const day = normDay(a.day), patch = {};
    for (const f of ["sleep_hours", "mood", "pages_read", "win", "note", "challenge_done"]) if (a[f] !== undefined) patch[f] = a[f];
    if (!Object.keys(patch).length) throw new ApiError(400, "Give at least one of sleep_hours, mood, pages_read, win, note, challenge_done");
    await rpc("lvl_patch_day", { p_token: key, p_day: day, p_data: patch });
    return { ok: true, day, saved: patch };
  },
  async add_progress(key, a) {
    const c = resolveCounter(a.counter), day = normDay(a.day);
    const amount = a.amount === undefined ? 1 : Math.trunc(Number(a.amount));
    if (!amount || Math.abs(amount) > 100) throw new ApiError(400, "amount must be between -100 and 100, not 0");
    await rpc("lvl_add_event", { p_token: key, p_key: c.key, p_day: day, p_amount: amount, p_label: a.label || "" });
    const s = stats(await rpc("lvl_get_all", { p_token: key }), day);
    const t = s.targets.find(t => t.key === c.key);
    return { ok: true, counter: c.name, added: amount, total: t.value, target: t.target };
  },
  async complete_milestone(key, a) {
    const q = String(a.milestone || "").toLowerCase();
    const m = (config.milestones || []).find(m => m.key === q || m.name.toLowerCase().includes(q));
    if (!m) throw new ApiError(400, `Unknown milestone "${a.milestone}"`);
    const isDone = a.done === undefined ? true : !!a.done;
    await rpc("lvl_set_milestone", { p_token: key, p_key: m.key, p_done: isDone ? normDay(a.day) : null });
    return { ok: true, milestone: m.name, done: isDone };
  }
};

function keyFrom(req) {
  const h = req.headers["authorization"] || "";
  const m = /^Bearer\s+(.+)$/i.exec(h);
  if (m) return m[1].trim();
  try { const u = new URL(req.url, "http://x"); return u.searchParams.get("key") || req.headers["x-api-key"] || null; } catch (e) { return null; }
}

async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const chunks = []; for await (const c of req) chunks.push(c);
  const s = Buffer.concat(chunks).toString("utf8");
  return s ? JSON.parse(s) : {};
}

module.exports = { config, actions, ApiError, keyFrom, readBody, todayIn, HABITS };
