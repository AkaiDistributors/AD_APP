/* AKAI Hub — on-device storage + sync engine.
   Used by the pages AND the service worker (no DOM code in here). */
(function (G) {
  "use strict";
  var DB_NAME = "akai-hub", DB_VER = 1, dbP = null;

  function openDB() {
    if (dbP) return dbP;
    dbP = new Promise(function (res, rej) {
      var r = indexedDB.open(DB_NAME, DB_VER);
      r.onupgradeneeded = function () {
        var db = r.result;
        if (!db.objectStoreNames.contains("cache"))  db.createObjectStore("cache");                 // url-key -> {text,t}
        if (!db.objectStoreNames.contains("outbox")) db.createObjectStore("outbox", { keyPath: "id" });
        if (!db.objectStoreNames.contains("log"))    db.createObjectStore("log",    { keyPath: "id" });
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { dbP = null; rej(r.error); };
    });
    return dbP;
  }
  function tx(store, mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(store, mode), s = t.objectStore(store), out;
        var r = fn(s);
        if (r) r.onsuccess = function () { out = r.result; };
        t.oncomplete = function () { res(out); };
        t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }
  var S = {
    get:  function (st, k)    { return tx(st, "readonly",  function (s) { return s.get(k); }); },
    put:  function (st, v, k) { return tx(st, "readwrite", function (s) { return k === undefined ? s.put(v) : s.put(v, k); }); },
    del:  function (st, k)    { return tx(st, "readwrite", function (s) { return s.delete(k); }); },
    all:  function (st)       { return tx(st, "readonly",  function (s) { return s.getAll(); }); },
    clear:function (st)       { return tx(st, "readwrite", function (s) { return s.clear(); }); }
  };

  /* ---------- helpers ---------- */
  function bodyData(item) {
    // returns the JSON payload the app sent (form "data=" or raw JSON)
    try {
      if (item.kind === "form") {
        var p = new URLSearchParams(item.body);
        return JSON.parse(p.get("data") || "{}");
      }
      return JSON.parse(item.body || "{}");
    } catch (e) { return {}; }
  }
  function summarize(module, d) {
    d = d || {};
    var n = Array.isArray(d.items) ? d.items.length : 0;
    switch (module) {
      case "challan": return "Challan " + (d.challan || "?") + (d.dealer ? " for " + d.dealer : "") + ", " + n + (n === 1 ? " item" : " items");
      case "order":   return "Order " + (d.orderNo || "?") + (d.dealer ? " for " + d.dealer : "") + ", " + n + (n === 1 ? " item" : " items");
      case "match":   return (d.sheetType ? d.sheetType.charAt(0).toUpperCase() + d.sheetType.slice(1) + " match" : "Match") + ": " + ((d.remaining || []).length) + " rows left, " + ((d.completed || []).length) + " done";
      case "office":  return "Service entry, SRF " + (d.srf || "?") + (d.dealer ? " for " + d.dealer : "");
      default:        return module + " submission";
    }
  }
  function resultNote(module, r) {
    if (!r) return "";
    var exc = (r.matched || []).filter(function (m) { return m.qtyExceeded > 0; }).map(function (m) { return m.variant + " (+" + m.qtyExceeded + ")"; });
    var nm  = (r.notMatched || []).map(function (i) { return i.variant; });
    var bits = [];
    if (module === "challan" && r.billNo !== undefined && r.billNo !== "") bits.push("Delivery No " + r.billNo);
    if (module === "order" && r.orderNo !== undefined) bits.push("Order No " + r.orderNo);
    if (exc.length) bits.push("Qty exceeded: " + exc.join(", "));
    if (nm.length)  bits.push("Not matched: " + nm.join(", "));
    return bits.join(". ");
  }
  function needsAttention(module, r) {
    if (!r) return false;
    if (module === "challan") return (r.matched || []).some(function (m) { return m.qtyExceeded > 0; }) || (r.notMatched || []).length > 0;
    return false;
  }
  function isServerOk(r) { return r && (r.status === "success" || r.status === "ok"); }

  /* ---------- send everything waiting in the outbox (oldest first) ---------- */
  var running = false;
  function processOutbox(fetchFn, hubUrl, notify) {
    if (running) return Promise.resolve({ skipped: true });
    running = true;
    var sent = 0, failed = 0;
    return S.all("outbox").then(function (items) {
      items = items.filter(function (i) { return i.state !== "failed"; })
                   .sort(function (a, b) { return a.created - b.created; });
      var chain = Promise.resolve(), stop = false;
      items.forEach(function (item) {
        chain = chain.then(function () {
          if (stop) return;
          var headers = item.kind === "form" ? { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" } : undefined;
          return fetchFn(item.url, { method: "POST", body: item.body, headers: headers })
            .then(function (res) { return res.text(); })
            .then(function (text) {
              var r = null; try { r = JSON.parse(text); } catch (e) {}
              if (!isServerOk(r)) {
                item.state = "failed"; item.error = (r && (r.message || r.error)) || "Server did not accept it";
                item.attempts = (item.attempts || 0) + 1;
                failed++;
                return S.put("outbox", item);
              }
              sent++;
              var entry = { id: item.id, module: item.module, summary: item.summary, created: item.created,
                            synced: Date.now(), offline: true, note: resultNote(item.module, r),
                            attention: needsAttention(item.module, r) };
              return S.put("log", entry).then(function () { return S.del("outbox", item.id); })
                .then(function () { if (hubUrl) backup(fetchFn, hubUrl, item, r); });
            }, function () { stop = true; /* still offline — try later */ });
        });
      });
      return chain;
    }).then(function () { return trimLog(); })
      .then(function () { running = false; if (notify) notify({ sent: sent, failed: failed }); return { sent: sent, failed: failed }; },
            function (e) { running = false; throw e; });
  }
  function trimLog() {
    return S.all("log").then(function (all) {
      if (all.length <= 300) return;
      all.sort(function (a, b) { return a.synced - b.synced; });
      var p = Promise.resolve();
      all.slice(0, all.length - 300).forEach(function (e) { p = p.then(function () { return S.del("log", e.id); }); });
      return p;
    });
  }
  function backup(fetchFn, hubUrl, item, response) {
    try {
      var payload = { action: "backup", id: item.id, module: item.module, summary: item.summary,
                      user: item.user || "", created: new Date(item.created).toISOString(),
                      offline: !!item.offlineQueued, data: item.body, response: response || null };
      return fetchFn(hubUrl, { method: "POST", body: JSON.stringify(payload) }).catch(function () {});
    } catch (e) {}
  }

  G.AKAIStore = { S: S, openDB: openDB, bodyData: bodyData, summarize: summarize, resultNote: resultNote,
                  needsAttention: needsAttention, processOutbox: processOutbox, backup: backup, isServerOk: isServerOk };
})(typeof self !== "undefined" ? self : window);
