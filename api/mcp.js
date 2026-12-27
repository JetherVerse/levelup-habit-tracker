// MCP server (Streamable HTTP, JSON responses) for Claude, Cursor and other MCP clients.
// URL: https://YOUR-APP.vercel.app/api/mcp  with header "Authorization: Bearer lvlk_..."
// or, for clients that only take a URL: https://YOUR-APP.vercel.app/api/mcp?key=lvlk_...
const { config, actions, ApiError, keyFrom, readBody, HABITS } = require("../lib/core.js");

const habitList = HABITS.map(h => `${h.id} ${h.name}`).join(", ");
const dayProp = { type: "string", description: "YYYY-MM-DD, 'today' or 'yesterday'. Defaults to today." };
const TOOLS = [
  { name: "list_habits", description: "List the user's daily habits, counters and milestones.", inputSchema: { type: "object", properties: {} }, annotations: { readOnlyHint: true } },
  { name: "get_today", description: "Show which habits are done for a day, points so far, streaks and the daily check-in.", inputSchema: { type: "object", properties: { day: dayProp } }, annotations: { readOnlyHint: true } },
  { name: "get_stats", description: "Month points and medal, streaks, year target progress, sleep average and totals.", inputSchema: { type: "object", properties: { day: dayProp } }, annotations: { readOnlyHint: true } },
  { name: "check_habit", description: `Mark a habit done (or undone) for a day. Habits: ${habitList}.`, inputSchema: { type: "object", properties: { habit: { type: ["string", "integer"], description: "Habit id or name" }, done: { type: "boolean", description: "Default true" }, day: dayProp }, required: ["habit"] } },
  { name: "log_day", description: "Save the daily check-in. Only the fields you give change.", inputSchema: { type: "object", properties: { sleep_hours: { type: "number", minimum: 0, maximum: 16 }, mood: { type: "integer", minimum: 1, maximum: 5 }, pages_read: { type: "integer", minimum: 0 }, win: { type: "string", maxLength: 500 }, note: { type: "string", maxLength: 2000 }, challenge_done: { type: "boolean" }, day: dayProp } } },
  { name: "add_progress", description: `Add to a counted goal. Counters: ${(config.counters || []).map(c => c.key).join(", ") || "none"}.`, inputSchema: { type: "object", properties: { counter: { type: "string" }, amount: { type: "integer", description: "Default 1. Negative to correct." }, label: { type: "string", description: "Optional, e.g. a book title" }, day: dayProp }, required: ["counter"] } },
  { name: "complete_milestone", description: "Mark a one-off milestone done or not done.", inputSchema: { type: "object", properties: { milestone: { type: "string" }, done: { type: "boolean" }, day: dayProp }, required: ["milestone"] } }
];

const rpcResult = (id, result) => ({ jsonrpc: "2.0", id, result });
const rpcError = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

async function handleMessage(msg, key) {
  const { id, method, params } = msg || {};
  const isNote = id === undefined || id === null;
  switch (method) {
    case "initialize":
      return rpcResult(id, {
        protocolVersion: (params && params.protocolVersion) || "2025-06-18",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "level-up-habits", version: "1.0.0" },
        instructions: `Habit tracker for ${config.name || "the user"}. Use get_today before checking habits, and confirm what you logged in one line.`
      });
    case "ping": return rpcResult(id, {});
    case "tools/list": return rpcResult(id, { tools: TOOLS });
    case "tools/call": {
      const name = params && params.name, args = (params && params.arguments) || {};
      const fn = actions[name];
      if (!fn || !TOOLS.some(t => t.name === name)) return rpcError(id, -32602, `Unknown tool: ${name}`);
      try {
        const out = await fn(key, args);
        return rpcResult(id, { content: [{ type: "text", text: JSON.stringify(out, null, 2) }], structuredContent: out });
      } catch (e) {
        return rpcResult(id, { isError: true, content: [{ type: "text", text: e.message || "Something went wrong" }] });
      }
    }
    default:
      if (isNote || (method && method.startsWith("notifications/"))) return null;
      return rpcError(id, -32601, `Method not found: ${method}`);
  }
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type, Mcp-Session-Id, Mcp-Protocol-Version");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    return res.status(204).end();
  }
  if (req.method === "GET") return res.status(405).setHeader("Allow", "POST").json({ error: "Use POST (MCP Streamable HTTP)" });
  if (req.method === "DELETE") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const key = keyFrom(req);
  if (!key) return res.status(401).setHeader("WWW-Authenticate", "Bearer").json(rpcError(null, -32001, "Missing assistant key. Create one on the Me tab of your tracker."));

  let body;
  try { body = await readBody(req); } catch (e) { return res.status(400).json(rpcError(null, -32700, "Parse error")); }
  try {
    if (Array.isArray(body)) {
      const out = (await Promise.all(body.map(m => handleMessage(m, key)))).filter(Boolean);
      return out.length ? res.status(200).json(out) : res.status(202).end();
    }
    const out = await handleMessage(body, key);
    return out ? res.status(200).json(out) : res.status(202).end();
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 500;
    return res.status(status).json(rpcError(body && body.id, -32000, e.message || "Server error"));
  }
};
