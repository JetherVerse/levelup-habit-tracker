#!/usr/bin/env node
// LevelUp one-command setup. No dependencies. Node 20 or newer.
//
//   npm run setup
//
// It asks a few questions, writes config.js, sets up your Supabase database,
// checks it, and can deploy to Vercel. Every question also has a flag, so an
// AI assistant with a terminal can run it without prompts:
//
//   node scripts/setup.js --url https://abcd.supabase.co --key sb_publishable_... \
//     --name Alex --start 2027-01-04 --tz Europe/London --deploy --yes
//
// Flags
//   --url        Supabase project URL (or env SUPABASE_URL)
//   --key        Supabase publishable key (or env SUPABASE_PUBLISHABLE_KEY)
//   --name       Your first name, shown in the app
//   --start      Day 1, as YYYY-MM-DD
//   --tz         Time zone, such as Europe/London (default: this computer's)
//   --code       One-time setup code, 8+ letters, digits or dashes (default: generated)
//   --deploy     Run "npx vercel --prod" at the end
//   --yes        Never prompt. Fail if a required value is missing.
//   --skip-check Do not contact Supabase to check the database
//
// Database: with a Supabase personal access token in env SUPABASE_ACCESS_TOKEN,
// the script runs supabase/schema.sql for you. Without one, it writes
// supabase/setup-ready.sql for you to paste into the Supabase SQL Editor.
// The token is only read from the environment, never saved.

"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const readline = require("readline");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const CONFIG = path.join(ROOT, "config.js");
const SCHEMA = path.join(ROOT, "supabase", "schema.sql");
const READY_SQL = path.join(ROOT, "supabase", "setup-ready.sql");

// ---------- arguments ----------
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const [k, inline] = a.slice(2).split(/=(.*)/s);
    if (["deploy", "yes", "skip-check", "help"].includes(k)) out[k] = true;
    else if (inline !== undefined) out[k] = inline;
    else out[k] = argv[++i];
  }
  return out;
}

// ---------- validation ----------
const check = {
  url(v) {
    let u;
    try { u = new URL(String(v).trim()); } catch { return "Use the full project URL, such as https://abcdefgh.supabase.co"; }
    if (u.protocol !== "https:") return "The URL must start with https://";
    if (u.pathname !== "/" && u.pathname !== "") return "Use the project URL only, with no path after the domain";
    return null;
  },
  key(v) {
    v = String(v || "").trim();
    if (/^sb_secret_/.test(v)) return "That is a secret key. Use the publishable key (sb_publishable_...). Never put a secret key in config.js";
    if (/^eyJ/.test(v)) {
      try {
        const payload = JSON.parse(Buffer.from(v.split(".")[1], "base64url").toString());
        if (payload.role === "service_role") return "That is the service_role key. Use the publishable or anon key";
        if (payload.role === "anon") return null;
      } catch { /* fall through */ }
      return "That key could not be read. Use the publishable key (sb_publishable_...)";
    }
    if (!/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(v)) return "Use the publishable key. It starts with sb_publishable_";
    return null;
  },
  name(v) {
    v = String(v || "").trim();
    if (!v) return "Enter a name";
    if (v.length > 30) return "Keep the name to 30 characters";
    if (/[<>"`\\]/.test(v)) return "Leave out < > \" ` and \\";
    return null;
  },
  start(v) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) return "Use YYYY-MM-DD, such as 2027-01-04";
    const d = new Date(v + "T00:00:00Z");
    if (isNaN(d) || d.toISOString().slice(0, 10) !== v) return "That date does not exist";
    const y = +v.slice(0, 4);
    if (y < 2020 || y > 2100) return "Pick a year between 2020 and 2100";
    return null;
  },
  tz(v) {
    try { new Intl.DateTimeFormat("en", { timeZone: String(v) }); return null; }
    catch { return "Use an IANA time zone, such as Europe/London or America/New_York"; }
  },
  code(v) {
    if (!/^[A-Za-z0-9-]{8,40}$/.test(String(v || ""))) return "Use 8 to 40 letters, digits or dashes";
    return null;
  }
};

function makeCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0, O, 1, I
  const b = crypto.randomBytes(8);
  let s = "";
  for (let i = 0; i < 8; i++) s += abc[b[i] % abc.length];
  return s.slice(0, 4) + "-" + s.slice(4);
}

function nextMonday() {
  const d = new Date();
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  return d.toISOString().slice(0, 10);
}

// ---------- prompts ----------
function asker() {
  // Queue lines, so answers typed or pasted ahead of the prompt are not lost
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: false });
  const lines = [], waiting = [];
  let closed = false;
  rl.on("line", l => (waiting.length ? waiting.shift()(l.trim()) : lines.push(l.trim())));
  rl.on("close", () => { closed = true; while (waiting.length) waiting.shift()(null); });
  const ask = q => {
    process.stdout.write(q);
    if (lines.length) return Promise.resolve(lines.shift());
    if (closed) return Promise.resolve(null);
    return new Promise(r => waiting.push(r));
  };
  return { ask, close: () => rl.close() };
}

async function collect(args, io) {
  const interactive = !!io;
  const env = process.env;
  const fields = [
    { k: "url", q: "Supabase project URL", v: args.url || env.SUPABASE_URL },
    { k: "key", q: "Supabase publishable key", v: args.key || env.SUPABASE_PUBLISHABLE_KEY },
    { k: "name", q: "Your first name", v: args.name },
    { k: "start", q: "Day 1 (YYYY-MM-DD)", v: args.start, d: nextMonday() },
    { k: "tz", q: "Time zone", v: args.tz, d: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" },
    { k: "code", q: "One-time setup code", v: args.code, d: makeCode() }
  ];
  const out = {};
  for (const f of fields) {
    let v = f.v;
    if (v == null || v === "") {
      if (!interactive) {
        if (f.d === undefined) throw new Error(`Missing --${f.k} (${f.q})`);
        v = f.d;
      } else {
        for (;;) {
          v = await io.ask(`${f.q}${f.d ? ` [${f.d}]` : ""}: `);
          if (v === null) throw new Error("Setup stopped before all answers were given");
          if (!v && f.d) v = f.d;
          const err = check[f.k](v);
          if (!err) break;
          console.log("  " + err);
        }
      }
    }
    v = String(v).trim();
    const err = check[f.k](v);
    if (err) throw new Error(`--${f.k}: ${err}`);
    out[f.k] = f.k === "url" ? v.replace(/\/+$/, "") : v;
  }
  return out;
}

// ---------- config.js ----------
function writeConfig(v) {
  let src = fs.readFileSync(CONFIG, "utf8");
  const set = (field, value, isNum) => {
    const re = new RegExp(`^(\\s*${field}:\\s*)(?:"[^"\\n]*"|\\d+)`, "m");
    if (!re.test(src)) throw new Error(`config.js has no ${field} line. Restore it from the repo and run setup again`);
    src = src.replace(re, `$1${isNum ? value : JSON.stringify(value)}`);
  };
  set("supabaseUrl", v.url);
  set("supabaseKey", v.key);
  set("name", v.name);
  set("year", +v.start.slice(0, 4), true);
  set("startDate", v.start);
  set("timeZone", v.tz);
  fs.writeFileSync(CONFIG, src);
}

// ---------- database ----------
function setupSql(code) {
  const schema = fs.readFileSync(SCHEMA, "utf8");
  // code is validated to letters, digits and dashes, so it is safe inside quotes
  return `${schema}\n\n-- added by scripts/setup.js\nselect lvl.set_setup_code('${code}');\n`;
}

function projectRef(url) {
  const m = /^https:\/\/([a-z0-9]+)\.supabase\.co$/.exec(url);
  return m ? m[1] : null;
}

async function runSqlWithToken(url, token, sql) {
  const ref = projectRef(url);
  if (!ref) throw new Error("Automatic database setup needs a *.supabase.co URL. Paste supabase/setup-ready.sql in the SQL Editor instead");
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: sql })
  });
  if (!res.ok) {
    const text = (await res.text()).slice(0, 300);
    throw new Error(`Supabase refused the database setup (HTTP ${res.status}). ${text}`);
  }
}

async function status(url, key) {
  const res = await fetch(`${url}/rest/v1/rpc/lvl_status`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: "{}"
  });
  const text = await res.text();
  if (!res.ok) {
    if (res.status === 404 || /lvl_status/.test(text)) return { ok: false, why: "The LevelUp tables are not in this project yet" };
    if (res.status === 401) return { ok: false, why: "Supabase did not accept the publishable key" };
    return { ok: false, why: `Supabase answered HTTP ${res.status}` };
  }
  let body = {};
  try { body = JSON.parse(text); } catch { /* keep empty */ }
  if (body.claimed) return { ok: true, claimed: true };
  if (body.ready) return { ok: true };
  return { ok: false, why: "The tables exist, but no setup code is saved yet" };
}

// ---------- main ----------
async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(1, 28).map(l => l.replace(/^\/\/ ?/, "")).join("\n"));
    return;
  }
  const major = +process.versions.node.split(".")[0];
  if (major < 20) throw new Error(`Node 20 or newer is needed. You have ${process.versions.node}`);

  const interactive = !args.yes && !!process.stdin.isTTY;
  const io = interactive ? asker() : null;
  try { await run(args, io); } finally { if (io) io.close(); }
}

async function run(args, io) {
  const interactive = !!io;
  console.log("\nLevelUp setup\n");
  const v = await collect(args, io);

  writeConfig(v);
  console.log("✓ Saved your settings in config.js");

  const token = process.env.SUPABASE_ACCESS_TOKEN;
  const sql = setupSql(v.code);
  let dbDone = false;
  if (token) {
    await runSqlWithToken(v.url, token, sql);
    dbDone = true;
    console.log("✓ Set up the database and saved your setup code");
  } else {
    fs.writeFileSync(READY_SQL, sql, { mode: 0o600 });
    console.log("• Wrote supabase/setup-ready.sql");
    console.log("  Open your Supabase project, go to SQL Editor, paste the whole file and click Run.");
    if (interactive) {
      await io.ask("  Press Enter after it runs... ");
      dbDone = true;
    }
  }

  if (!args["skip-check"] && (dbDone || token)) {
    let st;
    try { st = await status(v.url, v.key); } catch (e) { st = { ok: false, why: "Could not reach Supabase: " + e.message }; }
    if (st.ok) console.log(st.claimed ? "✓ Database is ready (a passphrase is already set)" : "✓ Database is ready");
    else {
      console.log(`! Database check failed: ${st.why}`);
      process.exitCode = 1;
    }
  }

  if (args.deploy) {
    console.log("\nDeploying to Vercel. Follow the prompts to sign in if asked.\n");
    const r = spawnSync("npx", ["--yes", "vercel", "--prod"], { cwd: ROOT, stdio: "inherit", shell: process.platform === "win32" });
    if (r.status !== 0) {
      console.log("! Vercel deploy did not finish. Run: npx vercel --prod");
      process.exitCode = 1;
    }
  }

  console.log(`
Next steps
  1. ${args.deploy ? "Open the Vercel URL above" : "Deploy: npx vercel --prod (or import the repo at vercel.com/new)"}
  2. Sign in with your setup code: ${v.code}
     Then pick a passphrase. The setup code stops working after that.
  3. Install it on your phone, then make an assistant key on the Me tab.
     See "Connect your assistant" in README.md.
`);
  if (fs.existsSync(READY_SQL)) console.log("  After the SQL runs, delete supabase/setup-ready.sql. It holds your setup code.\n");
}

if (require.main === module) {
  main().catch(e => { console.error("\n✗ " + e.message + "\n"); process.exit(1); });
}

module.exports = { parseArgs, check, makeCode, writeConfig, setupSql, projectRef, status };
