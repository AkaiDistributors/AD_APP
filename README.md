# AKAI DISTRIBUTORS app 5.2 (Titan watches)

One installable app for phones and computers, with **13 sections**. Each inner page of your old websites is its own section, with its own link. Who sees what depends on who signs in:

| Person | Sections on their home screen |
|---|---|
| Dealer | My service status, My target |
| Salesman | Sales, Confirmation, Product showcase, New service entry, Service query, Target vs achievement, My target |
| Office | Sales, Confirmation, Product showcase, Spare match, Allocation match, SDB match, New service entry, Service query, Target vs achievement, Address labels |
| Admin | All 13, plus the Admin console |

The section logic is your original code. All data goes to the **same Google Sheets through the same Apps Scripts**, so your old websites keep working as a fallback.

## What changed in 5.2

* The HUB sheet has **only three tabs**: **People** (what you type), **Passwords** (set by you or by them), **Sign-in log** (sign-ins, sign-outs, password changes).
* When someone changes their own password, their Passwords row shows *Person (changed)* with the time, turns yellow, and the Sign-in log shows *Password changed*.
* Typing a password into the Passwords tab sets it for that person (*Set by: Admin*).
* ABM stays a kind of person: ABM staff see ABM target with their own name searched (write their name in People exactly as in the target sheet).
* Signed-in devices, admin settings and common codes are kept inside the sheet's script, not in extra tabs. App backups go to a separate file in your Drive, *AKAI Hub backup*.

## What changed in 5.1

* **Sign-in for everyone (dealer, salesman, ABM, office, admin):** phone number + their own code. If both match a row in **People**, their name appears. Then:
  * Password filled in the sheet → they type it.
  * Password cell empty → they make their own, and it is written into the sheet.
* **Devices allowed** column in People: 1, 2, 3… or empty for any number. **Devices signed in** counts them by itself, and the **Devices** tab lists each phone or computer (delete a row to sign it out).
* **Sheet lock:** `apps-script/AKAI_Lock.gs` hides every tab of the HUB sheet behind a password (AD#2027_MAIN).
* **New links** for the Sales, Match, Service and Labels sheets.
* **Labels:** a *Printer adjustment* (up/down, left/right in 0.5 mm steps) and a *Print a test page* button, for A4 sheets of 16 labels (99.1 × 33.9 mm).
* **Watch animation** redrawn and smoother (60 frames a second, 90 KB).
* Works on older phones (Chrome 58+ / Safari 11+), and tries again by itself when the sheet is busy.

## What changed in 5.0

* **New look** in soft sage and white:
  * white rounded cards and one green for actions and status;
  * small coloured icons, list rows with arrows, and a bottom tab bar on phones;
  * DM Sans throughout.
* **Opening:** a white card with an animated watch (a 6-second loop, 55 KB), **AKAI DISTRIBUTORS** and **Authorised dealer**. After 2 seconds the sign-in form opens under it.
* **Home:**
  * "Good morning" or similar, then the person's name and their initials in a circle. The circle's dot shows online or offline, and tapping it opens the account.
  * A green status card: last sync time with *Sync now* for staff, or today's date with *Refresh* for dealers and the ABM.
  * Their sections as a list, then the send lists (staff only), and *Get the app*.
* **No more autofill for salesmen:** Sales, Product showcase, Target vs achievement and My target open empty, so they choose or type themselves. Dealers still get their code in My target, and the ABM still gets their name in ABM target.
* **Sign-in fix:** the cursor no longer jumps back to the first field while someone is typing the password.

Everything from 4.0 stays:
* the two-step sign-in (common code, then the person's own account in the HUB sheet);
* the account panel with *Change password* and *Sign out*;
* the role homes and section order;
* the new names *Sales* and *Confirmation*;
* offline saving and sync.

---

## 1. Set up the HUB Google Sheet (needed for accounts)

1. Open your *AKAI Hub* Google Sheet → Extensions → Apps Script.
2. Replace the main file with `apps-script/AKAI_Hub.gs`. Keep (or add) a second file `AKAI_Lock` with `AKAI_Lock.gs`. Save.
3. Run `setup` and allow access when Google asks. The first time it:
   * moves every person, password and signed-in device into the new layout (nobody is signed out),
   * copies every old tab into a new file in your Drive, *AKAI Hub backup*, then removes the old tabs,
   * leaves only **People**, **Passwords** and **Sign-in log**.
4. **Your own admin row:** if it has no phone number or code, type them into People.
5. Deploy → Manage deployments → pencil → Version: *New version* → Deploy. The `/exec` link stays the same.
   (First time ever: Deploy → New deployment → Web app, *Execute as: Me*, *Who has access: Anyone*, and paste the `/exec` link into `HUB: ""` in `config.js`.)

## 2. Put it online (GitHub Pages)

1. Open your repository on github.com, for example `AKAIDISTRIBUTORS_APP`.
2. Click **Add file → Upload files**. Then **drag** everything inside this folder from your computer onto the page, folders included: `core`, `modules`, `icons`, `fonts`, `apps-script` and the files beside them. Click Commit. Drag them rather than using *choose your files*, because that picker can't select folders and the app can't start without them. If a file is missing, the app names it on screen.
3. Check before moving on: the repository's front page lists `index.html` and the `core` folder side by side, not inside another folder.
4. Go to **Settings → Pages**, set Branch `main` and folder `/ (root)`, then click Save. The first time, the link is ready in 1 to 2 minutes.

`VERSION` in `config.js` is 5.0.0, so phones that already have the app show "A new version of the app is ready" with an *Update now* button.

## 3. Admin console

* **Sheet links:** the Apps Script link for each Google Sheet, with a *Check link* button.
* **Sections:** switch on or off, rename, change group or order, copy a section's own link, and give one section a different Google Sheet.
* **Access codes:** the common codes (code, name, role, active). Switch a code off to stop new sign-ins with it. People who are already signed in are blocked from the **Accounts** tab instead.
* **Roles:** tick which sections each role gets (admin, office, sales, abm, dealer).
* **Lists:** service dealers, sales executives, complaint options, job offer number, brand rows, and the challan bill offset.
* **Speed and offline:** how long lists are kept, how long to wait for a slow sheet, and how many sections stay open.
* **Backup:** download what is on this device, or a complete `config.js` built from the current settings.

## 4. Managing people (in the HUB sheet)

**People** (you type these): Name · Phone · Work (Dealer, Sales, ABM, Office or Admin) · Their code · Devices allowed · Active · Sign out all devices · Notes. The last two grey columns, *Devices signed in* and *Last sign-in*, fill themselves.

* **New person:** add a row in People. Their row in Passwords appears by itself.
* **Set a password for someone:** type it in their Passwords row (*Set by* becomes *Admin*). Leave it empty and they make their own at first sign-in.
* **Forgot password:** clear their password cell. They make a new one at their next sign-in.
* **Password changed by the person:** their Passwords row turns yellow and shows *Person (changed)* and the time. The Sign-in log shows *Password changed*.
* **Devices allowed:** 1, 2, 3… or empty for any number.
* **Sign out all devices:** tick the box. Their devices are signed out the next time they open the app, and the box unticks itself.
* **Block someone:** Active = NO.
* **Sign-in log:** signed in (with the device), signed out, new password, password changed, wrong password, wrong phone or code, device limit reached.
* **Lock:** opening the sheet on a computer locks it and asks for the lock password (AD#2027_MAIN). While locked, a *Locked* cover tab shows instead of the three tabs.

## 5. Install like an app

* **Windows / Mac:** in Chrome or Edge, click the install icon in the address bar, or the **Install app** button in the top bar.
* **Android:** tap **Install** on the home screen card, or Chrome's ⋮ menu → *Install app*.
* **iPhone:** in Safari, tap Share → *Add to Home Screen*.

## 6. Offline and speed

* Lists open instantly from the device and refresh in the background. The last result of every lookup is kept for when there is no internet.
* An entry submitted with no internet is saved on the device. It is sent automatically, in order, when the internet returns. *Waiting to send* on the home screen shows it.
* Up to 6 sections stay open, so switching between them is instant.
* Signing in needs internet. After that the app works offline until you sign out.

## 7. Please know

* Passwords are visible in the **Passwords** tab, as you asked. Don't share the HUB sheet, and ask people not to reuse a banking or email password.
* The sheet lock stops people looking at your screen or phone. Anyone you share the sheet with as an editor can still show hidden tabs or download a copy, so share it with nobody. The Google Sheets phone app runs no scripts, so it shows no password box (the tabs stay hidden while locked).
* Your Apps Script links are open to anyone who has the link, just as with the old websites. The sign-in protects the app.
* *My service status* looks up by **SRF number**, so it can't open with the dealer code filled in. If your service sheet script can search by dealer code, that can be added.
* A challan made offline shows "Delivery No: PENDING (offline)". The real number appears in *Sent to Google Sheets* after it syncs.
* Font: DM Sans is a free font under the SIL Open Font License; the licence file is in the `fonts` folder.
