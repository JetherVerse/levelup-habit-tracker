// LevelUp offline store: IndexedDB for the change queue, the data snapshot and the session.
// Shared by the page and the service worker (importScripts), so it uses no DOM.
(function (G) {
  "use strict";
  const DB_NAME = "levelup", DB_VER = 1;
  // Settings come from config.js, loaded first in the page and in the service worker.
  const CFG = G.LEVELUP_CONFIG || {};
  const SB_URL = String(CFG.supabaseUrl || "").replace(/\/+$/, "");
  const SB_KEY = CFG.supabaseKey || "";
  let dbp = null;

  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!G.indexedDB) return rej(new Error("no_idb"));
      const r = G.indexedDB.open(DB_NAME, DB_VER);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
        if (!db.objectStoreNames.contains("queue")) db.createObjectStore("queue", { keyPath: "seq", autoIncrement: true });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    dbp.catch(() => { dbp = null; });
    return dbp;
  }
  function tx(store, mode, fn) {
    return open().then(db => new Promise((res, rej) => {
      const t = db.transaction(store, mode), s = t.objectStore(store);
      let out;
      Promise.resolve(fn(s, v => { out = v; })).catch(rej);
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    }));
  }
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  const get = k => tx("kv", "readonly", (s, set) => req(s.get(k)).then(set));
  const put = (k, v) => tx("kv", "readwrite", s => { s.put(v, k); });
  const del = k => tx("kv", "readwrite", s => { s.delete(k); });
  const all = () => tx("queue", "readonly", (s, set) => req(s.getAll()).then(set));
  const count = () => tx("queue", "readonly", (s, set) => req(s.count()).then(set));
  const remove = seq => tx("queue", "readwrite", s => { s.delete(seq); });
  const clearQueue = () => tx("queue", "readwrite", s => { s.clear(); });

  // Add a change. A newer change with the same dedupe key replaces the older one,
  // so a habit tapped on and off offline sends one final state, not two.
  function add(op) {
    return tx("queue", "readwrite", (s, set) => req(s.getAll()).then(items => {
      if (op.d) items.filter(i => i.d === op.d).forEach(i => s.delete(i.seq));
      op.at = Date.now();
      return req(s.add(op)).then(set);
    }));
  }
  // Drop a queued add_event that never reached the server (used when it is undone offline).
  function dropTemp(tmp) {
    return tx("queue", "readwrite", (s, set) => req(s.getAll()).then(items => {
      const hit = items.find(i => i.tmp === tmp);
      if (hit) s.delete(hit.seq);
      set(!!hit);
    }));
  }

  async function rpc(fn, args) {
    const res = await fetch(SB_URL + "/rest/v1/rpc/" + fn, {
      method: "POST", headers: { apikey: SB_KEY, "Content-Type": "application/json" }, body: JSON.stringify(args || {})
    });
    const txt = await res.text();
    let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
    if (!res.ok) { const err = new Error((data && data.message) || ("HTTP " + res.status)); err.code = data && data.code; err.status = res.status; throw err; }
    return data;
  }

  // Send queued changes in order. One sender at a time across tabs and the service worker.
  // Returns {sent, dropped, idmap, error}.
  async function flushCore() {
    const token = await get("token");
    const out = { sent: 0, dropped: 0, idmap: {}, error: null };
    if (!token) { out.error = "no_token"; return out; }
    const items = await all();
    for (const op of items) {
      let args = op.args;
      if (op.fn === "lvl_delete_event" && op.tmpRef) {
        const map = (await get("idmap")) || {};
        if (map[op.tmpRef] == null) { await remove(op.seq); continue; }
        args = Object.assign({}, args, { p_id: map[op.tmpRef] });
      }
      try {
        const r = await rpc(op.fn, Object.assign({ p_token: token }, args));
        if (op.tmp != null && r != null) {
          const map = (await get("idmap")) || {};
          map[op.tmp] = r; out.idmap[op.tmp] = r; await put("idmap", map);
        }
        await remove(op.seq); out.sent++;
      } catch (e) {
        if (e.code === "28000") { out.error = "auth"; return out; }
        if (e.status && e.status < 500) { await remove(op.seq); out.dropped++; continue; }
        out.error = "network"; return out;
      }
    }
    return out;
  }
  function flush() {
    if (G.navigator && G.navigator.locks) return G.navigator.locks.request("levelup-flush", flushCore);
    return flushCore();
  }

  G.LU_STORE = { open, get, put, del, add, all, count, remove, clearQueue, dropTemp, rpc, flush, SB_URL, SB_KEY };
})(typeof self !== "undefined" ? self : window);
