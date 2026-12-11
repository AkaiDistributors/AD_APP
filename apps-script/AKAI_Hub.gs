/**
 * AKAI DISTRIBUTORS — HUB SHEET  (version 5: phone + code sign-in, device limits)
 * ======================================================================
 * SET UP / UPDATE (about 10 minutes)
 *  1. Open the AKAI Hub Google Sheet → Extensions → Apps Script.
 *  2. Replace everything in Code.gs (or AKAI_Hub.gs) with this whole file and click Save.
 *  3. Click + next to Files → Script, name it AKAI_Lock, and paste the file AKAI_Lock.gs
 *     into it. Save. (This adds the password lock on the sheet.)
 *  4. At the top, choose the function "setup" → Run → allow access when Google asks.
 *     Running it again never deletes anything. If you used version 4, it moves every
 *     account and password into the People tab and keeps everyone signed in.
 *  5. Deploy → Manage deployments → pencil → Version: New version → Deploy.
 *     The /exec link stays the same, so config.js needs no change.
 *     (First time ever: Deploy → New deployment → Web app, Execute as: Me,
 *     Who has access: Anyone, then paste the /exec link into config.js → URLS → HUB.)
 *
 * HOW SIGN-IN WORKS NOW (dealer, salesman, ABM, office and admin all the same)
 *  • The person types their phone number and their code. If both match a row in
 *    People, their name appears.
 *  • Password cell filled in → they type that password.
 *    Password cell empty → they make their own password, and it is written into the cell.
 *    To reset a password: clear the cell. They make a new one at their next sign-in.
 *  • "Devices allowed": how many phones or computers can be signed in at once.
 *    Leave it empty for any number. "Devices signed in" counts them by itself.
 *    The Devices tab lists every signed-in device; delete a row to sign that device out.
 *  • Active NO blocks the person the next time their app checks (every time it opens online).
 *
 * PRIVACY: passwords are readable in the People tab because you asked to see them.
 * Keep this sheet shared with nobody, and ask people not to reuse a banking or
 * email password. The app never receives a password back from this sheet.
 */

var SALT = "akai-hub|";            // must match the app; do not change
var TOKEN_SALT = "akai-device|";
var MIN_PASSWORD = 4, MAX_PASSWORD = 40;
var MAX_TRIES = 5, LOCK_MINUTES = 15, LOG_LIMIT = 8000;
var STALE_DAYS = 60;               // a device not opened for this many days is signed out by itself
var SEEN_EVERY_HOURS = 6;          // how often "Last seen" is updated

var ACCESS_HEAD  = ["Code", "Name", "Role", "Sections", "Dealer Code", "Active", "Notes"];
var PEOPLE_HEAD  = ["Name", "Phone", "Work", "Their code", "Name in data sheets", "Password",
                    "Devices allowed", "Devices signed in", "Active", "Last sign-in", "Sign-ins", "Notes"];
var DEVICES_HEAD = ["Name", "Work", "Account", "Device", "Signed in", "Last seen", "Device ID", "Key"];
var LOG_HEAD     = ["Time", "Name", "Phone", "Work", "What", "Result"];
var P = { name: 0, phone: 1, work: 2, code: 3, sheetName: 4, password: 5, allowed: 6, count: 7, active: 8, last: 9, signins: 10, notes: 11 };
var D = { name: 0, work: 1, account: 2, device: 3, signedIn: 4, seen: 5, id: 6, key: 7 };
var WORKS = ["dealer", "sales", "abm", "office", "admin"];
/* which Access-tab role may stand in for a person's own code */
var ROLE_FOR_WORK = { dealer: "dealer", sales: "sales", abm: "sales", office: "office", admin: "admin" };

/* ============================== SETUP ============================== */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  writeReadme_(ss);

  var a = tab_(ss, "Access", ACCESS_HEAD);
  if (a.getLastRow() === 1) {
    a.getRange(2, 1, 4, 7).setValues([
      ["CHANGE-ME-ADMIN",  "Admin",       "admin",  "", "", "YES", "Optional: can be typed instead of a person's own code"],
      ["CHANGE-ME-DEALER", "All dealers", "dealer", "", "", "YES", "Optional"],
      ["CHANGE-ME-SALES",  "Sales team",  "sales",  "", "", "YES", "Optional"],
      ["CHANGE-ME-OFFICE", "Office",      "office", "", "", "YES", "Optional"]
    ]);
  }
  textCols_(a, [1, 5]);
  yesNo_(a, 6);
  list_(a, 3, ["admin", "dealer", "sales", "office"]);

  var p = upgradePeople_(ss);
  var dv = tab_(ss, "Devices", DEVICES_HEAD);
  textCols_(dv, [3, 7, 8]);
  tab_(ss, "Sign-in log", LOG_HEAD);

  migrateV4_(ss, p, dv);
  countFormula_(p);

  var s = ss.getSheetByName("Settings") || ss.insertSheet("Settings");
  if (s.getLastRow() === 0) {
    s.getRange("A1:B4").setValues([["Revision", ""], ["Saved by", ""], ["Saved at", ""], ["Settings (made by the Admin console — do not edit by hand)", "{}"]]);
    s.setColumnWidth(1, 330); s.setColumnWidth(2, 600);
  }
  var b = ss.getSheetByName("Backup") || ss.insertSheet("Backup");
  if (b.getLastRow() === 0) b.appendRow(["Received", "Entry ID", "Saved on device", "User", "Section", "Summary", "Sent offline?", "Data", "Google reply"]);
  head_(b, 9);

  var old = ss.getSheetByName("Sheet1");
  if (old && old.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(old);

  if (typeof lockSetup === "function") lockSetup();     // from AKAI_Lock.gs, when added
}

function writeReadme_(ss) {
  var readme = tab_(ss, "Read me", null);
  var lines = [
    ["AKAI DISTRIBUTORS — HUB sheet (version 5)"],
    [""],
    ["People: everyone who can sign in — dealers, salesmen, the ABM, office staff and admins. They sign in with Phone + Their code, then their name appears."],
    ["   Work: Dealer, Sales, ABM, Office or Admin.   Their code: dealer code, SO code, office code, or any code you choose for an admin."],
    ["   Name in data sheets: exactly how the name is written in the challan / target / service sheets (fills it in for dealers and the ABM)."],
    ["   Password: type one to set it yourself, or leave it empty and the person makes their own at sign-in (it then appears here). Clear it to reset."],
    ["   Devices allowed: a number like 1, 2 or 3. Empty = any number of devices.   Devices signed in: counted by the sheet; do not type in that column."],
    ["   Active: NO blocks the person. Empty or YES = allowed."],
    ["Devices: one row per signed-in phone or computer. Delete a row to sign that device out. Devices not opened for " + STALE_DAYS + " days are removed by themselves."],
    ["Access (optional): common codes. A person may type the common code of their kind instead of their own code."],
    ["Sign-in log: every sign-in, new password, sign-out and failed try."],
    ["Settings and Backup: used by the app's Admin console and offline backup. Do not edit by hand."],
    [""],
    ["Phone numbers: 10 digits. +91 or a leading 0 is fine; the last 10 digits are compared. Matching is not case-sensitive."],
    ["Never share this sheet: passwords are visible here. The sheet locks itself (Lock menu) when AKAI_Lock is added."]
  ];
  readme.clear();
  readme.getRange(1, 1, lines.length, 1).setValues(lines).setWrap(true).setVerticalAlignment("top");
  readme.getRange(1, 1).setFontWeight("bold").setFontSize(14);
  readme.setColumnWidth(1, 980);
}

/* People: create it, or widen a version 4 People tab into the version 5 layout */
function upgradePeople_(ss) {
  var p = ss.getSheetByName("People");
  if (!p) { p = ss.insertSheet("People"); }
  if (p.getLastRow() === 0) {
    p.appendRow(PEOPLE_HEAD.slice(0, 7).concat([""], PEOPLE_HEAD.slice(8)));
    p.getRange(2, 1, 5, 7).setValues([
      ["Example Watch Co", "9800000001", "Dealer", "D1001", "EXAMPLE WATCH CO", "",        "2"],
      ["Example Salesman", "9800000002", "Sales",  "SO01",  "EXAMPLE SALESMAN", "",        "1"],
      ["Example ABM",      "9800000003", "ABM",    "ABM01", "EXAMPLE ABM",      "",        ""],
      ["Example Office",   "9800000004", "Office", "OF01",  "",                 "",        ""],
      ["Your name",        "9800000005", "Admin",  "ADM01", "",                 "",        ""]
    ]);
    p.getRange(2, 9, 5, 1).setValues([["YES"], ["YES"], ["YES"], ["YES"], ["YES"]]);
  } else {
    var head = p.getRange(1, 1, 1, Math.max(p.getLastColumn(), 1)).getValues()[0].map(function (h) { return clean_(h); });
    if (head[5] === "Active" && head[6] === "Notes") {          // version 4 layout
      p.insertColumnsAfter(5, 3);                                 // Password, Devices allowed, Devices signed in
      p.insertColumnsAfter(9, 2);                                 // Last sign-in, Sign-ins
      p.getRange(1, 6, 1, 3).setValues([["Password", "Devices allowed", ""]]);
      p.getRange(1, 10, 1, 2).setValues([["Last sign-in", "Sign-ins"]]);
    }
  }
  head_(p, PEOPLE_HEAD.length);
  textCols_(p, [2, 4, 6]);
  yesNo_(p, 9);
  list_(p, 3, ["Dealer", "Sales", "ABM", "Office", "Admin"]);
  var rule = SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(1).setAllowInvalid(false)
    .setHelpText("A whole number like 1, 2 or 3. Leave empty for any number of devices.").build();
  p.getRange(2, 7, Math.max(p.getMaxRows() - 1, 1), 1).setDataValidation(rule);
  p.setColumnWidth(6, 130); p.setColumnWidth(7, 120); p.setColumnWidth(8, 130);
  try {
    var prot = p.getRange(1, 8, p.getMaxRows(), 1).protect().setDescription("Devices signed in: counted by the sheet");
    prot.setWarningOnly(true);
  } catch (e) {}
  return p;
}
/* "Devices signed in" counts the Devices rows of each person, live */
function countFormula_(p) {
  p.getRange(1, 8).setFormula('={"Devices signed in";ARRAYFORMULA(IF(LEN(B2:B)*LEN(C2:C),' +
    'COUNTIF(Devices!C2:C,RIGHT(REGEXREPLACE(B2:B&"","\\D",""),10)&"|"&LOWER(TRIM(C2:C))),))}');
  p.getRange(1, 8).setFontWeight("bold").setBackground("#2f6b33").setFontColor("#ffffff");
}

/* Once: move version 4 accounts and admins into People, and keep their devices signed in */
function migrateV4_(ss, p, dv) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty("migratedV5")) return;
  var acc = ss.getSheetByName("Accounts"), adm = ss.getSheetByName("Admins");
  if (acc && acc.getLastRow() > 1) {
    var people = values_(p), rows = values_(acc), devRows = [];
    rows.forEach(function (r) {
      var phone = phone_(r[2]), work = lower_(r[3]);
      for (var i = 0; i < people.length; i++) {
        if (phone_(people[i][P.phone]) !== phone || lower_(people[i][P.work]) !== work) continue;
        var row = i + 2;
        if (!String(people[i][P.password])) p.getRange(row, 6).setNumberFormat("@").setValue(String(r[6] || ""));
        p.getRange(row, 10, 1, 2).setValues([[r[8] || "", Number(r[9]) || ""]]);
        if (!isActive_(r[10])) p.getRange(row, 9).setValue("NO");
        String(r[11] || "").split(" ").filter(String).forEach(function (h) {
          devRows.push([clean_(r[1]), cap_(work), phone + "|" + work, "Signed in before the update", r[8] || new Date(), r[8] || new Date(), "old-" + h.slice(0, 8), h]);
        });
        break;
      }
    });
    if (devRows.length) dv.getRange(dv.getLastRow() + 1, 1, devRows.length, DEVICES_HEAD.length).setValues(devRows);
    acc.setName("Old Accounts");
  }
  if (adm && adm.getLastRow() > 1) {
    values_(adm).forEach(function (r) {
      if (!clean_(r[0])) return;
      var row = p.getLastRow() + 1;
      p.getRange(row, 1, 1, 7).setValues([[clean_(r[0]), "", "Admin", "", "", String(r[1] || ""), ""]]);
      p.getRange(row, 9, 1, 4).setValues([[isActive_(r[2]) ? "YES" : "NO", "", "", "Type your phone number and a code for yourself to sign in"]]);
    });
    adm.setName("Old Admins");
  }
  props.setProperty("migratedV5", String(new Date().getTime()));
}

function tab_(ss, name, head) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (head && sh.getLastRow() === 0) sh.appendRow(head);
  if (head) head_(sh, head.length);
  return sh;
}
function head_(sh, n) {
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, n).setFontWeight("bold").setBackground("#2f6b33").setFontColor("#ffffff");
}
function textCols_(sh, cols) {
  cols.forEach(function (c) { sh.getRange(2, c, Math.max(sh.getMaxRows() - 1, 1), 1).setNumberFormat("@"); });
}
function yesNo_(sh, col) { list_(sh, col, ["YES", "NO"]); }
function list_(sh, col, values) {
  sh.getRange(2, col, Math.max(sh.getMaxRows() - 1, 1), 1)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(values, true).setAllowInvalid(true).build());
}

/* ============================== WEB ============================== */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === "verify") return json_(verify_(p.code || "", p.hash || ""));
  if (p.action === "settings") return json_(readSettings_());
  if (p.type === "ping") return json_({ ok: true });
  return json_({ ok: true, service: "AKAI Hub", version: 5 });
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
    if (body.action === "listCodes")    return json_({ ok: true, status: "ok", codes: listCodes_() });
    if (body.action === "saveCodes")    return json_(saveCodes_(body.codes || []));
    return json_({ ok: false, status: "error", message: "Unknown action" });
  } catch (err) {
    if (err && err.busy) return json_({ ok: false, busy: true, message: "The sheet is busy. Trying again…" });
    return json_({ ok: false, status: "error", message: "The sheet could not finish that. Please try again." });
  }
}

/* ============================== SIGN-IN ============================== */

/* Step 1: phone + code → the person's name */
function find_(b) {
  var phone = phone_(b.phone), code = clean_(b.code).toUpperCase();
  if (phone.length !== 10) return { ok: false, field: "phone", message: "Type your 10-digit phone number." };
  if (!code) return { ok: false, field: "code", message: "Type your code." };
  if (locked_(phone)) return lockedReply_();
  var hit = person_(phone, code);
  if (!hit) {
    fail_(phone); log_("", phone, "", "Find", "No match");
    Utilities.sleep(600);
    return { ok: false, message: "This phone number and code don't match our list. Check both, or ask the AKAI office." };
  }
  if (!hit.active) return { ok: false, message: "Your access is switched off. Please contact the AKAI office." };
  clearFails_(phone);
  var dev = devicesOf_(hit.key, String(b.deviceId || ""));
  var full = hit.allowed > 0 && !dev.thisOne && dev.count >= hit.allowed;
  return { ok: true, name: hit.name, work: hit.work, hasPassword: !!hit.password,
           devices: { used: dev.count, allowed: hit.allowed }, full: full,
           message: full ? fullMsg_(hit.allowed) : "" };
}

/* Step 2: password (or a new one when the cell is empty) → signed in on this device */
function signin_(b) {
  var phone = phone_(b.phone), code = clean_(b.code).toUpperCase(), pw = String(b.password || "");
  var deviceId = clean_(b.deviceId).slice(0, 64), device = clean_(b.device).slice(0, 80) || "Device";
  if (phone.length !== 10 || !code) return { ok: false, message: "Go back and type your phone number and code again." };
  var hit = person_(phone, code);
  if (!hit) return { ok: false, message: "This phone number and code don't match our list any more. Ask the AKAI office." };
  if (!hit.active) return { ok: false, message: "Your access is switched off. Please contact the AKAI office." };
  var key = "pw|" + hit.key;
  if (locked_(key)) return lockedReply_();
  var setNew = !hit.password;
  if (setNew) {
    var bad = passwordProblem_(pw); if (bad) return { ok: false, field: "password", message: bad };
  } else if (pw !== hit.password) {
    fail_(key); log_(hit.name, phone, hit.work, "Sign in", "Wrong password");
    Utilities.sleep(600);
    return { ok: false, field: "password", message: "Wrong password. Forgot it? Ask the AKAI office to clear it." };
  }

  var lock = getLock_();
  try {
    var p = sheet_("People");
    // read the row again inside the lock: someone may have set the password a moment ago
    var now = hit.row ? p.getRange(hit.row, 1, 1, PEOPLE_HEAD.length).getValues()[0] : null;
    if (!now || phone_(now[P.phone]) !== phone) return { ok: false, message: "The People list just changed. Please try again." };
    if (setNew && String(now[P.password])) return { ok: false, field: "password", hasPassword: true, message: "A password was just set for you. Type that password." };
    var token = newToken_(), h = hash_(token), stamp = new Date();
    var dv = sheet_("Devices"), drows = values_(dv), mine = [], stale = [];
    for (var i = 0; i < drows.length; i++) {
      if (String(drows[i][D.account]) !== hit.key) continue;
      var seen = drows[i][D.seen] instanceof Date ? drows[i][D.seen].getTime() : 0;
      if (seen && stamp.getTime() - seen > STALE_DAYS * 864e5) { stale.push(i + 2); continue; }
      mine.push({ row: i + 2, id: String(drows[i][D.id]) });
    }
    var same = deviceId ? mine.filter(function (m) { return m.id === deviceId; })[0] : null;
    if (!same && hit.allowed > 0 && mine.length >= hit.allowed) {
      stale.sort(function (x, y) { return y - x; }).forEach(function (r) { dv.deleteRow(r); });
      log_(hit.name, phone, hit.work, "Sign in", "Device limit (" + hit.allowed + ")");
      return { ok: false, full: true, message: fullMsg_(hit.allowed) };
    }
    if (setNew) p.getRange(hit.row, 6).setNumberFormat("@").setValue(pw);
    p.getRange(hit.row, 10, 1, 2).setValues([[stamp, (Number(now[P.signins]) || 0) + 1]]);
    if (same) {
      dv.getRange(same.row, 4, 1, 5).setValues([[device, stamp, stamp, deviceId, h]]);
    } else {
      var r = dv.getLastRow() + 1;
      dv.getRange(r, 3).setNumberFormat("@"); dv.getRange(r, 7, 1, 2).setNumberFormat("@");
      dv.getRange(r, 1, 1, DEVICES_HEAD.length).setValues([[hit.name, cap_(hit.work), hit.key, device, stamp, stamp, deviceId || ("dev-" + h.slice(0, 8)), h]]);
    }
    stale.sort(function (x, y) { return y - x; }).forEach(function (row) { dv.deleteRow(row); });
    clearFails_(key);
    log_(hit.name, phone, hit.work, setNew ? "New password + sign in" : "Sign in", "OK");
    var used = mine.length + (same ? 0 : 1);
    return { ok: true, token: token, profile: profile_(hit, used) };
  } finally { lock.releaseLock(); }
}

/* Each time the app opens online: is this device still allowed? */
function me_(b) {
  var token = String(b.token || "");
  if (token.length < 20) return { ok: false, signedOut: true, message: "Please sign in again." };
  var h = hash_(token), dv = sheet_("Devices"), drows = values_(dv), at = -1;
  for (var i = 0; i < drows.length; i++) if (String(drows[i][D.key]) === h) { at = i; break; }
  if (at === -1) return { ok: false, signedOut: true, message: "This device was signed out. Please sign in again." };
  var d = drows[at], hit = personByKey_(String(d[D.account]));
  if (!hit) return { ok: false, signedOut: true, message: "You are no longer on our list. Please contact the AKAI office." };
  if (!hit.active) return { ok: false, signedOut: true, message: "Your access is switched off. Please contact the AKAI office." };

  var mine = drows.filter(function (r) { return String(r[D.account]) === hit.key; });
  if (hit.allowed > 0 && mine.length > hit.allowed) {
    // the limit was lowered: the devices opened longest ago are signed out
    mine.sort(function (x, y) { return t_(y[D.seen]) - t_(x[D.seen]); });
    var keep = mine.slice(0, hit.allowed).map(function (r) { return String(r[D.key]); });
    if (keep.indexOf(h) === -1) {
      removeDevice_(h);
      log_(hit.name, hit.phone, hit.work, "Signed out", "Device limit lowered to " + hit.allowed);
      return { ok: false, signedOut: true, message: "This account now allows " + hit.allowed + " device" + (hit.allowed === 1 ? "" : "s") + ". Ask the AKAI office if you need this one." };
    }
  }
  if (Date.now() - t_(d[D.seen]) > SEEN_EVERY_HOURS * 36e5) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(4000)) {
      try {
        var again = values_(dv);
        for (var j = 0; j < again.length; j++) if (String(again[j][D.key]) === h) { dv.getRange(j + 2, 6).setValue(new Date()); break; }
      } finally { lock.releaseLock(); }
    }
  }
  return { ok: true, profile: profile_(hit, mine.length) };
}

function changePassword_(b) {
  var oldPw = String(b.oldPassword || ""), newPw = String(b.newPassword || "");
  var bad = passwordProblem_(newPw); if (bad) return { ok: false, field: "newPassword", message: bad };
  if (newPw === oldPw) return { ok: false, field: "newPassword", message: "The new password is the same as the old one." };
  var dev = deviceByToken_(b.token);
  if (!dev) return { ok: false, signedOut: true, message: "Please sign in again first." };
  var hit = personByKey_(dev.account);
  if (!hit) return { ok: false, signedOut: true, message: "You are no longer on our list." };
  var key = "pw|" + hit.key;
  if (locked_(key)) return lockedReply_();
  if (hit.password && hit.password !== oldPw) {
    fail_(key); log_(hit.name, hit.phone, hit.work, "Change password", "Wrong old password");
    return { ok: false, field: "oldPassword", message: "The old password is not right." };
  }
  var lock = getLock_();
  try { sheet_("People").getRange(hit.row, 6).setNumberFormat("@").setValue(newPw); }
  finally { lock.releaseLock(); }
  clearFails_(key);
  log_(hit.name, hit.phone, hit.work, "Change password", "OK");
  return { ok: true, message: "Password changed." };
}

function signout_(b) {
  var token = String(b.token || "");
  if (token.length < 20) return { ok: true };
  var dev = deviceByToken_(token);
  if (!dev) return { ok: true };
  removeDevice_(hash_(token));
  log_(dev.name, dev.account.split("|")[0], dev.account.split("|")[1], "Sign out", "OK");
  return { ok: true };
}

/* ---------- helpers for sign-in ---------- */
/* the People row for this phone whose own code (or the common code of their kind) matches */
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
  var parts = String(key).split("|"), phone = parts[0], work = parts[1], rows = values_(sheet_("People"));
  for (var i = 0; i < rows.length; i++) {
    if (phone_(rows[i][P.phone]) === phone && lower_(rows[i][P.work]) === work) return personObj_(rows[i], i);
  }
  return null;
}
function personObj_(r, i) {
  var phone = phone_(r[P.phone]), work = lower_(r[P.work]), allowed = Math.floor(Number(r[P.allowed]) || 0);
  return { row: i + 2, name: clean_(r[P.name]), phone: phone, work: work, code: clean_(r[P.code]).toUpperCase(),
           sheetName: clean_(r[P.sheetName]) || clean_(r[P.name]), password: String(r[P.password] == null ? "" : r[P.password]),
           allowed: allowed > 0 ? allowed : 0, active: isActive_(r[P.active]), key: phone + "|" + work };
}
function commonCodes_() {
  var out = {};
  rows_().forEach(function (r) {
    var c = clean_(r[0]).toUpperCase();
    if (c && isActive_(r[5])) out[c] = lower_(r[2]);
  });
  return out;
}
function devicesOf_(key, deviceId) {
  var rows = values_(sheet_("Devices")), n = 0, thisOne = false, cut = Date.now() - STALE_DAYS * 864e5;
  rows.forEach(function (r) {
    if (String(r[D.account]) !== key) return;
    if (t_(r[D.seen]) && t_(r[D.seen]) < cut) return;
    n++;
    if (deviceId && String(r[D.id]) === deviceId) thisOne = true;
  });
  return { count: n, thisOne: thisOne };
}
function deviceByToken_(token) {
  if (!token || String(token).length < 20) return null;
  var h = hash_(token), rows = values_(sheet_("Devices"));
  for (var i = 0; i < rows.length; i++) if (String(rows[i][D.key]) === h) return { name: clean_(rows[i][D.name]), account: String(rows[i][D.account]) };
  return null;
}
function removeDevice_(h) {
  var lock = getLock_();
  try {
    var dv = sheet_("Devices"), rows = values_(dv);
    for (var i = rows.length - 1; i >= 0; i--) if (String(rows[i][D.key]) === h) dv.deleteRow(i + 2);
  } finally { lock.releaseLock(); }
}
function profile_(hit, used) {
  return { name: hit.name, phone: hit.phone, work: hit.work, theirCode: hit.code, sheetName: hit.sheetName,
           devices: { used: used, allowed: hit.allowed } };
}
function fullMsg_(n) {
  return "This account is already signed in on " + n + " device" + (n === 1 ? "" : "s") + ", the most allowed. Sign out on one of them, or ask the AKAI office.";
}
function getLock_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) { var e = new Error("busy"); e.busy = true; throw e; }
  return lock;
}
function t_(d) { return d instanceof Date ? d.getTime() : (d ? new Date(d).getTime() || 0 : 0); }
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
function log_(name, phone, work, what, result) {
  try {
    var sh = sheet_("Sign-in log");
    sh.appendRow([new Date(), clean_(name), phone ? "'" + phone : "", cap_(lower_(work)), what, result]);
    if (sh.getLastRow() > LOG_LIMIT + 500) sh.deleteRows(2, 500);
  } catch (e) {}
}

/* ---------- small helpers ---------- */
function sheet_(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error("Missing tab " + name + ". Run setup once.");
  return sh;
}
function values_(sh) {
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();
}
function clean_(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
function lower_(s) { return clean_(s).toLowerCase(); }
function phone_(s) { var d = String(s == null ? "" : s).replace(/\D/g, ""); return d.length > 10 ? d.slice(-10) : d; }
function cap_(s) { s = String(s || ""); return s === "abm" ? "ABM" : s.charAt(0).toUpperCase() + s.slice(1); }

/* ============================== ACCESS CODES ============================== */
function rows_() { return values_(sheet_("Access")); }
function isActive_(x) { var t = String(x).trim().toUpperCase(); return !(x === false || t === "FALSE" || t === "NO"); }
function sections_(x) { return String(x || "").split(",").map(function (s) { return s.trim(); }).filter(String); }
function verify_(code, hash) {
  var normc = String(code).trim().toUpperCase(), rows = rows_();
  for (var i = 0; i < rows.length; i++) {
    var c = String(rows[i][0] || "").trim().toUpperCase();
    if (!c) continue;
    var match = normc ? (c === normc) : (hash && sha256_(SALT + c) === hash);
    if (!match) continue;
    if (!isActive_(rows[i][5])) return { ok: false, revoked: true, reason: "This code has been switched off" };
    return { ok: true, name: String(rows[i][1] || "User"), role: String(rows[i][2] || "dealer").trim().toLowerCase(),
             sections: sections_(rows[i][3]), dealerCode: String(rows[i][4] || "").trim() };
  }
  Utilities.sleep(700);                       // slows down guessing
  return { ok: false, revoked: !normc && !!hash, reason: "Wrong code" };
}
/* an admin: an active admin code from Access, or a signed-in device of an active Admin in People */
function isAdmin_(auth, token) {
  if (token) {
    var dev = deviceByToken_(token);
    if (dev) { var hit = personByKey_(dev.account); if (hit && hit.active && hit.work === "admin") return true; }
  }
  if (!auth) return false;
  var rows = rows_();
  for (var i = 0; i < rows.length; i++) {
    var c = String(rows[i][0] || "").trim().toUpperCase();
    if (c && String(rows[i][2]).trim().toLowerCase() === "admin" && isActive_(rows[i][5]) && sha256_(SALT + c) === auth) return true;
  }
  return false;
}
function listCodes_() {
  return rows_().filter(function (r) { return String(r[0] || "").trim(); }).map(function (r) {
    return { code: String(r[0]).trim(), name: String(r[1] || ""), role: String(r[2] || "dealer").trim().toLowerCase(),
             sections: String(r[3] || ""), dealerCode: String(r[4] || ""), active: isActive_(r[5]), notes: String(r[6] || "") };
  });
}
function saveCodes_(codes) {
  var cleanRows = [], seen = {};
  for (var i = 0; i < codes.length; i++) {
    var c = codes[i], code = String(c.code || "").trim().toUpperCase();
    if (!code) continue;
    if (seen[code]) return { ok: false, status: "error", message: "The code " + code + " is used twice." };
    seen[code] = 1;
    cleanRows.push([code, String(c.name || ""), String(c.role || "dealer").toLowerCase(), String(c.sections || ""), String(c.dealerCode || ""), c.active !== false ? "YES" : "NO", String(c.notes || "")]);
  }
  var lock = getLock_();
  try {
    var sh = sheet_("Access"), last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, ACCESS_HEAD.length).clearContent();
    if (cleanRows.length) sh.getRange(2, 1, cleanRows.length, ACCESS_HEAD.length).setValues(cleanRows);
  } finally { lock.releaseLock(); }
  return { ok: true, status: "ok", count: cleanRows.length };
}

/* ============================== SETTINGS ============================== */
function readSettings_() {
  var v = sheet_("Settings").getRange("B1:B4").getValues();
  var settings = {}; try { settings = JSON.parse(v[3][0] || "{}"); } catch (e) {}
  return { ok: true, rev: String(v[0][0] || ""), by: String(v[1][0] || ""), at: String(v[2][0] || ""), settings: settings };
}
function saveSettings_(settings, by) {
  var text = JSON.stringify(settings || {});
  if (text.length > 45000) return { ok: false, status: "error", message: "Settings are too large to save." };
  var rev = String(new Date().getTime());
  var lock = getLock_();
  try { sheet_("Settings").getRange("B1:B4").setValues([[rev], [by || ""], [new Date()], [text]]); }
  finally { lock.releaseLock(); }
  return { ok: true, status: "ok", rev: rev };
}

/* ============================== BACKUP ============================== */
function backup_(body) {
  var lock = getLock_();
  try {
    var sh = sheet_("Backup"), last = sh.getLastRow();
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
