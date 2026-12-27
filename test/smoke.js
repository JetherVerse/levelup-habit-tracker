// Offline smoke test for the assistant endpoints. Fakes Supabase in memory. Run: npm test
const assert = require("assert");
const db = { checks: new Set(), days: {}, events: [], ms: {}, id: 1 };
const KEY = "lvlk_test";
global.fetch = async (url, opts) => {
  const fn = url.split("/rpc/")[1], a = JSON.parse(opts.body || "{}");
  const ok = d => ({ ok: true, status: 200, text: async () => JSON.stringify(d) });
  if (a.p_token !== KEY) return { ok: false, status: 400, text: async () => JSON.stringify({ code: "28000", message: "not_signed_in" }) };
  switch (fn) {
    case "lvl_get_all": return ok({ checks: [...db.checks].map(x => ({ d: x.split("|")[0], h: +x.split("|")[1] })), days: Object.values(db.days), events: db.events, milestones: db.ms, rewards: {}, settings: {} });
    case "lvl_set_check": a.p_done ? db.checks.add(`${a.p_day}|${a.p_habit}`) : db.checks.delete(`${a.p_day}|${a.p_habit}`); return ok(null);
    case "lvl_patch_day": db.days[a.p_day] = Object.assign({ day: a.p_day }, db.days[a.p_day], a.p_data); return ok(null);
    case "lvl_add_event": db.events.push({ id: db.id++, k: a.p_key, d: a.p_day, a: a.p_amount, l: a.p_label }); return ok(db.id);
    case "lvl_set_milestone": db.ms[a.p_key] = a.p_done; return ok(null);
  }
  throw new Error("unexpected rpc " + fn);
};
require("../config.js").startDate = "2020-01-01"; // let the test log today
const mcp = require("../api/mcp.js"), rest = require("../api/v1.js");
function call(handler, { method = "POST", url = "/api/mcp", body, auth = KEY }) {
  return new Promise(resolve => {
    const res = { code: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; return this; }, status(c) { this.code = c; return this; },
      json(d) { resolve({ code: this.code, body: d }); return this; }, end() { resolve({ code: this.code, body: null }); return this; } };
    handler({ method, url, headers: auth ? { authorization: `Bearer ${auth}` } : {}, body }, res);
  });
}
(async () => {
  let r = await call(mcp, { body: { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } } });
  assert.equal(r.body.result.serverInfo.name, "level-up-habits");
  r = await call(mcp, { body: { jsonrpc: "2.0", method: "notifications/initialized" } }); assert.equal(r.code, 202);
  r = await call(mcp, { body: { jsonrpc: "2.0", id: 2, method: "tools/list" } }); assert.ok(r.body.result.tools.length >= 6);
  r = await call(mcp, { body: { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "check_habit", arguments: { habit: "water" } } } });
  assert.equal(r.body.result.structuredContent.points, 1, JSON.stringify(r.body));
  r = await call(mcp, { body: { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "check_habit", arguments: { habit: "nope" } } } });
  assert.equal(r.body.result.isError, true);
  r = await call(mcp, { body: { jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "log_day", arguments: { sleep_hours: 7.5, mood: 4 } } } });
  assert.equal(r.body.result.structuredContent.ok, true);
  r = await call(mcp, { body: { jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "add_progress", arguments: { counter: "books", label: "Dune" } } } });
  assert.equal(r.body.result.structuredContent.added, 1, JSON.stringify(r.body));
  r = await call(mcp, { body: { jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "get_stats", arguments: {} } } });
  assert.ok(r.body.result.structuredContent.month.points >= 1);
  r = await call(mcp, { body: { jsonrpc: "2.0", id: 8, method: "tools/list" }, auth: null }); assert.equal(r.code, 401);
  r = await call(mcp, { body: { jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "get_today", arguments: {} } }, auth: "bad" });
  assert.equal(r.body.result.isError, true);
  // REST
  r = await call(rest, { method: "GET", url: "/api/v1?action=today" }); assert.equal(r.body.points, 1, JSON.stringify(r.body));
  r = await call(rest, { method: "POST", url: "/api/v1?action=check", body: { habit: 4, day: "yesterday" } }); assert.equal(r.body.ok, true);
  r = await call(rest, { method: "GET", url: "/api/v1/stats" }); assert.ok(r.body.streaks, JSON.stringify(r.body));
  r = await call(rest, { method: "POST", url: "/api/v1?action=check", body: { habit: 1, day: "2999-01-01" } }); assert.equal(r.code, 400);
  r = await call(rest, { method: "GET", url: "/api/v1?action=today", auth: "bad" }); assert.equal(r.code, 401);
  r = await call(rest, { method: "GET", url: "/api/v1/nope" }); assert.equal(r.code, 404);
  console.log("smoke test passed");
})().catch(e => { console.error(e); process.exit(1); });
