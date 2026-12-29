// Offline test for scripts/setup.js. Runs the script in a temp copy and fakes Supabase. Run: npm test
"use strict";
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const REPO = path.resolve(__dirname, "..");
const URL_ = "https://abcdefghijklmnopqrst.supabase.co";
const KEY = "sb_publishable_TestKey1234567890";

function sandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "levelup-setup-"));
  for (const f of ["config.js", "scripts/setup.js", "supabase/schema.sql"]) {
    fs.mkdirSync(path.join(dir, path.dirname(f)), { recursive: true });
    fs.copyFileSync(path.join(REPO, f), path.join(dir, f));
  }
  return dir;
}

function run(dir, args, env = {}) {
  return spawnSync(process.execPath, [path.join(dir, "scripts/setup.js"), ...args], {
    cwd: dir, encoding: "utf8", input: "", env: Object.assign({}, process.env, { SUPABASE_ACCESS_TOKEN: "" }, env)
  });
}

const base = ["--url", URL_, "--key", KEY, "--name", "Alex", "--start", "2027-01-04", "--tz", "Europe/London", "--code", "TEST-CODE-1", "--yes"];

// 1. No token: writes config.js and setup-ready.sql, no network needed
{
  const dir = sandbox();
  const r = run(dir, base);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const cfg = require(path.join(dir, "config.js"));
  assert.equal(cfg.supabaseUrl, URL_);
  assert.equal(cfg.supabaseKey, KEY);
  assert.equal(cfg.name, "Alex");
  assert.equal(cfg.year, 2027);
  assert.equal(cfg.startDate, "2027-01-04");
  assert.equal(cfg.timeZone, "Europe/London");
  assert.equal(cfg.habits.length, 8, "example habits are kept");
  const sql = fs.readFileSync(path.join(dir, "supabase/setup-ready.sql"), "utf8");
  assert.ok(sql.includes("create schema if not exists lvl"));
  assert.ok(sql.trimEnd().endsWith("select lvl.set_setup_code('TEST-CODE-1');"));
  assert.ok(r.stdout.includes("SQL Editor"));
}

// 2. Wrong keys are refused before anything is written
for (const bad of ["sb_secret_abcdefghijklmnop",
  "eyJhbGciOiJIUzI1NiJ9." + Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url") + ".sig"]) {
  const dir = sandbox();
  const before = fs.readFileSync(path.join(dir, "config.js"), "utf8");
  const args = base.slice(); args[3] = bad;
  const r = run(dir, args);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /secret key|service_role/);
  assert.equal(fs.readFileSync(path.join(dir, "config.js"), "utf8"), before);
}

// 3. Bad input and missing values fail with a clear message
{
  const dir = sandbox();
  let r = run(dir, ["--key", KEY, "--name", "Alex", "--yes"]);
  assert.equal(r.status, 1); assert.match(r.stderr, /Missing --url/);
  const a = base.slice(); a[7] = "2027-02-30";
  r = run(dir, a); assert.equal(r.status, 1); assert.match(r.stderr, /does not exist/);
  const b = base.slice(); b[9] = "Mars/Base";
  r = run(dir, b); assert.equal(r.status, 1); assert.match(r.stderr, /time zone/);
  const c = base.slice(); c[11] = "x'); drop table lvl.owner; --";
  r = run(dir, c); assert.equal(r.status, 1); assert.match(r.stderr, /--code/);
}

// 4. With a personal access token: runs the SQL through the Supabase API, then checks the database
{
  const dir = sandbox();
  const log = path.join(dir, "requests.json");
  const stub = path.join(dir, "fetch-stub.js");
  fs.writeFileSync(stub, `
    const fs = require("fs"); const calls = [];
    global.fetch = async (url, opts) => {
      calls.push({ url, headers: opts.headers, body: opts.body });
      fs.writeFileSync(${JSON.stringify(log)}, JSON.stringify(calls));
      const body = url.includes("/rpc/lvl_status") ? { claimed: false, ready: true } : [];
      return { ok: true, status: 200, text: async () => JSON.stringify(body) };
    };`);
  const r = run(dir, base, { SUPABASE_ACCESS_TOKEN: "sbp_testtoken", NODE_OPTIONS: `--require ${stub}` });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const calls = JSON.parse(fs.readFileSync(log, "utf8"));
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "https://api.supabase.com/v1/projects/abcdefghijklmnopqrst/database/query");
  assert.equal(calls[0].headers.Authorization, "Bearer sbp_testtoken");
  assert.ok(JSON.parse(calls[0].body).query.includes("set_setup_code('TEST-CODE-1')"));
  assert.equal(calls[1].url, URL_ + "/rest/v1/rpc/lvl_status");
  assert.equal(calls[1].headers.apikey, KEY);
  assert.ok(r.stdout.includes("Database is ready"));
  assert.ok(!fs.existsSync(path.join(dir, "supabase/setup-ready.sql")), "no SQL file when the token did the work");
  assert.ok(!fs.readFileSync(path.join(dir, "config.js"), "utf8").includes("sbp_"), "token is never saved");
}

// 5. Generated setup codes are valid
const { makeCode, check } = require("../scripts/setup.js");
for (let i = 0; i < 50; i++) assert.equal(check.code(makeCode()), null);

console.log("setup tests passed");
