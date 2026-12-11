/* AKAI Hub — core loaded by EVERY page, right after config.js and store.js.
   Adds (without changing the apps' own logic):
     • admin settings from the HUB sheet applied on every device
     • sections: each inner page of an app opens as its own section
     • access-code check, instant + offline data, offline outbox, backup
     • the shared look for every section                                    */
(function () {
  "use strict";
  var C = self.AKAI_CONFIG || {}, ST = window.AKAIStore;
  C.URLS = C.URLS || {}; C.LISTS = C.LISTS || {}; C.SECTIONS = C.SECTIONS || []; C.ROLES = C.ROLES || {};
  var DEFAULTS = JSON.parse(JSON.stringify(C));
  var me = document.currentScript;
  var MODULE = (me && me.getAttribute("data-module")) || "hub";
  var ROOT = me ? new URL("..", me.src).href : location.href.replace(/[^/]*$/, "");
  var _fetch = window.fetch.bind(window);
  var bc = ("BroadcastChannel" in window) ? new BroadcastChannel("akai-hub") : null;
  var HUB = (C.URLS.HUB || "").trim();
  var SALT = "akai-hub|";

  function readJSON(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ════════ ADMIN SETTINGS (saved in the HUB sheet, cached on the device) ════════ */
  var TUNING = ["LIST_MAX_AGE_HOURS", "NETWORK_TIMEOUT_MS", "RECHECK_CODE_HOURS", "KEEP_OPEN_SECTIONS"];
  /* Links saved in the Admin console win over config.js, unless config.js got newer links
     (URLS_DATE) after that save. */
  function applySettings(target, R, rev) {
    if (!R || typeof R !== "object") return target;
    var cfgDate = Date.parse(C.URLS_DATE || "") || 0, savedAt = Number(rev) || 0;
    if (R.URLS && !(rev !== undefined && cfgDate && savedAt < cfgDate)) Object.keys(R.URLS).forEach(function (k) { if (k !== "HUB" && typeof R.URLS[k] === "string" && R.URLS[k].trim()) target.URLS[k] = R.URLS[k].trim(); });
    if (Array.isArray(R.SECTIONS)) {
      R.SECTIONS.forEach(function (o) {
        var s = target.SECTIONS.filter(function (x) { return x.id === o.id; })[0];
        if (s) ["title", "sub", "group", "enabled", "link", "order"].forEach(function (k) { if (o[k] !== undefined) s[k] = o[k]; });
      });
      target.SECTIONS.sort(function (a, b) { return (a.order == null ? 999 : a.order) - (b.order == null ? 999 : b.order); });
    }
    if (R.ROLES && Object.keys(R.ROLES).length) {             // roles added in a newer version stay, even if older settings don't list them
      var keep = target.ROLES || {}; target.ROLES = JSON.parse(JSON.stringify(R.ROLES));
      Object.keys(keep).forEach(function (k) { if (!target.ROLES[k]) target.ROLES[k] = keep[k]; });
    }
    if (R.LISTS) Object.keys(R.LISTS).forEach(function (k) { target.LISTS[k] = R.LISTS[k]; });
    TUNING.forEach(function (k) { if (R[k] != null && R[k] !== "") target[k] = Number(R[k]); });
    return target;
  }
  var remote = readJSON("akai.remote", null);
  if (remote && remote.settings) applySettings(C, remote.settings, remote.rev || 0);

  function sectionById(id) { return C.SECTIONS.filter(function (s) { return s.id === id; })[0] || null; }

  /* ════════ SESSION / ACCESS ════════ */
  function getSession() { return readJSON("akai.session", null); }
  function sectionsFor(sess) {
    if (!sess) return [];
    var ids = (Array.isArray(sess.modules) && sess.modules.length) ? sess.modules : (C.ROLES[sess.role] || []);
    return ids.filter(function (id) { var s = sectionById(id); return s && s.enabled !== false; });
  }
  function allowed(id) { return sectionsFor(getSession()).indexOf(id) !== -1; }
  function isAdmin() { var s = getSession(); return !!s && s.role === "admin"; }

  /* plain SHA-256 for browsers without crypto.subtle (old WebViews, in-app browsers) */
  function sha256js(str) {
    var K = [], H = [], i, j;
    var isP = function (n) { for (var f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; };
    for (var c = 2, k = 0; k < 64; c++) if (isP(c)) { if (k < 8) H[k] = (Math.pow(c, 1 / 2) * 4294967296) | 0; K[k++] = (Math.pow(c, 1 / 3) * 4294967296) | 0; }
    var b = unescape(encodeURIComponent(str)), w = [], l = b.length * 8;
    for (i = 0; i < b.length; i++) w[i >> 2] |= b.charCodeAt(i) << ((3 - i % 4) * 8);
    w[l >> 5] |= 0x80 << (24 - l % 32); w[((l + 64 >> 9) << 4) + 15] = l;
    for (j = 0; j < w.length; j += 16) {
      var a = H.slice(0), W = [];
      for (i = 0; i < 64; i++) {
        if (i < 16) W[i] = w[j + i] | 0;
        else { var x = W[i - 15], y = W[i - 2]; W[i] = (((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ (x >>> 3)) + W[i - 16] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ (y >>> 10)) + W[i - 7]) | 0; }
        var e = a[4], t1 = a[7] + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & a[5]) ^ (~e & a[6])) + K[i] + W[i];
        var d = a[0], t2 = ((d >>> 2 | d << 30) ^ (d >>> 13 | d << 19) ^ (d >>> 22 | d << 10)) + ((d & a[1]) ^ (d & a[2]) ^ (a[1] & a[2]));
        a = [(t1 + t2) | 0].concat(a); a[4] = (a[4] + t1) | 0; a.pop();
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + a[i]) | 0;
    }
    return H.map(function (v) { return ("00000000" + (v >>> 0).toString(16)).slice(-8); }).join("");
  }
  function sha256(text) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) { try { return Promise.resolve(sha256js(text)); } catch (e) { return Promise.reject(e); } }
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
    });
  }
  function normCode(c) { return String(c || "").trim().toUpperCase(); }
  function codeHash(code) { return sha256(SALT + normCode(code)); }
  function withTimeout(p, ms) {
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { rej(new TypeError("Timed out")); }, ms);
      p.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
    });
  }
  function sessionFromHub(r, h) {
    return { name: r.name || "User", role: (r.role || "dealer").toLowerCase(), modules: r.sections && r.sections.length ? r.sections : (r.modules && r.modules.length ? r.modules : null),
             dealerCode: r.dealerCode || "", hash: h, source: "hub", at: Date.now() };
  }
  /* Order: codes in config.js → HUB "Access" sheet (online) → codes already verified here (offline). */
  function verifyCode(code) {
    var norm = normCode(code);
    if (!norm) return Promise.resolve({ ok: false, reason: "Enter your access code" });
    return codeHash(norm).then(function (h) {
      var local = (C.CODES || []).filter(function (c) { return c.hash === h; })[0];
      if (local) return { ok: true, session: { name: local.name || "User", role: local.role || "dealer", modules: local.sections || local.modules || null,
                                               dealerCode: local.dealerCode || "", hash: h, source: "config", at: Date.now() } };
      var known = readJSON("akai.known", {})[h];
      if (!HUB) return { ok: false, reason: "That code is not right. Check it and try again." };
      if (navigator.onLine === false) {
        return known ? { ok: true, session: known } : { ok: false, reason: "No internet. The first sign-in on a device needs internet." };
      }
      return withTimeout(_fetch(HUB + "?action=verify&code=" + encodeURIComponent(norm), { cache: "no-store" }).then(function (r) { return r.json(); }), 15000)
        .then(function (r) {
          var k = readJSON("akai.known", {});
          if (r && r.ok) { var sess = sessionFromHub(r, h); k[h] = sess; writeJSON("akai.known", k); return { ok: true, session: sess }; }
          delete k[h]; writeJSON("akai.known", k);
          return { ok: false, reason: (r && r.revoked) ? "This code has been switched off. Contact AKAI Distributors." : "That code is not right. Check it and try again." };
        }, function () {
          return known ? { ok: true, session: known } : { ok: false, reason: "Could not reach the access sheet. Check the internet and try again." };
        });
    });
  }
  function signIn(sess) { writeJSON("akai.session", sess); }
  function signOut() {
    var s = getSession();
    if (s && s.token && HUB && navigator.onLine !== false) { try { hubCall({ action: "signout", token: s.token }).catch(function () {}); } catch (e) {} }
    try { localStorage.removeItem("akai.session"); } catch (e) {}
  }

  /* ════════ ACCOUNTS (HUB sheet: phone + code → name → password) ════════ */
  var WORK_ROLE = { admin: "admin", dealer: "dealer", sales: "sales", abm: "abm", office: "office" };
  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  /* POST to the HUB. When many people sign in at once Google can be busy for a moment,
     so a busy reply or a dropped connection is tried again (up to 3 times, spread out). */
  function hubCall(body, tries) {
    if (!HUB) return Promise.reject(new Error("The HUB sheet link is not set in config.js"));
    if (navigator.onLine === false) return Promise.reject(new Error("offline"));
    tries = tries == null ? 3 : tries;
    return withTimeout(_fetch(HUB, { method: "POST", body: JSON.stringify(body) }).then(function (r) { return r.json(); }), 25000)
      .then(function (r) {
        if (r && r.busy && tries > 1) return wait(900 + Math.random() * 2200).then(function () { return hubCall(body, tries - 1); });
        return r;
      }, function (e) {
        if (tries > 1 && navigator.onLine !== false) return wait(1200 + Math.random() * 2500).then(function () { return hubCall(body, tries - 1); });
        throw e;
      });
  }
  /* one id per installed app or browser, so signing in again on the same phone does not use up a device */
  function deviceId() {
    var id = ""; try { id = localStorage.getItem("akai.device") || ""; } catch (e) {}
    if (!/^d-[a-z0-9]{8,}$/.test(id)) {
      id = "d-" + (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).replace(/[^a-z0-9]/g, "");
      try { localStorage.setItem("akai.device", id); } catch (e) {}
    }
    return id;
  }
  function deviceName() {
    var u = navigator.userAgent || "", kind = "Computer", br = "browser";
    if (/iPad|Macintosh.*Mobile|Macintosh(?=.*\bVersion\/).*Safari/.test(u) && "ontouchend" in document) kind = "iPad";
    else if (/iPhone|iPod/.test(u)) kind = "iPhone";
    else if (/Android/.test(u)) kind = /Mobile/.test(u) ? "Android phone" : "Android tablet";
    else if (/Windows/.test(u)) kind = "Windows computer";
    else if (/Macintosh|Mac OS X/.test(u)) kind = "Mac";
    else if (/CrOS/.test(u)) kind = "Chromebook";
    else if (/Linux/.test(u)) kind = "Linux computer";
    if (/SamsungBrowser/.test(u)) br = "Samsung Internet"; else if (/Edg\//.test(u)) br = "Edge"; else if (/OPR\/|Opera/.test(u)) br = "Opera";
    else if (/Firefox|FxiOS/.test(u)) br = "Firefox"; else if (/Chrome|CriOS/.test(u)) br = "Chrome"; else if (/Safari/.test(u)) br = "Safari";
    var app = false; try { app = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) {}
    return kind + " · " + (app ? "installed app" : br);
  }
  function accountSession(r, codeHashHex) {
    var p = r.profile || {}, work = String(p.work || "dealer").toLowerCase(), role = WORK_ROLE[work] || "dealer";
    return { name: p.name || "User", role: role, work: work, phone: p.phone || "", theirCode: p.theirCode || "", sheetName: p.sheetName || "",
             dealerCode: role === "dealer" ? (p.theirCode || "") : "", modules: null, devices: p.devices || null,
             token: r.token || "", hash: codeHashHex || "", source: "account", at: Date.now(), checked: Date.now() };
  }
  var NET_MSG = "Could not reach the sheet. Check the internet and try again.";
  function digits(v) { var d = String(v || "").replace(/\D/g, ""); return d.length > 10 ? d.slice(-10) : d; }
  var account = {
    enabled: function () { return !!HUB; },
    /* step 1: phone + code → the person's name (with no HUB sheet yet: the code alone signs in) */
    find: function (phone, code) {
      var norm = normCode(code);
      if (!HUB) {
        if (!norm) return Promise.resolve({ ok: false, field: "code", message: "Type your access code." });
        return verifyCode(norm).then(function (r) { return r.ok ? { ok: true, legacy: true, session: r.session } : { ok: false, field: "code", message: r.reason }; });
      }
      if (digits(phone).length !== 10) return Promise.resolve({ ok: false, field: "phone", message: "Type your 10-digit phone number." });
      if (!norm) return Promise.resolve({ ok: false, field: "code", message: "Type your code." });
      if (navigator.onLine === false) return Promise.resolve({ ok: false, message: "No internet. Signing in needs internet once; after that the app works offline." });
      return hubCall({ action: "find", phone: digits(phone), code: norm, deviceId: deviceId() }).then(function (r) {
        return r && r.ok ? r : (r || { ok: false, message: NET_MSG });
      }, function () { return { ok: false, message: NET_MSG }; });
    },
    /* step 2: the password (or a new one when the sheet has none yet) */
    signin: function (phone, code, password) {
      var norm = normCode(code);
      return codeHash(norm).then(function (h) {
        return hubCall({ action: "signin", phone: digits(phone), code: norm, password: password, deviceId: deviceId(), device: deviceName() }).then(function (r) {
          if (r && r.ok) { var s = accountSession(r, h); signIn(s); return { ok: true, session: s }; }
          return r || { ok: false, message: NET_MSG };
        }, function () { return { ok: false, message: NET_MSG }; });
      });
    },
    /* each time the app opens online (at most every 20 minutes): still allowed? */
    recheck: function (force) {
      var s = getSession();
      if (!s || s.source !== "account" || !s.token || !HUB || navigator.onLine === false) return Promise.resolve({ ok: true, skipped: true });
      if (!force && Date.now() - (s.checked || 0) < 20 * 60e3) return Promise.resolve({ ok: true, skipped: true });
      return hubCall({ action: "me", token: s.token }, 2).then(function (r) {
        if (r && r.ok) {
          var n = accountSession({ profile: r.profile, token: s.token }, s.hash); n.at = s.at;
          signIn(n); return { ok: true, session: n };
        }
        if (r && r.signedOut) { try { localStorage.removeItem("akai.session"); } catch (e) {} return { ok: false, signedOut: true, message: r.message }; }
        return { ok: true, skipped: true };
      }, function () { return { ok: true, skipped: true }; });
    },
    changePassword: function (oldPw, newPw) {
      var s = getSession();
      if (!s || !s.token) return Promise.resolve({ ok: false, message: "Sign in again to change your password." });
      return hubCall({ action: "changePassword", token: s.token, oldPassword: oldPw, newPassword: newPw }).then(function (r) {
        return r || { ok: false, message: NET_MSG };
      }, function () { return { ok: false, message: navigator.onLine === false ? "No internet. Changing the password needs internet." : NET_MSG }; });
    }
  };

  /* ════════ HUB SHEET calls (settings, codes) ════════ */
  function hubGet(params) {
    if (!HUB) return Promise.reject(new Error("The HUB sheet link is not set in config.js"));
    var qs = Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
    return withTimeout(_fetch(HUB + "?" + qs, { cache: "no-store" }).then(function (r) { return r.json(); }), 20000);
  }
  function hubPost(body) {
    if (!HUB) return Promise.reject(new Error("The HUB sheet link is not set in config.js"));
    var s = getSession() || {};
    body.auth = s.hash || ""; body.token = s.token || ""; body.by = s.name || "";
    return withTimeout(_fetch(HUB, { method: "POST", body: JSON.stringify(body) }).then(function (r) { return r.json(); }), 30000)
      .then(function (r) { if (!r || (r.status !== "ok" && r.ok !== true)) throw new Error((r && (r.message || r.reason)) || "The HUB sheet did not accept it"); return r; });
  }
  /* Fetch the newest admin settings; resolves true when they changed. */
  function refreshSettings() {
    if (!HUB || navigator.onLine === false) return Promise.resolve(false);
    return hubGet({ action: "settings" }).then(function (r) {
      if (!r || !r.ok) return false;
      var cur = readJSON("akai.remote", null);
      if (cur && cur.rev === r.rev) return false;
      writeJSON("akai.remote", { rev: r.rev || "", settings: r.settings || {}, by: r.by || "", at: Date.now() });
      return true;
    }).catch(function () { return false; });
  }

  /* ════════ TOAST ════════ */
  var toastBox = null;
  function toast(msg, kind, ms) {
    if (!document.body) { document.addEventListener("DOMContentLoaded", function () { toast(msg, kind, ms); }); return; }
    if (!toastBox) {
      var st = document.createElement("style");
      st.textContent = ".akai-tb{position:fixed;left:12px;right:12px;bottom:16px;z-index:2147483000;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}" +
        ".akai-t{max-width:520px;background:rgba(12,26,84,.94);color:#f2f5ff;font:500 14px/1.45 'DM Sans',system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:12px 16px 12px 14px;border-radius:14px;" +
        "box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 18px 40px -12px rgba(2,6,30,.7),0 4px 12px rgba(2,6,30,.3);border:1px solid rgba(255,255,255,.16);display:flex;gap:10px;align-items:flex-start;opacity:0;transform:translateY(10px) scale(.98);transition:opacity .22s,transform .22s}" +
        ".akai-t::before{content:'';flex:none;width:9px;height:9px;margin-top:6px;border-radius:50%;background:#ffb547;}" +
        ".akai-t.ok::before{background:#45d6a0;}.akai-t.err::before{background:#ff8a6b;}.akai-t.show{opacity:1;transform:none}" +
        "@media (max-width:760px){html.akai-hub .akai-tb{bottom:calc(80px + env(safe-area-inset-bottom))}}";
      document.head.appendChild(st);
      toastBox = document.createElement("div"); toastBox.className = "akai-tb"; document.body.appendChild(toastBox);
    }
    var t = document.createElement("div");
    t.className = "akai-t " + (kind || ""); t.textContent = msg; toastBox.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("show"); });
    setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 260); }, ms || 3500);
  }

  /* ════════ SECTION CONTEXT for app pages ════════ */
  var params = new URLSearchParams(location.search);
  var SECTION = null, blocked = false;
  if (MODULE !== "hub" && MODULE !== "admin") {
    var sess0 = getSession(), mine = sectionsFor(sess0);
    var sid = params.get("s");
    if (sid) { if (mine.indexOf(sid) !== -1 && (sectionById(sid) || {}).module === MODULE) SECTION = sectionById(sid); }
    else { var first = mine.map(sectionById).filter(function (s) { return s.module === MODULE; })[0]; if (first) SECTION = first; }
    if (!sess0 || !SECTION) blocked = true;
  } else if (MODULE === "admin") {
    if (!isAdmin()) blocked = true;
  }
  if (blocked) {
    if (window.top === window) location.replace(ROOT + "index.html");
    document.addEventListener("DOMContentLoaded", function () {
      document.body.innerHTML = '<div style="font:600 15px Manrope,system-ui;padding:48px 20px;text-align:center;color:#0b1736">This section is locked.<br><span style="font-weight:500;font-size:13px;color:#5b6784">Open AKAI Hub and sign in with a code that includes it.</span></div>';
    });
  }

  /* Sheet link for this section: its own link if set, otherwise the shared one. */
  function url(key) {
    if (SECTION && SECTION.link && SECTION.uses === key) return SECTION.link;
    return C.URLS[key] || "";
  }
  function list(name, def) {
    var v = C.LISTS[name];
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return def;
    return v;
  }

  /* Shared look: html.akai + theme.css (high-specificity, so it wins over each app's own CSS) */
  if (MODULE !== "hub" && MODULE !== "admin") {
    var h = document.documentElement;
    h.classList.add("akai", "akai-m-" + MODULE);
    if (SECTION && SECTION.view) h.classList.add("akai-v-" + SECTION.view);
    if (window.top !== window) h.classList.add("akai-embed");
    if (params.get("s")) h.classList.add("akai-sectioned");
    var lk = document.createElement("link"); lk.rel = "stylesheet"; lk.href = ROOT + "core/theme.css"; document.head.appendChild(lk);
    /* bills are drawn to an image, so their fonts must be ready before that */
    try { if (document.fonts && document.fonts.load) { document.fonts.load('700 27px "Crimson Text"'); document.fonts.load('800 23px "DM Sans"'); document.fonts.load('600 13px "DM Sans"'); } } catch (e) {}
  }

  /* Open the right inner page of the app for this section (runs after the app's own start-up). */
  var VIEWS = {
    challan: function (v) { if (v === "confirm" && typeof window.switchAppMode === "function") window.switchAppMode("confirm"); },
    match: function (v) { if (v && typeof window.selectSheet === "function") window.selectSheet(v); },
    office: function (v) {
      var link = document.querySelector('.nav-link[data-page="' + (v || "receipt") + '"]'); if (link) link.click();
      var dl = document.getElementById("rComplainList"), cl = list("complaints", null);
      if (dl && Array.isArray(cl)) dl.innerHTML = cl.map(function (c) { return '<option value="' + String(c).replace(/"/g, "&quot;") + '"></option>'; }).join("");
    },
    dealer: function (v) { var link = document.querySelector('.nav-link[data-page="' + (v || "tva") + '"]'); if (link) link.click(); }
  };
  if (!blocked && VIEWS[MODULE]) {
    window.addEventListener("load", function () {
      setTimeout(function () { try { VIEWS[MODULE](SECTION && SECTION.view); } catch (e) {} }, 0);
    });
  }
  /* Fill in the signed-in ABM's own name where ABM target asks for it (dealers get their code in My target). */
  function fillSearch(inputId, fnName, value) {
    var inp = document.getElementById(inputId);
    if (!inp || !value || typeof window[fnName] !== "function") return;
    inp.value = value; inp.dispatchEvent(new Event("input", { bubbles: true }));
    try { window[fnName](); } catch (e) {}
  }
  var PREFILL = {
    office: function (v, s) {
      if (v === "abm" && s.role === "abm") fillSearch("abmInput", "manualSearchABM", s.sheetName);
    }
  };
  if (!blocked && PREFILL[MODULE]) {
    window.addEventListener("load", function () {
      var s = getSession();
      if (s) setTimeout(function () { try { PREFILL[MODULE](SECTION && SECTION.view, s); } catch (e) {} }, 450);
    });
  }

  /* The scanner mode menu moves next to the scan controls it changes, out of the page header. */
  if (!blocked && (MODULE === "challan" || MODULE === "order" || MODULE === "match")) {
    document.addEventListener("DOMContentLoaded", function () {
      try {
        var badge = document.getElementById("scanModeBadge");
        var btn = document.getElementById(MODULE === "match" ? "scanMenuBtn" : "menuBtn");
        var dd = document.getElementById(MODULE === "match" ? "scanMenuDropdown" : "menuDropdown");
        if (!badge || !btn || !dd) return;
        var wrap = document.createElement("div"); wrap.className = "ak-scanmode";
        badge.parentNode.insertBefore(wrap, badge);
        wrap.appendChild(badge); wrap.appendChild(btn); wrap.appendChild(dd);
        btn.setAttribute("aria-label", "Change scanner");
      } catch (e) {}
    });
  }

  /* ════════ NETWORK LAYER for Google Apps Script calls ════════ */
  function isScript(u) { return /^https:\/\/script\.google(usercontent)?\.com\//.test(u); }
  function isHub(u) { return HUB && u.indexOf(HUB) === 0; }
  function cacheKey(u) {
    var x = new URL(u);
    ["callback", "_", "_rid", "refresh"].forEach(function (p) { x.searchParams.delete(p); });
    x.searchParams.sort();
    return x.href;
  }
  var LIST_TYPES = ["dealers", "so", "stockcache", "invoicelist", "dealerlist"];
  function policy(u) {
    var x = new URL(u), type = x.searchParams.get("type"), fn = x.searchParams.get("fn");
    if (type === "ping" || fn === "logSearch") return "none";
    if (type === "nextorder") return "nextorder";
    if (x.searchParams.get("refresh")) return "lookup";
    if (LIST_TYPES.indexOf(type) !== -1 || fn === "getMonthTarget") return "list";
    if (!type && !fn && !x.searchParams.get("code") && !x.searchParams.get("uid")) return "list";   // e.g. the Labels address book
    return "lookup";
  }
  function looksLikeData(text) { var t = (text || "").trim(); return t && t.charAt(0) !== "<"; }
  function asResponse(text, cached) {
    return new Response(text, { status: 200, headers: { "Content-Type": "application/json", "X-AKAI-Cache": cached ? "1" : "0" } });
  }
  function freshSince() { return Number(localStorage.getItem("akai.freshSince") || 0); }
  var lastNotice = 0;
  function savedCopyNotice(t) {
    if (Date.now() - lastNotice < 20000) return;
    lastNotice = Date.now();
    var d = new Date(t);
    toast("No internet. Showing the copy saved on " + d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + " at " +
          d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) + ".", "", 3800);
  }
  function netGet(u, init) {
    return withTimeout(_fetch(u, init), C.NETWORK_TIMEOUT_MS || 15000).then(function (res) {
      return res.text().then(function (text) {
        if (res.ok && looksLikeData(text)) ST.S.put("cache", { text: text, t: Date.now() }, cacheKey(u)).catch(function () {});
        return { res: res, text: text };
      });
    });
  }
  var inflight = {};
  function cachedGet(u, init) {
    var pol = policy(u);
    if (pol === "none") return _fetch(u, init);
    var key = cacheKey(u);
    return ST.S.get("cache", key).catch(function () { return null; }).then(function (hit) {
      var maxAge = (C.LIST_MAX_AGE_HOURS || 6) * 3600e3;
      if (pol === "list" && hit && (Date.now() - hit.t) < maxAge && hit.t > freshSince()) {
        if (navigator.onLine !== false && !inflight[key]) {               // refresh quietly for next time (one at a time)
          inflight[key] = netGet(u, init).catch(function () {}).then(function () { delete inflight[key]; });
        }
        return asResponse(hit.text, true);
      }
      if (navigator.onLine === false) return offlineAnswer(pol, u, hit);
      return netGet(u, init).then(function (r) {
        return new Response(r.text, { status: r.res.status, headers: { "Content-Type": "application/json" } });
      }, function (err) { return offlineAnswer(pol, u, hit, err); });
    });
  }
  function offlineAnswer(pol, u, hit, err) {
    if (pol === "nextorder") return nextOrderOffline(hit);
    if (hit) { if (pol !== "list") savedCopyNotice(hit.t); return asResponse(hit.text, true); }
    return Promise.reject(err || new TypeError("No internet and nothing saved on this device yet"));
  }
  function nextOrderOffline(hit) {
    var n = 1;
    try { n = Number(JSON.parse(hit.text).nextOrderNo) || 1; } catch (e) {}
    return ST.S.all("outbox").then(function (items) {
      items.forEach(function (i) { if (i.module !== "order") return; var o = Number(ST.bodyData(i).orderNo); if (o >= n) n = o + 1; });
      return asResponse(JSON.stringify({ nextOrderNo: n }), true);
    });
  }
  function reallyOffline() {
    if (navigator.onLine === false) return Promise.resolve(true);
    return withTimeout(_fetch("https://www.gstatic.com/generate_204", { mode: "no-cors", cache: "no-store" }), 5000)
      .then(function () { return false; }, function () { return true; });
  }
  function uid() { return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10); }
  function addParam(u, k, v) { return u + (u.indexOf("?") === -1 ? "?" : "&") + k + "=" + encodeURIComponent(v); }
  function moduleOfUrl(u) {
    if (MODULE === "challan" || MODULE === "order" || MODULE === "match") return MODULE;
    if (MODULE === "office") return "office";
    var map = { CHALLAN: "challan", ORDER: "order", MATCH: "match", SERVICE: "office" };
    for (var k in map) if (C.URLS[k] && u.indexOf(C.URLS[k]) === 0) return map[k];
    return MODULE;
  }
  function offlineReply(mod, d) {
    var accepted = (d.items || []).map(function (i) { return { variant: i.variant, qtyAccepted: Number(i.qty) || 0, qtyExceeded: 0, mrp: i.mrp }; });
    switch (mod) {
      case "challan": return { status: "success", version: "offline", offlineQueued: true, billNo: "PENDING (offline)", matched: accepted, notMatched: [] };
      case "order":   return { status: "success", offlineQueued: true, orderNo: d.orderNo, matched: accepted, notMatched: [] };
      case "office":  return { status: "ok", offlineQueued: true };
      default:        return { status: "success", offlineQueued: true };
    }
  }
  function queuedPost(u, init) {
    var body = init.body, kind = (body instanceof URLSearchParams) ? "form" : "text";
    var bodyStr = body == null ? "" : String(body);
    var id = uid(), sendUrl = addParam(u, "_rid", id), mod = moduleOfUrl(u);
    var sess = getSession() || {};
    var item = { id: id, url: sendUrl, kind: kind, body: bodyStr, module: mod, section: SECTION ? SECTION.id : "", created: Date.now(), user: sess.name || "", state: "pending", attempts: 0 };
    item.summary = ST.summarize(mod, ST.bodyData(item));
    var directly = function () {
      var init2 = Object.assign({}, init, { body: bodyStr });
      if (kind === "form") init2.headers = Object.assign({ "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" }, init.headers || {});
      return _fetch(sendUrl, init2).then(function (res) {
        res.clone().text().then(function (t) {
          var r = null; try { r = JSON.parse(t); } catch (e) {}
          if (!ST.isServerOk(r)) return;
          if (HUB) ST.backup(_fetch, HUB, item, r);
          ST.S.put("log", { id: id, module: mod, summary: item.summary, created: item.created, synced: Date.now(), offline: false,
                            note: ST.resultNote(mod, r), attention: false }).then(function () { announce({ type: "logged" }); }).catch(function () {});
        }).catch(function () {});
        return res;
      });
    };
    var queue = function () {
      item.offlineQueued = true;
      return ST.S.put("outbox", item).then(function () {
        announce({ type: "outbox" });
        toast("No internet. Saved on this device and it will go to Google Sheets by itself when the internet is back.", "", 6000);
        registerBgSync();
        return asResponse(JSON.stringify(offlineReply(mod, ST.bodyData(item))), true);
      });
    };
    if (navigator.onLine === false) return queue();
    return directly().catch(function (err) { return reallyOffline().then(function (off) { if (off) return queue(); throw err; }); });
  }

  if (!blocked) {
    window.fetch = function (input, init) {
      var u = typeof input === "string" ? input : (input && input.url) || String(input);
      if (!isScript(u) || isHub(u)) return _fetch(input, init);
      var method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
      if (method === "GET") return cachedGet(u, init);
      if (method === "POST") return queuedPost(u, init || {});
      return _fetch(input, init);
    };
  } else if (MODULE !== "hub") {
    window.fetch = function () { return Promise.reject(new TypeError("Locked")); };
  }

  /* JSONP replacement (portals): same calls, through fetch so answers are saved for offline. */
  function jsonp(baseUrl, prm, cb) {
    var cbName = "akai_cb_" + Math.random().toString(36).slice(2);
    var qs = Object.keys(prm).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(prm[k]); }).join("&");
    var full = baseUrl + "?" + qs + "&callback=" + cbName;
    window.fetch(full).then(function (r) { return r.text(); }).then(function (text) {
      var t = text.trim(), m = t.match(/^[\w$.]+\(([\s\S]*)\)\s*;?\s*$/);
      var val; try { val = JSON.parse(m ? m[1] : t); } catch (e) { throw new Error("parse"); }
      cb(val);
    }).catch(function () {
      if (navigator.onLine === false || blocked) { cb(null); return; }
      var s = document.createElement("script");
      window[cbName] = function (res) { cb(res); try { delete window[cbName]; } catch (e) {} try { s.remove(); } catch (e) {} };
      s.src = full; s.onerror = function () { cb(null); try { s.remove(); } catch (e) {} };
      document.body.appendChild(s);
    });
  }

  /* ════════ SYNC ════════ */
  function announce(msg) {
    try { if (bc) bc.postMessage(msg); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("akai:" + msg.type, { detail: msg })); } catch (e) {}
  }
  function runSync() {
    if (navigator.onLine === false) return Promise.resolve({ offline: true });
    var go = function () {
      return ST.processOutbox(_fetch, HUB, function (r) { if (r.sent || r.failed) announce({ type: "synced", sent: r.sent, failed: r.failed }); });
    };
    if (navigator.locks && navigator.locks.request) return navigator.locks.request("akai-sync", { ifAvailable: true }, function (lock) { return lock ? go() : null; });
    return go();
  }
  function registerBgSync() {
    try { if ("serviceWorker" in navigator) navigator.serviceWorker.ready.then(function (reg) { if (reg.sync) reg.sync.register("akai-outbox").catch(function () {}); }); } catch (e) {}
  }
  function pendingCount() {
    return ST.S.all("outbox").then(function (a) {
      return { pending: a.filter(function (i) { return i.state !== "failed"; }).length, failed: a.filter(function (i) { return i.state === "failed"; }).length };
    }).catch(function () { return { pending: 0, failed: 0 }; });
  }
  if (!blocked) {
    window.addEventListener("online", function () { setTimeout(runSync, 1500); });
    if (window.top === window && MODULE !== "hub") {
      setInterval(function () { pendingCount().then(function (c) { if (c.pending) runSync(); }); }, 30000);
      setTimeout(runSync, 4000);
    }
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

  window.AKAI = {
    config: C, defaults: DEFAULTS, module: MODULE, section: SECTION, root: ROOT,
    getSession: getSession, sectionsFor: sectionsFor, modulesFor: sectionsFor, sectionById: sectionById, allowed: allowed, isAdmin: isAdmin,
    verifyCode: verifyCode, signIn: signIn, signOut: signOut, codeHash: codeHash, account: account,
    url: url, list: list, applySettings: applySettings, refreshSettings: refreshSettings, hubGet: hubGet, hubPost: hubPost, hubUrl: HUB,
    toast: toast, jsonp: jsonp, sync: runSync, pendingCount: pendingCount, store: ST, rawFetch: _fetch, channel: bc, announce: announce
  };
})();
