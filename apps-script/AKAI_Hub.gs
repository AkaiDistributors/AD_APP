/**
 * AKAI DISTRIBUTORS — HUB SHEET  (version 6: three tabs only)
 * ======================================================================
 * The sheet has exactly three tabs:
 *   People       — what you type: name, phone, work (Dealer, Sales, ABM, Office, Admin), code…
 *   Passwords    — one row per person: the password you set, or the one they made.
 *                  "Set by" and "Last changed" show who set it and when.
 *                  A row turns yellow when the person changes their own password.
 *   Sign-in log  — every sign-in, sign-out, new password, password change and wrong try.
 * (While the sheet is locked, a "Locked" cover tab shows instead. It disappears on unlock.)
 *
 * SET UP / UPDATE (about 10 minutes)
 *  1. Open the AKAI Hub Google Sheet → Extensions → Apps Script.
 *  2. Replace everything in the main file with this whole file. Save.
 *  3. Keep (or add) the second file AKAI_Lock with AKAI_Lock.gs, for the sheet lock.
 *  4. Choose the function "setup" → Run → allow access when Google asks.
 *     The first time, setup:
 *       • moves every person, password and signed-in device into the new layout,
 *       • copies every old tab into a new Google Sheet in your Drive called
 *         "AKAI Hub backup" (nothing is lost), then removes the old tabs here,
 *       • keeps everyone signed in.
 *     Running setup again later is safe: it only tidies the formatting.
 *  5. Deploy → Manage deployments → pencil → Version: New version → Deploy.
 *     The /exec link stays the same.
 *
 * DAILY USE
 *  • New person: add a row in People. Their Passwords row appears by itself.
 *  • Set a password for someone: type it in their Passwords row. Leave it empty and they
 *    make their own at sign-in; it then appears there with "Set by: Person".
 *  • Forgot password: clear their password cell. They make a new one at next sign-in.
 *  • Devices allowed: 1, 2, 3… Empty = any number. Devices signed in fills itself.
 *  • Sign out all devices: tick it. Their devices are signed out when they next open the app.
 *  • Active NO: the person is blocked.
 *
 * PRIVACY: passwords are readable in the Passwords tab because you asked to see them.
 * Share this sheet with nobody. The app never receives a password back from this sheet.
 */

var SALT = "akai-hub|";            // must match the app; do not change
var TOKEN_SALT = "akai-device|";
var MIN_PASSWORD = 4, MAX_PASSWORD = 40;
var MAX_TRIES = 5, LOCK_MINUTES = 15, LOG_LIMIT = 8000;
var STALE_DAYS = 60;               // a device not opened for this many days is signed out by itself
var SEEN_EVERY_HOURS = 6;

var PEOPLE_HEAD = ["Name", "Phone", "Work", "Their code", "Devices allowed", "Active", "Sign out all devices", "Notes", "Devices signed in", "Last sign-in"];
var PW_HEAD     = ["Name", "Phone", "Work", "Password", "Set by", "Last changed"];
var LOG_HEAD    = ["Time", "Name", "Phone", "Work", "What", "Details"];
var P = { name: 0, phone: 1, work: 2, code: 3, allowed: 4, active: 5, signoutAll: 6, notes: 7, count: 8, last: 9 };
var W = { name: 0, phone: 1, work: 2, pw: 3, by: 4, at: 5 };
var WORKS = ["dealer", "sales", "abm", "office", "admin"];
var ROLE_FOR_WORK = { dealer: "dealer", sales: "sales", abm: "sales", office: "office", admin: "admin" };
var CHANGED_BG = "#fff3c4";

/* ============================== SETUP ============================== */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), props = PropertiesService.getScriptProperties();
  if (!props.getProperty("layoutV6")) migrate_(ss);
  format_(ss);
  syncPasswords_();
  recountAll_();
  if (typeof lockSetup === "function") lockSetup();     // from AKAI_Lock.gs, when added
}

/* Once: read every older layout (versions 4 and 5), keep a full copy in "AKAI Hub backup",
   and leave only People, Passwords and Sign-in log. */
function migrate_(ss) {
  var props = PropertiesService.getScriptProperties();
  var people = [], seen = {}, pw = {}, dev = {}, legacy = {};
  function addPerson(o) {
    var k = phone_(o.phone) + "|" + lower_(o.work);
    if (phone_(o.phone) && seen[k]) return seen[k];
    people.push(o); if (phone_(o.phone)) seen[k] = o; return o;
  }
  function rowsOf(name) {
    var sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return null;
    var all = sh.getRange(1, 1, sh.getLastRow(), Math.max(sh.getLastColumn(), 1)).getValues();
    var map = {}; all[0].forEach(function (h, i) { var t = lower_(h); if (t && map[t] === undefined) map[t] = i; });
    return { map: map, rows: all.slice(1), get: function (r, h) { return map[h] === undefined ? "" : r[map[h]]; } };
  }
  function addDevice(key, d) {
    var l = (dev[key] = dev[key] || []);
    if (l.some(function (x) { return x.h === d.h; })) return;
    l.push(d); legacy[d.h] = key;
  }

  var pe = rowsOf("People");
  if (pe) pe.rows.forEach(function (r) {
    var name = clean_(pe.get(r, "name")), phone = phone_(pe.get(r, "phone")), work = lower_(pe.get(r, "work"));
    if (!name && !phone) return;
    var o = addPerson({ name: name, phone: phone, work: cap_(work), code: clean_(pe.get(r, "their code")),
      allowed: pe.get(r, "devices allowed"), active: clean_(pe.get(r, "active")) || "YES", notes: clean_(pe.get(r, "notes")),
      last: pe.get(r, "last sign-in") });
    var p = String(pe.get(r, "password") == null ? "" : pe.get(r, "password"));
    if (p) pw[phone + "|" + work] = { pw: p, by: "Earlier" };
  });
  ["Accounts", "Old Accounts"].forEach(function (tab) {
    var ac = rowsOf(tab); if (!ac) return;
    ac.rows.forEach(function (r) {
      var phone = phone_(ac.get(r, "phone")), work = lower_(ac.get(r, "work")), key = phone + "|" + work;
      if (!phone) return;
      var o = addPerson({ name: clean_(ac.get(r, "name")), phone: phone, work: cap_(work), code: clean_(ac.get(r, "their code")),
        allowed: "", active: "YES", notes: "", last: ac.get(r, "last sign-in") });
      if (!isActive_(ac.get(r, "active"))) o.active = "NO";
      var p = String(ac.get(r, "password") || "");
      if (p && !pw[key]) pw[key] = { pw: p, by: "Earlier" };
      String(ac.get(r, "devices") || "").split(" ").filter(String).forEach(function (h) {
        var at = t_(ac.get(r, "last sign-in")) || Date.now();
        addDevice(key, { id: "old-" + h.slice(0, 8), h: h, d: "Signed in before the update", at: at, seen: at });
      });
    });
  });
  ["Admins", "Old Admins"].forEach(function (tab) {
    var ad = rowsOf(tab); if (!ad) return;
    ad.rows.forEach(function (r) {
      var name = clean_(ad.get(r, "name")); if (!name) return;
      var pass = String(ad.get(r, "password") || "");
      var already = people.filter(function (o) { return o.name === name && lower_(o.work) === "admin"; })[0];
      if (already) { if (!already.pw && pass) already.pw = pass; return; }
      people.push({ name: name, phone: "", work: "Admin", code: "", allowed: "", active: isActive_(ad.get(r, "active")) ? "YES" : "NO",
                    notes: "Type your phone number and a code here to sign in", last: "", pw: String(ad.get(r, "password") || "") });
    });
  });
  var dv = rowsOf("Devices");
  if (dv) dv.rows.forEach(function (r) {
    var key = String(dv.get(r, "account")), h = String(dv.get(r, "key"));
    if (key.indexOf("|") < 1 || !h) return;
    addDevice(key, { id: String(dv.get(r, "device id")) || ("old-" + h.slice(0, 8)), h: h, d: clean_(dv.get(r, "device")) || "Device",
                     at: t_(dv.get(r, "signed in")) || Date.now(), seen: t_(dv.get(r, "last seen")) || Date.now() });
  });
  var acc = rowsOf("Access");
  if (acc) saveBig_("codes", JSON.stringify(acc.rows.filter(function (r) { return clean_(r[0]); }).map(function (r) {
    return { code: clean_(r[0]).toUpperCase(), name: clean_(r[1]), role: lower_(r[2]) || "dealer", sections: clean_(r[3]),
             dealerCode: clean_(r[4]), active: isActive_(r[5]), notes: clean_(r[6]) };
  })));
  var st = ss.getSheetByName("Settings");
  if (st && st.getLastRow() >= 4) {
    var v = st.getRange("B1:B4").getValues();
    saveBig_("settings", String(v[3][0] || "{}"));
    props.setProperty("settingsMeta", JSON.stringify({ rev: String(v[0][0] || ""), by: String(v[1][0] || ""), at: String(v[2][0] || "") }));
  }

  // full copy of every old tab, then remove them here
  var bk = backupFile_(), stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm");
  ss.getSheets().forEach(function (sh) {
    var n = sh.getName();
    if (n === "Passwords" || n === "Sign-in log" || n === "Locked") return;
    if (sh.getLastRow() === 0 && n !== "People") return;
    try { sh.copyTo(bk).setName("Old " + n + " " + stamp); } catch (e) {}
  });
  var peopleSh = ss.getSheetByName("People") || ss.insertSheet("People");
  ss.getSheets().forEach(function (sh) {
    var n = sh.getName();
    if (n !== "People" && n !== "Passwords" && n !== "Sign-in log" && n !== "Locked") ss.deleteSheet(sh);
  });

  // People: fresh layout
  peopleSh.clear();
  try { peopleSh.getRange(1, 1, peopleSh.getMaxRows(), peopleSh.getMaxColumns()).clearDataValidations(); } catch (e) {}
  try { peopleSh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) { p.remove(); }); } catch (e) {}
  peopleSh.getRange(1, 1, 1, PEOPLE_HEAD.length).setValues([PEOPLE_HEAD]);
  if (!people.length) people = [
    { name: "Example Watch Co", phone: "9800000001", work: "Dealer", code: "D1001", allowed: 2, active: "YES", notes: "Example: change or delete" },
    { name: "Example Salesman", phone: "9800000002", work: "Sales", code: "SO01", allowed: 1, active: "YES", notes: "Example: change or delete" },
    { name: "Example Office", phone: "9800000003", work: "Office", code: "OF01", allowed: "", active: "YES", notes: "Example: change or delete" },
    { name: "Your name", phone: "9800000009", work: "Admin", code: "ADM01", allowed: "", active: "YES", notes: "Put your own phone and code" }
  ];
  textCols_(peopleSh, [2, 4], people.length + 50);
  var prow = people.map(function (o) {
    return [o.name, o.phone, o.work, o.code, Number(o.allowed) > 0 ? Math.floor(Number(o.allowed)) : "", o.active || "YES", false, o.notes || "", "", o.last || ""];
  });
  peopleSh.getRange(2, 1, prow.length, PEOPLE_HEAD.length).setValues(prow);

  // Passwords
  var pwSh = ss.getSheetByName("Passwords") || ss.insertSheet("Passwords");
  if (pwSh.getLastRow() === 0) pwSh.getRange(1, 1, 1, PW_HEAD.length).setValues([PW_HEAD]);
  textCols_(pwSh, [2, 4], people.length + 50);
  var have = values_(pwSh), add = [];
  people.forEach(function (o) {
    var key = phone_(o.phone) + "|" + lower_(o.work), p = o.pw ? { pw: o.pw, by: "Earlier" } : pw[key];
    if (o.phone && have.some(function (r) { return phone_(r[W.phone]) + "|" + lower_(r[W.work]) === key; })) return;
    add.push([o.name, phone_(o.phone), o.work, p ? p.pw : "", p ? p.by : "", ""]);
  });
  if (add.length) pwSh.getRange(pwSh.getLastRow() + 1, 1, add.length, PW_HEAD.length).setValues(add);

  // Sign-in log
  var lg = ss.getSheetByName("Sign-in log") || ss.insertSheet("Sign-in log");
  if (lg.getLastRow() === 0) lg.getRange(1, 1, 1, LOG_HEAD.length).setValues([LOG_HEAD]);
  else lg.getRange(1, 1, 1, LOG_HEAD.length).setValues([LOG_HEAD]);

  // signed-in devices move into the script's own storage (no tab needed)
  Object.keys(dev).forEach(function (k) { devSave_(k, dev[k]); });
  Object.keys(legacy).forEach(function (h) { props.setProperty("tk|" + h, legacy[h]); });
  props.setProperty("layoutV6", String(Date.now()));
}

function format_(ss) {
  var p = ss.getSheetByName("People") || ss.insertSheet("People");
  if (p.getLastRow() === 0) p.getRange(1, 1, 1, PEOPLE_HEAD.length).setValues([PEOPLE_HEAD]);
  var w = ss.getSheetByName("Passwords") || ss.insertSheet("Passwords");
  if (w.getLastRow() === 0) w.getRange(1, 1, 1, PW_HEAD.length).setValues([PW_HEAD]);
  var l = ss.getSheetByName("Sign-in log") || ss.insertSheet("Sign-in log");
  if (l.getLastRow() === 0) l.getRange(1, 1, 1, LOG_HEAD.length).setValues([LOG_HEAD]);

  var rows = Math.max(p.getMaxRows() - 1, 1);
  head_(p, 8, "#2f6b33"); p.getRange(1, 9, 1, 2).setFontWeight("bold").setBackground("#646a66").setFontColor("#ffffff");
  textCols_(p, [2, 4]);
  list_(p, 3, ["Dealer", "Sales", "ABM", "Office", "Admin"]);
  cleanAbmNotes_(p);
  list_(p, 6, ["YES", "NO"]);
  p.getRange(2, 5, rows, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(1)
    .setAllowInvalid(false).setHelpText("A whole number like 1, 2 or 3. Leave empty for any number of devices.").build());
  p.getRange(2, 7, rows, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  [[1, 200], [2, 120], [3, 90], [4, 110], [5, 120], [6, 70], [7, 150], [8, 260], [9, 130], [10, 150]].forEach(function (c) { p.setColumnWidth(c[0], c[1]); });
  notes_(p, ["Person or shop name, shown in the app.", "10-digit mobile number. +91 or spaces are fine.",
    "Dealer, Sales, ABM, Office or Admin. ABM: write the name exactly as in the target sheet.", "Their own code: dealer code, SO code, office code, or any code you choose.",
    "How many phones or computers can be signed in at once. Empty = any number.", "NO blocks this person. Empty or YES = allowed.",
    "Tick to sign out all their devices. It unticks itself once done.", "Anything you want to note.",
    "Filled by the sheet: devices signed in now.", "Filled by the sheet: last sign-in."]);

  head_(w, 4, "#2f6b33"); w.getRange(1, 5, 1, 2).setFontWeight("bold").setBackground("#646a66").setFontColor("#ffffff");
  textCols_(w, [2, 4]);
  [[1, 200], [2, 120], [3, 90], [4, 150], [5, 170], [6, 150]].forEach(function (c) { w.setColumnWidth(c[0], c[1]); });
  notes_(w, ["Filled from People.", "Filled from People.", "Filled from People.",
    "Type a password to set it for them, or leave it empty: they make their own at sign-in. Clear it to reset.",
    "Admin = you typed it. Person (first sign-in) or Person (changed) = they set it.",
    "When it was last set. Yellow row = the person changed it themselves."]);

  head_(l, 6, "#2f6b33");
  [[1, 150], [2, 200], [3, 120], [4, 90], [5, 190], [6, 260]].forEach(function (c) { l.setColumnWidth(c[0], c[1]); });

  [p, w, l].forEach(function (sh, i) {
    try { if (!sh.isSheetHidden()) { ss.setActiveSheet(sh); ss.moveActiveSheet(i + 1); } } catch (e) {}
  });
}

/* ABM is a kind of person again: remove the note an earlier update put on ABM rows */
function cleanAbmNotes_(p) {
  var rows = values_(p), note = "ABM is no longer used: change Work to Dealer, Sales, Office or Admin. ";
  rows.forEach(function (r, i) {
    var n = String(r[P.notes] || "");
    if (n.indexOf(note) !== -1) p.getRange(i + 2, P.notes + 1).setValue(n.replace(note, "").trim());
  });
}

/* Keep one Passwords row per People row (matched by phone + work). Runs on setup and on every People edit. */
function syncPasswords_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), p = ss.getSheetByName("People"), w = ss.getSheetByName("Passwords");
  if (!p || !w) return;
  var people = values_(p), pws = w.getLastRow() > 1 ? w.getRange(2, 1, w.getLastRow() - 1, PW_HEAD.length).getValues() : [];
  var changed = false, add = [];
  people.forEach(function (r) {
    var name = clean_(r[P.name]), phone = phone_(r[P.phone]), work = lower_(r[P.work]);
    if (!name && !phone) return;
    var at = -1;
    for (var i = 0; i < pws.length; i++) if (phone && phone_(pws[i][W.phone]) === phone && lower_(pws[i][W.work]) === work) { at = i; break; }
    if (at === -1) for (var j = 0; j < pws.length; j++) {
      if (!phone_(pws[j][W.phone]) && clean_(pws[j][W.name]) === name && lower_(pws[j][W.work]) === work) { at = j; break; }
    }
    if (at === -1) {
      if (add.some(function (a) { return a[1] === phone && lower_(a[2]) === work && (phone || a[0] === name); })) return;
      add.push([name, phone, cap_(work), "", "", ""]); return;
    }
    var row = pws[at];
    if (clean_(row[W.name]) !== name || String(row[W.phone]) !== phone || clean_(row[W.work]) !== cap_(work)) {
      row[W.name] = name; row[W.phone] = phone; row[W.work] = cap_(work); changed = true;
    }
  });
  if (changed) w.getRange(2, 1, pws.length, 3).setValues(pws.map(function (r) { return [r[0], String(r[1]), r[2]]; }));
  if (add.length) {
    var start = w.getLastRow() + 1;
    w.getRange(start, 2, add.length, 1).setNumberFormat("@"); w.getRange(start, 4, add.length, 1).setNumberFormat("@");
    w.getRange(start, 1, add.length, PW_HEAD.length).setValues(add);
  }
}

/* edits by hand */
function onEdit(e) {
  try {
    var sh = e.range.getSheet(), name = sh.getName(), r0 = e.range.getRow(), c0 = e.range.getColumn();
    if (r0 < 2) return;
    if (name === "People") { syncPasswords_(); return; }
    if (name === "Passwords" && c0 <= 4 && c0 + e.range.getNumColumns() - 1 >= 4) {
      var n = e.range.getNumRows(), now = new Date(), vals = sh.getRange(r0, 4, n, 1).getValues(), out = [];
      for (var i = 0; i < n; i++) out.push(String(vals[i][0]) ? ["Admin", now] : ["", ""]);
      sh.getRange(r0, 5, n, 2).setValues(out);
      sh.getRange(r0, 1, n, PW_HEAD.length).setBackground(null);
    }
  } catch (err) {}
}

/* ============================== WEB ============================== */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === "verify") return json_(verify_(p.code || "", p.hash || ""));
  if (p.action === "settings") return json_(readSettings_());
  if (p.type === "ping") return json_({ ok: true });
  return json_({ ok: true, service: "AKAI Hub", version: 6 });
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, status: "error", message: "Bad request" }); }
  try {
    switch (body.action) {
      case "find":           return json_(find_(body));
      case "signin":         return json_(signin_(body));
      case "me":             return json_(me_(body));
      case "changePassword": return json_(changePassword_(body));
      case "signout":        return json_(signout_(body));
      case "backup":         return json_(backup_(body));
      case "checkCode":
      case "signup":         return json_({ ok: false, message: "The app has been updated. Close it fully and open it again." });
    }
    if (!isAdmin_(body.auth, body.token)) return json_({ ok: false, status: "error", message: "Only an admin can do this." });
    if (body.action === "saveSettings") return json_(saveSettings_(body.settings, body.by));
    if (body.action === "listCodes")    return json_({ ok: true, status: "ok", codes: codes_() });
    if (body.action === "saveCodes")    return json_(saveCodes_(body.codes || []));
    return json_({ ok: false, status: "error", message: "Unknown action" });
  } catch (err) {
    if (err && err.busy) return json_({ ok: false, busy: true, message: "The sheet is busy. Trying again…" });
    return json_({ ok: false, status: "error", message: "The sheet could not finish that. Please try again." });
  }
}

/* ============================== SIGN-IN ============================== */

/* step 1: phone + code → the person's name */
function find_(b) {
  var phone = phone_(b.phone), code = clean_(b.code).toUpperCase();
  if (phone.length !== 10) return { ok: false, field: "phone", message: "Type your 10-digit phone number." };
  if (!code) return { ok: false, field: "code", message: "Type your code." };
  if (locked_(phone)) return lockedReply_();
  var hit = person_(phone, code);
  if (!hit) {
    fail_(phone); log_("", phone, "", "Wrong phone or code", "");
    Utilities.sleep(600);
    return { ok: false, message: "This phone number and code don't match our list. Check both, or ask the AKAI office." };
  }
  if (!hit.active) return { ok: false, message: "Your access is switched off. Please contact the AKAI office." };
  clearFails_(phone);
  var list = hit.signoutAll ? [] : live_(devList_(hit.key));
  var here = list.some(function (d) { return d.id === String(b.deviceId || ""); });
  var full = hit.allowed > 0 && !here && list.length >= hit.allowed;
  var pwr = pwRow_(hit);
  return { ok: true, name: hit.name, work: hit.work, hasPassword: !!(pwr && pwr.pw),
           devices: { used: list.length, allowed: hit.allowed }, full: full, message: full ? fullMsg_(hit.allowed) : "" };
}

/* step 2: their password, or a new one when the Passwords cell is empty → signed in on this device */
function signin_(b) {
  var phone = phone_(b.phone), code = clean_(b.code).toUpperCase(), pw = String(b.password || "");
  var deviceId = clean_(b.deviceId).slice(0, 64), device = clean_(b.device).slice(0, 80) || "Device";
  if (phone.length !== 10 || !code) return { ok: false, message: "Go back and type your phone number and code again." };
  var hit = person_(phone, code);
  if (!hit) return { ok: false, message: "This phone number and code don't match our list any more. Ask the AKAI office." };
  if (!hit.active) return { ok: false, message: "Your access is switched off. Please contact the AKAI office." };
  var fkey = "pw|" + hit.key;
  if (locked_(fkey)) return lockedReply_();

  var lock = getLock_();
  try {
    var pwr = pwRow_(hit, true), setNew = !pwr.pw;
    if (setNew) {
      var bad = passwordProblem_(pw); if (bad) return { ok: false, field: "password", message: bad };
    } else if (pw !== pwr.pw) {
      fail_(fkey); log_(hit.name, phone, hit.work, "Wrong password", device);
      return { ok: false, field: "password", message: "Wrong password. Forgot it? Ask the AKAI office to clear it." };
    }
    var list = devList_(hit.key);
    if (hit.signoutAll) { list = []; untick_(hit); }
    list = live_(list);
    var same = null;
    for (var i = 0; i < list.length; i++) if (deviceId && list[i].id === deviceId) { same = list[i]; break; }
    if (!same && hit.allowed > 0 && list.length >= hit.allowed) {
      log_(hit.name, phone, hit.work, "Device limit reached", device + " (allowed " + hit.allowed + ")");
      return { ok: false, full: true, message: fullMsg_(hit.allowed) };
    }
    if (setNew) writePw_(pwr.row, pw, "Person (first sign-in)", false);
    var token = hit.key + "~" + newToken_(), h = hash_(token), now = Date.now();
    if (same) { dropLegacy_(same.h); same.h = h; same.d = device; same.at = now; same.seen = now; }
    else list.push({ id: deviceId || ("dev-" + h.slice(0, 8)), h: h, d: device, at: now, seen: now });
    devSave_(hit.key, list);
    var ps = sheet_("People");
    ps.getRange(hit.row, P.count + 1, 1, 2).setValues([[list.length, new Date()]]);
    clearFails_(fkey);
    log_(hit.name, phone, hit.work, setNew ? "New password + signed in" : "Signed in", device);
    return { ok: true, token: token, profile: profile_(hit, list.length) };
  } finally { lock.releaseLock(); }
}

/* each time the app opens online: is this device still allowed? */
function me_(b) {
  var token = String(b.token || ""), found = device_(token);
  if (!found) return { ok: false, signedOut: true, message: "This device was signed out. Please sign in again." };
  var hit = personByKey_(found.key);
  if (!hit) return { ok: false, signedOut: true, message: "You are no longer on our list. Please contact the AKAI office." };
  if (!hit.active) return { ok: false, signedOut: true, message: "Your access is switched off. Please contact the AKAI office." };
  if (hit.signoutAll) {
    var l1 = getLock_();
    try { devSave_(hit.key, []); untick_(hit); setCount_(hit, 0); } finally { l1.releaseLock(); }
    log_(hit.name, hit.phone, hit.work, "Signed out by the office", "All devices");
    return { ok: false, signedOut: true, message: "The AKAI office signed this account out. Please sign in again." };
  }
  var list = found.list;
  if (hit.allowed > 0 && list.length > hit.allowed) {
    var keep = list.slice().sort(function (x, y) { return y.seen - x.seen; }).slice(0, hit.allowed).map(function (d) { return d.h; });
    if (keep.indexOf(found.dev.h) === -1) {
      removeDevice_(hit, found.dev.h);
      log_(hit.name, hit.phone, hit.work, "Signed out", "Device limit lowered to " + hit.allowed);
      return { ok: false, signedOut: true, message: "This account now allows " + hit.allowed + " device" + (hit.allowed === 1 ? "" : "s") + ". Ask the AKAI office if you need this one." };
    }
  }
  if (Date.now() - (found.dev.seen || 0) > SEEN_EVERY_HOURS * 36e5) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(4000)) {
      try {
        var fresh = devList_(hit.key);
        fresh.forEach(function (d) { if (d.h === found.dev.h) d.seen = Date.now(); });
        devSave_(hit.key, fresh);
      } finally { lock.releaseLock(); }
    }
  }
  return { ok: true, profile: profile_(hit, list.length) };
}

function changePassword_(b) {
  var oldPw = String(b.oldPassword || ""), newPw = String(b.newPassword || "");
  var bad = passwordProblem_(newPw); if (bad) return { ok: false, field: "newPassword", message: bad };
  if (newPw === oldPw) return { ok: false, field: "newPassword", message: "The new password is the same as the old one." };
  var found = device_(String(b.token || ""));
  if (!found) return { ok: false, signedOut: true, message: "Please sign in again first." };
  var hit = personByKey_(found.key);
  if (!hit || !hit.active) return { ok: false, signedOut: true, message: "Please sign in again first." };
  var fkey = "pw|" + hit.key;
  if (locked_(fkey)) return lockedReply_();
  var lock = getLock_();
  try {
    var pwr = pwRow_(hit, true);
    if (pwr.pw && pwr.pw !== oldPw) {
      fail_(fkey); log_(hit.name, hit.phone, hit.work, "Wrong old password", "Change password");
      return { ok: false, field: "oldPassword", message: "The old password is not right." };
    }
    writePw_(pwr.row, newPw, "Person (changed)", true);
  } finally { lock.releaseLock(); }
  clearFails_(fkey);
  log_(hit.name, hit.phone, hit.work, "Password changed", found.dev.d || "");
  return { ok: true, message: "Password changed." };
}

function signout_(b) {
  var found = device_(String(b.token || ""));
  if (!found) return { ok: true };
  var hit = personByKey_(found.key);
  removeDevice_(hit || { key: found.key }, found.dev.h);
  log_(hit ? hit.name : "", found.key.split("|")[0], found.key.split("|")[1], "Signed out", found.dev.d || "");
  return { ok: true };
}

/* ---------- people and passwords ---------- */
function person_(phone, code) {
  var rows = values_(sheet_("People")), common = null;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (phone_(r[P.phone]) !== phone) continue;
    var work = lower_(r[P.work]);
    if (WORKS.indexOf(work) === -1) continue;
    if (clean_(r[P.code]).toUpperCase() === code) return personObj_(r, i);
    if (common === null) common = commonCodes_();
    if (common[code] && common[code] === ROLE_FOR_WORK[work]) return personObj_(r, i);
  }
  return null;
}
function personByKey_(key) {
  var parts = String(key).split("|"), rows = values_(sheet_("People"));
  for (var i = 0; i < rows.length; i++) {
    if (WORKS.indexOf(parts[1]) === -1) return null;
    if (phone_(rows[i][P.phone]) === parts[0] && lower_(rows[i][P.work]) === parts[1]) return personObj_(rows[i], i);
  }
  return null;
}
function personObj_(r, i) {
  var phone = phone_(r[P.phone]), work = lower_(r[P.work]), allowed = Math.floor(Number(r[P.allowed]) || 0);
  var so = r[P.signoutAll];
  return { row: i + 2, name: clean_(r[P.name]), phone: phone, work: work, code: clean_(r[P.code]).toUpperCase(),
           allowed: allowed > 0 ? allowed : 0, active: isActive_(r[P.active]), signoutAll: so === true || String(so).toUpperCase() === "TRUE",
           key: phone + "|" + work };
}
/* the person's Passwords row; with create, a missing row is added (inside the lock) */
function pwRow_(hit, create) {
  var w = sheet_("Passwords"), rows = values_(w);
  for (var i = 0; i < rows.length; i++) {
    if (phone_(rows[i][W.phone]) === hit.phone && lower_(rows[i][W.work]) === hit.work)
      return { row: i + 2, pw: String(rows[i][W.pw] == null ? "" : rows[i][W.pw]) };
  }
  if (!create) return null;
  var r = w.getLastRow() + 1;
  w.getRange(r, 2).setNumberFormat("@"); w.getRange(r, 4).setNumberFormat("@");
  w.getRange(r, 1, 1, PW_HEAD.length).setValues([[hit.name, hit.phone, cap_(hit.work), "", "", ""]]);
  return { row: r, pw: "" };
}
function writePw_(row, pw, by, highlight) {
  var w = sheet_("Passwords");
  w.getRange(row, 4).setNumberFormat("@");
  w.getRange(row, 4, 1, 3).setValues([[pw, by, new Date()]]);
  w.getRange(row, 1, 1, PW_HEAD.length).setBackground(highlight ? CHANGED_BG : null);
}
function untick_(hit) { sheet_("People").getRange(hit.row, P.signoutAll + 1).setValue(false); }
function setCount_(hit, n) { if (hit && hit.row) sheet_("People").getRange(hit.row, P.count + 1).setValue(n || ""); }
function recountAll_() {
  var p = sheet_("People"), rows = values_(p);
  if (!rows.length) return;
  p.getRange(2, P.count + 1, rows.length, 1).setValues(rows.map(function (r) {
    var n = live_(devList_(phone_(r[P.phone]) + "|" + lower_(r[P.work]))).length;
    return [n || ""];
  }));
}

/* ---------- devices (kept in the script's storage, not in a tab) ---------- */
function devList_(key) {
  var v = PropertiesService.getScriptProperties().getProperty("dv|" + key);
  try { return v ? JSON.parse(v) : []; } catch (e) { return []; }
}
function devSave_(key, list) {
  var props = PropertiesService.getScriptProperties();
  if (list && list.length) props.setProperty("dv|" + key, JSON.stringify(list.slice(-40)));
  else props.deleteProperty("dv|" + key);
}
function live_(list) {
  var cut = Date.now() - STALE_DAYS * 864e5;
  return list.filter(function (d) { return (d.seen || d.at || 0) >= cut; });
}
/* token → {key, list, dev}; new tokens carry their account, older ones are looked up */
function device_(token) {
  if (!token || token.length < 20) return null;
  var h = hash_(token), key = token.indexOf("~") > 0 ? token.split("~")[0] : PropertiesService.getScriptProperties().getProperty("tk|" + h);
  if (!key) return null;
  var list = devList_(key);
  for (var i = 0; i < list.length; i++) if (list[i].h === h) return { key: key, list: list, dev: list[i] };
  return null;
}
function removeDevice_(hit, h) {
  var lock = getLock_();
  try {
    var list = devList_(hit.key).filter(function (d) { return d.h !== h; });
    devSave_(hit.key, list);
    dropLegacy_(h);
    if (hit.row) setCount_(hit, live_(list).length);
  } finally { lock.releaseLock(); }
}
function dropLegacy_(h) { if (h) PropertiesService.getScriptProperties().deleteProperty("tk|" + h); }

/* ---------- small helpers ---------- */
function profile_(hit, used) {
  return { name: hit.name, phone: hit.phone, work: hit.work, theirCode: hit.code, sheetName: hit.name, devices: { used: used, allowed: hit.allowed } };
}
function fullMsg_(n) {
  return "This account is already signed in on " + n + " device" + (n === 1 ? "" : "s") + ", the most allowed. Sign out on one of them, or ask the AKAI office.";
}
function getLock_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) { var e = new Error("busy"); e.busy = true; throw e; }
  return lock;
}
function newToken_() { return Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, ""); }
function hash_(token) { return sha256_(TOKEN_SALT + token).slice(0, 32); }
function passwordProblem_(pw) {
  if (pw.length < MIN_PASSWORD) return "Use at least " + MIN_PASSWORD + " characters for the password.";
  if (pw.length > MAX_PASSWORD) return "Use at most " + MAX_PASSWORD + " characters for the password.";
  if (!pw.trim()) return "The password can't be only spaces.";
  return "";
}
function locked_(key) { return (Number(CacheService.getScriptCache().get("fail|" + key)) || 0) >= MAX_TRIES; }
function lockedReply_() { return { ok: false, locked: true, message: "Too many wrong tries. Please wait " + LOCK_MINUTES + " minutes and try again." }; }
function fail_(key) {
  var c = CacheService.getScriptCache(), k = "fail|" + key;
  c.put(k, String((Number(c.get(k)) || 0) + 1), LOCK_MINUTES * 60);
}
function clearFails_(key) { CacheService.getScriptCache().remove("fail|" + key); }
function log_(name, phone, work, what, details) {
  try {
    var sh = sheet_("Sign-in log");
    sh.appendRow([new Date(), clean_(name), phone ? "'" + phone : "", cap_(lower_(work)), what, details || ""]);
    if (sh.getLastRow() > LOG_LIMIT + 500) sh.deleteRows(2, 500);
  } catch (e) {}
}
function sheet_(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error("Missing tab " + name + ". Run setup once.");
  return sh;
}
function values_(sh) {
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 1)).getValues();
}
function head_(sh, n, bg) {
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, n).setFontWeight("bold").setBackground(bg).setFontColor("#ffffff");
}
function textCols_(sh, cols, n) {
  var rows = n || Math.max(sh.getMaxRows() - 1, 1);
  cols.forEach(function (c) { sh.getRange(2, c, rows, 1).setNumberFormat("@"); });
}
function list_(sh, col, values) {
  sh.getRange(2, col, Math.max(sh.getMaxRows() - 1, 1), 1)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(values, true).setAllowInvalid(true).build());
}
function notes_(sh, notes) { notes.forEach(function (n, i) { sh.getRange(1, i + 1).setNote(n); }); }
function t_(d) { return d instanceof Date ? d.getTime() : (d ? new Date(d).getTime() || 0 : 0); }
function clean_(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
function lower_(s) { return clean_(s).toLowerCase(); }
function phone_(s) { var d = String(s == null ? "" : s).replace(/\D/g, ""); return d.length > 10 ? d.slice(-10) : d; }
function cap_(s) { s = String(s || ""); return s === "abm" ? "ABM" : s.charAt(0).toUpperCase() + s.slice(1); }
function isActive_(x) { var t = String(x).trim().toUpperCase(); return !(x === false || t === "FALSE" || t === "NO"); }

/* ---------- larger values in the script's storage (settings, common codes) ---------- */
function saveBig_(name, text) {
  var props = PropertiesService.getScriptProperties(), old = Number(props.getProperty(name + "#n") || 0), n = 0;
  for (var i = 0; i < text.length; i += 8000) props.setProperty(name + "#" + (n++), text.slice(i, i + 8000));
  for (var j = n; j < old; j++) props.deleteProperty(name + "#" + j);
  props.setProperty(name + "#n", String(n));
}
function readBig_(name) {
  var props = PropertiesService.getScriptProperties(), n = Number(props.getProperty(name + "#n") || 0), out = "";
  for (var i = 0; i < n; i++) out += props.getProperty(name + "#" + i) || "";
  return out;
}
function backupFile_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty("backupId");
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  var f = SpreadsheetApp.create("AKAI Hub backup (old tabs and app backups)");
  props.setProperty("backupId", f.getId());
  return f;
}

/* ============================== COMMON CODES (optional, edited in the Admin console) ============================== */
function codes_() { try { return JSON.parse(readBig_("codes") || "[]"); } catch (e) { return []; } }
function commonCodes_() {
  var out = {};
  codes_().forEach(function (c) { var k = clean_(c.code).toUpperCase(); if (k && c.active !== false) out[k] = lower_(c.role); });
  return out;
}
function verify_(code, hash) {
  var normc = String(code).trim().toUpperCase(), list = codes_();
  for (var i = 0; i < list.length; i++) {
    var c = clean_(list[i].code).toUpperCase();
    if (!c) continue;
    var match = normc ? (c === normc) : (hash && sha256_(SALT + c) === hash);
    if (!match) continue;
    if (list[i].active === false) return { ok: false, revoked: true, reason: "This code has been switched off" };
    return { ok: true, name: list[i].name || "User", role: lower_(list[i].role) || "dealer",
             sections: String(list[i].sections || "").split(",").map(function (s) { return s.trim(); }).filter(String),
             dealerCode: clean_(list[i].dealerCode) };
  }
  Utilities.sleep(700);
  return { ok: false, revoked: !normc && !!hash, reason: "Wrong code" };
}
function isAdmin_(auth, token) {
  if (token) {
    var found = device_(String(token));
    if (found) { var hit = personByKey_(found.key); if (hit && hit.active && hit.work === "admin") return true; }
  }
  if (!auth) return false;
  return codes_().some(function (c) {
    var k = clean_(c.code).toUpperCase();
    return k && lower_(c.role) === "admin" && c.active !== false && sha256_(SALT + k) === auth;
  });
}
function saveCodes_(codes) {
  var out = [], seen = {};
  for (var i = 0; i < codes.length; i++) {
    var c = codes[i], code = clean_(c.code).toUpperCase();
    if (!code) continue;
    if (seen[code]) return { ok: false, status: "error", message: "The code " + code + " is used twice." };
    seen[code] = 1;
    out.push({ code: code, name: String(c.name || ""), role: lower_(c.role) || "dealer", sections: String(c.sections || ""),
               dealerCode: String(c.dealerCode || ""), active: c.active !== false, notes: String(c.notes || "") });
  }
  var lock = getLock_();
  try { saveBig_("codes", JSON.stringify(out)); } finally { lock.releaseLock(); }
  return { ok: true, status: "ok", count: out.length };
}

/* ============================== SETTINGS (Admin console) ============================== */
function readSettings_() {
  var meta = {}, settings = {};
  try { meta = JSON.parse(PropertiesService.getScriptProperties().getProperty("settingsMeta") || "{}"); } catch (e) {}
  try { settings = JSON.parse(readBig_("settings") || "{}"); } catch (e) {}
  return { ok: true, rev: String(meta.rev || ""), by: String(meta.by || ""), at: String(meta.at || ""), settings: settings };
}
function saveSettings_(settings, by) {
  var text = JSON.stringify(settings || {});
  if (text.length > 90000) return { ok: false, status: "error", message: "Settings are too large to save." };
  var rev = String(new Date().getTime()), lock = getLock_();
  try {
    saveBig_("settings", text);
    PropertiesService.getScriptProperties().setProperty("settingsMeta", JSON.stringify({ rev: rev, by: by || "", at: new Date().toISOString() }));
  } finally { lock.releaseLock(); }
  return { ok: true, status: "ok", rev: rev };
}

/* ============================== APP BACKUPS (kept in "AKAI Hub backup", not here) ============================== */
function backup_(body) {
  var lock = getLock_();
  try {
    var f = backupFile_(), sh = f.getSheetByName("App backups");
    if (!sh) { sh = f.insertSheet("App backups"); sh.appendRow(["Received", "Entry ID", "Saved on device", "User", "Section", "Summary", "Sent offline?", "Data", "Google reply"]); }
    var last = sh.getLastRow();
    if (last > 1) {
      var n = Math.min(300, last - 1), ids = sh.getRange(last - n + 1, 2, n, 1).getValues();
      for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(body.id)) return { ok: true, status: "ok", duplicate: true };
    }
    sh.appendRow([new Date(), body.id, body.created, body.user, body.module, body.summary, body.offline ? "YES" : "",
                  String(body.data || "").slice(0, 45000), JSON.stringify(body.response || "").slice(0, 45000)]);
  } finally { lock.releaseLock(); }
  return { ok: true, status: "ok" };
}

function sha256_(s) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  return raw.map(function (b) { var v = (b < 0 ? b + 256 : b).toString(16); return v.length === 1 ? "0" + v : v; }).join("");
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
