// Simple REST API for bots (Telegram, Discord, WhatsApp), custom GPT actions, Grok, Shortcuts, etc.
// Auth: header "Authorization: Bearer lvlk_..."  (or ?key=lvlk_...)
//   GET  /api/v1/habits            list habits, counters, milestones
//   GET  /api/v1/today?day=        today's habits, points, streaks
//   GET  /api/v1/stats?day=        month medal, streaks, year targets
//   POST /api/v1/check             {"habit":"Water","done":true,"day":"today"}
//   POST /api/v1/log               {"sleep_hours":7.5,"mood":4,"win":"..."}
//   POST /api/v1/progress          {"counter":"books","amount":1,"label":"Dune"}
//   POST /api/v1/milestone         {"milestone":"course","done":true}
const { actions, ApiError, keyFrom, readBody } = require("../lib/core.js");

const ROUTES = {
  "GET habits": a => actions.list_habits(),
  "GET today": (a, k) => actions.get_today(k, a),
  "GET stats": (a, k) => actions.get_stats(k, a),
  "POST check": (a, k) => actions.check_habit(k, a),
  "POST log": (a, k) => actions.log_day(k, a),
  "POST progress": (a, k) => actions.add_progress(k, a),
  "POST milestone": (a, k) => actions.complete_milestone(k, a)
};

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    return res.status(204).end();
  }
  const url = new URL(req.url, "http://x");
  const action = (url.searchParams.get("action") || url.pathname.replace(/^\/api\/v1\/?/, "")).replace(/\/+$/, "") || "today";
  const route = ROUTES[`${req.method} ${action}`];
  if (!route) return res.status(404).json({ error: `No route ${req.method} /api/v1/${action}`, routes: Object.keys(ROUTES) });

  const key = keyFrom(req);
  if (!key && action !== "habits") return res.status(401).json({ error: "Missing assistant key. Create one on the Me tab of your tracker." });
  try {
    const args = Object.fromEntries([...url.searchParams].filter(([k]) => k !== "key" && k !== "action"));
    if (req.method === "POST") Object.assign(args, await readBody(req));
    return res.status(200).json(await route(args, key));
  } catch (e) {
    if (e instanceof SyntaxError) return res.status(400).json({ error: "Body must be JSON" });
    return res.status(e instanceof ApiError ? e.status : 500).json({ error: e.message || "Server error" });
  }
};
