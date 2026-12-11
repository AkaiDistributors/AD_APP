/**
 * AKAI DISTRIBUTORS — SHEET LOCK
 * ======================================================================
 * Hides every tab behind a "Locked" tab until the lock password is typed.
 * The password is AD#2027_MAIN (only its fingerprint is stored below).
 *
 * ADD IT TO A SHEET
 *  1. Open the Google Sheet → Extensions → Apps Script.
 *  2. Click + next to Files → Script, name it AKAI_Lock, paste this whole file, Save.
 *  3. Choose the function "lockSetup" → Run → allow access when Google asks.
 *     (In the HUB sheet, running "setup" does this for you.)
 *  4. Close the sheet and open it again: a password box appears.
 *
 * WHAT IT DOES
 *  • Every time the sheet is opened on a computer, it locks and asks for the password.
 *  • The Lock menu has "Unlock", "Lock now" and "Change the lock password".
 *  • After 20 minutes unlocked, it locks again by itself (checked every 10 minutes).
 *  • 5 wrong passwords → wait 15 minutes.
 *  • Your websites and the AKAI app keep reading and writing the hidden tabs as usual.
 *
 * WHAT IT CANNOT DO (Google's limits)
 *  • Anyone you share the sheet with as an EDITOR can still right-click and show a hidden
 *    tab, download a copy, or open version history. Real privacy = share the sheet with
 *    nobody. This lock stops people glancing at it on your screen or phone.
 *  • The Google Sheets phone app does not run scripts: no password box there. The tabs stay
 *    hidden while locked, and it relocks itself within 30 minutes of an unlock.
 *  • Tabs you hid yourself stay hidden when you unlock.
 */

var LOCK_TAB = "Locked";
var LOCK_DEFAULT_HASH = "506c373b97bc86369b25807a929505a62f773ef598583806e92380b380a965ca"; // AD#2027_MAIN
var LOCK_UNLOCK_MINUTES = 20, LOCK_MAX_TRIES = 5, LOCK_WAIT_MINUTES = 15;

/* ---------- run once ---------- */
function lockSetup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction();
    if (f === "akaiLockOnOpen" || f === "akaiLockTimer") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("akaiLockOnOpen").forSpreadsheet(ss).onOpen().create();
  ScriptApp.newTrigger("akaiLockTimer").timeBased().everyMinutes(10).create();
  akaiLockTab_(ss);
  akaiLockNow();
}

/* ---------- triggers ---------- */
function akaiLockOnOpen() {
  try { akaiLockMenu_(); } catch (e) {}
  akaiLockNow();
  try { akaiAskPassword_(); } catch (e) {}
}
function akaiLockTimer() {
  var p = PropertiesService.getDocumentProperties(), at = Number(p.getProperty("akaiUnlockedAt") || 0);
  if (at && Date.now() - at > LOCK_UNLOCK_MINUTES * 60e3) akaiLockNow();
}

/* ---------- menu items ---------- */
function akaiUnlock() { akaiAskPassword_(); }
function akaiLockNow() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), lockSh = akaiLockTab_(ss), p = PropertiesService.getDocumentProperties();
  var hidden = JSON.parse(p.getProperty("akaiLockHidden") || "[]");
  lockSh.showSheet();
  try { ss.setActiveSheet(lockSh); } catch (e) {}
  ss.getSheets().forEach(function (sh) {
    if (sh.getSheetId() === lockSh.getSheetId() || sh.isSheetHidden()) return;
    hidden.push(sh.getSheetId());
    sh.hideSheet();
  });
  p.setProperty("akaiLockHidden", JSON.stringify(hidden.filter(function (x, i, a) { return a.indexOf(x) === i; })));
  p.deleteProperty("akaiUnlockedAt");
}
function akaiChangeLockPassword() {
  var ui = SpreadsheetApp.getUi();
  var a = ui.prompt("Change the lock password", "Type the current lock password:", ui.ButtonSet.OK_CANCEL);
  if (a.getSelectedButton() !== ui.Button.OK) return;
  if (akaiLockHash_(a.getResponseText()) !== akaiLockCurrent_()) { ui.alert("That is not the current lock password."); return; }
  var b = ui.prompt("Change the lock password", "Type the new lock password (at least 6 characters):", ui.ButtonSet.OK_CANCEL);
  if (b.getSelectedButton() !== ui.Button.OK) return;
  var pw = b.getResponseText();
  if (pw.length < 6) { ui.alert("Use at least 6 characters."); return; }
  PropertiesService.getScriptProperties().setProperty("akaiLockHash", akaiLockHash_(pw));
  ui.alert("Lock password changed.");
}

/* called from the password box */
function akaiTryUnlock(pw) {
  var cache = CacheService.getScriptCache(), tries = Number(cache.get("akaiLockFails") || 0);
  if (tries >= LOCK_MAX_TRIES) return { ok: false, message: "Too many wrong tries. Wait " + LOCK_WAIT_MINUTES + " minutes." };
  if (akaiLockHash_(String(pw || "")) !== akaiLockCurrent_()) {
    cache.put("akaiLockFails", String(tries + 1), LOCK_WAIT_MINUTES * 60);
    Utilities.sleep(500);
    return { ok: false, message: "Wrong password." };
  }
  cache.remove("akaiLockFails");
  var ss = SpreadsheetApp.getActiveSpreadsheet(), p = PropertiesService.getDocumentProperties();
  var ids = JSON.parse(p.getProperty("akaiLockHidden") || "[]"), first = null;
  ss.getSheets().forEach(function (sh) {
    if (ids.indexOf(sh.getSheetId()) === -1) return;
    sh.showSheet();
    if (!first) first = sh;
  });
  if (first) {
    try { ss.setActiveSheet(first); } catch (e) {}
    var lockSh = ss.getSheetByName(LOCK_TAB);
    if (lockSh) lockSh.hideSheet();
  }
  p.setProperty("akaiLockHidden", "[]");
  p.setProperty("akaiUnlockedAt", String(Date.now()));
  return { ok: true };
}

/* ---------- inside ---------- */
function akaiLockMenu_() {
  SpreadsheetApp.getUi().createMenu("Lock")
    .addItem("Unlock", "akaiUnlock")
    .addItem("Lock now", "akaiLockNow")
    .addSeparator()
    .addItem("Change the lock password", "akaiChangeLockPassword")
    .addToUi();
}
function akaiAskPassword_() {
  var html = HtmlService.createHtmlOutput(
    '<style>body{font:15px Arial,sans-serif;margin:0;padding:18px;color:#2d2f2e}input{width:100%;box-sizing:border-box;font-size:17px;padding:10px;border:1px solid #869783;border-radius:8px}' +
    'button{margin-top:12px;width:100%;font-size:16px;padding:11px;border:0;border-radius:8px;background:#477f4a;color:#fff;cursor:pointer}#e{color:#ab3b30;min-height:20px;margin-top:8px}</style>' +
    '<p style="margin:0 0 10px">This sheet is locked. Type the lock password.</p>' +
    '<input id="p" type="password" autofocus onkeydown="if(event.key===\'Enter\')go()"><button id="b" onclick="go()">Unlock</button><div id="e"></div>' +
    '<script>function go(){var b=document.getElementById("b");b.disabled=true;b.textContent="Checking…";' +
    'google.script.run.withSuccessHandler(function(r){if(r.ok){google.script.host.close();}else{b.disabled=false;b.textContent="Unlock";document.getElementById("e").textContent=r.message;document.getElementById("p").select();}})' +
    '.withFailureHandler(function(){b.disabled=false;b.textContent="Unlock";document.getElementById("e").textContent="Could not check. Try again.";}).akaiTryUnlock(document.getElementById("p").value);}</script>'
  ).setWidth(360).setHeight(200);
  SpreadsheetApp.getUi().showModalDialog(html, "Locked");
}
function akaiLockTab_(ss) {
  var sh = ss.getSheetByName(LOCK_TAB);
  if (!sh) {
    sh = ss.insertSheet(LOCK_TAB, ss.getSheets().length);       // last, so scripts that use the first tab are not affected
    sh.getRange("B2").setValue("This sheet is locked.").setFontSize(20).setFontWeight("bold").setFontColor("#2f6b33");
    sh.getRange("B4").setValue("On a computer: Lock menu → Unlock, then type the lock password.");
    sh.getRange("B5").setValue("Ask the owner of the sheet if you need to see it.");
    sh.setColumnWidth(2, 640);
  }
  return sh;
}
function akaiLockCurrent_() { return PropertiesService.getScriptProperties().getProperty("akaiLockHash") || LOCK_DEFAULT_HASH; }
function akaiLockHash_(pw) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, "akai-lock|" + pw, Utilities.Charset.UTF_8);
  return raw.map(function (b) { var v = (b < 0 ? b + 256 : b).toString(16); return v.length === 1 ? "0" + v : v; }).join("");
}
